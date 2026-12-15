-- เพศ (ไม่บังคับ) ใช้ดูภาพรวมผู้ใช้ · null = ไม่ระบุ
alter table public.profiles
  add column if not exists gender text check (gender in ('male', 'female', 'other'));
