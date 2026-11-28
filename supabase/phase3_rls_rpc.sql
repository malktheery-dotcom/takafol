-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثالثة والرابعة:
-- سياسات الأمان (RLS) + دوال الحجز والمطابقة والمساهمة الجزئية الآمنة (RPC)
-- ============================================================================

-- 1. تفعيل RLS على جميع الجداول
alter table public.donations enable row level security;
alter table public.needs enable row level security;
alter table public.donation_claims enable row level security;
alter table public.volunteers enable row level security;
alter table public.notifications enable row level security;

-- ----------------------------------------------------------------------------
-- 2. سياسات جدول التبرعات (donations)
-- ----------------------------------------------------------------------------
drop policy if exists "Public can view visible donations" on public.donations;
drop policy if exists "Authenticated users can insert own donations" on public.donations;
drop policy if exists "Donors and admins can update donations" on public.donations;
drop policy if exists "Donors and admins can delete donations" on public.donations;

create policy "Public can view visible donations"
  on public.donations
  for select
  to anon, authenticated
  using (
    hidden = false
    or auth.uid() = donor_id
    or public.is_admin()
  );

create policy "Authenticated users can insert own donations"
  on public.donations
  for insert
  to authenticated
  with check (
    auth.uid() = donor_id
    and reserved_quantity = 0
    and delivery_confirmed = false
  );

create policy "Donors and admins can update donations"
  on public.donations
  for update
  to authenticated
  using (auth.uid() = donor_id or public.is_admin())
  with check (auth.uid() = donor_id or public.is_admin());

create policy "Donors and admins can delete donations"
  on public.donations
  for delete
  to authenticated
  using (auth.uid() = donor_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. سياسات جدول الاحتياجات (needs) + View عام يحمي خصوصية المحتاج
-- ----------------------------------------------------------------------------
drop policy if exists "Anyone can view visible needs" on public.needs;
drop policy if exists "Requesters and admins can view needs" on public.needs;
drop policy if exists "Authenticated users can insert own needs" on public.needs;
drop policy if exists "Requesters and admins can update needs" on public.needs;
drop policy if exists "Requesters and admins can delete needs" on public.needs;

-- تقييد القراءة المباشرة من جدول needs على صاحب الطلب أو المدير فقط لحماية requester_id
create policy "Requesters and admins can view needs"
  on public.needs
  for select
  to authenticated
  using (
    auth.uid() = requester_id
    or public.is_admin()
  );

create policy "Authenticated users can insert own needs"
  on public.needs
  for insert
  to authenticated
  with check (
    auth.uid() = requester_id
    and fulfilled_quantity = 0
    and status = 'قيد المراجعة'
  );

create policy "Requesters and admins can update needs"
  on public.needs
  for update
  to authenticated
  using (auth.uid() = requester_id or public.is_admin())
  with check (auth.uid() = requester_id or public.is_admin());

create policy "Requesters and admins can delete needs"
  on public.needs
  for delete
  to authenticated
  using (auth.uid() = requester_id or public.is_admin());

-- View عام للاحتياجات يخفي requester_id عن بقية المستخدمين مع إرجاع is_mine للمالك فقط
-- يعمل بصلاحيات مالك الـ View مع تطبيق شروط الرؤية صراحةً لمنع تسريب requester_id عبر جدول needs
create or replace view public.public_needs as
select
  id,
  title,
  type,
  description,
  quantity,
  fulfilled_quantity,
  governorate,
  district,
  urgency,
  status,
  allow_partial,
  image_url,
  hidden,
  created_at,
  updated_at,
  (auth.uid() is not null and requester_id = auth.uid()) as is_mine
from public.needs
where hidden = false
   or requester_id = auth.uid()
   or public.is_admin();

grant select on public.public_needs to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. سياسات جدول الحجوزات (donation_claims)
-- ----------------------------------------------------------------------------
drop policy if exists "Claimers donors and admins can view claims" on public.donation_claims;
drop policy if exists "Authenticated users can insert own claims" on public.donation_claims;
drop policy if exists "Claimers and admins can update claims" on public.donation_claims;
drop policy if exists "Admins can update claims" on public.donation_claims;

create policy "Claimers donors and admins can view claims"
  on public.donation_claims
  for select
  to authenticated
  using (
    auth.uid() = claimer_id
    or exists (
      select 1 from public.donations d
      where d.id = donation_id and d.donor_id = auth.uid()
    )
    or public.is_admin()
  );

-- منع الإدراج والتعديل المباشر على الحجوزات من جهة العميل (تُدار عبر دوال RPC الذرية فقط، أو الإدارة)
create policy "Admins can update claims"
  on public.donation_claims
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4.ب. Triggers لحماية الحقول المحسوبة والحساسة من التلاعب المباشر عبر REST API
-- ----------------------------------------------------------------------------
create or replace function public.protect_donation_system_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
  );

  if new.reserved_quantity is distinct from old.reserved_quantity
     or new.delivery_confirmed is distinct from old.delivery_confirmed then
    if (current_setting('takafol.bypass_field_guard', true) = 'on'
        and current_user in ('postgres', 'supabase_admin'))
       or is_db_admin
       or public.is_admin() then
      return new;
    end if;
    raise exception 'غير مصرح بتعديل حقول الحجز والتسليم مباشرة؛ يجب استخدام دوال النظام.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_donation_system_fields on public.donations;
create trigger trg_protect_donation_system_fields
  before update on public.donations
  for each row
  execute function public.protect_donation_system_fields();

create or replace function public.protect_need_system_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
  );

  if new.fulfilled_quantity is distinct from old.fulfilled_quantity
     or new.status is distinct from old.status then
    if (current_setting('takafol.bypass_field_guard', true) = 'on'
        and current_user in ('postgres', 'supabase_admin'))
       or is_db_admin
       or public.is_admin() then
      return new;
    end if;
    raise exception 'غير مصرح بتعديل حالة الاحتياج أو الكمية المكتملة مباشرة.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_need_system_fields on public.needs;
create trigger trg_protect_need_system_fields
  before update on public.needs
  for each row
  execute function public.protect_need_system_fields();

-- ----------------------------------------------------------------------------
-- 5. سياسات جدول المتطوعين (volunteers) والإشعارات (notifications)
-- ----------------------------------------------------------------------------
drop policy if exists "Anyone can view volunteers" on public.volunteers;
drop policy if exists "Users can insert own volunteer record" on public.volunteers;
drop policy if exists "Users and admins can delete volunteer record" on public.volunteers;

create policy "Anyone can view volunteers"
  on public.volunteers
  for select
  to anon, authenticated
  using (true);

create policy "Users can insert own volunteer record"
  on public.volunteers
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users and admins can delete volunteer record"
  on public.volunteers
  for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can view own notifications" on public.notifications;
drop policy if exists "Users can update own notifications" on public.notifications;

create policy "Users can view own notifications"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. دوال RPC ذرية وآمنة للحجوزات والمساهمة الجزئية (Atomic Operations)
-- ----------------------------------------------------------------------------

-- أ) تسجيل الاهتمام بتبرع ("أرغب في المساعدة")
create or replace function public.register_help_interest(p_donation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
  v_existing public.donation_claims%rowtype;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_don from public.donations where id = p_donation_id for update;
  if not found or v_don.hidden then
    raise exception 'التبرع غير موجود أو غير متاح.';
  end if;

  if v_don.donor_id = v_uid then
    raise exception 'لا يمكنك طلب المساعدة من تبرعك الخاص.';
  end if;

  if v_don.expiry_date < current_date then
    raise exception 'انتهى تاريخ صلاحية هذا التبرع.';
  end if;

  if (v_don.quantity - v_don.reserved_quantity) <= 0 then
    raise exception 'الكمية محجوزة بالكامل حاليًا.';
  end if;

  select * into v_existing
  from public.donation_claims
  where donation_id = p_donation_id
    and claimer_id = v_uid
    and status in ('interested', 'coordinating')
  limit 1;

  if found then
    return jsonb_build_object('status', v_existing.status, 'already_exists', true);
  end if;

  insert into public.donation_claims (donation_id, claimer_id, quantity_requested, status)
  values (p_donation_id, v_uid, 1, 'interested');

  return jsonb_build_object('status', 'interested', 'already_exists', false);
end;
$$;

-- ب) تأكيد المساعدة ("جارٍ التنسيق") مع حجز الكمية
create or replace function public.confirm_help_coordination(p_donation_id uuid, p_qty integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
  v_existing public.donation_claims%rowtype;
  v_available integer;
  v_need_id uuid;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if p_qty is null or p_qty < 1 then
    raise exception 'يرجى إدخال كمية صحيحة (1 على الأقل).';
  end if;

  select * into v_don from public.donations where id = p_donation_id for update;
  if not found or v_don.hidden then
    raise exception 'التبرع غير موجود أو غير متاح.';
  end if;

  if v_don.donor_id = v_uid then
    raise exception 'لا يمكنك حجز تبرعك الخاص.';
  end if;

  if v_don.expiry_date < current_date then
    raise exception 'انتهى تاريخ صلاحية هذا التبرع.';
  end if;

  select * into v_existing
  from public.donation_claims
  where donation_id = p_donation_id
    and claimer_id = v_uid
    and status in ('interested', 'coordinating')
  limit 1;

  if found and v_existing.status = 'coordinating' then
    raise exception 'تم تأكيد حجز هذه الكمية مسبقًا ولا يمكن تكرار الحجز.';
  end if;

  v_available := v_don.quantity - v_don.reserved_quantity;
  if p_qty > v_available then
    raise exception 'الكمية المطلوبة تتجاوز المتاح (%).', v_available;
  end if;

  -- البحث عن أقرب احتياج مطابق لتحديث حالته
  select id into v_need_id
  from public.needs
  where hidden = false
    and status <> 'اكتملت الحاجة'
    and type = v_don.type
    and governorate = v_don.governorate
  order by created_at desc
  limit 1;

  if v_existing.id is not null then
    update public.donation_claims
    set status = 'coordinating',
        quantity_requested = p_qty,
        need_id = coalesce(need_id, v_need_id)
    where id = v_existing.id;
  else
    insert into public.donation_claims (donation_id, claimer_id, need_id, quantity_requested, status)
    values (p_donation_id, v_uid, v_need_id, p_qty, 'coordinating');
  end if;

  perform set_config('takafol.bypass_field_guard', 'on', true);

  update public.donations
  set reserved_quantity = reserved_quantity + p_qty
  where id = p_donation_id;

  if v_need_id is not null then
    update public.needs
    set status = 'جارٍ التنسيق'
    where id = v_need_id and status in ('قيد المراجعة', 'معتمد');
  end if;

  -- إشعار المتبرع
  insert into public.notifications (user_id, title, message, type, related_id)
  values (
    v_don.donor_id,
    'طلب مساعدة جديد على تبرعك',
    format('تم تأكيد تنسيق كمية (%s) من تبرعك: %s', p_qty, v_don.title),
    'claim',
    p_donation_id
  );

  return jsonb_build_object('status', 'coordinating', 'quantity', p_qty);
end;
$$;

-- ج) إلغاء الاهتمام أو الحجز قبل التسليم
create or replace function public.cancel_help_interest(p_donation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_claim public.donation_claims%rowtype;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_claim
  from public.donation_claims
  where donation_id = p_donation_id
    and claimer_id = v_uid
    and status in ('interested', 'coordinating')
  for update
  limit 1;

  if not found then
    raise exception 'لا يوجد حجز أو اهتمام نشط لإلغائه.';
  end if;

  if v_claim.status = 'coordinating' then
    perform set_config('takafol.bypass_field_guard', 'on', true);
    update public.donations
    set reserved_quantity = greatest(0, reserved_quantity - v_claim.quantity_requested)
    where id = p_donation_id;
  end if;

  update public.donation_claims
  set status = 'cancelled'
  where id = v_claim.id;

  return jsonb_build_object('status', 'cancelled');
end;
$$;

-- د) تأكيد التسليم النهائي
create or replace function public.confirm_claim_delivery(p_donation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_claim public.donation_claims%rowtype;
  v_don public.donations%rowtype;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_don from public.donations where id = p_donation_id for update;
  if not found then
    raise exception 'التبرع غير موجود.';
  end if;

  select * into v_claim
  from public.donation_claims
  where donation_id = p_donation_id
    and (claimer_id = v_uid or v_don.donor_id = v_uid)
    and status = 'coordinating'
  for update
  limit 1;

  if not found then
    raise exception 'لا يوجد طلب قيد التنسيق لتأكيد تسليمه.';
  end if;

  update public.donation_claims
  set status = 'delivered'
  where id = v_claim.id;

  if v_don.reserved_quantity >= v_don.quantity
     and not exists (
       select 1 from public.donation_claims
       where donation_id = p_donation_id
         and status = 'coordinating'
     ) then
    perform set_config('takafol.bypass_field_guard', 'on', true);
    update public.donations
    set delivery_confirmed = true
    where id = p_donation_id;
  end if;

  return jsonb_build_object('status', 'delivered');
end;
$$;

-- هـ) المساهمة الجزئية في إكمال الاحتياج ("أكمل فرحة محتاج")
create or replace function public.contribute_to_need(p_need_id uuid, p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
  v_remaining integer;
  v_new_fulfilled integer;
  v_new_status text;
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

  v_new_fulfilled := v_need.fulfilled_quantity + p_amount;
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
  where id = p_need_id;

  -- إشعار صاحب الاحتياج دون كشف هويته للعامة
  insert into public.notifications (user_id, title, message, type, related_id)
  values (
    v_need.requester_id,
    'مساهمة جديدة في احتياجك',
    format('تمت المساهمة بكمية (%s) في طلبك: %s', p_amount, v_need.title),
    'need_contribution',
    p_need_id
  );

  return jsonb_build_object(
    'fulfilled_quantity', v_new_fulfilled,
    'quantity', v_need.quantity,
    'status', v_new_status
  );
end;
$$;

revoke all on function public.register_help_interest(uuid) from public, anon;
grant execute on function public.register_help_interest(uuid) to authenticated;

revoke all on function public.confirm_help_coordination(uuid, integer) from public, anon;
grant execute on function public.confirm_help_coordination(uuid, integer) to authenticated;

revoke all on function public.cancel_help_interest(uuid) from public, anon;
grant execute on function public.cancel_help_interest(uuid) to authenticated;

revoke all on function public.confirm_claim_delivery(uuid) from public, anon;
grant execute on function public.confirm_claim_delivery(uuid) to authenticated;

revoke all on function public.contribute_to_need(uuid, integer) from public, anon;
grant execute on function public.contribute_to_need(uuid, integer) to authenticated;
