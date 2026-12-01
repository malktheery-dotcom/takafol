-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثالثة والعشرون:
-- 1. غرفة عمليات الربط والوساطة (mediation_tickets) ودورة حياة التذكرة الكاملة
-- 2. محرك المطابقة الذكية التلقائية (get_smart_matches)
-- 3. التلبية الجزئية والاعتماد الذري للتقدم (pledge_to_need + atomic fulfillment)
-- 4. فائض الطعام العاجل ومؤقت الصلاحية وإشعارات الأولوية (is_urgent + expires_at)
-- ============================================================================
-- ملاحظة: هذا الملف مستقل تمامًا وقابل لإعادة التشغيل بأمان (Idempotent).
-- لا يعدّل أو يحذف أي ملف phase*.sql سابق.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تطوير جدول التبرعات (donations) لدعم الفائض العاجل ومؤقت الصلاحية
-- ----------------------------------------------------------------------------
alter table public.donations
  add column if not exists is_urgent boolean not null default false,
  add column if not exists expires_at timestamptz;

create index if not exists idx_donations_urgent_expires
  on public.donations (is_urgent desc, expires_at asc)
  where hidden = false;

grant select (is_urgent, expires_at) on public.donations to anon, authenticated;

-- تحديث View التبرعات العام مع الحفاظ على ترتيب الأعمدة السابق وإضافة الحقول الجديدة في النهاية
create or replace view public.public_donations
with (security_invoker = true) as
select
  id,
  donor_id,
  title,
  type,
  description,
  quantity,
  reserved_quantity,
  governorate,
  district,
  delivery_method,
  expiry_date,
  image_url,
  hidden,
  delivery_confirmed,
  created_at,
  updated_at,
  is_urgent,
  expires_at
from public.donations
where hidden = false
   or donor_id = auth.uid()
   or public.is_admin();

grant select on public.public_donations to anon, authenticated;

-- إشعار فوري للمديرين والمتطوعين (سواعد الخير) في نفس المحافظة/المديرية عند إضافة فائض عاجل
create or replace function public.notify_urgent_surplus()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_recipient record;
  v_msg text;
begin
  if coalesce(new.is_urgent, false) = false or coalesce(new.hidden, false) = true then
    return new;
  end if;

  v_msg := format(
    'فائض عاجل جديد: "%s" (%s) في %s - %s. الكمية: %s. يرجى المبادرة بالتنسيق قبل انتهاء الصلاحية!',
    coalesce(new.title, 'فائض طعام'),
    coalesce(new.type, 'طعام'),
    coalesce(new.governorate, ''),
    coalesce(new.district, ''),
    coalesce(new.quantity, 1)
  );

  for v_recipient in
    select distinct p.id
    from public.profiles p
    where p.account_status = 'active'
      and p.id <> new.donor_id
      and (
        p.role = 'admin'
        or (
          p.role = 'volunteer'
          and (
            coalesce(p.governorate, '') = ''
            or p.governorate = new.governorate
          )
        )
        or exists (
          select 1
          from public.volunteers v
          where v.user_id = p.id
            and (
              v.region ilike '%' || coalesce(new.governorate, '') || '%'
              or v.region ilike '%' || coalesce(new.district, '') || '%'
            )
        )
      )
  loop
    perform public.create_system_notification(
      v_recipient.id,
      '🚨 فائض عاجل يحتاج تنسيقًا فوريًا',
      v_msg,
      'urgent_surplus',
      new.id,
      'donation',
      jsonb_build_object(
        'donation_id', new.id,
        'governorate', new.governorate,
        'district', new.district,
        'expires_at', new.expires_at
      )
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_notify_urgent_surplus on public.donations;
create trigger trg_notify_urgent_surplus
  after insert on public.donations
  for each row
  execute function public.notify_urgent_surplus();

-- ----------------------------------------------------------------------------
-- 2. ضمان وجود أعمدة التلبية الجزئية المتوافقة في جدول الاحتياجات (needs)
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'needs' and column_name = 'quantity_required'
  ) then
    alter table public.needs
      add column quantity_required integer generated always as (quantity) stored;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'needs' and column_name = 'quantity_fulfilled'
  ) then
    alter table public.needs
      add column quantity_fulfilled integer generated always as (fulfilled_quantity) stored;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 3. جدول تذاكر التنسيق والوساطة (public.mediation_tickets)
-- ----------------------------------------------------------------------------
create sequence if not exists public.mediation_ticket_seq start with 1001 increment by 1;

create table if not exists public.mediation_tickets (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default ('TKF-' || nextval('public.mediation_ticket_seq')::text),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  beneficiary_id uuid not null references public.profiles(id) on delete cascade,
  need_id uuid not null references public.needs(id) on delete cascade,
  donation_id uuid references public.donations(id) on delete set null,
  pledged_quantity integer not null check (pledged_quantity >= 1),
  delivery_mode text not null default 'admin_volunteer'
    check (delivery_mode in ('admin_volunteer', 'neutral_point', 'direct_consented')),
  neutral_point_details text not null default '',
  status text not null default 'new'
    check (status in ('new', 'coordinating', 'in_transit', 'delivered', 'cancelled')),
  donor_notes text not null default '',
  admin_notes text not null default '',
  assigned_by uuid references public.profiles(id) on delete set null,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_mediation_distinct_parties check (donor_id <> beneficiary_id)
);

create index if not exists idx_mediation_tickets_status_created
  on public.mediation_tickets (status, created_at desc);

create index if not exists idx_mediation_tickets_need
  on public.mediation_tickets (need_id, status);

create index if not exists idx_mediation_tickets_donor
  on public.mediation_tickets (donor_id, created_at desc);

create index if not exists idx_mediation_tickets_beneficiary
  on public.mediation_tickets (beneficiary_id, created_at desc);

drop trigger if exists trg_mediation_tickets_updated_at on public.mediation_tickets;
create trigger trg_mediation_tickets_updated_at
  before update on public.mediation_tickets
  for each row execute function public.set_updated_at();

alter table public.mediation_tickets enable row level security;

drop policy if exists "Authorized parties can view mediation tickets" on public.mediation_tickets;
create policy "Authorized parties can view mediation tickets"
  on public.mediation_tickets
  for select
  to authenticated
  using (
    auth.uid() = donor_id
    or auth.uid() = beneficiary_id
    or public.is_admin()
    or public.has_permission('can_link_donors_needs')
  );

revoke insert, update, delete on public.mediation_tickets from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. دالة تعهد المتبرع بتلبية احتياج (تلقائياً تنشئ تذكرة وساطة جديدة)
-- ----------------------------------------------------------------------------
create or replace function public.pledge_to_need(
  p_need_id uuid,
  p_quantity integer,
  p_delivery_mode text default 'admin_volunteer',
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
  v_donor public.profiles%rowtype;
  v_remaining integer;
  v_ticket public.mediation_tickets%rowtype;
  v_recipient record;
  v_clean_mode text := coalesce(nullif(btrim(p_delivery_mode), ''), 'admin_volunteer');
  v_clean_notes text := btrim(coalesce(p_notes, ''));
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا لتلبية الاحتياج.';
  end if;

  if p_quantity is null or p_quantity < 1 then
    raise exception 'يرجى إدخال كمية صحيحة (1 على الأقل).';
  end if;

  if v_clean_mode not in ('admin_volunteer', 'neutral_point', 'direct_consented') then
    raise exception 'طريقة التسليم المختارة غير صالحة.';
  end if;

  select * into v_need
  from public.needs
  where id = p_need_id
  for update;

  if not found or v_need.hidden then
    raise exception 'طلب الاحتياج غير موجود أو غير متاح.';
  end if;

  if v_need.requester_id = v_uid then
    raise exception 'لا يمكنك تلبية طلب الاحتياج الخاص بك.';
  end if;

  v_remaining := greatest(0, v_need.quantity - v_need.fulfilled_quantity);
  if v_remaining <= 0 or v_need.status = 'اكتملت الحاجة' then
    raise exception 'اكتملت هذه الحاجة بحمد الله بالفعل.';
  end if;

  if p_quantity > v_remaining then
    raise exception 'الكمية المختارة (%) تتجاوز المتبقي المطلوب (%).', p_quantity, v_remaining;
  end if;

  select * into v_donor from public.profiles where id = v_uid;

  insert into public.mediation_tickets (
    donor_id,
    beneficiary_id,
    need_id,
    pledged_quantity,
    delivery_mode,
    status,
    donor_notes
  )
  values (
    v_uid,
    v_need.requester_id,
    p_need_id,
    p_quantity,
    v_clean_mode,
    'new',
    v_clean_notes
  )
  returning * into v_ticket;

  -- إشعار فوري للمديرين والمشرفين المصرح لهم (دون كشف بيانات المستفيد للمتبرع)
  for v_recipient in
    select p.id
    from public.profiles p
    where p.account_status = 'active'
      and (
        p.role = 'admin'
        or coalesce((p.permissions ->> 'can_link_donors_needs')::boolean, false) = true
        or coalesce((p.permissions ->> 'can_view_contribution_alerts')::boolean, false) = true
      )
  loop
    perform public.create_system_notification(
      v_recipient.id,
      format('تذكرة وساطة جديدة (%s)', v_ticket.reference_code),
      format(
        'تعهد المتبرع "%s" بتغطية كمية (%s) للاحتياج "%s" في %s - %s.',
        coalesce(nullif(v_donor.full_name, ''), 'متبرع'),
        p_quantity,
        v_need.title,
        v_need.governorate,
        v_need.district
      ),
      'mediation_ticket_new',
      v_ticket.id,
      'mediation_ticket',
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'reference_code', v_ticket.reference_code,
        'need_id', v_need.id,
        'pledged_quantity', p_quantity
      )
    );
  end loop;

  perform public.write_audit_log(
    v_uid,
    'mediation_ticket_created',
    'mediation_tickets',
    v_ticket.id,
    jsonb_build_object(
      'reference_code', v_ticket.reference_code,
      'need_id', v_need.id,
      'amount', p_quantity,
      'delivery_mode', v_clean_mode
    )
  );

  return jsonb_build_object(
    'ticket_id', v_ticket.id,
    'reference_code', v_ticket.reference_code,
    'status', v_ticket.status,
    'pledged_quantity', v_ticket.pledged_quantity
  );
end;
$$;

revoke all on function public.pledge_to_need(uuid, integer, text, text) from public, anon;
grant execute on function public.pledge_to_need(uuid, integer, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. محرك المطابقة الذكية التلقائية (get_smart_matches)
-- ----------------------------------------------------------------------------
create or replace function public.get_smart_matches()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_matches jsonb;
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بالوصول إلى المطابقات الذكية.';
  end if;

  select coalesce(jsonb_agg(row_to_json(m_row) order by m_row.match_score desc, m_row.need_created_at desc), '[]'::jsonb)
  into v_matches
  from (
    select
      d.id as donation_id,
      d.donor_id,
      coalesce(nullif(dp.full_name, ''), 'متبرع') as donor_name,
      coalesce(dp.phone, '') as donor_phone,
      d.title as donation_title,
      d.type as donation_type,
      greatest(0, d.quantity - coalesce(d.reserved_quantity, 0)) as donation_available_qty,
      d.governorate as donation_governorate,
      d.district as donation_district,
      d.is_urgent as donation_is_urgent,
      n.id as need_id,
      n.requester_id as beneficiary_id,
      coalesce(nullif(bp.full_name, ''), 'صاحب احتياج') as beneficiary_name,
      coalesce(bp.phone, '') as beneficiary_phone,
      n.title as need_title,
      n.type as need_type,
      greatest(0, n.quantity - n.fulfilled_quantity) as need_remaining_qty,
      n.governorate as need_governorate,
      n.district as need_district,
      n.urgency as need_urgency,
      n.created_at as need_created_at,
      case
        when d.governorate = n.governorate and d.district = n.district then 'excellent'
        else 'good'
      end as match_tier,
      case
        when d.governorate = n.governorate and d.district = n.district then 100
        else 75
      end as match_score
    from public.donations d
    join public.profiles dp on dp.id = d.donor_id
    join public.needs n on n.type = d.type and n.governorate = d.governorate
    join public.profiles bp on bp.id = n.requester_id
    where d.hidden = false
      and d.donor_id <> n.requester_id
      and greatest(0, d.quantity - coalesce(d.reserved_quantity, 0)) > 0
      and (d.expiry_date is null or d.expiry_date >= current_date)
      and (d.expires_at is null or d.expires_at > now())
      and n.hidden = false
      and n.status <> 'اكتملت الحاجة'
      and greatest(0, n.quantity - n.fulfilled_quantity) > 0
      and not exists (
        select 1
        from public.mediation_tickets mt
        where mt.need_id = n.id
          and mt.donor_id = d.donor_id
          and mt.status in ('new', 'coordinating', 'in_transit')
      )
    limit 40
  ) m_row;

  return v_matches;
end;
$$;

revoke all on function public.get_smart_matches() from public, anon;
grant execute on function public.get_smart_matches() to authenticated;

-- ----------------------------------------------------------------------------
-- 6. جلب تذاكر الوساطة الكاملة لغرفة العمليات الإدارية (Admin / Staff Only)
-- ----------------------------------------------------------------------------
create or replace function public.admin_get_mediation_tickets()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_tickets jsonb;
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بالوصول إلى تذاكر الوساطة.';
  end if;

  select coalesce(jsonb_agg(row_to_json(t_row) order by t_row.created_at desc), '[]'::jsonb)
  into v_tickets
  from (
    select
      mt.id,
      mt.reference_code,
      mt.donor_id,
      mt.beneficiary_id,
      mt.need_id,
      mt.donation_id,
      mt.pledged_quantity,
      mt.delivery_mode,
      mt.neutral_point_details,
      mt.status,
      mt.donor_notes,
      mt.admin_notes,
      mt.assigned_by,
      mt.delivered_at,
      mt.created_at,
      mt.updated_at,
      coalesce(nullif(dp.full_name, ''), 'متبرع') as donor_name,
      coalesce(dp.phone, '') as donor_phone,
      coalesce(dp.governorate, '') as donor_governorate,
      coalesce(dp.district, '') as donor_district,
      coalesce(nullif(bp.full_name, ''), 'صاحب احتياج') as beneficiary_name,
      coalesce(bp.phone, '') as beneficiary_phone,
      coalesce(bp.governorate, '') as beneficiary_governorate,
      coalesce(bp.district, '') as beneficiary_district,
      coalesce(n.title, n.type, 'احتياج') as need_title,
      coalesce(n.type, '') as need_type,
      coalesce(n.description, '') as need_description,
      coalesce(n.quantity, 1) as need_quantity,
      coalesce(n.fulfilled_quantity, 0) as need_fulfilled_quantity,
      coalesce(n.governorate, '') as need_governorate,
      coalesce(n.district, '') as need_district,
      coalesce(n.location_details, '') as need_location_details,
      coalesce(n.urgency, 'متوسط') as need_urgency,
      coalesce(n.status, '') as need_status,
      coalesce(don.title, '') as donation_title
    from public.mediation_tickets mt
    left join public.profiles dp on dp.id = mt.donor_id
    left join public.profiles bp on bp.id = mt.beneficiary_id
    left join public.needs n on n.id = mt.need_id
    left join public.donations don on don.id = mt.donation_id
    order by mt.created_at desc
    limit 100
  ) t_row;

  return v_tickets;
end;
$$;

revoke all on function public.admin_get_mediation_tickets() from public, anon;
grant execute on function public.admin_get_mediation_tickets() to authenticated;

-- ----------------------------------------------------------------------------
-- 7. إنشاء تذكرة وساطة من لوحة الإدارة (يدويًا أو من المطابقة الذكية)
-- ----------------------------------------------------------------------------
create or replace function public.admin_create_mediation_ticket(
  p_donor_id uuid,
  p_need_id uuid,
  p_donation_id uuid default null,
  p_pledged_quantity integer default 1,
  p_delivery_mode text default 'admin_volunteer',
  p_neutral_point_details text default '',
  p_admin_notes text default '',
  p_shared_fields jsonb default '{}'::jsonb,
  p_formatted_card text default '',
  p_notify_donor boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
  v_donor public.profiles%rowtype;
  v_remaining integer;
  v_qty integer;
  v_ticket public.mediation_tickets%rowtype;
  v_clean_mode text := coalesce(nullif(btrim(p_delivery_mode), ''), 'admin_volunteer');
  v_clean_card text := btrim(coalesce(p_formatted_card, ''));
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بإنشاء تذاكر الوساطة.';
  end if;

  if v_clean_mode not in ('admin_volunteer', 'neutral_point', 'direct_consented') then
    raise exception 'طريقة التسليم غير صالحة.';
  end if;

  select * into v_donor from public.profiles where id = p_donor_id;
  if not found then
    raise exception 'المتبرع المحدد غير موجود.';
  end if;

  select * into v_need from public.needs where id = p_need_id for update;
  if not found then
    raise exception 'طلب الاحتياج المحدد غير موجود.';
  end if;

  if p_donor_id = v_need.requester_id then
    raise exception 'لا يمكن إنشاء تذكرة ربط بين المستخدم ونفسه.';
  end if;

  v_remaining := greatest(1, v_need.quantity - v_need.fulfilled_quantity);
  v_qty := greatest(1, least(coalesce(p_pledged_quantity, 1), v_remaining));

  insert into public.mediation_tickets (
    donor_id,
    beneficiary_id,
    need_id,
    donation_id,
    pledged_quantity,
    delivery_mode,
    neutral_point_details,
    status,
    admin_notes,
    assigned_by
  )
  values (
    p_donor_id,
    v_need.requester_id,
    p_need_id,
    p_donation_id,
    v_qty,
    v_clean_mode,
    btrim(coalesce(p_neutral_point_details, '')),
    'new',
    btrim(coalesce(p_admin_notes, '')),
    v_uid
  )
  returning * into v_ticket;

  if p_notify_donor then
    perform public.create_system_notification(
      p_donor_id,
      format('بطاقة تنسيق وربط (%s)', v_ticket.reference_code),
      case
        when v_clean_card <> '' then v_clean_card
        else format('تم إنشاء تذكرة تنسيق رقم %s للاحتياج: %s (الكمية: %s).', v_ticket.reference_code, v_need.title, v_qty)
      end,
      'donor_need_link',
      v_ticket.id,
      'mediation_ticket',
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'reference_code', v_ticket.reference_code,
        'need_id', p_need_id,
        'donation_id', p_donation_id,
        'shared_fields', coalesce(p_shared_fields, '{}'::jsonb)
      )
    );
  end if;

  perform public.write_audit_log(
    v_uid,
    'mediation_ticket_created',
    'mediation_tickets',
    v_ticket.id,
    jsonb_build_object(
      'reference_code', v_ticket.reference_code,
      'donor_id', p_donor_id,
      'need_id', p_need_id,
      'donation_id', p_donation_id,
      'amount', v_qty,
      'delivery_mode', v_clean_mode
    )
  );

  return jsonb_build_object(
    'id', v_ticket.id,
    'reference_code', v_ticket.reference_code,
    'status', v_ticket.status,
    'pledged_quantity', v_ticket.pledged_quantity
  );
end;
$$;

revoke all on function public.admin_create_mediation_ticket(uuid, uuid, uuid, integer, text, text, text, jsonb, text, boolean) from public, anon;
grant execute on function public.admin_create_mediation_ticket(uuid, uuid, uuid, integer, text, text, text, jsonb, text, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 8. تحديث حالة التذكرة والاعتماد الذري للتقدم والإشعارات التلقائية
-- ----------------------------------------------------------------------------
create or replace function public.admin_update_mediation_ticket(
  p_ticket_id uuid,
  p_status text default null,
  p_delivery_mode text default null,
  p_neutral_point_details text default null,
  p_admin_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_ticket public.mediation_tickets%rowtype;
  v_need public.needs%rowtype;
  v_next_status text;
  v_next_mode text;
  v_new_fulfilled integer;
  v_new_need_status text;
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بتحديث تذاكر الوساطة.';
  end if;

  select * into v_ticket
  from public.mediation_tickets
  where id = p_ticket_id
  for update;

  if not found then
    raise exception 'تذكرة الوساطة غير موجودة.';
  end if;

  v_next_status := coalesce(nullif(btrim(p_status), ''), v_ticket.status);
  v_next_mode := coalesce(nullif(btrim(p_delivery_mode), ''), v_ticket.delivery_mode);

  if v_next_status not in ('new', 'coordinating', 'in_transit', 'delivered', 'cancelled') then
    raise exception 'حالة التذكرة غير صالحة.';
  end if;

  if v_next_mode not in ('admin_volunteer', 'neutral_point', 'direct_consented') then
    raise exception 'طريقة التسليم غير صالحة.';
  end if;

  if v_ticket.status = 'delivered' and v_next_status <> 'delivered' then
    raise exception 'تم تسليم هذه التذكرة واعتمادها مسبقًا ولا يمكن التراجع عن حالتها.';
  end if;

  -- عند التحول إلى "تم التسليم بنجاح" لأول مرة: تحديث ذري للتقدم وإرسال الإشعارات
  if v_next_status = 'delivered' and v_ticket.status <> 'delivered' then
    select * into v_need
    from public.needs
    where id = v_ticket.need_id
    for update;

    if found then
      v_new_fulfilled := least(v_need.quantity, v_need.fulfilled_quantity + v_ticket.pledged_quantity);
      if v_new_fulfilled >= v_need.quantity then
        v_new_need_status := 'اكتملت الحاجة';
      else
        v_new_need_status := 'اكتمل جزئيًا';
      end if;

      perform set_config('takafol.bypass_field_guard', 'on', true);
      update public.needs
      set fulfilled_quantity = v_new_fulfilled,
          status = v_new_need_status
      where id = v_need.id;
    end if;

    update public.mediation_tickets
    set status = v_next_status,
        delivery_mode = v_next_mode,
        neutral_point_details = coalesce(p_neutral_point_details, neutral_point_details),
        admin_notes = coalesce(p_admin_notes, admin_notes),
        assigned_by = coalesce(assigned_by, v_uid),
        delivered_at = now()
    where id = p_ticket_id
    returning * into v_ticket;

    -- إشعار شكر للمتبرع (دون كشف أي بيانات سرية للمستفيد)
    perform public.create_system_notification(
      v_ticket.donor_id,
      format('تم تسليم مساهمتك بنجاح (%s)', v_ticket.reference_code),
      format(
        'جزاك الله خيرًا! تم إتمام تسليم مساهمتك (%s) للاحتياج "%s" بنجاح. نسأل الله أن يبارك لك في عطائك.',
        v_ticket.pledged_quantity,
        coalesce(v_need.title, 'طلب احتياج')
      ),
      'mediation_delivered_donor',
      v_ticket.id,
      'mediation_ticket',
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'reference_code', v_ticket.reference_code,
        'need_id', v_ticket.need_id,
        'pledged_quantity', v_ticket.pledged_quantity
      )
    );

    -- إشعار تأكيد إتمام للمستفيد
    perform public.create_system_notification(
      v_ticket.beneficiary_id,
      format('تم تسليم المساعدة بنجاح (%s)', v_ticket.reference_code),
      format(
        'تم تسليم دفعة مساعدة بكمية (%s) لطلبك "%s". نتمنى لكم دوام الخير والعافية.',
        v_ticket.pledged_quantity,
        coalesce(v_need.title, 'طلب احتياج')
      ),
      'mediation_delivered_beneficiary',
      v_ticket.id,
      'mediation_ticket',
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'reference_code', v_ticket.reference_code,
        'need_id', v_ticket.need_id,
        'pledged_quantity', v_ticket.pledged_quantity
      )
    );
  else
    update public.mediation_tickets
    set status = v_next_status,
        delivery_mode = v_next_mode,
        neutral_point_details = coalesce(p_neutral_point_details, neutral_point_details),
        admin_notes = coalesce(p_admin_notes, admin_notes),
        assigned_by = coalesce(assigned_by, v_uid)
    where id = p_ticket_id
    returning * into v_ticket;
  end if;

  perform public.write_audit_log(
    v_uid,
    'mediation_ticket_updated',
    'mediation_tickets',
    v_ticket.id,
    jsonb_build_object(
      'reference_code', v_ticket.reference_code,
      'new_status', v_ticket.status,
      'delivery_mode', v_ticket.delivery_mode
    )
  );

  return jsonb_build_object(
    'id', v_ticket.id,
    'reference_code', v_ticket.reference_code,
    'status', v_ticket.status,
    'delivery_mode', v_ticket.delivery_mode,
    'fulfilled_quantity', v_new_fulfilled,
    'need_status', v_new_need_status
  );
end;
$$;

revoke all on function public.admin_update_mediation_ticket(uuid, text, text, text, text) from public, anon;
grant execute on function public.admin_update_mediation_ticket(uuid, text, text, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 9. إرسال بطاقة بيانات مضبوطة الخصوصية للمتبرع من داخل التذكرة
-- ----------------------------------------------------------------------------
create or replace function public.admin_send_ticket_data_card(
  p_ticket_id uuid,
  p_shared_fields jsonb default '{}'::jsonb,
  p_formatted_card text default '',
  p_channel text default 'in_app'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_ticket public.mediation_tickets%rowtype;
  v_clean_card text := btrim(coalesce(p_formatted_card, ''));
begin
  if not (public.is_admin() or public.has_permission('can_link_donors_needs')) then
    raise exception 'غير مصرح لك بإرسال بطاقات التنسيق.';
  end if;

  if p_channel not in ('in_app', 'whatsapp', 'copy') then
    raise exception 'قناة الإرسال غير صالحة.';
  end if;

  select * into v_ticket from public.mediation_tickets where id = p_ticket_id;
  if not found then
    raise exception 'تذكرة الوساطة غير موجودة.';
  end if;

  if p_channel = 'in_app' then
    perform public.create_system_notification(
      v_ticket.donor_id,
      format('بطاقة بيانات التنسيق (%s)', v_ticket.reference_code),
      v_clean_card,
      'donor_need_link',
      v_ticket.id,
      'mediation_ticket',
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'reference_code', v_ticket.reference_code,
        'shared_fields', coalesce(p_shared_fields, '{}'::jsonb)
      )
    );
  end if;

  perform public.write_audit_log(
    v_uid,
    'donor_need_linked',
    'mediation_tickets',
    v_ticket.id,
    jsonb_build_object(
      'reference_code', v_ticket.reference_code,
      'channel', p_channel
    )
  );

  return jsonb_build_object('ok', true, 'ticket_id', v_ticket.id, 'channel', p_channel);
end;
$$;

revoke all on function public.admin_send_ticket_data_card(uuid, jsonb, text, text) from public, anon;
grant execute on function public.admin_send_ticket_data_card(uuid, jsonb, text, text) to authenticated;
