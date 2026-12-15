-- สถิติการเข้าแอป: 1 แถวต่อ 1 คนต่อ 1 วัน (เก็บแค่วันที่ ไม่เก็บเวลาหรืออุปกรณ์)
create table if not exists public.app_visits (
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
