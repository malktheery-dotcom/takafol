-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الخامسة عشرة:
-- تطوير مركز البلاغات الإدارية (جلب شامل، إجراءات فورية، وحذف فردي وجماعي)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. دالة جلب البلاغات الإدارية الشاملة (للمدير أو من لديه صلاحية can_view_reports)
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
begin
  if not (public.is_admin() or public.has_permission('can_view_reports')) then
    raise exception 'غير مصرح: هذه العملية متاحة لمدير النظام والمشرفين المصرح لهم فقط.';
  end if;

  return query
  select
    r.id,
    r.reporter_id,
    coalesce(nullif(btrim(rp.full_name), ''), 'مستخدم') as reporter_name,
    coalesce(rp.phone, '') as reporter_phone,
    r.target_type,
    r.target_id,
    case
      when r.target_type = 'donation' then coalesce(nullif(btrim(d.title), ''), 'عنصر محذوف')
      when r.target_type = 'need' then coalesce(nullif(btrim(n.title), ''), 'عنصر محذوف')
      when r.target_type = 'user' then coalesce(nullif(btrim(tp.full_name), ''), 'عنصر محذوف')
      when r.target_type = 'volunteer' then coalesce(nullif(btrim(v.display_name), ''), 'عنصر محذوف')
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
-- 2. دالة حذف بلاغ محدد (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_delete_report(p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
  v_reporter_name text := '';
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: حذف البلاغات متاح لمدير النظام فقط.';
  end if;

  if p_report_id is null then
    raise exception 'معرف البلاغ غير صالح.';
  end if;

  select * into v_report
  from public.reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'البلاغ المطلوب غير موجود.';
  end if;

  select coalesce(nullif(btrim(full_name), ''), 'مستخدم')
  into v_reporter_name
  from public.profiles
  where id = v_report.reporter_id;

  perform public.write_audit_log(
    v_uid,
    'report_deleted',
    'reports',
    p_report_id,
    jsonb_build_object(
      'reason', v_report.reason,
      'target_type', v_report.target_type,
      'reporter_name', coalesce(v_reporter_name, 'مستخدم')
    )
  );

  delete from public.reports where id = p_report_id;

  return jsonb_build_object(
    'deleted', true,
    'id', p_report_id
  );
end;
$$;

revoke all on function public.admin_delete_report(uuid) from public, anon;
grant execute on function public.admin_delete_report(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. دالة الحذف الجماعي / تنظيف البلاغات (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_bulk_delete_reports(p_scope text default 'resolved')
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_deleted_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: الحذف الجماعي للبلاغات متاح لمدير النظام فقط.';
  end if;

  if p_scope not in ('resolved', 'all') then
    raise exception 'نطاق الحذف غير صالح (يجب أن يكون resolved أو all).';
  end if;

  if p_scope = 'resolved' then
    delete from public.reports
    where status in ('resolved', 'dismissed');
  else
    delete from public.reports
    where true;
  end if;

  get diagnostics v_deleted_count = row_count;

  perform public.write_audit_log(
    v_uid,
    'reports_bulk_deleted',
    'reports',
    null,
    jsonb_build_object(
      'scope', p_scope,
      'deleted_count', v_deleted_count
    )
  );

  return jsonb_build_object(
    'deleted_count', v_deleted_count,
    'scope', p_scope
  );
end;
$$;

revoke all on function public.admin_bulk_delete_reports(text) from public, anon;
grant execute on function public.admin_bulk_delete_reports(text) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. دالة تنفيذ إجراء فوري على العنصر المُبلَّغ عنه واعتماد البلاغ (للمدير فقط)
-- ----------------------------------------------------------------------------
create or replace function public.admin_take_report_action(
  p_report_id uuid,
  p_action text,
  p_admin_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
  v_note text := btrim(coalesce(p_admin_notes, ''));
  v_action_label text;
begin
  if not public.is_admin() then
    raise exception 'غير مصرح: تنفيذ الإجراءات المباشرة متاح لمدير النظام فقط.';
  end if;

  if p_action not in ('hide_target', 'delete_target', 'suspend_user') then
    raise exception 'الإجراء المطلوب غير صالح.';
  end if;

  select * into v_report
  from public.reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'البلاغ المطلوب غير موجود.';
  end if;

  if p_action = 'hide_target' then
    if v_report.target_type = 'donation' and v_report.target_id is not null then
      update public.donations set hidden = true where id = v_report.target_id;
    elsif v_report.target_type = 'need' and v_report.target_id is not null then
      update public.needs set hidden = true where id = v_report.target_id;
    else
      raise exception 'لا يمكن إخفاء هذا النوع من العناصر.';
    end if;
    v_action_label := 'إخفاء العنصر المُبلَّغ عنه';
  elsif p_action = 'delete_target' then
    if v_report.target_type = 'donation' and v_report.target_id is not null then
      delete from public.donations where id = v_report.target_id;
    elsif v_report.target_type = 'need' and v_report.target_id is not null then
      delete from public.needs where id = v_report.target_id;
    else
      raise exception 'لا يمكن حذف هذا النوع من العناصر من هنا.';
    end if;
    v_action_label := 'حذف العنصر المُبلَّغ عنه نهائياً';
  elsif p_action = 'suspend_user' then
    if v_report.target_type = 'user' and v_report.target_id is not null then
      if v_report.target_id = v_uid then
        raise exception 'لا يمكنك إيقاف حسابك الحالي.';
      end if;
      perform set_config('takafol.bypass_admin_guard', 'on', true);
      update public.profiles
      set account_status = 'suspended'
      where id = v_report.target_id;
    else
      raise exception 'هذا الإجراء متاح فقط للبلاغات الموجهة ضد عضو.';
    end if;
    v_action_label := 'إيقاف حساب العضو المُبلَّغ عنه';
  end if;

  if v_note <> '' then
    v_action_label := v_action_label || ' — ' || v_note;
  end if;

  update public.reports
  set status = 'resolved',
      admin_action = v_action_label,
      reviewed_by = v_uid,
      reviewed_at = now(),
      updated_at = now()
  where id = p_report_id;

  perform public.write_audit_log(
    v_uid,
    'report_action_taken',
    'reports',
    p_report_id,
    jsonb_build_object(
      'action', p_action,
      'target_type', v_report.target_type,
      'target_id', v_report.target_id,
      'admin_action', v_action_label
    )
  );

  return jsonb_build_object(
    'status', 'resolved',
    'action', p_action,
    'report_id', p_report_id,
    'admin_action', v_action_label
  );
end;
$$;

revoke all on function public.admin_take_report_action(uuid, text, text) from public, anon;
grant execute on function public.admin_take_report_action(uuid, text, text) to authenticated;
