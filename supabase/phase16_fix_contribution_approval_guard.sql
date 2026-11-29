-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة السادسة عشرة:
-- إصلاح حماية تحديث الإشعارات عند اعتماد أو رفض المساهمات (review_need_contribution)
-- ============================================================================
-- تنبيه: يرجى مراجعة هذا الملف وتنفيذه في Supabase SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تحديث دالة حماية حقول الإشعار الثابتة للسماح بالتحديث من دوال النظام الآمنة
-- ----------------------------------------------------------------------------
create or replace function public.protect_notification_immutable_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
  is_trusted_system boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
  );

  is_trusted_system := (
    current_setting('takafol.bypass_notification_guard', true) = 'on'
    and current_user in ('postgres', 'supabase_admin')
    and pg_trigger_depth() > 0
  );

  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.title is distinct from old.title
     or new.message is distinct from old.message
     or new.type is distinct from old.type
     or new.related_id is distinct from old.related_id
     or new.related_type is distinct from old.related_type
     or new.metadata is distinct from old.metadata
     or new.created_at is distinct from old.created_at then
    if is_db_admin or is_trusted_system then
      return new;
    end if;
    raise exception 'غير مصرح بتعديل محتوى الإشعار؛ يمكن فقط تحديث حالة القراءة.';
  end if;

  if new.is_read = true and old.is_read = false and new.read_at is null then
    new.read_at := now();
  elsif new.is_read = false then
    new.read_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_notification_immutable_fields on public.notifications;
create trigger trg_protect_notification_immutable_fields
  before update on public.notifications
  for each row
  execute function public.protect_notification_immutable_fields();

-- ----------------------------------------------------------------------------
-- 2. تحديث دالة اعتماد أو رفض طلب المساهمة لتفعيل تجاوز حارس الإشعارات بأمان
-- ----------------------------------------------------------------------------
create or replace function public.review_need_contribution(
  p_contribution_id uuid,
  p_decision text,
  p_review_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_contrib public.need_contributions%rowtype;
  v_need public.needs%rowtype;
  v_remaining integer;
  v_new_fulfilled integer;
  v_new_status text;
  v_clean_notes text := btrim(coalesce(p_review_notes, ''));
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if not (public.is_admin() or public.has_permission('can_view_contribution_alerts')) then
    raise exception 'غير مصرح لك باعتماد أو رفض المساهمات.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'القرار غير صالح (يجب أن يكون approved أو rejected).';
  end if;

  select * into v_contrib
  from public.need_contributions
  where id = p_contribution_id
  for update;

  if not found then
    raise exception 'طلب المساهمة غير موجود.';
  end if;

  if v_contrib.status <> 'pending' then
    raise exception 'تمت معالجة طلب المساهمة هذا مسبقًا (%).', v_contrib.status;
  end if;

  select * into v_need
  from public.needs
  where id = v_contrib.need_id
  for update;

  if not found then
    raise exception 'الاحتياج المرتبط غير موجود.';
  end if;

  if p_decision = 'approved' then
    v_remaining := greatest(0, v_need.quantity - v_need.fulfilled_quantity);
    if v_remaining <= 0 or v_need.status = 'اكتملت الحاجة' then
      raise exception 'اكتملت هذه الحاجة بالفعل ولا يمكن اعتماد مساهمة إضافية.';
    end if;

    if v_contrib.amount > v_remaining then
      raise exception 'الكمية المتبقية في الاحتياج (%) أقل من كمية المساهمة (%).', v_remaining, v_contrib.amount;
    end if;

    v_new_fulfilled := v_need.fulfilled_quantity + v_contrib.amount;
    if v_new_fulfilled >= v_need.quantity then
      v_new_fulfilled := v_need.quantity;
      v_new_status := 'اكتملت الحاجة';
    else
      v_new_status := 'اكتمل جزئيًا';
    end if;

    perform set_config('takafol.bypass_field_guard', 'on', true);

    update public.needs
    set fulfilled_quantity = v_new_fulfilled,
        status = v_new_status
    where id = v_need.id;

    update public.need_contributions
    set status = 'approved',
        reviewed_by = v_uid,
        reviewed_at = now(),
        review_notes = v_clean_notes
    where id = p_contribution_id;

    -- إشعار المتبرع المساهم بالاعتماد
    perform public.create_system_notification(
      v_contrib.contributor_id,
      'تمت الموافقة على مساهمتك!',
      format('تم اعتماد مساهمتك بكمية (%s) في الاحتياج "%s". جزاك الله خيرًا!', v_contrib.amount, v_need.title),
      'contribution_approved',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );

    -- إشعار صاحب الاحتياج بالمساهمة المعتمدة
    perform public.create_system_notification(
      v_need.requester_id,
      'مساهمة جديدة معتمدة في احتياجك',
      format('تم اعتماد مساهمة بكمية (%s) لطلبك: %s', v_contrib.amount, v_need.title),
      'need_contribution',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );
  else
    update public.need_contributions
    set status = 'rejected',
        reviewed_by = v_uid,
        reviewed_at = now(),
        review_notes = v_clean_notes
    where id = p_contribution_id;

    -- إشعار المتبرع المساهم بالرفض
    perform public.create_system_notification(
      v_contrib.contributor_id,
      'تم رفض طلب المساهمة',
      format(
        'تم رفض طلب مساهمتك بكمية (%s) في الاحتياج "%s".%s',
        v_contrib.amount,
        v_need.title,
        case when v_clean_notes <> '' then ' السبب: ' || v_clean_notes else '' end
      ),
      'contribution_rejected',
      v_need.id,
      'need',
      jsonb_build_object('contribution_id', p_contribution_id, 'need_id', v_need.id, 'amount', v_contrib.amount)
    );
  end if;

  -- تفعيل متغير الجلسة لتجاوز حارس الإشعارات وتحديث metadata الخاصة بحالة المساهمة
  perform set_config('takafol.bypass_notification_guard', 'on', true);

  update public.notifications
  set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
        'contribution_status', p_decision,
        'reviewed_by', v_uid,
        'reviewed_at', now()
      ),
      is_read = true,
      read_at = coalesce(read_at, now())
  where related_id = p_contribution_id
    and related_type = 'need_contribution';

  perform public.write_audit_log(
    v_uid,
    case when p_decision = 'approved' then 'contribution_approved' else 'contribution_rejected' end,
    'need_contributions',
    p_contribution_id,
    jsonb_build_object('need_id', v_need.id, 'amount', v_contrib.amount, 'decision', p_decision)
  );

  return jsonb_build_object(
    'status', p_decision,
    'contribution_id', p_contribution_id,
    'need_id', v_need.id,
    'fulfilled_quantity', coalesce(v_new_fulfilled, v_need.fulfilled_quantity),
    'need_status', coalesce(v_new_status, v_need.status)
  );
end;
$$;

revoke all on function public.review_need_contribution(uuid, text, text) from public, anon;
grant execute on function public.review_need_contribution(uuid, text, text) to authenticated;
