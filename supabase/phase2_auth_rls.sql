-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثانية: سياسات الأمان (RLS) لجدول profiles
-- ============================================================================

-- تفعيل RLS على جدول profiles
alter table public.profiles enable row level security;

-- دالة آمنة للتحقق مما إذا كان المستخدم الحالي مدير نظام (تتجنب التكرار اللانهائي في RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- حذف السياسات القديمة إن وجدت لإعادة إنشائها بشكل نظيف
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Admins can update all profiles" on public.profiles;

-- 1. القراءة: المستخدم يقرأ ملفه الشخصي فقط
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- 2. القراءة للإدارة: مدير النظام فقط يمكنه قراءة ملفات المستخدمين
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- 3. الإدراج: المستخدم يمكنه إنشاء ملفه الشخصي فقط (وبدور غير admin)
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and role in ('user', 'donor', 'volunteer')
  );

-- 4. التحديث: المستخدم يعدّل ملفه الشخصي فقط ولا يستطيع ترقية نفسه إلى admin
--    (مع السماح للمدير الحالي بتحديث بيانات ملفه الشخصي دون تعارض)
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (
      role in ('user', 'donor', 'volunteer')
      or public.is_admin()
    )
  );

-- 5. التحديث للإدارة: مدير النظام يمكنه تحديث ملفات المستخدمين
create policy "Admins can update all profiles"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Trigger إضافي على مستوى قاعدة البيانات لمنع أي مستخدم غير admin من تغيير عمود role إلى admin
-- أو تغيير role لمستخدم آخر، مع السماح لمسؤول قاعدة البيانات المباشر (SQL Editor)
create or replace function public.protect_profile_role()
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

  if new.role is distinct from old.role then
    if is_db_admin then
      return new;
    end if;

    if new.role = 'admin' and not public.is_admin() then
      raise exception 'غير مصرح لك بتعيين صلاحية مدير النظام';
    end if;

    if auth.uid() is distinct from old.id and not public.is_admin() then
      raise exception 'غير مصرح لك بتعديل صلاحيات مستخدم آخر';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row
  execute function public.protect_profile_role();
