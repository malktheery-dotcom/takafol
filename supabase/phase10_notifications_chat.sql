-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة العاشرة:
-- نظام الإشعارات والمحادثات المرتبطة بالتبرعات والاحتياجات + Realtime
-- ============================================================================
-- ملاحظة: هذا الملف مستقل تمامًا ولا يعدّل أي ملف SQL سابق.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. تطوير جدول الإشعارات (notifications) مع الحفاظ على التوافق الكامل مع المراحل السابقة
-- ----------------------------------------------------------------------------
alter table public.notifications
  add column if not exists related_type text not null default 'general',
  add column if not exists read_at timestamptz,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

-- منع الإدراج والحذف المباشر للإشعارات من جهة العميل (تُنشأ عبر دوال ومشغلات قاعدة البيانات فقط)
revoke insert, delete on public.notifications from public, anon, authenticated;

-- حماية حقول الإشعار الأساسية من التعديل المباشر (يُسمح للمستخدم بتحديث is_read و read_at فقط)
create or replace function public.protect_notification_immutable_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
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
    if is_db_admin then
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

-- دالة داخلية آمنة لإنشاء الإشعارات (محجوبة عن الاستدعاء المباشر من العميل)
create or replace function public.create_system_notification(
  p_user_id uuid,
  p_title text,
  p_message text,
  p_type text default 'info',
  p_related_id uuid default null,
  p_related_type text default 'general',
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if p_user_id is null then
    return null;
  end if;

  insert into public.notifications (
    user_id,
    title,
    message,
    type,
    related_id,
    related_type,
    metadata
  )
  values (
    p_user_id,
    coalesce(nullif(trim(p_title), ''), 'إشعار جديد'),
    coalesce(nullif(trim(p_message), ''), ''),
    coalesce(nullif(trim(p_type), ''), 'info'),
    p_related_id,
    coalesce(nullif(trim(p_related_type), ''), 'general'),
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_system_notification(uuid, text, text, text, uuid, text, jsonb) from public, anon, authenticated;

-- دالة RPC آمنة لتحديد إشعار أو جميع إشعارات المستخدم كمقروءة
create or replace function public.mark_notifications_read(p_notification_ids uuid[] default null)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  update public.notifications
  set is_read = true,
      read_at = coalesce(read_at, now())
  where user_id = v_uid
    and is_read = false
    and (p_notification_ids is null or id = any(p_notification_ids));

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- ----------------------------------------------------------------------------
-- 2. جدول المحادثات (conversations) المرتبط حصريًا بالتبرعات أو الاحتياجات
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  context_type text not null check (context_type in ('donation_claim', 'need_support')),
  donation_id uuid references public.donations(id) on delete cascade,
  claim_id uuid references public.donation_claims(id) on delete cascade,
  need_id uuid references public.needs(id) on delete cascade,
  participant_a uuid not null references public.profiles(id) on delete cascade,
  participant_b uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed')),
  last_message_at timestamptz not null default now(),
  last_message_preview text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_conversations_distinct_participants check (participant_a <> participant_b),
  constraint chk_conversations_context_integrity check (
    (context_type = 'donation_claim' and donation_id is not null and claim_id is not null)
    or
    (context_type = 'need_support' and need_id is not null)
  )
);

-- منع تكرار المحادثة لنفس الحجز أو لنفس الاحتياج بين نفس الطرفين
create unique index if not exists idx_conversations_unique_claim
  on public.conversations (claim_id)
  where claim_id is not null;

create unique index if not exists idx_conversations_unique_need_pair
  on public.conversations (need_id, least(participant_a, participant_b), greatest(participant_a, participant_b))
  where context_type = 'need_support' and need_id is not null;

create index if not exists idx_conversations_participant_a
  on public.conversations (participant_a, last_message_at desc);

create index if not exists idx_conversations_participant_b
  on public.conversations (participant_b, last_message_at desc);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

alter table public.conversations enable row level security;

drop policy if exists "Participants and admins can view conversations" on public.conversations;
drop policy if exists "Participants can view own conversations" on public.conversations;
create policy "Participants can view own conversations"
  on public.conversations
  for select
  to authenticated
  using (
    auth.uid() = participant_a
    or auth.uid() = participant_b
  );

-- منع الإدراج والتعديل والحذف المباشر على المحادثات من جهة العميل
revoke insert, update, delete on public.conversations from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. جدول الرسائل (messages)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 2000),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

create index if not exists idx_messages_unread
  on public.messages (conversation_id, is_read)
  where is_read = false;

alter table public.messages enable row level security;

drop policy if exists "Participants and admins can view messages" on public.messages;
drop policy if exists "Participants can view messages in own conversations" on public.messages;
drop policy if exists "Participants can send messages in open conversations" on public.messages;
drop policy if exists "Recipients can mark messages read" on public.messages;

-- قراءة الرسائل: أطراف المحادثة فقط (لا يُسمح للمدير بقراءة الرسائل الخاصة ما لم يكن طرفًا فيها)
create policy "Participants can view messages in own conversations"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (
          c.participant_a = auth.uid()
          or c.participant_b = auth.uid()
        )
    )
  );

-- إرسال الرسائل: أحد طرفي المحادثة فقط، وبشرط أن تكون المحادثة مفتوحة
create policy "Participants can send messages in open conversations"
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and is_read = false
    and read_at is null
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and c.status = 'open'
        and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
    )
  );

-- تحديث الرسالة: المستلم فقط لتحديث حالة القراءة
create policy "Recipients can mark messages read"
  on public.messages
  for update
  to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
    )
  )
  with check (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
    )
  );

-- منع حذف الرسائل من جهة العميل
revoke delete on public.messages from public, anon, authenticated;

-- حماية نص الرسالة وبيانات المرسل من التعديل بعد الإرسال
create or replace function public.protect_message_immutable_fields()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  is_db_admin boolean;
begin
  is_db_admin := (
    session_user in ('postgres', 'supabase_admin')
    and auth.uid() is null
    and coalesce(current_setting('request.jwt.claim.role', true), '') = ''
  );

  if new.id is distinct from old.id
     or new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    if is_db_admin then
      return new;
    end if;
    raise exception 'غير مصرح بتعديل نص الرسالة أو بياناتها بعد الإرسال.';
  end if;

  if new.is_read = true and old.is_read = false and new.read_at is null then
    new.read_at := now();
  elsif new.is_read = false then
    new.read_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_message_immutable_fields on public.messages;
create trigger trg_protect_message_immutable_fields
  before update on public.messages
  for each row
  execute function public.protect_message_immutable_fields();

-- عند إدراج رسالة جديدة: تحديث معاينة المحادثة وإرسال إشعار للطرف الآخر
create or replace function public.handle_new_chat_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_conv public.conversations%rowtype;
  v_recipient_id uuid;
  v_preview text;
begin
  select * into v_conv
  from public.conversations
  where id = new.conversation_id;

  if not found then
    return new;
  end if;

  v_preview := left(regexp_replace(trim(new.body), '\s+', ' ', 'g'), 120);

  update public.conversations
  set last_message_at = new.created_at,
      last_message_preview = v_preview
  where id = v_conv.id;

  if new.sender_id = v_conv.participant_a then
    v_recipient_id := v_conv.participant_b;
  else
    v_recipient_id := v_conv.participant_a;
  end if;

  perform public.create_system_notification(
    v_recipient_id,
    'رسالة جديدة في المحادثة',
    v_preview,
    'message',
    v_conv.id,
    'conversation',
    jsonb_build_object(
      'conversation_id', v_conv.id,
      'context_type', v_conv.context_type,
      'donation_id', v_conv.donation_id,
      'need_id', v_conv.need_id
    )
  );

  return new;
end;
$$;

drop trigger if exists trg_handle_new_chat_message on public.messages;
create trigger trg_handle_new_chat_message
  after insert on public.messages
  for each row
  execute function public.handle_new_chat_message();

-- ----------------------------------------------------------------------------
-- 4. دوال RPC آمنة لفتح المحادثات المرتبطة بالسياق وقراءتها وإغلاقها
-- ----------------------------------------------------------------------------

-- أ) فتح محادثة مرتبطة بتبرع وحجز/اهتمام فعلي (لا يسمح بالمحادثات العشوائية)
create or replace function public.open_donation_conversation(
  p_donation_id uuid,
  p_claim_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_don public.donations%rowtype;
  v_claim public.donation_claims%rowtype;
  v_conv public.conversations%rowtype;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_don from public.donations where id = p_donation_id;
  if not found then
    raise exception 'التبرع غير موجود.';
  end if;

  if p_claim_id is not null then
    select * into v_claim
    from public.donation_claims
    where id = p_claim_id
      and donation_id = p_donation_id
      and status in ('interested', 'coordinating', 'delivered');
  else
    select * into v_claim
    from public.donation_claims
    where donation_id = p_donation_id
      and status in ('interested', 'coordinating', 'delivered')
      and (claimer_id = v_uid or v_don.donor_id = v_uid)
    order by created_at desc
    limit 1;
  end if;

  if not found then
    raise exception 'لا يمكن بدء محادثة إلا بعد تسجيل اهتمام أو تنسيق مرتبط بهذا التبرع.';
  end if;

  if v_uid <> v_don.donor_id and v_uid <> v_claim.claimer_id then
    raise exception 'غير مصرح لك بفتح هذه المحادثة.';
  end if;

  if v_don.donor_id = v_claim.claimer_id then
    raise exception 'لا يمكن إنشاء محادثة مع نفس المستخدم.';
  end if;

  select * into v_conv
  from public.conversations
  where claim_id = v_claim.id
  limit 1;

  if not found then
    insert into public.conversations (
      context_type,
      donation_id,
      claim_id,
      need_id,
      participant_a,
      participant_b
    )
    values (
      'donation_claim',
      v_don.id,
      v_claim.id,
      v_claim.need_id,
      v_don.donor_id,
      v_claim.claimer_id
    )
    on conflict (claim_id) where claim_id is not null
    do update set updated_at = now()
    returning * into v_conv;
  end if;

  return jsonb_build_object(
    'id', v_conv.id,
    'context_type', v_conv.context_type,
    'donation_id', v_conv.donation_id,
    'claim_id', v_conv.claim_id,
    'status', v_conv.status
  );
end;
$$;

-- ب) فتح محادثة مرتبطة باحتياج (مقتصرة على الإدارة أو طرف مرتبط عبر تنسيق فعلي، مع حفظ خصوصية المحتاج)
create or replace function public.open_need_conversation(p_need_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_need public.needs%rowtype;
  v_conv public.conversations%rowtype;
  v_authorized boolean := false;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_need from public.needs where id = p_need_id;
  if not found then
    raise exception 'طلب الاحتياج غير موجود.';
  end if;

  if v_uid = v_need.requester_id then
    raise exception 'لا يمكنك فتح محادثة مع نفسك.';
  end if;

  if public.is_admin() then
    v_authorized := true;
  else
    select exists (
      select 1
      from public.donation_claims dc
      join public.donations d on d.id = dc.donation_id
      where dc.need_id = p_need_id
        and dc.status in ('interested', 'coordinating', 'delivered')
        and (dc.claimer_id = v_uid or d.donor_id = v_uid)
    ) into v_authorized;
  end if;

  if not v_authorized then
    raise exception 'غير مصرح بفتح محادثة لهذا الاحتياج بدون ارتباط تنسيقي أو إداري.';
  end if;

  select * into v_conv
  from public.conversations
  where context_type = 'need_support'
    and need_id = p_need_id
    and least(participant_a, participant_b) = least(v_uid, v_need.requester_id)
    and greatest(participant_a, participant_b) = greatest(v_uid, v_need.requester_id)
  limit 1;

  if not found then
    insert into public.conversations (
      context_type,
      need_id,
      participant_a,
      participant_b
    )
    values (
      'need_support',
      p_need_id,
      v_uid,
      v_need.requester_id
    )
    on conflict (need_id, least(participant_a, participant_b), greatest(participant_a, participant_b))
    where context_type = 'need_support' and need_id is not null
    do update set updated_at = now()
    returning * into v_conv;
  end if;

  return jsonb_build_object(
    'id', v_conv.id,
    'context_type', v_conv.context_type,
    'need_id', v_conv.need_id,
    'status', v_conv.status
  );
end;
$$;

-- ج) تحديد رسائل محادثة كمقروءة
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  if not exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and (c.participant_a = v_uid or c.participant_b = v_uid)
  ) then
    raise exception 'غير مصرح لك بالوصول إلى هذه المحادثة.';
  end if;

  update public.messages
  set is_read = true,
      read_at = coalesce(read_at, now())
  where conversation_id = p_conversation_id
    and sender_id <> v_uid
    and is_read = false;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- د) إغلاق محادثة من أحد أطرافها أو الإدارة
create or replace function public.close_conversation(p_conversation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations%rowtype;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولًا.';
  end if;

  select * into v_conv
  from public.conversations
  where id = p_conversation_id
    and (participant_a = v_uid or participant_b = v_uid or public.is_admin());

  if not found then
    raise exception 'المحادثة غير موجودة أو غير مصرح لك بإغلاقها.';
  end if;

  update public.conversations
  set status = 'closed'
  where id = p_conversation_id;

  return jsonb_build_object('id', p_conversation_id, 'status', 'closed');
end;
$$;

-- هـ) جلب محادثات المستخدم الحالي مع ملخص آمن دون كشف بيانات شخصية حساسة
create or replace function public.get_my_conversations()
returns table (
  id uuid,
  context_type text,
  donation_id uuid,
  claim_id uuid,
  need_id uuid,
  status text,
  context_title text,
  partner_label text,
  claim_status text,
  last_message_at timestamptz,
  last_message_preview text,
  unread_count bigint,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    c.id,
    c.context_type,
    c.donation_id,
    c.claim_id,
    c.need_id,
    c.status,
    case
      when c.context_type = 'donation_claim' then coalesce(d.title, 'تبرع')
      else coalesce(n.title, 'طلب احتياج')
    end as context_title,
    case
      when c.context_type = 'donation_claim' then
        case when c.participant_a = auth.uid() then 'طالب المساعدة' else 'المتبرع' end
      else
        case when n.requester_id = auth.uid() then 'جهة التنسيق / الإدارة' else 'صاحب الاحتياج' end
    end as partner_label,
    dc.status as claim_status,
    c.last_message_at,
    c.last_message_preview,
    (
      select count(*)
      from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> auth.uid()
        and m.is_read = false
    ) as unread_count,
    c.created_at
  from public.conversations c
  left join public.donations d on d.id = c.donation_id
  left join public.donation_claims dc on dc.id = c.claim_id
  left join public.needs n on n.id = c.need_id
  where auth.uid() is not null
    and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
  order by c.last_message_at desc;
$$;

revoke all on function public.open_donation_conversation(uuid, uuid) from public, anon;
grant execute on function public.open_donation_conversation(uuid, uuid) to authenticated;

revoke all on function public.open_need_conversation(uuid) from public, anon;
grant execute on function public.open_need_conversation(uuid) to authenticated;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

revoke all on function public.close_conversation(uuid) from public, anon;
grant execute on function public.close_conversation(uuid) to authenticated;

revoke all on function public.get_my_conversations() from public, anon;
grant execute on function public.get_my_conversations() to authenticated;

-- ----------------------------------------------------------------------------
-- 5. مشغلات الإشعارات التلقائية الموثوقة من قاعدة البيانات
-- ----------------------------------------------------------------------------

-- أ) أحداث الحجوزات والاهتمامات (donation_claims)
create or replace function public.notify_on_claim_events()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_don public.donations%rowtype;
  v_uid uuid := auth.uid();
  v_other_party uuid;
begin
  select * into v_don from public.donations where id = new.donation_id;
  if not found then
    return new;
  end if;

  if tg_op = 'INSERT' and new.status = 'interested' then
    perform public.create_system_notification(
      v_don.donor_id,
      'اهتمام جديد بتبرعك',
      format('سجّل أحد المستخدمين اهتمامه بتبرعك: %s', v_don.title),
      'claim_interest',
      v_don.id,
      'donation',
      jsonb_build_object('claim_id', new.id, 'donation_id', v_don.id)
    );
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'cancelled' then
      perform public.create_system_notification(
        v_don.donor_id,
        'إلغاء اهتمام أو حجز',
        format('تم إلغاء طلب المساعدة على تبرعك: %s', v_don.title),
        'claim_cancelled',
        v_don.id,
        'donation',
        jsonb_build_object('claim_id', new.id, 'donation_id', v_don.id)
      );
    elsif new.status = 'delivered' then
      if v_uid = v_don.donor_id then
        v_other_party := new.claimer_id;
      elsif v_uid = new.claimer_id then
        v_other_party := v_don.donor_id;
      else
        v_other_party := null;
      end if;

      if v_other_party is not null then
        perform public.create_system_notification(
          v_other_party,
          'تم تأكيد تسليم التبرع',
          format('تم تأكيد إتمام تسليم التبرع: %s. جزاكم الله خيرًا.', v_don.title),
          'delivery_confirmed',
          v_don.id,
          'donation',
          jsonb_build_object('claim_id', new.id, 'donation_id', v_don.id)
        );
      else
        perform public.create_system_notification(
          v_don.donor_id,
          'تم تأكيد تسليم التبرع',
          format('تم تأكيد إتمام تسليم التبرع: %s.', v_don.title),
          'delivery_confirmed',
          v_don.id,
          'donation',
          jsonb_build_object('claim_id', new.id, 'donation_id', v_don.id)
        );
        perform public.create_system_notification(
          new.claimer_id,
          'تم تأكيد تسليم التبرع',
          format('تم تأكيد إتمام تسليم التبرع: %s.', v_don.title),
          'delivery_confirmed',
          v_don.id,
          'donation',
          jsonb_build_object('claim_id', new.id, 'donation_id', v_don.id)
        );
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_claim_events on public.donation_claims;
create trigger trg_notify_on_claim_events
  after insert or update on public.donation_claims
  for each row
  execute function public.notify_on_claim_events();

-- ب) أحداث تغيير حالة الاحتياج (needs) - دون تكرار إشعار المساهمة الجزئية الموجود في contribute_to_need
create or replace function public.notify_on_need_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status
     and new.status in ('معتمد', 'جارٍ التنسيق', 'جارٍ توفير المساعدة') then
    perform public.create_system_notification(
      new.requester_id,
      'تحديث حالة طلب الاحتياج',
      format('تغيّرت حالة طلبك (%s) إلى: %s', coalesce(nullif(new.title, ''), new.type), new.status),
      'need_status',
      new.id,
      'need',
      jsonb_build_object('need_id', new.id, 'old_status', old.status, 'new_status', new.status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_need_status_change on public.needs;
create trigger trg_notify_on_need_status_change
  after update on public.needs
  for each row
  execute function public.notify_on_need_status_change();

-- ج) أحداث مراجعة البلاغات (reports)
create or replace function public.notify_on_report_review()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status_label text;
begin
  if new.status is distinct from old.status
     and new.status in ('in_review', 'resolved', 'dismissed') then
    v_status_label := case new.status
      when 'in_review' then 'قيد المراجعة'
      when 'resolved' then 'تمت المعالجة'
      when 'dismissed' then 'مرفوض'
      else new.status
    end;

    perform public.create_system_notification(
      new.reporter_id,
      'تحديث على بلاغك',
      format('تم تحديث حالة بلاغك إلى: %s', v_status_label),
      'report_update',
      new.id,
      'report',
      jsonb_build_object('report_id', new.id, 'status', new.status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_report_review on public.reports;
create trigger trg_notify_on_report_review
  after update on public.reports
  for each row
  execute function public.notify_on_report_review();

-- ----------------------------------------------------------------------------
-- 6. تفعيل Supabase Realtime بشكل آمن (متوافق مع سياسات RLS)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
      alter publication supabase_realtime add table public.notifications;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
    ) then
      alter publication supabase_realtime add table public.conversations;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;
  end if;
end $$;
