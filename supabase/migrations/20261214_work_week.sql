-- วันทำงานปกติ: จันทร์–ศุกร์ (เดิม) หรือ จันทร์–เสาร์
alter table public.profiles
  add column if not exists work_week text not null default 'mon-fri'
  check (work_week in ('mon-fri', 'mon-sat'));
