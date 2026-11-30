-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الحادية والعشرون:
-- تعيين كلمة مرور جديدة للعضو من قِبل مدير النظام فقط (SECURITY DEFINER)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_reset_member_password(
  p_target_user_id uuid,
  p_new_password text,
  p_report_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_password text := btrim(coalesce(p_new_password, ''));
  v_target_profile public.profiles%rowtype;
  v_responder_name text := 'مدير النظام';
  v_now timestamptz := now();
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'غير مصرح: إعادة تعيين كلمات مرور الأعضاء متاحة لمدير النظام فقط.';
  end if;

  if p_target_user_id is null then
    raise exception 'معرف العضو غير صالح.';
  end if;

  if char_length(v_clean_password) < 6 or char_length(v_clean_password) > 72 then
    raise exception 'كلمة المرور يجب أن تتراوح بين 6 و 72 حرفًا.';
  end if;

  select * into v_target_profile
  from public.profiles
  where id = p_target_user_id;

  if not found then
    raise exception 'لم يتم العثور على العضو المطلوب.';
  end if;

  if v_target_profile.role = 'admin' and p_target_user_id <> v_uid then
    raise exception 'غير مصرح بتعديل كلمة مرور مدير نظام آخر.';
  end if;

  if not exists (select 1 from auth.users where id = p_target_user_id) then
    raise exception 'حساب المصادقة غير موجود لهذا العضو.';
  end if;

  -- تحديث كلمة المرور المشفرة مباشرة في auth.users باستخدام bcrypt
  update auth.users
  set encrypted_password = extensions.crypt(v_clean_password, extensions.gen_salt('bf', 10)),
      recovery_token = '',
      updated_at = v_now
  where id = p_target_user_id;

  select coalesce(nullif(btrim(full_name), ''), 'مدير النظام')
  into v_responder_name
  from public.profiles
  where id = v_uid;

  -- في حال ارتباط العملية بطلب استعادة/تواصل، يتم إغلاقه وتحديث الإشعارات
  if p_report_id is not null then
    update public.reports
    set status = 'resolved',
        admin_action = 'تم تعيين كلمة مرور جديدة للعضو من قبل الإدارة',
        reviewed_by = v_uid,
        reviewed_at = v_now,
        updated_at = v_now
    where id = p_report_id;

    perform set_config('takafol.bypass_notification_guard', 'on', true);

    update public.notifications
    set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
          'reply_status', 'replied',
          'reply_text', 'تم اعتماد كلمة مرور جديدة لحساب العضو.',
          'replied_by', v_uid,
          'replied_by_name', v_responder_name,
          'replied_at', v_now
        ),
        is_read = true,
        read_at = coalesce(read_at, v_now)
    where related_id = p_report_id
      and type = 'contact_message';

    perform set_config('takafol.bypass_notification_guard', 'off', true);
  end if;

  -- توثيق العملية في سجل التدقيق دون حفظ كلمة المرور النصية
  perform public.write_audit_log(
    v_uid,
    'admin_password_reset',
    'profiles',
    p_target_user_id,
    jsonb_build_object(
      'target_name', coalesce(v_target_profile.full_name, ''),
      'target_phone', coalesce(v_target_profile.phone, ''),
      'has_report', (p_report_id is not null)
    )
  );

  return jsonb_build_object(
    'status', 'ok',
    'target_user_id', p_target_user_id,
    'full_name', coalesce(v_target_profile.full_name, ''),
    'phone', coalesce(v_target_profile.phone, '')
  );
end;
$$;

revoke all on function public.admin_reset_member_password(uuid, text, uuid) from public, anon;
grant execute on function public.admin_reset_member_password(uuid, text, uuid) to authenticated;
