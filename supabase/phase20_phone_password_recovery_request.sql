-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة العشرون:
-- استعادة كلمة المرور لحسابات الجوال عبر طلب للإدارة (بديلاً عن SMS OTP)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

create or replace function public.submit_phone_recovery_request(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_clean_phone text;
  v_auth_email text;
  v_user_id uuid;
  v_user_name text := 'عضو مسجل';
  v_report_id uuid;
  v_recipient record;
  v_subject text;
  v_message text;
begin
  v_clean_phone := public.normalize_phone_number(p_phone);

  if v_clean_phone = '' or v_clean_phone !~ '^\+[1-9]\d{7,14}$' then
    raise exception 'يرجى إدخال رقم جوال صحيح.';
  end if;

  if v_clean_phone like '+967%' and v_clean_phone !~ '^\+9677\d{8}$' then
    raise exception 'رقم الجوال اليمني يجب أن يتكون من 9 أرقام تبدأ بـ 7.';
  end if;

  v_auth_email := replace(v_clean_phone, '+', '') || '@phone.takafol.app';

  -- البحث عن الحساب في profiles أولاً ثم في auth.users
  select p.id, coalesce(nullif(btrim(p.full_name), ''), 'عضو مسجل')
  into v_user_id, v_user_name
  from public.profiles p
  where p.phone = v_clean_phone
  limit 1;

  if v_user_id is null then
    select u.id, coalesce(nullif(btrim(u.raw_user_meta_data->>'full_name'), ''), 'عضو مسجل')
    into v_user_id, v_user_name
    from auth.users u
    where lower(coalesce(u.email, '')) = lower(v_auth_email)
       or u.phone = v_clean_phone
    limit 1;
  end if;

  if v_user_id is null then
    raise exception 'لا يوجد حساب مسجل بهذا الرقم في منصة تكافل.';
  end if;

  v_subject := 'طلب استعادة كلمة مرور: ' || v_clean_phone;
  v_message := format(
    'طلب استعادة كلمة مرور لحساب الجوال %s (الاسم: %s). يرجى التواصل مع العضو أو إعادة تعيين كلمة المرور.',
    v_clean_phone,
    v_user_name
  );

  insert into public.reports (
    reporter_id,
    target_type,
    target_id,
    reason,
    details,
    status
  )
  values (
    v_user_id,
    'other',
    null,
    v_subject,
    v_message,
    'open'
  )
  returning id into v_report_id;

  -- إشعار المدراء النشطين وأصحاب صلاحية إشعارات تواصل معنا
  for v_recipient in
    select id
    from public.profiles
    where coalesce(account_status, 'active') = 'active'
      and (
        role = 'admin'
        or coalesce((permissions ->> 'can_view_contact_messages')::boolean, false) = true
      )
  loop
    perform public.create_system_notification(
      v_recipient.id,
      v_subject,
      v_message,
      'contact_message',
      v_report_id,
      'report',
      jsonb_build_object(
        'report_id', v_report_id,
        'subject', v_subject,
        'message', v_message,
        'sender_id', v_user_id,
        'sender_name', v_user_name,
        'sender_phone', v_clean_phone,
        'is_guest', false,
        'reply_status', 'pending'
      )
    );
  end loop;

  return jsonb_build_object(
    'id', v_report_id,
    'phone', v_clean_phone,
    'status', 'sent'
  );
end;
$$;

revoke all on function public.submit_phone_recovery_request(text) from public;
grant execute on function public.submit_phone_recovery_request(text) to anon, authenticated;
