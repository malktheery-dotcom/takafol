-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثانية عشرة:
-- مزامنة تحديث رقم الجوال مع بريد المصادقة الداخلي في auth.users و public.profiles
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

create or replace function public.update_own_phone_auth(new_raw_phone text)
returns text
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text;
  v_auth_email text;
  v_current_email text;
  v_auth_type text;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا لتحديث رقم الجوال.';
  end if;

  v_clean := public.normalize_phone_number(new_raw_phone);

  if v_clean !~ '^\+[1-9]\d{7,14}$' then
    raise exception 'صيغة رقم الجوال غير صحيحة.';
  end if;

  if v_clean like '+967%' and v_clean !~ '^\+9677\d{8}$' then
    raise exception 'رقم الجوال اليمني يجب أن يتكون من 9 أرقام تبدأ بـ 7.';
  end if;

  v_auth_email := replace(v_clean, '+', '') || '@phone.takafol.app';

  -- التحقق من عدم استخدام الرقم في profiles أو auth.users لحساب آخر
  if exists (
    select 1
    from public.profiles
    where phone = v_clean
      and id <> v_uid
  ) or exists (
    select 1
    from auth.users
    where (lower(email) = lower(v_auth_email) or phone = v_clean)
      and id <> v_uid
  ) then
    raise exception 'رقم الجوال هذا مستخدم بالفعل في حساب آخر.';
  end if;

  select email, coalesce(raw_user_meta_data->>'auth_type', '')
  into v_current_email, v_auth_type
  from auth.users
  where id = v_uid;

  if not found then
    raise exception 'تعذر العثور على حساب المستخدم.';
  end if;

  -- إذا كان الحساب يعتمد على المصادقة بالجوال، حدّث بريد المصادقة الداخلي وبياناته مباشرة دون الحاجة لتأكيد
  if lower(coalesce(v_current_email, '')) like '%@phone.takafol.app'
     or v_auth_type = 'phone' then
    update auth.users
    set email = v_auth_email,
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
          || jsonb_build_object('phone', v_clean, 'auth_type', 'phone'),
        updated_at = now()
    where id = v_uid;
  else
    update auth.users
    set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
          || jsonb_build_object('phone', v_clean),
        updated_at = now()
    where id = v_uid;
  end if;

  update public.profiles
  set phone = v_clean,
      updated_at = now()
  where id = v_uid;

  return v_clean;
end;
$$;

revoke all on function public.update_own_phone_auth(text) from public, anon;
grant execute on function public.update_own_phone_auth(text) to authenticated;
