-- ลบบัญชีโดยผู้ใช้เอง + แบบสอบถามตอนลบ (ไม่ผูกกับตัวผู้ใช้)

-- แบบสอบถาม: ไม่มี user_id · เปิด RLS โดยไม่มี policy → แอปอ่าน/เขียนตรงไม่ได้ เขียนได้ผ่านฟังก์ชันด้านล่างเท่านั้น
create table if not exists public.account_deletion_feedback (
  id          bigint generated always as identity primary key,
  reasons     text[] not null default '{}',
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now()
);
alter table public.account_deletion_feedback enable row level security;

-- ลบผู้ใช้ที่ล็อกอินอยู่ใน auth.users → profiles, income_items, ot_entries ลบตาม (on delete cascade)
create or replace function public.delete_my_account(reasons text[] default '{}', note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if coalesce(array_length(reasons, 1), 0) > 0 or nullif(trim(note), '') is not null then
    insert into public.account_deletion_feedback (reasons, note)
    values (coalesce(reasons, '{}'), left(nullif(trim(note), ''), 500));
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account(text[], text) from public, anon;
grant execute on function public.delete_my_account(text[], text) to authenticated;
