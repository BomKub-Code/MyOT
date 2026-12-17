-- วันเงินออกที่เลื่อนเฉพาะบางเดือน: {"2026-12": "2026-12-29"} (เดือนของรอบ → วันเงินออก) และรับวันที่ 29–30 (ไม่แก้ข้อมูลเดิม)
alter table public.profiles
  add column if not exists payday_overrides jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payday_overrides) = 'object');

alter table public.profiles drop constraint if exists profiles_payday_check;
alter table public.profiles add constraint profiles_payday_check check (payday between 1 and 30);
