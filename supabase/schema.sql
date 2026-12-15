-- บันทึก OT · โครงสร้างฐานข้อมูลเวอร์ชันแรก
-- วิธีใช้: Supabase Dashboard › SQL Editor › New query › วางทั้งไฟล์ › Run

-- ข้อมูลรายได้หลักของผู้ใช้ (1 แถวต่อ 1 คน)
create table public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 30), -- ชื่อที่อยากให้เรียก
  birth_year  smallint check (birth_year between 1900 and 2100),         -- ปีเกิด ค.ศ. จากอายุ (ไม่บังคับ)
  birth_date  date,                                                       -- วันเกิด (ไม่บังคับ)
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
  leave_paid  boolean, -- วันลาได้เงินไหม · null = ลงไว้ก่อนแยกประเภท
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
-- ลบบัญชีโดยผู้ใช้เอง + แบบสอบถามตอนลบ (ไม่ผูกกับตัวผู้ใช้)

-- แบบสอบถาม: ไม่มี user_id · เปิด RLS โดยไม่มี policy → แอปอ่าน/เขียนตรงไม่ได้ เขียนได้ผ่านฟังก์ชันด้านล่างเท่านั้น
create table if not exists public.account_deletion_feedback (
  id          bigint generated always as identity primary key,
  reasons     text[] not null default '{}',
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now()
);
alter table public.account_deletion_feedback enable row level security;

-- ลบผู้ใช้ที่ล็อกอินอยู่ใน auth.users → profiles, income_items, ot_entries ลบตาม (on delete cascade)
create or replace function public.delete_my_account(reasons text[] default '{}', note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if coalesce(array_length(reasons, 1), 0) > 0 or nullif(trim(note), '') is not null then
    insert into public.account_deletion_feedback (reasons, note)
    values (coalesce(reasons, '{}'), left(nullif(trim(note), ''), 500));
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account(text[], text) from public, anon;
grant execute on function public.delete_my_account(text[], text) to authenticated;

-- สถิติการเข้าแอป: 1 แถวต่อ 1 คนต่อ 1 วัน (เก็บแค่วันที่ ไม่เก็บเวลาหรืออุปกรณ์)
create table public.app_visits (
  user_id     uuid not null references auth.users (id) on delete cascade,
  visit_date  date not null, -- วันที่ตามเวลาเครื่องของผู้ใช้
  primary key (user_id, visit_date)
);

-- ผู้ใช้เห็นและเพิ่มได้เฉพาะของตัวเอง แก้หรือลบไม่ได้ (ลบบัญชีแล้วลบตาม)
alter table public.app_visits enable row level security;

create policy "read own visits" on public.app_visits
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "add own visits" on public.app_visits
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.app_visits from anon, authenticated;
grant select, insert on public.app_visits to authenticated;

-- รูปโปรไฟล์: แบบที่เลือก เช่น {"kind": "face", "color": "green"} · null = ค่าเริ่มต้น
alter table public.profiles
  add column if not exists avatar jsonb check (avatar is null or jsonb_typeof(avatar) = 'object');

-- รูปที่ผู้ใช้อัปโหลดเอง: คนละ 1 รูป ย่อเป็น JPEG 256×256 ในเครื่องก่อนส่ง (ปกติ 10–30 KB)
-- เก็บในตารางแทนที่เก็บไฟล์ เพื่อให้ลบตามบัญชีแน่นอน (on delete cascade)
create table if not exists public.avatar_images (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  image       text not null check (image like 'data:image/jpeg;base64,%' and length(image) <= 140000), -- ไม่เกินราว 100 KB
  updated_at  timestamptz not null default now()
);

-- ตอนนี้เห็นได้เฉพาะเจ้าของ
alter table public.avatar_images enable row level security;

create policy "own avatar image" on public.avatar_images
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.avatar_images from anon, authenticated;
grant select, insert, update, delete on public.avatar_images to authenticated;

-- เพศ (ไม่บังคับ) ใช้ดูภาพรวมผู้ใช้ · null = ไม่ระบุ
alter table public.profiles
  add column if not exists gender text check (gender in ('male', 'female', 'other'));
