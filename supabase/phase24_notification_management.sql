-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الرابعة والعشرون:
-- إدارة وحذف الإشعارات بأمان (delete_notification & delete_read_notifications)
-- ============================================================================
-- ملاحظة: هذا الملف مستقل تمامًا وقابل لإعادة التشغيل بأمان (Idempotent).
-- يحافظ على منع الحذف المباشر على جدول notifications ويوفر دوال RPC آمنة.
-- ============================================================================

create or replace function public.delete_notification(p_notification_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_deleted integer := 0;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if p_notification_id is null then
    raise exception 'معرف الإشعار غير صالح.';
  end if;

  delete from public.notifications
  where id = p_notification_id
    and user_id = v_uid;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

revoke all on function public.delete_notification(uuid) from public, anon;
grant execute on function public.delete_notification(uuid) to authenticated;

create or replace function public.delete_read_notifications()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_deleted integer := 0;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  delete from public.notifications
  where user_id = v_uid
    and is_read = true;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.delete_read_notifications() from public, anon;
grant execute on function public.delete_read_notifications() to authenticated;
