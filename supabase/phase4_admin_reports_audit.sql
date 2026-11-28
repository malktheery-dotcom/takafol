-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة التاسعة:
-- البلاغات (reports) + سجل التدقيق الإداري الآمن (audit_logs)
-- ============================================================================

-- 1. جدول البلاغات عن المحتوى أو المستخدمين (reports)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('donation', 'need', 'user', 'volunteer', 'other')),
  target_id uuid,
  reason text not null check (char_length(trim(reason)) >= 3),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'dismissed')),
  admin_action text not null default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on public.reports (status, created_at desc);
create index if not exists idx_reports_reporter on public.reports (reporter_id, created_at desc);
create index if not exists idx_reports_target on public.reports (target_type, target_id);

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

alter table public.reports enable row level security;

drop policy if exists "Authenticated users can insert own reports" on public.reports;
drop policy if exists "Users can view own reports or admins all" on public.reports;
drop policy if exists "Admins can update reports" on public.reports;

-- المستخدم المسجل يرسل بلاغه فقط بحالة ابتدائية open ودون تعبئة حقول المراجعة الإدارية
create policy "Authenticated users can insert own reports"
  on public.reports
  for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'open'
    and admin_action = ''
    and reviewed_by is null
    and reviewed_at is null
  );

-- المستخدم يرى بلاغاته فقط، والمدير يرى جميع البلاغات
create policy "Users can view own reports or admins all"
  on public.reports
  for select
  to authenticated
  using (
    auth.uid() = reporter_id
    or public.is_admin()
  );

-- المدير فقط يحدّث حالة البلاغ والإجراء الإداري
create policy "Admins can update reports"
  on public.reports
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- منع حذف البلاغات من جهة العميل للحفاظ على الأثر الرقابي
revoke delete on public.reports from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. جدول سجل التدقيق الإداري (audit_logs) - للقراءة فقط للمدير، محصن من التعديل والحذف
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id, created_at desc);
create index if not exists idx_audit_logs_target on public.audit_logs (target_table, target_id);

alter table public.audit_logs enable row level security;

drop policy if exists "Admins can view audit logs" on public.audit_logs;

create policy "Admins can view audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_admin());

-- منع الإدراج والتعديل والحذف المباشر على سجل التدقيق من أي عميل (حتى المدير)
revoke insert, update, delete on public.audit_logs from public, anon, authenticated;

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  raise exception 'سجل التدقيق غير قابل للتعديل أو الحذف.';
end;
$$;

drop trigger if exists trg_prevent_audit_log_mutation on public.audit_logs;
create trigger trg_prevent_audit_log_mutation
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- دالة داخلية آمنة لكتابة سجل التدقيق (محجوبة عن الاستدعاء المباشر من العميل)
create or replace function public.write_audit_log(
  p_actor_id uuid,
  p_action text,
  p_target_table text,
  p_target_id uuid,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.audit_logs (actor_id, action, target_table, target_id, details)
  values (p_actor_id, p_action, p_target_table, p_target_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

revoke all on function public.write_audit_log(uuid, text, text, uuid, jsonb) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Triggers تلقائية لتسجيل الإجراءات الإدارية المهمة دون إمكانية تزويرها
-- ----------------------------------------------------------------------------
create or replace function public.audit_donation_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and new.hidden is distinct from old.hidden and public.is_admin() then
    perform public.write_audit_log(
      auth.uid(),
      case when new.hidden then 'donation_hidden' else 'donation_shown' end,
      'donations',
      new.id,
      jsonb_build_object('title', new.title, 'hidden', new.hidden)
    );
  elsif tg_op = 'DELETE' and public.is_admin() then
    perform public.write_audit_log(
      auth.uid(),
      'donation_deleted',
      'donations',
      old.id,
      jsonb_build_object('title', old.title, 'donor_id', old.donor_id)
    );
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_audit_donation_admin_changes on public.donations;
create trigger trg_audit_donation_admin_changes
  after update or delete on public.donations
  for each row execute function public.audit_donation_admin_changes();

create or replace function public.audit_need_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and public.is_admin() then
    if new.status is distinct from old.status then
      perform public.write_audit_log(
        auth.uid(),
        'need_status_changed',
        'needs',
        new.id,
        jsonb_build_object('title', new.title, 'old_status', old.status, 'new_status', new.status)
      );
    end if;
    if new.hidden is distinct from old.hidden then
      perform public.write_audit_log(
        auth.uid(),
        case when new.hidden then 'need_hidden' else 'need_shown' end,
        'needs',
        new.id,
        jsonb_build_object('title', new.title, 'hidden', new.hidden)
      );
    end if;
  elsif tg_op = 'DELETE' and public.is_admin() then
    perform public.write_audit_log(
      auth.uid(),
      'need_deleted',
      'needs',
      old.id,
      jsonb_build_object('title', old.title)
    );
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_audit_need_admin_changes on public.needs;
create trigger trg_audit_need_admin_changes
  after update or delete on public.needs
  for each row execute function public.audit_need_admin_changes();

create or replace function public.audit_profile_role_changes()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role then
    perform public.write_audit_log(
      auth.uid(),
      'profile_role_changed',
      'profiles',
      new.id,
      jsonb_build_object('target_user_id', new.id, 'old_role', old.role, 'new_role', new.role)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_profile_role_changes on public.profiles;
create trigger trg_audit_profile_role_changes
  after update on public.profiles
  for each row execute function public.audit_profile_role_changes();

-- ----------------------------------------------------------------------------
-- 4. دالة RPC آمنة لمراجعة البلاغات وتسجيل الإجراء في سجل التدقيق
-- ----------------------------------------------------------------------------
create or replace function public.review_report(
  p_report_id uuid,
  p_status text,
  p_admin_action text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'غير مصرح لك بمراجعة البلاغات.';
  end if;

  if p_status not in ('open', 'in_review', 'resolved', 'dismissed') then
    raise exception 'حالة البلاغ غير صالحة.';
  end if;

  update public.reports
  set status = p_status,
      admin_action = coalesce(trim(p_admin_action), ''),
      reviewed_by = v_uid,
      reviewed_at = now()
  where id = p_report_id
  returning * into v_report;

  if not found then
    raise exception 'البلاغ غير موجود.';
  end if;

  perform public.write_audit_log(
    v_uid,
    'report_reviewed',
    'reports',
    v_report.id,
    jsonb_build_object(
      'target_type', v_report.target_type,
      'target_id', v_report.target_id,
      'status', p_status,
      'admin_action', coalesce(trim(p_admin_action), '')
    )
  );

  return jsonb_build_object(
    'id', v_report.id,
    'status', v_report.status,
    'admin_action', v_report.admin_action,
    'reviewed_at', v_report.reviewed_at
  );
end;
$$;

revoke all on function public.review_report(uuid, text, text) from public, anon;
grant execute on function public.review_report(uuid, text, text) to authenticated;
