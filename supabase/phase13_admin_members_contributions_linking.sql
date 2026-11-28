-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثالثة عشرة:
-- 1. نظام الصلاحيات الدقيقة للأعضاء (بما فيها can_view_contribution_alerts) وحالة الحساب
-- 2. مسار اعتماد المساهمات المعلّقة (need_contributions) مع إشعارات تفصيلية فورية
-- 3. إدارة الأعضاء الكاملة وتعديل بياناتهم وصلاحياتهم من لوحة الإدارة
-- 4. نظام الربط الاحترافي بين المتبرعين وأصحاب الاحتياج (donor_need_links)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تطوير جدول profiles بإضافة الصلاحيات الدقيقة وحالة الحساب
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists permissions jsonb not null default '{}'::jsonb,
  add column if not exists account_status text not null default 'active'
    check (account_status in ('active', 'suspended'));

-- دالة مساعدة آمنة للتحقق من امتلاك المستخدم صلاحية محددة (المدير يملك جميع الصلاحيات)
create or replace function public.has_permission(
  p_permission text,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = coalesce(p_user_id, auth.uid())
      and p.account_status = 'active'
      and (
        p.role = 'admin'
        or coalesce((p.permissions ->> p_permission)::boolean, false) = true
      )
  );
$$;

revoke all on function public.has_permission(text, uuid) from public;
grant execute on function public.has_permission(text, uuid) to authenticated;

-- حماية حقلي permissions و account_status من التعديل المباشر من غير المدير
create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
  is_trusted_system boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
  );

  is_trusted_system := (
    current_setting('takafol.bypass_admin_guard', true) = 'on'
    and current_user in ('postgres', 'supabase_admin')
  );

  if tg_op = 'INSERT' then
    if not is_db_admin and not is_trusted_system and not public.is_admin() then
      new.permissions := '{}'::jsonb;
      new.account_status := 'active';
    end if;
    return new;
  end if;

  if new.permissions is distinct from old.permissions
     or new.account_status is distinct from old.account_status then
    if is_db_admin or is_trusted_system or public.is_admin() then
      return new;
    end if;
    raise exception 'غير مصرح لك بتعديل الصلاحيات أو حالة الحساب.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_admin_fields on public.profiles;
create trigger trg_protect_profile_admin_fields
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_admin_fields();

-- ----------------------------------------------------------------------------
-- 2. دوال إدارة الأعضاء والصلاحيات للمدير فقط (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- أ) جلب القائمة الكاملة للأعضاء المسجلين مع البريد الإلكتروني من auth.users
create or replace function public.admin_list_members()
returns table (
  id uuid,
  full_name text,
  phone text,
  phone_verified boolean,
  email text,
  governorate text,
  district text,
  role text,
  account_status text,
  permissions jsonb,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام فقط.';
  end if;

  return query
  select
    p.id,
    p.full_name,
    coalesce(p.phone, '') as phone,
    coalesce(p.phone_verified, false) as phone_verified,
    case
      when lower(coalesce(u.email, '')) like '%@phone.takafol.app' then ''
      else coalesce(u.email, '')
    end as email,
    coalesce(p.governorate, '') as governorate,
    coalesce(p.district, '') as district,
    p.role,
    coalesce(p.account_status, 'active') as account_status,
    coalesce(p.permissions, '{}'::jsonb) as permissions,
    p.created_at,
    p.updated_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_members() from public, anon;
grant execute on function public.admin_list_members() to authenticated;

-- ب) تعديل بيانات العضو من قِبل المدير
create or replace function public.admin_update_member_profile(
  p_target_user_id uuid,
  p_full_name text,
  p_phone text default '',
  p_governorate text default '',
  p_district text default '',
  p_role text default 'user',
  p_account_status text default 'active'
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_target public.profiles%rowtype;
  v_clean_phone text;
  v_clean_name text;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام فقط.';
  end if;

  if p_target_user_id is null then
    raise exception 'معرف العضو غير صالح.';
  end if;

  if p_role not in ('user', 'donor', 'volunteer', 'admin') then
    raise exception 'نوع الحساب / الدور غير صالح.';
  end if;

  if p_account_status not in ('active', 'suspended') then
    raise exception 'حالة الحساب غير صالحة.';
  end if;

  if p_target_user_id = v_uid and p_role <> 'admin' then
    raise exception 'لا يمكنك إزالة صلاحية المدير عن حسابك الحالي.';
  end if;

  if p_target_user_id = v_uid and p_account_status <> 'active' then
    raise exception 'لا يمكنك إيقاف حسابك الحالي.';
  end if;

  select * into v_target from public.profiles where id = p_target_user_id for update;
  if not found then
    raise exception 'لم يتم العثور على العضو المطلوب.';
  end if;

  v_clean_name := btrim(coalesce(p_full_name, ''));
  if v_clean_name = '' then
    raise exception 'يرجى إدخال الاسم الكامل للعضو.';
  end if;

  v_clean_phone := public.normalize_phone_number(p_phone);
  if v_clean_phone <> '' then
    if v_clean_phone !~ '^\+[1-9]\d{7,14}$' then
      raise exception 'صيغة رقم الجوال غير صحيحة.';
    end if;
    if exists (
      select 1 from public.profiles
      where phone = v_clean_phone and id <> p_target_user_id
    ) then
      raise exception 'رقم الجوال مستخدم بالفعل لحساب آخر.';
    end if;
  end if;

  perform set_config('takafol.bypass_admin_guard', 'on', true);
  perform set_config('takafol.bypass_phone_verified_guard', 'on', true);

  update public.profiles
  set full_name = v_clean_name,
      phone = v_clean_phone,
      governorate = btrim(coalesce(p_governorate, '')),
      district = btrim(coalesce(p_district, '')),
      role = p_role,
      account_status = p_account_status,
      updated_at = now()
  where id = p_target_user_id;

  perform public.write_audit_log(
    v_uid,
    'admin_member_profile_updated',
    'profiles',
    p_target_user_id,
    jsonb_build_object(
      'full_name', v_clean_name,
      'phone', v_clean_phone,
      'role', p_role,
      'account_status', p_account_status
    )
  );

  return jsonb_build_object(
    'id', p_target_user_id,
    'full_name', v_clean_name,
    'phone', v_clean_phone,
    'governorate', btrim(coalesce(p_governorate, '')),
    'district', btrim(coalesce(p_district, '')),
    'role', p_role,
    'account_status', p_account_status
  );
end;
$$;

revoke all on function public.admin_update_member_profile(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_update_member_profile(uuid, text, text, text, text, text, text) to authenticated;

-- ج) تحديث صلاحيات العضو الدقيقة من قِبل المدير فقط (SECURITY DEFINER)
create or replace function public.admin_set_member_permissions(
  p_target_user_id uuid,
  p_permissions jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_sanitized jsonb;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: تعديل الصلاحيات متاح لمدير النظام فقط.';
  end if;

  if p_target_user_id is null or not exists (select 1 from public.profiles where id = p_target_user_id) then
    raise exception 'العضو المطلوب غير موجود.';
  end if;

  v_sanitized := jsonb_build_object(
    'can_view_contribution_alerts', coalesce((p_permissions ->> 'can_view_contribution_alerts')::boolean, false),
    'can_manage_needs', coalesce((p_permissions ->> 'can_manage_needs')::boolean, false),
    'can_manage_donations', coalesce((p_permissions ->> 'can_manage_donations')::boolean, false),
    'can_link_donors_needs', coalesce((p_permissions ->> 'can_link_donors_needs')::boolean, false),
    'can_view_reports', coalesce((p_permissions ->> 'can_view_reports')::boolean, false)
  );

  perform set_config('takafol.bypass_admin_guard', 'on', true);

  update public.profiles
  set permissions = v_sanitized,
      updated_at = now()
  where id = p_target_user_id;

  perform public.write_audit_log(
    v_uid,
    'member_permissions_updated',
    'profiles',
    p_target_user_id,
    v_sanitized
  );

  return v_sanitized;
end;
$$;

revoke all on function public.admin_set_member_permissions(uuid, jsonb) from public, anon;
grant execute on function public.admin_set_member_permissions(uuid, jsonb) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. نظام اعتماد المساهمات المعلّقة (need_contributions)
-- ----------------------------------------------------------------------------
create table if not exists public.need_contributions (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  contributor_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount >= 1),
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_need_contributions_need_status
  on public.need_contributions (need_id, status, created_at desc);

create index if not exists idx_need_contributions_contributor
  on public.need_contributions (contributor_id, created_at desc);

drop trigger if exists trg_need_contributions_updated_at on public.need_contributions;
create trigger trg_need_contributions_updated_at
  before update on public.need_contributions
  for each row execute function public.set_updated_at();

alter table public.need_contributions enable row level security;

drop policy if exists "Contributors and authorized reviewers can view contributions" on public.need_contributions;
create policy "Contributors and authorized reviewers can view contributions"
  on public.need_contributions
  for select
  to authenticated
  using (
    auth.uid() = contributor_id
    or public.is_admin()
    or public.has_permission('can_view_contribution_alerts')
  );

revoke insert, update, delete on public.need_contributions from public, anon, authenticated;

-- تحديث دالة المساهمة في الاحتياج لإنشاء طلب معلّق وإشعار المدير والمصرح لهم
drop function if exists public.contribute_to_need(uuid, integer);
create or replace function public.contribute_to_need(
  p_need_id uuid,
  p_amount integer,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
  v_remaining integer;
  v_contribution_id uuid;
  v_contributor public.profiles%rowtype;
  v_requester public.profiles%rowtype;
  v_requester_email text := '';
  v_recipient record;
  v_metadata jsonb;
  v_msg text;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا للمساهمة.';
  end if;

  if p_amount is null or p_amount < 1 then
    raise exception 'يرجى إدخال كمية مساهمة صحيحة (1 على الأقل).';
  end if;

  select * into v_need from public.needs where id = p_need_id for update;
  if not found or v_need.hidden then
    raise exception 'الاحتياج غير موجود أو غير متاح.';
  end if;

  if not v_need.allow_partial then
    raise exception 'هذا الاحتياج لا يقبل المساهمة الجزئية.';
  end if;

  v_remaining := greatest(0, v_need.quantity - v_need.fulfilled_quantity);
  if v_remaining <= 0 or v_need.status = 'اكتملت الحاجة' then
    raise exception 'اكتملت هذه الحاجة بالفعل.';
  end if;

  if p_amount > v_remaining then
    raise exception 'لا يمكن تجاوز الكمية المتبقية المطلوبة (%).', v_remaining;
  end if;

  -- إنشاء طلب مساهمة معلّق دون تعديل رصيد الاحتياج حتى يتم الاعتماد
  insert into public.need_contributions (
    need_id,
    contributor_id,
    amount,
    notes,
    status
  )
  values (
    p_need_id,
    v_uid,
    p_amount,
    btrim(coalesce(p_notes, '')),
    'pending'
  )
  returning id into v_contribution_id;

  select * into v_contributor from public.profiles where id = v_uid;
  select * into v_requester from public.profiles where id = v_need.requester_id;

  select case
    when lower(coalesce(u.email, '')) like '%@phone.takafol.app' then ''
    else coalesce(u.email, '')
  end
  into v_requester_email
  from auth.users u
  where u.id = v_need.requester_id;

  v_metadata := jsonb_build_object(
    'contribution_id', v_contribution_id,
    'need_id', v_need.id,
    'amount', p_amount,
    'notes', btrim(coalesce(p_notes, '')),
    'contribution_status', 'pending',
    'need', jsonb_build_object(
      'id', v_need.id,
      'title', v_need.title,
      'type', v_need.type,
      'description', v_need.description,
      'quantity', v_need.quantity,
      'fulfilled_quantity', v_need.fulfilled_quantity,
      'governorate', v_need.governorate,
      'district', v_need.district,
      'location_details', coalesce(v_need.location_details, ''),
      'urgency', v_need.urgency
    ),
    'requester', jsonb_build_object(
      'id', v_need.requester_id,
      'full_name', coalesce(v_requester.full_name, 'غير محدد'),
      'phone', coalesce(v_requester.phone, ''),
      'email', coalesce(v_requester_email, '')
    ),
    'contributor', jsonb_build_object(
      'id', v_uid,
      'full_name', coalesce(v_contributor.full_name, 'متبرع'),
      'phone', coalesce(v_contributor.phone, '')
    )
  );

  v_msg := format(
    'طلب مساهمة جديد بكمية (%s) للاحتياج "%s". المساهم: %s (%s) — صاحب الحاجة: %s (%s) - %s / %s%s',
    p_amount,
    v_need.title,
    coalesce(nullif(v_contributor.full_name, ''), 'متبرع'),
    coalesce(nullif(v_contributor.phone, ''), 'بدون رقم'),
    coalesce(nullif(v_requester.full_name, ''), 'صاحب الطلب'),
    coalesce(nullif(v_requester.phone, ''), 'بدون رقم'),
    v_need.governorate,
    v_need.district,
    case when coalesce(v_need.location_details, '') <> '' then ' (' || v_need.location_details || ')' else '' end
  );

  -- إرسال إشعار فوري إلى المدير العام وكل من يمتلك صلاحية can_view_contribution_alerts
  for v_recipient in
    select p.id
    from public.profiles p
    where p.account_status = 'active'
      and (
        p.role = 'admin'
        or coalesce((p.permissions ->> 'can_view_contribution_alerts')::boolean, false) = true
      )
  loop
    perform public.create_system_notification(
      v_recipient.id,
      'طلب مساهمة بانتظار الاعتماد',
      v_msg,
      'contribution_approval_request',
      v_contribution_id,
      'need_contribution',
      v_metadata
    );
  end loop;

  return jsonb_build_object(
    'status', 'pending',
    'contribution_id', v_contribution_id,
    'amount', p_amount,
    'need_id', p_need_id
  );
end;
$$;

revoke all on function public.contribute_to_need(uuid, integer, text) from public, anon;
grant execute on function public.contribute_to_need(uuid, integer, text) to authenticated;

-- دالة اعتماد أو رفض طلب المساهمة (للمدير أو من يمتلك صلاحية can_view_contribution_alerts)
create or replace function public.review_need_contribution(
  p_contribution_id uuid,
  p_decision text,
  p_review_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_contrib public.need_contributions%rowtype;
  v_need public.needs%rowtype;
  v_remaining integer;
  v_new_fulfilled integer;
  v_new_status text;
  v_clean_notes text := btrim(coalesce(p_review_notes, ''));
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if not (public.is_admin() or public.has_permission('can_view_contribution_alerts')) then
    raise exception 'غير مصرح لك باعتماد أو رفض المساهمات.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'القرار غير صالح (يجب أن يكون approved أو rejected).';
  end if;

  select * into v_contrib
  from public.need_contributions
  where id = p_contribution_id
  for update;

  if not found then
    raise exception 'طلب المساهمة غير موجود.';
  end if;

  if v_contrib.status <> 'pending' then
    raise exception 'تمت معالجة طلب المساهمة هذا مسبقًا (%).', v_contrib.status;
  end if;

  select * into v_need
  from public.needs
  where id = v_contrib.need_id
  for update;

  if not found then
    raise exception 'الاحتياج المرتبط غير موجود.';
  end if;

  if p_decision = 'approved' then
    v_remaining := greatest(0, v_need.quantity - v_need.fulfilled_quantity);
    if v_remaining <= 0 or v_need.status = 'اكتملت الحاجة' then
      raise exception 'اكتملت هذه الحاجة بالفعل ولا يمكن اعتماد مساهمة إضافية.';
    end if;

    if v_contrib.amount > v_remaining then
      raise exception 'الكمية المتبقية في الاحتياج (%) أقل من كمية المساهمة (%).', v_remaining, v_contrib.amount;
    end if;

    v_new_fulfilled := v_need.fulfilled_quantity + v_contrib.amount;
    if v_new_fulfilled >= v_need.quantity then
      v_new_fulfilled := v_need.quantity;
      v_new_status := 'اكتملت الحاجة';
    else
      v_new_status := 'اكتمل جزئيًا';
    end if;

    perform set_config('takafol.bypass_field_guard', 'on', true);

    update public.needs
    set fulfilled_quantity = v_new_fulfilled,
        status = v_new_status
    where id = v_need.id;

    update public.need_contributions
    set status = 'approved',
        reviewed_by = v_uid,
        reviewed_at = now(),
        review_notes = v_clean_notes
    where id = p_contribution_id;

    -- إشعار المتبرع المساهم بالاعتماد
    perform public.create_system_notification(
      v_contrib.contributor_id,
      'تمت الموافقة على مساهمتك!',
      format('تم اعتماد مساهمتك بكمية (%s) في الاحتياج "%s". جزاك الله خيرًا!', v_contrib.amount, v_need.title),
      'contribution_approved',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );

    -- إشعار صاحب الاحتياج بالمساهمة المعتمدة
    perform public.create_system_notification(
      v_need.requester_id,
      'مساهمة جديدة معتمدة في احتياجك',
      format('تم اعتماد مساهمة بكمية (%s) لطلبك: %s', v_contrib.amount, v_need.title),
      'need_contribution',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );
  else
    update public.need_contributions
    set status = 'rejected',
        reviewed_by = v_uid,
        reviewed_at = now(),
        review_notes = v_clean_notes
    where id = p_contribution_id;

    -- إشعار المتبرع المساهم بالرفض
    perform public.create_system_notification(
      v_contrib.contributor_id,
      'تم رفض طلب المساهمة',
      format(
        'تم رفض طلب مساهمتك بكمية (%s) في الاحتياج "%s".%s',
        v_contrib.amount,
        v_need.title,
        case when v_clean_notes <> '' then ' السبب: ' || v_clean_notes else '' end
      ),
      'contribution_rejected',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );
  end if;

  -- تحديث حالة الطلب داخل metadata للإشعارات المرسلة للمدير والمشرفين
  update public.notifications
  set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
        'contribution_status', p_decision,
        'reviewed_by', v_uid,
        'reviewed_at', now()
      ),
      is_read = true,
      read_at = coalesce(read_at, now())
  where related_id = p_contribution_id
    and related_type = 'need_contribution';

  perform public.write_audit_log(
    v_uid,
    case when p_decision = 'approved' then 'contribution_approved' else 'contribution_rejected' end,
    'need_contributions',
    p_contribution_id,
    jsonb_build_object('need_id', v_need.id, 'amount', v_contrib.amount, 'decision', p_decision)
  );

  return jsonb_build_object(
    'status', p_decision,
    'contribution_id', p_contribution_id,
    'need_id', v_need.id,
    'fulfilled_quantity', coalesce(v_new_fulfilled, v_need.fulfilled_quantity),
    'need_status', coalesce(v_new_status, v_need.status)
  );
end;
$$;

revoke all on function public.review_need_contribution(uuid, text, text) from public, anon;
grant execute on function public.review_need_contribution(uuid, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. نظام الربط الاحترافي بين المتبرعين وأصحاب الاحتياج (donor_need_links)
-- ----------------------------------------------------------------------------
create table if not exists public.donor_need_links (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  donation_id uuid references public.donations(id) on delete set null,
  need_id uuid not null references public.needs(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  shared_fields jsonb not null default '{}'::jsonb,
  formatted_card text not null default '',
  delivery_channel text not null default 'in_app' check (delivery_channel in ('in_app', 'whatsapp', 'copy')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_donor_need_links_created
  on public.donor_need_links (created_at desc);

create index if not exists idx_donor_need_links_donor
  on public.donor_need_links (donor_id, created_at desc);

alter table public.donor_need_links enable row level security;

drop policy if exists "Authorized users and donors can view links" on public.donor_need_links;
create policy "Authorized users and donors can view links"
  on public.donor_need_links
  for select
  to authenticated
  using (
    auth.uid() = donor_id
    or public.is_admin()
    or public.has_permission('can_link_donors_needs')
  );

revoke insert, update, delete on public.donor_need_links from public, anon, authenticated;

-- دالة لجلب بيانات الربط للمدير أو من لديه صلاحية الربط
create or replace function public.admin_get_linking_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_donors jsonb;
  v_donations jsonb;
  v_needs jsonb;
  v_links jsonb;
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بالوصول إلى أداة ربط المتبرعين بالاحتياجات.';
  end if;

  select coalesce(jsonb_agg(row_to_json(d_row) order by d_row.full_name asc), '[]'::jsonb)
  into v_donors
  from (
    select
      p.id,
      coalesce(nullif(p.full_name, ''), 'عضو بدون اسم') as full_name,
      coalesce(p.phone, '') as phone,
      coalesce(p.governorate, '') as governorate,
      coalesce(p.district, '') as district,
      p.role
    from public.profiles p
    where p.account_status = 'active'
  ) d_row;

  select coalesce(jsonb_agg(row_to_json(don_row) order by don_row.created_at desc), '[]'::jsonb)
  into v_donations
  from (
    select
      don.id,
      don.donor_id,
      don.title,
      don.type,
      don.quantity,
      don.reserved_quantity,
      don.governorate,
      don.district,
      don.hidden,
      don.created_at
    from public.donations don
    where don.hidden = false
  ) don_row;

  select coalesce(jsonb_agg(row_to_json(n_row) order by n_row.created_at desc), '[]'::jsonb)
  into v_needs
  from (
    select
      n.id,
      n.requester_id,
      coalesce(nullif(req.full_name, ''), 'صاحب احتياج') as requester_name,
      coalesce(req.phone, '') as requester_phone,
      case
        when lower(coalesce(u.email, '')) like '%@phone.takafol.app' then ''
        else coalesce(u.email, '')
      end as requester_email,
      n.title,
      n.type,
      n.description,
      n.quantity,
      n.fulfilled_quantity,
      n.governorate,
      n.district,
      coalesce(n.location_details, '') as location_details,
      n.urgency,
      n.status,
      n.created_at
    from public.needs n
    join public.profiles req on req.id = n.requester_id
    left join auth.users u on u.id = n.requester_id
    where n.hidden = false
  ) n_row;

  select coalesce(jsonb_agg(row_to_json(l_row) order by l_row.created_at desc), '[]'::jsonb)
  into v_links
  from (
    select
      l.id,
      l.donor_id,
      coalesce(dp.full_name, 'متبرع') as donor_name,
      coalesce(dp.phone, '') as donor_phone,
      l.donation_id,
      l.need_id,
      coalesce(n.title, '') as need_title,
      coalesce(rp.full_name, '') as requester_name,
      l.delivery_channel,
      l.shared_fields,
      l.formatted_card,
      l.notes,
      l.created_at
    from public.donor_need_links l
    left join public.profiles dp on dp.id = l.donor_id
    left join public.needs n on n.id = l.need_id
    left join public.profiles rp on rp.id = n.requester_id
    order by l.created_at desc
    limit 50
  ) l_row;

  return jsonb_build_object(
    'donors', v_donors,
    'donations', v_donations,
    'needs', v_needs,
    'links', v_links
  );
end;
$$;

revoke all on function public.admin_get_linking_data() from public, anon;
grant execute on function public.admin_get_linking_data() to authenticated;

-- دالة إنشاء ربط بين متبرع وصاحب احتياج وإرسال البطاقة المنسقة
create or replace function public.admin_create_donor_need_link(
  p_donor_id uuid,
  p_need_id uuid,
  p_donation_id uuid default null,
  p_shared_fields jsonb default '{}'::jsonb,
  p_formatted_card text default '',
  p_delivery_channel text default 'in_app',
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_link_id uuid;
  v_need public.needs%rowtype;
  v_donor public.profiles%rowtype;
  v_card text := btrim(coalesce(p_formatted_card, ''));
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بتنفيذ عمليات الربط.';
  end if;

  if p_delivery_channel not in ('in_app', 'whatsapp', 'copy') then
    raise exception 'قناة الإرسال غير صالحة.';
  end if;

  select * into v_donor from public.profiles where id = p_donor_id;
  if not found then
    raise exception 'المتبرع المحدد غير موجود.';
  end if;

  select * into v_need from public.needs where id = p_need_id;
  if not found then
    raise exception 'الاحتياج المحدد غير موجود.';
  end if;

  insert into public.donor_need_links (
    donor_id,
    donation_id,
    need_id,
    created_by,
    shared_fields,
    formatted_card,
    delivery_channel,
    notes
  )
  values (
    p_donor_id,
    p_donation_id,
    p_need_id,
    v_uid,
    coalesce(p_shared_fields, '{}'::jsonb),
    v_card,
    p_delivery_channel,
    btrim(coalesce(p_notes, ''))
  )
  returning id into v_link_id;

  if p_delivery_channel = 'in_app' then
    perform public.create_system_notification(
      p_donor_id,
      'ربط وتنسيق مع صاحب احتياج',
      case when v_card <> '' then v_card else format('تم ربطك بالاحتياج: %s (%s - %s)', v_need.title, v_need.governorate, v_need.district) end,
      'donor_need_link',
      v_link_id,
      'donor_need_link',
      jsonb_build_object(
        'link_id', v_link_id,
        'need_id', p_need_id,
        'donation_id', p_donation_id,
        'shared_fields', coalesce(p_shared_fields, '{}'::jsonb)
      )
    );
  end if;

  perform public.write_audit_log(
    v_uid,
    'donor_need_linked',
    'donor_need_links',
    v_link_id,
    jsonb_build_object(
      'donor_id', p_donor_id,
      'need_id', p_need_id,
      'donation_id', p_donation_id,
      'channel', p_delivery_channel
    )
  );

  return jsonb_build_object(
    'id', v_link_id,
    'donor_id', p_donor_id,
    'need_id', p_need_id,
    'delivery_channel', p_delivery_channel
  );
end;
$$;

revoke all on function public.admin_create_donor_need_link(uuid, uuid, uuid, jsonb, text, text, text) from public, anon;
grant execute on function public.admin_create_donor_need_link(uuid, uuid, uuid, jsonb, text, text, text) to authenticated;
