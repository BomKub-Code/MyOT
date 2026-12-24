-- เงินที่เข้าจริงของแต่ละรอบ (ผู้ใช้กรอกจากสลิป) เช่น {"2026-12": {"total": 18500, "lines": {"hours15": 20}}}
alter table public.profiles
  add column if not exists actual_pay jsonb not null default '{}'::jsonb
  check (jsonb_typeof(actual_pay) = 'object');
