-- รูปโปรไฟล์: แบบที่เลือก เช่น {"kind": "face", "color": "green"} · null = ค่าเริ่มต้น
alter table public.profiles
  add column if not exists avatar jsonb check (avatar is null or jsonb_typeof(avatar) = 'object');

-- รูปที่ผู้ใช้อัปโหลดเอง: คนละ 1 รูป ย่อเป็น JPEG 256×256 ในเครื่องก่อนส่ง (ปกติ 10–30 KB)
-- เก็บในตารางแทนที่เก็บไฟล์ เพื่อให้ลบตามบัญชีแน่นอน (on delete cascade)
create table if not exists public.avatar_images (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  image       text not null check (image like 'data:image/jpeg;base64,%' and length(image) <= 140000), -- ไม่เกินราว 100 KB
  updated_at  timestamptz not null default now()
);

-- ตอนนี้เห็นได้เฉพาะเจ้าของ
alter table public.avatar_images enable row level security;

create policy "own avatar image" on public.avatar_images
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.avatar_images from anon, authenticated;
grant select, insert, update, delete on public.avatar_images to authenticated;
