-- ชื่อที่อยากให้เรียก และปีเกิด (จากอายุที่ผู้ใช้ใส่ ไม่บังคับ)
-- ผู้ใช้เดิมยังไม่มีชื่อ (null) → แอปจะถามครั้งเดียวตอนเปิดครั้งถัดไป
alter table public.profiles
  add column if not exists display_name text check (char_length(display_name) between 1 and 30),
  add column if not exists birth_year smallint check (birth_year between 1900 and 2100);
