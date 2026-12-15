-- ลาได้เงิน / ลาไม่ได้เงิน · null = ลงไว้ก่อนแยกประเภท (รายเดือนนับว่าได้เงิน รายวันนับว่าไม่ได้ ยอดเดิมไม่เปลี่ยน)
alter table public.ot_entries
  add column if not exists leave_paid boolean;

-- วันเกิด (ไม่บังคับ) แอปคิดอายุให้ · birth_year ยังเก็บไว้ สำหรับผู้ใช้เดิมที่เคยใส่แค่อายุ
alter table public.profiles
  add column if not exists birth_date date;
