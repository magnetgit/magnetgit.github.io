-- 원카드 최대 8명 (Supabase SQL Editor에서 한 번 실행)
-- 대전 기록의 등수·인원 제한을 4명에서 8명으로 넓힌다.
do $$
declare r record;
begin
  for r in select conname from pg_constraint
           where conrelid = 'public.oc_reports'::regclass and contype = 'c'
             and (pg_get_constraintdef(oid) like '%rank%' or pg_get_constraintdef(oid) like '%players%')
  loop
    execute format('alter table public.oc_reports drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.oc_reports add constraint oc_reports_rank_8 check (rank between 1 and 8);
alter table public.oc_reports add constraint oc_reports_players_8 check (players between 2 and 8 and rank <= players);

-- '넷 중의 하나' 업적: 4명 이상 판에서 1등 (이름·설명만 바꾸고, 판정은 claim_achievements에서 players >= 4)
update public.achievements set name = '넷 이상 중의 하나', descr = '4명 이상 원카드 판에서 1등' where id = 'oc_full_win';
create or replace function public.claim_achievements(feats text[]) returns json
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then return '[]'::json; end if;
  if public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.results where user_id = u),
       p as (select * from public.practice where user_id = u),
       orr as (select * from public.oc_results where user_id = u),
       op as (select * from public.oc_practice where user_id = u),
       st as (select
         (select count(*) from r where rank = 1) as wins,
         (select count(*) from r) as games,
         greatest(coalesce((select max(score) from r), 0), coalesce((select max(score) from p), 0)) as best,
         (select count(*) from p where kind = 'bot' and result = 'win') as botw,
         (select count(*) from p where kind = 'bot' and result = 'win' and level = 'hard') as hardw,
         (select count(*) from r where rank = 1 and players >= 3) as bigw,
         (select count(*) from r where rank = 1 and players = 8) as w8,
         (select count(*) from r where rank = players and players >= 4) as last4,
         (select count(*) from orr where rank = 1) as oc_wins,
         (select count(*) from orr) as oc_games,
         (select count(*) from orr where rank = 1 and players >= 4) as oc_w4,
         (select count(*) from op where rank = 1) as oc_botw,
         (select count(*) from op where rank = 1 and level = 'hard') as oc_hardw,
         (select count(*) from orr where bankrupt) as oc_bust),
       ok as (
         select a.id from public.achievements a, st
         where (a.kind = 'feat' and a.id = any(coalesce(feats, '{}')))
            or (a.kind = 'auto' and (case a.metric when 'wins' then st.wins when 'games' then st.games when 'best' then st.best
                  when 'botw' then st.botw when 'hardw' then st.hardw when 'bigw' then st.bigw when 'w8' then st.w8
                  when 'last4' then st.last4 when 'oc_wins' then st.oc_wins when 'oc_games' then st.oc_games
                  when 'oc_w4' then st.oc_w4 when 'oc_botw' then st.oc_botw when 'oc_hardw' then st.oc_hardw
                  when 'oc_bust' then st.oc_bust else 0 end) >= a.threshold)),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;
revoke execute on function public.claim_achievements(text[]) from public, anon;
grant execute on function public.claim_achievements(text[]) to authenticated;
