-- เงินเดือนตามช่วงเวลา: เก็บการเปลี่ยนเงินเดือนแต่ละรอบ (ค่า salary เดิมกลายเป็นเงินเดือนตั้งต้น)
alter table public.profiles
  add column if not exists salary_changes jsonb not null default '[]'::jsonb
  check (jsonb_typeof(salary_changes) = 'array');
