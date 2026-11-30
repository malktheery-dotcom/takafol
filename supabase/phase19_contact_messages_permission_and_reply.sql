-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة التاسعة عشرة:
-- 1. إضافة صلاحية "إشعارات تواصل معنا" (can_view_contact_messages)
-- 2. توجيه رسائل تواصل معنا إلى المدراء وأصحاب الصلاحية مع بيانات كاملة
-- 3. دالة الرد المباشر على رسائل تواصل معنا من داخل الإشعارات
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تحديث دالة حفظ صلاحيات العضو لتشمل can_view_contact_messages
-- ----------------------------------------------------------------------------
create or replace function public.admin_set_member_permissions(
  p_target_user_id uuid,
  p_permissions jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_sanitized jsonb;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: تعديل الصلاحيات متاح لمدير النظام فقط.';
  end if;

  if p_target_user_id is null or not exists (select 1 from public.profiles where id = p_target_user_id) then
    raise exception 'العضو المطلوب غير موجود.';
  end if;

  v_sanitized := jsonb_build_object(
    'can_view_contribution_alerts', coalesce((p_permissions ->> 'can_view_contribution_alerts')::boolean, false),
    'can_view_contact_messages', coalesce((p_permissions ->> 'can_view_contact_messages')::boolean, false),
    'can_manage_needs', coalesce((p_permissions ->> 'can_manage_needs')::boolean, false),
    'can_manage_donations', coalesce((p_permissions ->> 'can_manage_donations')::boolean, false),
    'can_link_donors_needs', coalesce((p_permissions ->> 'can_link_donors_needs')::boolean, false),
    'can_view_reports', coalesce((p_permissions ->> 'can_view_reports')::boolean, false)
  );

  perform set_config('takafol.bypass_admin_guard', 'on', true);

  update public.profiles
  set permissions = v_sanitized,
      updated_at = now()
  where id = p_target_user_id;

  perform public.write_audit_log(
    v_uid,
    'member_permissions_updated',
    'profiles',
    p_target_user_id,
    v_sanitized
  );

  return v_sanitized;
end;
$$;

revoke all on function public.admin_set_member_permissions(uuid, jsonb) from public, anon;
grant execute on function public.admin_set_member_permissions(uuid, jsonb) to authenticated;

-- ----------------------------------------------------------------------------
-- 2. تحديث دالة إرسال رسائل تواصل معنا لتوجيه الإشعارات للمدراء وأصحاب الصلاحية
-- ----------------------------------------------------------------------------
create or replace function public.submit_public_contact_message(
  p_subject text,
  p_message text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_subject text := btrim(coalesce(p_subject, ''));
  v_message text := btrim(coalesce(p_message, ''));
  v_sender_name text := 'زائر غير مسجل';
  v_sender_phone text := '';
  v_full_details text;
  v_report_id uuid;
  v_recipient record;
begin
  if char_length(v_subject) < 1 or char_length(v_subject) > 150 then
    raise exception 'يرجى إدخال عنوان الرسالة (بين 1 و 150 حرفًا).';
  end if;

  if char_length(v_message) < 1 or char_length(v_message) > 2500 then
    raise exception 'يرجى إدخال محتوى الرسالة (بين 1 و 2500 حرف).';
  end if;

  if v_uid is not null then
    select
      coalesce(nullif(btrim(full_name), ''), 'عضو مسجل'),
      coalesce(phone, '')
    into v_sender_name, v_sender_phone
    from public.profiles
    where id = v_uid;

    if not found then
      v_sender_name := 'عضو مسجل';
      v_sender_phone := '';
    end if;
  end if;

  v_full_details := v_message || E'\n\n— المرسل: ' || v_sender_name ||
    case when v_sender_phone <> '' then ' (' || v_sender_phone || ')' else '' end;

  insert into public.reports (
    reporter_id,
    target_type,
    target_id,
    reason,
    details,
    status
  )
  values (
    v_uid,
    'other',
    null,
    'رسالة تواصل: ' || v_subject,
    v_full_details,
    'open'
  )
  returning id into v_report_id;

  -- إرسال إشعار فوري إلى المدراء النشطين وكل من يمتلك صلاحية can_view_contact_messages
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
      'رسالة تواصل جديدة: ' || v_subject,
      format('من: %s — %s', v_sender_name, left(v_message, 160)),
      'contact_message',
      v_report_id,
      'report',
      jsonb_build_object(
        'report_id', v_report_id,
        'subject', v_subject,
        'message', v_message,
        'sender_id', v_uid,
        'sender_name', v_sender_name,
        'sender_phone', v_sender_phone,
        'is_guest', (v_uid is null),
        'reply_status', 'pending'
      )
    );
  end loop;

  return jsonb_build_object(
    'id', v_report_id,
    'status', 'sent'
  );
end;
$$;

revoke all on function public.submit_public_contact_message(text, text) from public;
grant execute on function public.submit_public_contact_message(text, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. دالة الرد المباشر على رسالة تواصل معنا من داخل الإشعارات
-- ----------------------------------------------------------------------------
create or replace function public.reply_to_contact_message(
  p_report_id uuid,
  p_reply_text text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_reply text := btrim(coalesce(p_reply_text, ''));
  v_report public.reports%rowtype;
  v_responder_name text := 'إدارة تكافل';
  v_now timestamptz := now();
  v_subject text;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if not (public.is_admin() or public.has_permission('can_view_contact_messages')) then
    raise exception 'غير مصرح لك بالرد على رسائل تواصل معنا.';
  end if;

  if char_length(v_clean_reply) < 1 or char_length(v_clean_reply) > 2000 then
    raise exception 'يرجى كتابة نص الرد (بين 1 و 2000 حرف).';
  end if;

  if p_report_id is null then
    raise exception 'معرف الرسالة غير صالح.';
  end if;

  select * into v_report
  from public.reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'لم يتم العثور على رسالة التواصل المطلوبة.';
  end if;

  select coalesce(nullif(btrim(full_name), ''), 'إدارة تكافل')
  into v_responder_name
  from public.profiles
  where id = v_uid;

  v_subject := regexp_replace(coalesce(v_report.reason, ''), '^رسالة تواصل:\s*', '');

  update public.reports
  set status = 'resolved',
      admin_action = 'تم الرد: ' || left(v_clean_reply, 240),
      details = coalesce(details, '') || E'\n\n— رد الإدارة (' || v_responder_name || '): ' || v_clean_reply,
      reviewed_by = v_uid,
      reviewed_at = v_now,
      updated_at = v_now
  where id = p_report_id;

  -- إرسال إشعار بالرد إلى المرسل إذا كان عضواً مسجلاً
  if v_report.reporter_id is not null then
    perform public.create_system_notification(
      v_report.reporter_id,
      'رد من إدارة تكافل على رسالتك',
      v_clean_reply,
      'contact_reply',
      p_report_id,
      'report',
      jsonb_build_object(
        'report_id', p_report_id,
        'subject', v_subject,
        'reply_text', v_clean_reply,
        'replied_by_name', v_responder_name,
        'replied_at', v_now
      )
    );
  end if;

  -- تحديث جميع إشعارات رسالة التواصل عند الإدارة والمشرفين لتظهر حالة "تم الرد"
  perform set_config('takafol.bypass_notification_guard', 'on', true);

  update public.notifications
  set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
        'reply_status', 'replied',
        'reply_text', v_clean_reply,
        'replied_by', v_uid,
        'replied_by_name', v_responder_name,
        'replied_at', v_now
      ),
      is_read = true,
      read_at = coalesce(read_at, v_now)
  where related_id = p_report_id
    and type = 'contact_message';

  perform set_config('takafol.bypass_notification_guard', 'off', true);

  perform public.write_audit_log(
    v_uid,
    'contact_message_replied',
    'reports',
    p_report_id,
    jsonb_build_object(
      'subject', v_subject,
      'reply_preview', left(v_clean_reply, 120),
      'replied_by_name', v_responder_name
    )
  );

  return jsonb_build_object(
    'status', 'replied',
    'report_id', p_report_id,
    'reply_text', v_clean_reply,
    'replied_by_name', v_responder_name,
    'replied_at', v_now
  );
end;
$$;

revoke all on function public.reply_to_contact_message(uuid, text) from public, anon;
grant execute on function public.reply_to_contact_message(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. تحديث دالة جلب البلاغات لتدعم أصحاب صلاحية can_view_contact_messages
-- ----------------------------------------------------------------------------
create or replace function public.admin_get_reports()
returns table (
  id uuid,
  reporter_id uuid,
  reporter_name text,
  reporter_phone text,
  target_type text,
  target_id uuid,
  target_title text,
  reason text,
  details text,
  status text,
  admin_action text,
  reviewed_by uuid,
  reviewed_by_name text,
  reviewed_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_full_reports boolean;
begin
  v_full_reports := public.is_admin() or public.has_permission('can_view_reports');

  if not (v_full_reports or public.has_permission('can_view_contact_messages')) then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام والمشرفين المصرح لهم فقط.';
  end if;

  return query
  select
    r.id,
    r.reporter_id,
    case
      when r.reporter_id is null then 'زائر غير مسجل'
      else coalesce(nullif(btrim(rp.full_name), ''), 'مستخدم')
    end as reporter_name,
    coalesce(rp.phone, '') as reporter_phone,
    r.target_type,
    r.target_id,
    case
      when r.target_type = 'donation' then coalesce(nullif(btrim(d.title), ''), 'عنصر محذوف')
      when r.target_type = 'need' then coalesce(nullif(btrim(n.title), ''), 'عنصر محذوف')
      when r.target_type = 'user' then coalesce(nullif(btrim(tp.full_name), ''), 'عنصر محذوف')
      when r.target_type = 'volunteer' then coalesce(nullif(btrim(v.display_name), ''), 'عنصر محذوف')
      when r.reason like 'رسالة تواصل:%' then 'رسالة تواصل مع الإدارة'
      else 'بلاغ عام'
    end as target_title,
    r.reason,
    coalesce(r.details, '') as details,
    r.status,
    coalesce(r.admin_action, '') as admin_action,
    r.reviewed_by,
    coalesce(nullif(btrim(rev.full_name), ''), '') as reviewed_by_name,
    r.reviewed_at,
    r.created_at,
    r.updated_at
  from public.reports r
  left join public.profiles rp on rp.id = r.reporter_id
  left join public.profiles rev on rev.id = r.reviewed_by
  left join public.donations d on r.target_type = 'donation' and d.id = r.target_id
  left join public.needs n on r.target_type = 'need' and n.id = r.target_id
  left join public.profiles tp on r.target_type = 'user' and tp.id = r.target_id
  left join public.volunteers v on r.target_type = 'volunteer' and v.id = r.target_id
  where v_full_reports
     or (r.target_type = 'other' and r.reason like 'رسالة تواصل:%')
  order by r.created_at desc;
end;
$$;

revoke all on function public.admin_get_reports() from public, anon;
grant execute on function public.admin_get_reports() to authenticated;
