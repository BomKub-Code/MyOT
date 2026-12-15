-- อันดับ: เข้าร่วมเองเท่านั้น (ไม่มีแถว = ไม่มีใครเห็นอะไรของคนนั้นเลย)
create table if not exists public.leaderboard_members (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 30), -- ชื่อที่แสดงในอันดับ แยกจากชื่อในโปรไฟล์
  joined_on     date not null default ((now() at time zone 'Asia/Bangkok')::date)         -- เปิดเผยตั้งแต่ต้นเดือนนี้ ก่อนหน้านั้นไม่แสดง
);

-- ตารางนี้แต่ละคนเห็นและแก้ได้เฉพาะแถวตัวเอง รายชื่อรวมดูได้ผ่านฟังก์ชันด้านล่างเท่านั้น
alter table public.leaderboard_members enable row level security;

drop policy if exists "own leaderboard membership" on public.leaderboard_members;
create policy "own leaderboard membership" on public.leaderboard_members
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.leaderboard_members from anon, authenticated;
grant select, delete on public.leaderboard_members to authenticated;
grant insert (user_id, display_name), update (user_id, display_name) on public.leaderboard_members to authenticated; -- แก้ joined_on เองไม่ได้

-- อันดับของเดือน (p_month 1–12) หรือทั้งปี (p_month = null) · 50 อันดับแรก + แถวของตัวเอง
-- ข้ามกฎ "เห็นเฉพาะของตัวเอง" เพื่อรวมแต้ม จึงต้องคืนเฉพาะผลรวม ห้ามเพิ่ม user_id เงิน วันลา หมายเหตุ หรือรายวัน
-- แต้ม: วันทำงานละ 10 + OT ชม. ละ 2 นับ OT ไม่เกินวันละ 4 ชม. (ตรงกับ src/domain/leaderboard.ts)
create or replace function public.get_leaderboard(p_year integer, p_month integer default null)
returns table (
  place         integer,
  display_name  text,
  avatar_kind   text,    -- face หรือ letter เท่านั้น รูปถ่ายไม่แสดง
  avatar_color  text,
  level         integer,
  points        integer,
  ot_hours      numeric,
  is_me         boolean,
  players       integer  -- จำนวนคนที่มีแต้มในช่วงนี้
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me      uuid := (select auth.uid());
  today   date := (now() at time zone 'Asia/Bangkok')::date;
  from_d  date;
  to_d    date;
begin
  if me is null or not exists (select 1 from public.leaderboard_members m where m.user_id = me) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_year is null or p_year not between 2000 and 2200 or p_month not between 1 and 12 then
    raise exception 'bad period' using errcode = '22023';
  end if;
  from_d := make_date(p_year, coalesce(p_month, 1), 1);
  to_d := least(today, (from_d + case when p_month is null then interval '1 year' else interval '1 month' end - interval '1 day')::date);

  return query
  with days as (
    select e.user_id, e.work_date, m.joined_on,
           e.hours_15 + e.hours_1 + e.hours_2 + e.hours_3 as hours
    from public.ot_entries e
    join public.leaderboard_members m on m.user_id = e.user_id
    where e.status = 'work'
       or (e.status = 'off' and e.hours_15 + e.hours_1 + e.hours_2 + e.hours_3 > 0)
  ),
  totals as (
    select d.user_id,
           floor(count(*) * 10 + sum(d.hours) * 2 + 0.000001) as all_points -- แต้ม Level: นับทุกวัน ไม่จำกัด OT
    from days d
    group by d.user_id
  ),
  period as (
    select d.user_id,
           floor(count(*) * 10 + sum(least(d.hours, 4)) * 2 + 0.000001)::integer as points,
           round(sum(d.hours), 2) as ot_hours
    from days d
    where d.work_date between greatest(from_d, date_trunc('month', d.joined_on)::date) and to_d
    group by d.user_id
  ),
  ranked as (
    select p.*, rank() over (order by p.points desc)::integer as place, (count(*) over ())::integer as players,
           row_number() over (order by p.points desc, p.ot_hours desc, p.user_id) as nth -- แต้มเท่ากันได้ที่เดียวกัน แต่ส่งไม่เกิน 50 แถว
    from period p
  )
  select r.place, m.display_name,
         case when pr.avatar ->> 'kind' in ('letter', 'photo', 'google') then 'letter' else 'face' end,
         pr.avatar ->> 'color',
         (select max(n)::integer from generate_series(1, 100) n where round(power((n - 1)::numeric, 1.5)) * 10 <= t.all_points),
         r.points, r.ot_hours, r.user_id = me, r.players
  from ranked r
  join totals t on t.user_id = r.user_id
  join public.leaderboard_members m on m.user_id = r.user_id
  left join public.profiles pr on pr.user_id = r.user_id
  where r.nth <= 50 or r.user_id = me
  order by r.nth;
end;
$$;

revoke all on function public.get_leaderboard(integer, integer) from public, anon;
grant execute on function public.get_leaderboard(integer, integer) to authenticated;
