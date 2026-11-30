-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الثامنة عشرة:
-- نظام "تواصل معنا" العام للزوار (anon) والأعضاء المسجلين (authenticated)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. السماح بأن يكون reporter_id فارغاً (NULL) في جدول reports لرسائل الزوار
-- ----------------------------------------------------------------------------
alter table public.reports
  alter column reporter_id drop not null;

-- تحديث دالة جلب البلاغات لتعرض "زائر غير مسجل" عند خلو reporter_id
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
begin
  if not (public.is_admin() or public.has_permission('can_view_reports')) then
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
  order by r.created_at desc;
end;
$$;

revoke all on function public.admin_get_reports() from public, anon;
grant execute on function public.admin_get_reports() to authenticated;

-- ----------------------------------------------------------------------------
-- 2. دالة إرسال رسالة تواصل عامة إلى إدارة المنصة (متاحة للزوار والأعضاء)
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
  v_admin record;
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

  -- إشعار المدراء النشطين بوصول رسالة تواصل جديدة
  for v_admin in
    select id
    from public.profiles
    where role = 'admin'
      and coalesce(account_status, 'active') = 'active'
  loop
    perform public.create_system_notification(
      v_admin.id,
      'رسالة تواصل جديدة: ' || v_subject,
      format('من: %s — %s', v_sender_name, left(v_message, 160)),
      'contact_message',
      v_report_id,
      'report',
      jsonb_build_object(
        'report_id', v_report_id,
        'subject', v_subject,
        'sender_name', v_sender_name,
        'sender_phone', v_sender_phone,
        'is_guest', (v_uid is null)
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
