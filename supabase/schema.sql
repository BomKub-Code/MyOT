-- บันทึก OT · โครงสร้างฐานข้อมูลเวอร์ชันแรก
-- วิธีใช้: Supabase Dashboard › SQL Editor › New query › วางทั้งไฟล์ › Run

-- ข้อมูลรายได้หลักของผู้ใช้ (1 แถวต่อ 1 คน)
create table public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 30), -- ชื่อที่อยากให้เรียก
  birth_year  smallint check (birth_year between 1900 and 2100),         -- ปีเกิด ค.ศ. จากอายุ (ไม่บังคับ)
  -- monthly = เงินเดือน, daily = ค่าแรงรายวัน (salary คือค่าแรงต่อวัน)
  pay_type    text not null default 'monthly' check (pay_type in ('monthly', 'daily')),
  -- วันทำงานปกติ: ใช้ตั้งสถานะวันในหน้าบันทึก และนับวันที่ยังไม่บันทึกของคนรายวัน
  work_week   text not null default 'mon-fri' check (work_week in ('mon-fri', 'mon-sat')),
  salary      numeric(12, 2) not null check (salary >= 0),             -- เงินเดือน/ค่าแรงต่อวัน ตั้งต้น
  -- เงินเดือนใหม่ที่ใช้ตั้งแต่วันเริ่มรอบ เช่น [{"from":"2026-12-21","salary":19000}]
  salary_changes jsonb not null default '[]'::jsonb check (jsonb_typeof(salary_changes) = 'array'),
  cutoff_day  smallint check (cutoff_day between 1 and 28), -- null = ตัดรอบสิ้นเดือน
  -- วันตัดรอบที่เลื่อนเฉพาะบางเดือน เช่น {"2026-12": "2026-12-18"}
  cutoff_overrides jsonb not null default '{}'::jsonb check (jsonb_typeof(cutoff_overrides) = 'object'),
  payday      smallint check (payday between 1 and 28),     -- null = จ่ายสิ้นเดือน
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- รายได้อื่น ๆ ที่ผู้ใช้ตั้งชื่อเอง เช่น ค่าความรู้ ค่ากะ ค่าอาหาร
create table public.income_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  amount      numeric(12, 2) not null default 0 check (amount >= 0),
  per_day     boolean not null default false, -- true = จ่ายต่อวันทำงาน, false = ต่อเดือน
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now()
);
create index income_items_user_idx on public.income_items (user_id);

-- บันทึกรายวัน (1 แถวต่อ 1 วันต่อ 1 คน)
create table public.ot_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  work_date   date not null,
  status      text not null default 'work' check (status in ('work', 'off', 'leave')),
  hours_15    numeric(6, 4) not null default 0 check (hours_15 between 0 and 24), -- เรท 1.5 เท่า
  hours_1     numeric(6, 4) not null default 0 check (hours_1 between 0 and 24),  -- เรท 1 เท่า
  hours_2     numeric(6, 4) not null default 0 check (hours_2 between 0 and 24),  -- เรท 2 เท่า (สองแรง)
  hours_3     numeric(6, 4) not null default 0 check (hours_3 between 0 and 24),  -- เรท 3 เท่า
  note        text check (char_length(note) <= 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, work_date)
);

-- Row Level Security: ทุกคนเห็นและแก้ได้เฉพาะข้อมูลของตัวเอง
alter table public.profiles     enable row level security;
alter table public.income_items enable row level security;
alter table public.ot_entries   enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own income items" on public.income_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own ot entries" on public.ot_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
