-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الحادية عشرة (مُحدَّثة ومُحصَّنة أمنيًا):
-- 1. دعم رقم الجوال الإجباري ومنع تكراره + تكامل التسجيل بالبريد والجوال
-- 2. تحديث تلقائي لحالة توثيق الجوال عند تأكيد OTP وحماية الحقل
-- 3. إضافة حقل وصف الموقع التفصيلي (location_details) مع حماية الخصوصية على مستوى DB/REST
-- ============================================================================
-- تنبيه: لا يُنفَّذ هذا الملف تلقائيًا. يرجى مراجعته وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تحديث جدول profiles لدعم توثيق الجوال ومنع التكرار
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists phone_verified boolean not null default false;

-- فحص وجود أرقام جوال مكررة غير فارغة قبل إنشاء الفهرس الفريد (دون تعديل أو حذف أي بيانات)
do $$
declare
  v_dup_count integer;
  v_sample text;
begin
  select count(*), string_agg(phone, ', ')
  into v_dup_count, v_sample
  from (
    select phone
    from public.profiles
    where phone is not null and btrim(phone) <> ''
    group by phone
    having count(*) > 1
    limit 5
  ) dups;

  if v_dup_count > 0 then
    raise exception 'توجد أرقام جوال مكررة في جدول profiles (% أرقام مثل: %). يرجى معالجة التكرار يدويًا قبل إنشاء الفهرس الفريد.', v_dup_count, v_sample;
  end if;
end;
$$;

-- فهرس فريد يمنع ربط نفس رقم الجوال بأكثر من حساب (مع استثناء القيم الفارغة للحسابات القديمة)
create unique index if not exists idx_profiles_unique_phone
  on public.profiles (phone)
  where phone is not null and btrim(phone) <> '';

-- دالة مساعدة موحدة لتطبيع أرقام الجوال (اليمنية والدولية) وفق صيغة E.164
create or replace function public.normalize_phone_number(p_phone text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_clean text;
begin
  v_clean := btrim(coalesce(p_phone, ''));
  if v_clean = '' then
    return '';
  end if;

  -- تحويل الأرقام العربية-الهندية إلى أرقام إنجليزية وإزالة الفواصل والمسافات
  v_clean := translate(v_clean, '٠١٢٣٤٥٦٧٨٩', '0123456789');
  v_clean := regexp_replace(v_clean, '[\s\-().]', '', 'g');

  if v_clean like '00%' then
    v_clean := '+' || substr(v_clean, 3);
  elsif v_clean ~ '^0?7\d{8}$' then
    v_clean := '+967' || right(v_clean, 9);
  elsif v_clean ~ '^9677\d{8}$' then
    v_clean := '+' || v_clean;
  elsif left(v_clean, 1) <> '+' then
    v_clean := '+' || v_clean;
  end if;

  return v_clean;
end;
$$;

-- دالة آمنة للتحقق من توفر رقم الجوال أثناء التسجيل وتحديث الملف الشخصي
-- تفرض صيغة دولية صحيحة (E.164) لتقليل إساءة الاستخدام ولا تكشف أي بيانات شخصية
create or replace function public.check_phone_available(p_phone text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_clean text;
begin
  v_clean := public.normalize_phone_number(p_phone);

  -- رفض أي صيغة غير دولية مكتملة لتقليل محاولات الفحص العشوائي والتعداد
  if v_clean !~ '^\+[1-9]\d{7,14}$' then
    return false;
  end if;

  return not exists (
    select 1
    from public.profiles
    where phone = v_clean
      and (auth.uid() is null or id <> auth.uid())
  );
end;
$$;

revoke all on function public.check_phone_available(text) from public;
grant execute on function public.check_phone_available(text) to anon, authenticated;

-- حماية حقل phone_verified من التزوير عند INSERT أو UPDATE من جهة العميل
create or replace function public.protect_profile_verified_fields()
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
    current_setting('takafol.bypass_phone_verified_guard', true) = 'on'
    and current_user in ('postgres', 'supabase_admin')
  );

  if tg_op = 'INSERT' then
    if not is_db_admin and not is_trusted_system then
      new.phone_verified := false;
    end if;
    return new;
  end if;

  -- tg_op = 'UPDATE'
  if is_db_admin or is_trusted_system then
    return new;
  end if;

  if new.phone is distinct from old.phone then
    -- عند تغيير رقم الجوال من العميل، يُعاد تعيين حالة التوثيق إلى false دائمًا
    new.phone_verified := false;
  elsif new.phone_verified is distinct from old.phone_verified then
    raise exception 'غير مصرح لك بتعديل حالة توثيق رقم الجوال مباشرة.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_verified_fields on public.profiles;
create trigger trg_protect_profile_verified_fields
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_verified_fields();

-- تحديث دالة إنشاء الملف الشخصي عند تسجيل مستخدم جديد (بالبريد أو الجوال)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role text;
  v_phone text;
  v_gov text;
  v_dist text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'user');
  if requested_role not in ('user', 'donor', 'volunteer') then
    requested_role := 'user';
  end if;

  v_phone := public.normalize_phone_number(
    coalesce(
      nullif(btrim(new.phone), ''),
      nullif(btrim(new.raw_user_meta_data->>'phone'), ''),
      ''
    )
  );

  v_gov := coalesce(new.raw_user_meta_data->>'governorate', '');
  v_dist := coalesce(new.raw_user_meta_data->>'district', '');

  perform set_config('takafol.bypass_phone_verified_guard', 'on', true);

  insert into public.profiles (
    id,
    full_name,
    phone,
    phone_verified,
    governorate,
    district,
    role
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    v_phone,
    (new.phone_confirmed_at is not null),
    v_gov,
    v_dist,
    requested_role
  )
  on conflict (id) do update
    set full_name = case when btrim(public.profiles.full_name) = '' then excluded.full_name else public.profiles.full_name end,
        phone = case when btrim(public.profiles.phone) = '' then excluded.phone else public.profiles.phone end,
        phone_verified = public.profiles.phone_verified or excluded.phone_verified,
        governorate = case when btrim(public.profiles.governorate) = '' then excluded.governorate else public.profiles.governorate end,
        district = case when btrim(public.profiles.district) = '' then excluded.district else public.profiles.district end;

  if new.email like '%@phone.takafol.app' then
    update auth.users
    set email_confirmed_at = coalesce(email_confirmed_at, now())
    where id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- دالة ومشغّل لتحديث phone_verified تلقائيًا عند تأكيد رقم الجوال فعليًا عبر OTP في auth.users
create or replace function public.handle_user_phone_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_phone text;
begin
  if new.phone_confirmed_at is not null
     and (old.phone_confirmed_at is null or new.phone is distinct from old.phone) then
    v_phone := public.normalize_phone_number(new.phone);

    perform set_config('takafol.bypass_phone_verified_guard', 'on', true);

    update public.profiles
    set phone = case when v_phone <> '' then v_phone else phone end,
        phone_verified = true
    where id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_user_phone_confirmed() from public, anon, authenticated;

drop trigger if exists on_auth_user_phone_confirmed on auth.users;
create trigger on_auth_user_phone_confirmed
  after update of phone_confirmed_at, phone on auth.users
  for each row
  when (new.phone_confirmed_at is not null)
  execute function public.handle_user_phone_confirmed();

-- ----------------------------------------------------------------------------
-- 2. إضافة حقل وصف الموقع التفصيلي (location_details) مع حمايته على مستوى DB وREST
-- ----------------------------------------------------------------------------
alter table public.donations
  add column if not exists location_details text not null default '';

alter table public.needs
  add column if not exists location_details text not null default '';

-- حماية donations.location_details على مستوى الأعمدة في PostgreSQL/REST API:
-- سحب صلاحية SELECT الشاملة عن anon و authenticated، ومنح SELECT على الأعمدة العامة فقط
-- بحيث لا يمكن قراءة location_details مباشرة من جدول donations عبر REST API
revoke select on public.donations from anon, authenticated;
grant select (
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
  updated_at
) on public.donations to anon, authenticated;

-- View عام للتبرعات بدون location_details (متاح للاستخدام العام بدلًا من SELECT *)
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
  updated_at
from public.donations
where hidden = false
   or donor_id = auth.uid()
   or public.is_admin();

grant select on public.public_donations to anon, authenticated;

-- دالة آمنة لإرجاع وصف الموقع التفصيلي للتبرع للأطراف المصرح لهم فقط
-- (المتبرع نفسه، أو المدير، أو مستفيد لديه تنسيق/تسليم فعلي على هذا التبرع)
create or replace function public.get_authorized_donation_location(p_donation_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
begin
  if v_uid is null then
    return '';
  end if;

  select * into v_don from public.donations where id = p_donation_id;
  if not found then
    return '';
  end if;

  if v_don.donor_id = v_uid
     or public.is_admin()
     or exists (
       select 1
       from public.donation_claims c
       where c.donation_id = p_donation_id
         and c.claimer_id = v_uid
         and c.status in ('coordinating', 'delivered')
     ) then
    return coalesce(v_don.location_details, '');
  end if;

  return '';
end;
$$;

revoke all on function public.get_authorized_donation_location(uuid) from public, anon;
grant execute on function public.get_authorized_donation_location(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. تأمين جدول needs والعرض public_needs مع تفعيل security_invoker = true
-- ----------------------------------------------------------------------------
-- سحب صلاحية SELECT الشاملة عن anon و authenticated، ومنح SELECT على الأعمدة العامة فقط
-- بحيث لا يمكن قراءة requester_id أو location_details مباشرة من جدول needs عبر REST API
revoke select on public.needs from anon, authenticated;
grant select (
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
  updated_at
) on public.needs to anon, authenticated;

-- تحديث سياسة القراءة على needs لتسمح بالعرض العام عبر public_needs مع حماية الأعمدة الحساسة
drop policy if exists "Requesters and admins can view needs" on public.needs;
drop policy if exists "Public can view visible needs" on public.needs;
create policy "Public can view visible needs"
  on public.needs
  for select
  to anon, authenticated
  using (
    hidden = false
    or auth.uid() = requester_id
    or public.is_admin()
  );

-- دالة آمنة لمعرفة ما إذا كان المستخدم الحالي هو صاحب الطلب دون كشف requester_id
create or replace function public.is_my_need(p_need_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.needs
      where id = p_need_id
        and requester_id = auth.uid()
    );
$$;

revoke all on function public.is_my_need(uuid) from public;
grant execute on function public.is_my_need(uuid) to anon, authenticated;

-- دالة آمنة لإرجاع وصف الموقع التفصيلي للاحتياج للمصرح لهم فقط (صاحب الطلب أو المدير)
create or replace function public.get_authorized_need_location(p_need_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
begin
  if v_uid is null then
    return '';
  end if;

  select * into v_need from public.needs where id = p_need_id;
  if not found then
    return '';
  end if;

  if v_need.requester_id = v_uid or public.is_admin() then
    return coalesce(v_need.location_details, '');
  end if;

  return '';
end;
$$;

revoke all on function public.get_authorized_need_location(uuid) from public, anon;
grant execute on function public.get_authorized_need_location(uuid) to authenticated;

-- إعادة إنشاء View الاحتياجات العام مع تفعيل security_invoker = true
create or replace view public.public_needs
with (security_invoker = true) as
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
  public.is_my_need(id) as is_mine
from public.needs
where hidden = false
   or public.is_my_need(id)
   or public.is_admin();

grant select on public.public_needs to anon, authenticated;
