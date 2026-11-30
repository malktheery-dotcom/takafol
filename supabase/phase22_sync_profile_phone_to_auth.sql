-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثانية والعشرون:
-- مزامنة رقم الجوال تلقائياً من public.profiles.phone إلى auth.users.phone
-- + تحديث بيانات الحسابات المسجلة مسبقاً (Backfill)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. دالة Trigger لمزامنة رقم الجوال من profiles إلى auth.users
-- ----------------------------------------------------------------------------
create or replace function public.sync_profile_phone_to_auth()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_normalized text;
  v_auth_phone text;
begin
  v_normalized := public.normalize_phone_number(new.phone);
  v_auth_phone := regexp_replace(coalesce(v_normalized, ''), '^\+', '');

  if v_auth_phone = '' or v_auth_phone !~ '^[1-9]\d{7,14}$' then
    return new;
  end if;

  -- تجنب أي تعارض مع مستخدم آخر في auth.users
  if exists (
    select 1
    from auth.users u
    where u.phone = v_auth_phone
      and u.id <> new.id
  ) then
    return new;
  end if;

  update auth.users
  set phone = v_auth_phone,
      phone_confirmed_at = coalesce(phone_confirmed_at, now()),
      updated_at = now()
  where id = new.id
    and coalesce(phone, '') <> v_auth_phone;

  return new;
end;
$$;

revoke all on function public.sync_profile_phone_to_auth() from public, anon, authenticated;

drop trigger if exists trg_sync_profile_phone_to_auth on public.profiles;
create trigger trg_sync_profile_phone_to_auth
  after insert or update of phone on public.profiles
  for each row
  execute function public.sync_profile_phone_to_auth();

-- ----------------------------------------------------------------------------
-- 2. مزامنة الحسابات الحالية (Backfill) التي لديها رقم جوال في profiles
--    ولم يُسجل رقمها في auth.users.phone بعد
-- ----------------------------------------------------------------------------
update auth.users u
set phone = regexp_replace(public.normalize_phone_number(p.phone), '^\+', ''),
    phone_confirmed_at = coalesce(u.phone_confirmed_at, now()),
    updated_at = now()
from public.profiles p
where p.id = u.id
  and (u.phone is null or btrim(u.phone) = '')
  and p.phone is not null
  and btrim(p.phone) <> ''
  and regexp_replace(public.normalize_phone_number(p.phone), '^\+', '') ~ '^[1-9]\d{7,14}$'
  and not exists (
    select 1
    from auth.users other_u
    where other_u.phone = regexp_replace(public.normalize_phone_number(p.phone), '^\+', '')
      and other_u.id <> u.id
  );
