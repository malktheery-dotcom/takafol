-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة 17: تدقيق المخطط، تنظيف الدوال المهجورة،
-- تحسين الفهارس، والتحقق من صلاحيات تنفيذ دوال RPC للإنتاج
-- (ملف مستقل غير تدميري للمراجعة والتنفيذ اليدوي في Supabase SQL Editor)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. إزالة الدوال المهجورة أو المستبدلة بأمان (غير مستخدمة في script.js أو Triggers)
-- ----------------------------------------------------------------------------
drop function if exists public.open_need_conversation(uuid);
drop function if exists public.contribute_to_need(uuid, integer);
drop function if exists public.bootstrap_initial_admin(uuid);

-- ----------------------------------------------------------------------------
-- 2. فهارس الأداء الإنتاجية (Idempotent Verification & Performance Indexes)
-- ----------------------------------------------------------------------------
-- ملاحظة: جدول donations لا يحتوي على عمود status بل يعتمد على hidden و delivery_confirmed
create index if not exists idx_donations_hidden_delivery_created
  on public.donations (hidden, delivery_confirmed, created_at desc);

create index if not exists idx_donations_donor_id
  on public.donations (donor_id);

create index if not exists idx_needs_status_hidden_created
  on public.needs (status, hidden, created_at desc);

create index if not exists idx_needs_requester_id
  on public.needs (requester_id);

create index if not exists idx_notifications_user_is_read
  on public.notifications (user_id, is_read);

create index if not exists idx_reports_status
  on public.reports (status);

create index if not exists idx_audit_logs_created_at_desc
  on public.audit_logs (created_at desc);

-- ----------------------------------------------------------------------------
-- 3. التحقق من صلاحيات تنفيذ دوال RPC النشطة (Least-Privilege Enforcement)
-- ----------------------------------------------------------------------------
-- جميع دوال RPC الخاصة بالمستخدمين المسجلين والإدارة تُحجب عن PUBLIC و ANON
-- وتُمنح حصريًا لدور authenticated (مع إبقاء فحص رقم الجوال متاحًا قبل التسجيل).

revoke all on function public.admin_bulk_delete_reports(text) from public, anon;
grant execute on function public.admin_bulk_delete_reports(text) to authenticated;

revoke all on function public.admin_clear_old_audit_logs(integer) from public, anon;
grant execute on function public.admin_clear_old_audit_logs(integer) to authenticated;

revoke all on function public.admin_create_donor_need_link(uuid, uuid, uuid, jsonb, text, text, text) from public, anon;
grant execute on function public.admin_create_donor_need_link(uuid, uuid, uuid, jsonb, text, text, text) to authenticated;

revoke all on function public.admin_delete_member(uuid) from public, anon;
grant execute on function public.admin_delete_member(uuid) to authenticated;

revoke all on function public.admin_delete_report(uuid) from public, anon;
grant execute on function public.admin_delete_report(uuid) to authenticated;

revoke all on function public.admin_get_audit_logs(integer) from public, anon;
grant execute on function public.admin_get_audit_logs(integer) to authenticated;

revoke all on function public.admin_get_linking_data() from public, anon;
grant execute on function public.admin_get_linking_data() to authenticated;

revoke all on function public.admin_get_reports() from public, anon;
grant execute on function public.admin_get_reports() to authenticated;

revoke all on function public.admin_list_members() from public, anon;
grant execute on function public.admin_list_members() to authenticated;

revoke all on function public.admin_set_member_permissions(uuid, jsonb) from public, anon;
grant execute on function public.admin_set_member_permissions(uuid, jsonb) to authenticated;

revoke all on function public.admin_take_report_action(uuid, text, text) from public, anon;
grant execute on function public.admin_take_report_action(uuid, text, text) to authenticated;

revoke all on function public.admin_update_member_profile(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_update_member_profile(uuid, text, text, text, text, text, text) to authenticated;

revoke all on function public.cancel_help_interest(uuid) from public, anon;
grant execute on function public.cancel_help_interest(uuid) to authenticated;

-- دالة التحقق من توفر رقم الجوال تُستخدم أثناء إنشاء الحساب قبل تسجيل الدخول
revoke all on function public.check_phone_available(text) from public;
grant execute on function public.check_phone_available(text) to anon, authenticated;

revoke all on function public.close_conversation(uuid) from public, anon;
grant execute on function public.close_conversation(uuid) to authenticated;

revoke all on function public.confirm_claim_delivery(uuid) from public, anon;
grant execute on function public.confirm_claim_delivery(uuid) to authenticated;

revoke all on function public.confirm_help_coordination(uuid, integer) from public, anon;
grant execute on function public.confirm_help_coordination(uuid, integer) to authenticated;

revoke all on function public.contribute_to_need(uuid, integer, text) from public, anon;
grant execute on function public.contribute_to_need(uuid, integer, text) to authenticated;

revoke all on function public.get_authorized_donation_location(uuid) from public, anon;
grant execute on function public.get_authorized_donation_location(uuid) to authenticated;

revoke all on function public.get_authorized_need_location(uuid) from public, anon;
grant execute on function public.get_authorized_need_location(uuid) to authenticated;

revoke all on function public.get_my_conversations() from public, anon;
grant execute on function public.get_my_conversations() to authenticated;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

revoke all on function public.open_donation_conversation(uuid, uuid) from public, anon;
grant execute on function public.open_donation_conversation(uuid, uuid) to authenticated;

revoke all on function public.register_help_interest(uuid) from public, anon;
grant execute on function public.register_help_interest(uuid) to authenticated;

revoke all on function public.review_need_contribution(uuid, text, text) from public, anon;
grant execute on function public.review_need_contribution(uuid, text, text) to authenticated;

revoke all on function public.review_report(uuid, text, text) from public, anon;
grant execute on function public.review_report(uuid, text, text) to authenticated;

revoke all on function public.update_own_phone_auth(text) from public, anon;
grant execute on function public.update_own_phone_auth(text) to authenticated;
