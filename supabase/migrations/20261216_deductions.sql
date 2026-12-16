-- รายการหัก (ประกันสังคม กองทุน อื่น ๆ) · ค่าเริ่มต้นว่าง = ไม่หัก ยอดเดิมของทุกคนไม่เปลี่ยน
alter table public.profiles
  add column if not exists deductions jsonb not null default '[]'::jsonb check (jsonb_typeof(deductions) = 'array');
