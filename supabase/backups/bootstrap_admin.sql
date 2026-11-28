-- ============================================================================
-- منصة تكافل (Takafol) - آلية آمنة لتعيين أول مدير نظام (Initial Admin Bootstrap)
-- ============================================================================
-- الضوابط المطبقة:
-- 1. متاحة لمسؤول قاعدة البيانات فقط (SQL Editor: postgres / supabase_admin).
-- 2. مسحوبة الصلاحيات تمامًا من PUBLIC و anon و authenticated.
-- 3. لا يمكن انتحال هوية مسؤول قاعدة البيانات عبر طلبات التطبيق (PostgREST/JWT).
-- 4. تسمح بتعيين أول مدير نظام مرة واحدة فقط ثم تُغلق تلقائيًا.
-- 5. تحافظ على RLS و Trigger الحماية وجميع البيانات والحسابات الحالية.
-- ============================================================================

-- التأكد من بقاء RLS مفعّلًا على جدول profiles
alter table public.profiles enable row level security;

-- 1. تحديث دالة حماية الدور (SECURITY INVOKER مع تثبيت search_path)
-- تمنع أي عميل (anon / authenticated) من تعيين role = 'admin' أو تعديل دور غيره،
-- وتسمح فقط لمسؤول قاعدة البيانات المباشر (SQL Editor) أو مدير نظام موجود مسبقًا.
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

-- التأكد من بقاء Trigger الحماية مرتبطًا بجدول profiles
drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row
  execute function public.protect_profile_role();

-- 2. دالة تعيين أول مدير نظام لمرة واحدة فقط (Initial Admin Bootstrap)
create or replace function public.bootstrap_initial_admin(target_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  admin_exists boolean;
begin
  -- التحقق الصارم من أن المنفذ هو مسؤول قاعدة البيانات فقط وليس طلبًا عبر API/JWT
  if session_user not in ('postgres', 'supabase_admin')
     or auth.uid() is not null
     or coalesce(current_setting('request.jwt.claim.role', true), '') <> '' then
    raise exception 'غير مصرح بتنفيذ هذه العملية إلا لمسؤول قاعدة البيانات';
  end if;

  -- التحقق من عدم وجود مدير نظام مسبقًا (إغلاق التهيئة بعد أول مدير)
  select exists (
    select 1 from public.profiles where role = 'admin'
  ) into admin_exists;

  if admin_exists then
    raise exception 'تم تعيين مدير النظام مسبقًا؛ آلية التهيئة مغلقة';
  end if;

  -- ترقية الحساب المحدد فقط إلى مدير نظام
  update public.profiles
  set role = 'admin'
  where id = target_user_id;

  if not found then
    raise exception 'لم يتم العثور على ملف شخصي بالمعرف المحدد';
  end if;

  return 'تم تعيين أول مدير للنظام بنجاح، وتم إغلاق آلية التهيئة.';
end;
$$;

-- 3. سحب صلاحيات استدعاء الدالة من الواجهة والمستخدمين نهائيًا
revoke all on function public.bootstrap_initial_admin(uuid) from public, anon, authenticated;
grant execute on function public.bootstrap_initial_admin(uuid) to postgres;
