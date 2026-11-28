-- ============================================================================
-- منصة تكافل (Takafol) - المرحلة الأولى: مخطط قاعدة البيانات (PostgreSQL / Supabase)
-- ============================================================================

-- تفعيل امتداد UUID
create extension if not exists "pgcrypto";

-- 1. جدول الملفات الشخصية والصلاحيات (profiles)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text default '',
  governorate text default '',
  district text default '',
  role text not null default 'user' check (role in ('user', 'donor', 'volunteer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. جدول التبرعات (donations)
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  type text not null check (type in ('طعام', 'ملابس', 'أثاث', 'أجهزة', 'مستلزمات', 'أخرى')),
  description text not null,
  quantity integer not null check (quantity >= 1),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0 and reserved_quantity <= quantity),
  governorate text not null,
  district text not null,
  delivery_method text not null,
  expiry_date date not null,
  image_url text default '',
  hidden boolean not null default false,
  delivery_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. جدول الاحتياجات (needs)
create table if not exists public.needs (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  type text not null check (type in ('طعام', 'ملابس', 'أثاث', 'أجهزة', 'مستلزمات', 'أخرى')),
  description text not null,
  quantity integer not null check (quantity >= 1),
  fulfilled_quantity integer not null default 0 check (fulfilled_quantity >= 0 and fulfilled_quantity <= quantity),
  governorate text not null,
  district text not null,
  urgency text not null default 'متوسط' check (urgency in ('عاجل جدًا', 'عاجل', 'متوسط', 'عادي')),
  status text not null default 'قيد المراجعة' check (
    status in ('قيد المراجعة', 'معتمد', 'جارٍ التنسيق', 'جارٍ توفير المساعدة', 'اكتمل جزئيًا', 'اكتملت الحاجة')
  ),
  allow_partial boolean not null default true,
  image_url text default '',
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. جدول طلبات المساعدة والحجوزات (donation_claims)
create table if not exists public.donation_claims (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  claimer_id uuid not null references public.profiles(id) on delete cascade,
  need_id uuid references public.needs(id) on delete set null,
  quantity_requested integer not null default 1 check (quantity_requested >= 1),
  status text not null default 'interested' check (status in ('interested', 'coordinating', 'delivered', 'cancelled')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- منع تكرار الحجز النشط لنفس التبرع من نفس المستخدم
create unique index if not exists idx_unique_active_claim
  on public.donation_claims (donation_id, claimer_id)
  where status in ('interested', 'coordinating');

-- 5. جدول المتطوعين (volunteers)
create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null,
  region text not null,
  volunteer_type text not null,
  availability text not null,
  created_at timestamptz not null default now()
);

-- 6. جدول الإشعارات (notifications)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  is_read boolean not null default false,
  related_id uuid,
  created_at timestamptz not null default now()
);

-- فهارس لتحسين أداء البحث والمطابقة
create index if not exists idx_donations_type_gov on public.donations (type, governorate) where hidden = false;
create index if not exists idx_needs_type_gov_status on public.needs (type, governorate, status) where hidden = false;
create index if not exists idx_claims_donation on public.donation_claims (donation_id);
create index if not exists idx_claims_claimer on public.donation_claims (claimer_id);
create index if not exists idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

-- دالة لتحديث updated_at تلقائيًا
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_donations_updated_at on public.donations;
create trigger trg_donations_updated_at before update on public.donations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_needs_updated_at on public.needs;
create trigger trg_needs_updated_at before update on public.needs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_claims_updated_at on public.donation_claims;
create trigger trg_claims_updated_at before update on public.donation_claims
  for each row execute function public.set_updated_at();

-- إنشاء ملف شخصي تلقائيًا عند تسجيل مستخدم جديد في Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'user');
  -- منع تعيين صلاحية admin من جهة العميل
  if requested_role not in ('user', 'donor', 'volunteer') then
    requested_role := 'user';
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    requested_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- تفعيل RLS افتراضيًا على جميع الجداول (تُضاف السياسات التفصيلية في phase2 و phase3)
alter table public.profiles enable row level security;
alter table public.donations enable row level security;
alter table public.needs enable row level security;
alter table public.donation_claims enable row level security;
alter table public.volunteers enable row level security;
alter table public.notifications enable row level security;
