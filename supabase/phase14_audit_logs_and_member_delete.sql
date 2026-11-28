-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الرابعة عشرة:
-- 1. تطوير دوال سجل التدقيق الإداري (جلب مع بيانات المنفّذ + تنظيف السجلات القديمة)
-- 2. دالة حذف العضو الآمنة والنهائية من profiles و auth.users للمدير فقط
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تحديث Trigger حماية سجل التدقيق للسماح بالتنظيف عبر دالة النظام فقط
-- ----------------------------------------------------------------------------
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE'
     and current_setting('takafol.bypass_audit_cleanup', true) = 'on'
     and current_user in ('postgres', 'supabase_admin') then
    return old;
  end if;

  raise exception 'سجل التدقيق غير قابل للتعديل أو الحذف.';
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. دالة جلب سجل التدقيق الإداري مع اسم المنفّذ ودوره (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_get_audit_logs(p_limit integer default 100)
returns table (
  id uuid,
  actor_id uuid,
  actor_name text,
  actor_role text,
  action text,
  target_table text,
  target_id uuid,
  details jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit integer;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام فقط.';
  end if;

  v_limit := least(greatest(coalesce(p_limit, 100), 1), 500);

  return query
  select
    a.id,
    a.actor_id,
    coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(a.details->>'actor_name'), ''), 'النظام') as actor_name,
    coalesce(nullif(btrim(p.role), ''), nullif(btrim(a.details->>'actor_role'), ''), 'system') as actor_role,
    a.action,
    a.target_table,
    a.target_id,
    coalesce(a.details, '{}'::jsonb) as details,
    a.created_at
  from public.audit_logs a
  left join public.profiles p on p.id = a.actor_id
  order by a.created_at desc
  limit v_limit;
end;
$$;

revoke all on function public.admin_get_audit_logs(integer) from public, anon;
grant execute on function public.admin_get_audit_logs(integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. دالة تنظيف سجلات التدقيق القديمة (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_clear_old_audit_logs(p_days_old integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_days integer;
  v_deleted_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام فقط.';
  end if;

  v_days := greatest(coalesce(p_days_old, 30), 0);

  perform set_config('takafol.bypass_audit_cleanup', 'on', true);

  delete from public.audit_logs
  where created_at < (now() - make_interval(days => v_days));

  get diagnostics v_deleted_count = row_count;

  perform public.write_audit_log(
    v_uid,
    'audit_logs_cleaned',
    'audit_logs',
    null,
    jsonb_build_object(
      'days_old', v_days,
      'deleted_count', v_deleted_count
    )
  );

  return jsonb_build_object(
    'deleted_count', v_deleted_count,
    'days_old', v_days
  );
end;
$$;

revoke all on function public.admin_clear_old_audit_logs(integer) from public, anon;
grant execute on function public.admin_clear_old_audit_logs(integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. دالة حذف العضو نهائياً من profiles و auth.users (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_delete_member(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_target public.profiles%rowtype;
  v_admin_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام فقط.';
  end if;

  if p_target_user_id is null then
    raise exception 'معرف العضو غير صالح.';
  end if;

  if p_target_user_id = v_uid then
    raise exception 'لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول.';
  end if;

  select * into v_target
  from public.profiles
  where id = p_target_user_id
  for update;

  if not found then
    raise exception 'لم يتم العثور على العضو المطلوب.';
  end if;

  if v_target.role = 'admin' then
    select count(*) into v_admin_count
    from public.profiles
    where role = 'admin';

    if v_admin_count <= 1 then
      raise exception 'لا يمكن حذف آخر مدير نظام متبقٍ في المنصة.';
    end if;
  end if;

  -- تسجيل تفاصيل العضو المحذوف في سجل التدقيق قبل تنفيذ الحذف
  perform public.write_audit_log(
    v_uid,
    'admin_member_deleted',
    'profiles',
    p_target_user_id,
    jsonb_build_object(
      'full_name', coalesce(v_target.full_name, ''),
      'phone', coalesce(v_target.phone, ''),
      'role', v_target.role
    )
  );

  delete from public.profiles where id = p_target_user_id;
  delete from auth.users where id = p_target_user_id;

  return jsonb_build_object(
    'deleted', true,
    'id', p_target_user_id,
    'full_name', coalesce(v_target.full_name, '')
  );
end;
$$;

revoke all on function public.admin_delete_member(uuid) from public, anon;
grant execute on function public.admin_delete_member(uuid) to authenticated;
