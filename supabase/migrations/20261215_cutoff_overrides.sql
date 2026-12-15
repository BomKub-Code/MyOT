-- วันตัดรอบที่เลื่อนเฉพาะบางเดือน: {"2026-12": "2026-12-18"} (เดือนของรอบ → วันตัดรอบ)
alter table public.profiles
  add column if not exists cutoff_overrides jsonb not null default '{}'::jsonb
  check (jsonb_typeof(cutoff_overrides) = 'object');
