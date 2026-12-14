-- ค่าแรงรายวัน: ผู้ใช้เลือกได้ว่ารับเงินเดือนหรือค่าแรงรายวัน (ข้อมูลเดิมเป็นรายเดือน)
alter table public.profiles
  add column if not exists pay_type text not null default 'monthly'
  check (pay_type in ('monthly', 'daily'));

-- เรท 2 เท่า (สองแรง): ชั่วโมงเพิ่มอีกช่อง ข้อมูลเดิมเป็น 0
alter table public.ot_entries
  add column if not exists hours_2 numeric(4, 1) not null default 0
  check (hours_2 between 0 and 24);
