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
  -- รายการหักที่ใช้ตั้งแต่วันเริ่มรอบ เช่น [{"from":"2026-11-21","sso":"auto","fund":{"unit":"percent","value":3},"others":[{"name":"กยศ.","amount":700}]}]
  deductions  jsonb not null default '[]'::jsonb check (jsonb_typeof(deductions) = 'array'),
  cutoff_day  smallint check (cutoff_day between 1 and 28), -- null = ตัดรอบสิ้นเดือน
  -- วันตัดรอบที่เลื่อนเฉพาะบางเดือน เช่น {"2026-12": "2026-12-18"}
  cutoff_overrides jsonb not null default '{}'::jsonb check (jsonb_typeof(cutoff_overrides) = 'object'),
  payday      smallint check (payday between 1 and 30),     -- null = จ่ายสิ้นเดือน
  -- วันเงินออกที่เลื่อนเฉพาะบางเดือน เช่น {"2026-12": "2026-12-29"}
  payday_overrides jsonb not null default '{}'::jsonb check (jsonb_typeof(payday_overrides) = 'object'),
  -- เงินที่เข้าจริงของแต่ละรอบ เช่น {"2026-12": {"total": 18500, "lines": {"hours15": 20}}}
  actual_pay  jsonb not null default '{}'::jsonb check (jsonb_typeof(actual_pay) = 'object'),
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

-- อันดับ: เข้าร่วมเองเท่านั้น (ไม่มีแถว = ไม่มีใครเห็นอะไรของคนนั้นเลย)
create table if not exists public.leaderboard_members (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 30), -- ชื่อที่แสดงในอันดับ แยกจากชื่อในโปรไฟล์
  joined_on     date not null default ((now() at time zone 'Asia/Bangkok')::date)         -- เปิดเผยตั้งแต่ต้นเดือนนี้ ก่อนหน้านั้นไม่แสดง
);

-- ตารางนี้แต่ละคนเห็นและแก้ได้เฉพาะแถวตัวเอง รายชื่อรวมดูได้ผ่านฟังก์ชันด้านล่างเท่านั้น
alter table public.leaderboard_members enable row level security;

drop policy if exists "own leaderboard membership" on public.leaderboard_members;
create policy "own leaderboard membership" on public.leaderboard_members
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.leaderboard_members from anon, authenticated;
grant select, delete on public.leaderboard_members to authenticated;
grant insert (user_id, display_name), update (user_id, display_name) on public.leaderboard_members to authenticated; -- แก้ joined_on เองไม่ได้

-- เช็กอินรายวัน: 1 แถวต่อ 1 คนต่อ 1 วัน ได้แต้มครั้งเดียว · ลบหรือแก้บันทึก OT แล้วแถวนี้ยังอยู่
create table public.daily_checkins (
  user_id     uuid not null references auth.users (id) on delete cascade,
  check_date  date not null,
  primary key (user_id, check_date)
);

alter table public.daily_checkins enable row level security;

create policy "read own checkins" on public.daily_checkins
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- เพิ่มได้เฉพาะ "วันนี้" ตามเวลาไทยของเซิร์ฟเวอร์ (เผื่อเมื่อวาน สำหรับส่งตามหลังเน็ตกลับมา) · แก้หรือลบไม่ได้
create policy "add own checkins" on public.daily_checkins
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and check_date between (now() at time zone 'Asia/Bangkok')::date - 1 and (now() at time zone 'Asia/Bangkok')::date
  );

revoke all on public.daily_checkins from anon, authenticated;
grant select, insert on public.daily_checkins to authenticated;

-- อันดับของเดือน (p_month 1–12) หรือทั้งปี (p_month = null) · 50 อันดับแรก + แถวของตัวเอง
-- ข้ามกฎ "เห็นเฉพาะของตัวเอง" เพื่อรวมแต้ม จึงต้องคืนเฉพาะผลรวม ห้ามเพิ่ม user_id เงิน วันลา หมายเหตุ หรือรายวัน
-- แต้ม: วันทำงานละ 10 + OT ชม. ละ 2 นับ OT ไม่เกินวันละ 4 ชม. + เช็กอินวันละ 5 (ตรงกับ src/domain/leaderboard.ts)
create or replace function public.get_leaderboard(p_year integer, p_month integer default null)
returns table (
  place         integer,
  display_name  text,
  avatar_kind   text,    -- face หรือ letter เท่านั้น รูปถ่ายไม่แสดง
  avatar_color  text,
  level         integer,
  points        integer,
  ot_hours      numeric,
  is_me         boolean,
  players       integer  -- จำนวนคนที่มีแต้มในช่วงนี้
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me      uuid := (select auth.uid());
  today   date := (now() at time zone 'Asia/Bangkok')::date;
  from_d  date;
  to_d    date;
begin
  if me is null or not exists (select 1 from public.leaderboard_members m where m.user_id = me) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_year is null or p_year not between 2000 and 2200 or p_month not between 1 and 12 then
    raise exception 'bad period' using errcode = '22023';
  end if;
  from_d := make_date(p_year, coalesce(p_month, 1), 1);
  to_d := least(today, (from_d + case when p_month is null then interval '1 year' else interval '1 month' end - interval '1 day')::date);

  return query
  with days as (
    select e.user_id, e.work_date, m.joined_on,
           e.hours_15 + e.hours_1 + e.hours_2 + e.hours_3 as hours
    from public.ot_entries e
    join public.leaderboard_members m on m.user_id = e.user_id
    where e.work_date <= today -- วันที่ลงล่วงหน้ายังไม่ได้แต้ม
      and (e.status = 'work' or (e.status = 'off' and e.hours_15 + e.hours_1 + e.hours_2 + e.hours_3 > 0))
  ),
  scored as (
    select d.user_id, d.work_date as on_date, d.joined_on, d.hours,
           10 + d.hours * 2 as all_points, 10 + least(d.hours, 4) * 2 as rank_points
    from days d
    union all
    select c.user_id, c.check_date, m.joined_on, 0, 5, 5
    from public.daily_checkins c
    join public.leaderboard_members m on m.user_id = c.user_id
    where c.check_date <= today
  ),
  totals as (
    select s.user_id,
           floor(sum(s.all_points) + 0.000001) as all_points -- แต้ม Level: นับทุกวัน ไม่จำกัด OT
    from scored s
    group by s.user_id
  ),
  period as (
    select s.user_id,
           floor(sum(s.rank_points) + 0.000001)::integer as points,
           round(sum(s.hours), 2) as ot_hours
    from scored s
    where s.on_date between greatest(from_d, date_trunc('month', s.joined_on)::date) and to_d
    group by s.user_id
  ),
  ranked as (
    select p.*, rank() over (order by p.points desc)::integer as place, (count(*) over ())::integer as players,
           row_number() over (order by p.points desc, p.ot_hours desc, p.user_id) as nth -- แต้มเท่ากันได้ที่เดียวกัน แต่ส่งไม่เกิน 50 แถว
    from period p
  )
  select r.place, m.display_name,
         case when pr.avatar ->> 'kind' in ('letter', 'photo', 'google') then 'letter' else 'face' end,
         pr.avatar ->> 'color',
         (select max(n)::integer from generate_series(1, 100) n where round(power((n - 1)::numeric, 1.5)) * 10 <= t.all_points),
         r.points, r.ot_hours, r.user_id = me, r.players
  from ranked r
  join totals t on t.user_id = r.user_id
  join public.leaderboard_members m on m.user_id = r.user_id
  left join public.profiles pr on pr.user_id = r.user_id
  where r.nth <= 50 or r.user_id = me
  order by r.nth;
end;
$$;

revoke all on function public.get_leaderboard(integer, integer) from public, anon;
grant execute on function public.get_leaderboard(integer, integer) to authenticated;
