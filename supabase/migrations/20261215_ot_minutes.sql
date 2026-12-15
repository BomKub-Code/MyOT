-- โอทีละเอียดถึงนาที: ขยายชั่วโมงจากทศนิยม 1 ตำแหน่ง เป็น 4 ตำแหน่ง (5 นาที = 0.0833 ชม.)
-- ค่าเดิมไม่เปลี่ยน (2.5 → 2.5000) และเงื่อนไข 0–24 ชม. ยังอยู่
alter table public.ot_entries
  alter column hours_15 type numeric(6, 4),
  alter column hours_1  type numeric(6, 4),
  alter column hours_2  type numeric(6, 4),
  alter column hours_3  type numeric(6, 4);
