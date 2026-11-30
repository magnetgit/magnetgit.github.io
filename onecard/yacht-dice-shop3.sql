-- 상점 3차: 산 가격 저장, 칭호마다 다른 디자인, 고급 상품 가격 조정 (Supabase SQL Editor에서 한 번 실행)
-- 1) 산 가격을 따로 적어 둔다. 가격이 바뀌어도 이미 산 사람의 남은 포인트는 그대로다.
alter table public.owned add column if not exists paid int;
update public.owned o set paid = i.price from public.items i where i.id = o.item_id and o.paid is null;

create or replace function public.buy_item(item text) returns json
language plpgsql security definer set search_path to '' as $function$
declare u uuid := auth.uid(); pr int; bal int;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  select price into pr from public.items where id = item;
  if pr is null then raise exception 'no such item'; end if;
  if exists (select 1 from public.owned where user_id = u and item_id = item) then raise exception 'already owned'; end if;
  bal := (public._points(u) ->> 'balance')::int;
  if bal < pr then raise exception 'not enough points'; end if;
  insert into public.owned (user_id, item_id, paid) values (u, item, pr);
  return public._points(u);
end $function$;

create or replace function public._points(uid uuid) returns json
language sql stable security definer set search_path = '' as $$
  with yr as (select rank, players, played_at from public.results where user_id = uid),
       orr as (select rank, players, played_at from public.oc_results where user_id = uid),
       y as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from yr),
       o as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from orr),
       d as (select count(distinct (played_at at time zone 'Asia/Seoul')::date)::int n from (select played_at from yr union all select played_at from orr) x),
       b as (select coalesce(sum(least(20, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 2 when 'normal' then 3 else 5 end) p
               from public.practice where user_id = uid and kind = 'bot' and result = 'win' group by 1) x),
       ob as (select coalesce(sum(least(20, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 2 when 'normal' then 3 else 5 end) p
               from public.oc_practice where user_id = uid and rank = 1 group by 1) x),
       a as (select coalesce(sum(ac.points), 0)::int n from public.user_achievements ua join public.achievements ac on ac.id = ua.ach_id where ua.user_id = uid),
       s as (select coalesce(sum(coalesce(o.paid, i.price)), 0)::int n from public.owned o join public.items i on i.id = o.item_id where o.user_id = uid)
  select json_build_object(
    'wins', y.w, 'games', y.g, 'win_pts', y.p, 'bot_pts', b.n,
    'oc_wins', o.w, 'oc_games', o.g, 'oc_win_pts', o.p, 'oc_bot_pts', ob.n,
    'daily_pts', d.n * 10, 'ach_pts', a.n, 'spent', s.n,
    'balance', y.p + o.p + d.n * 10 + b.n + ob.n + a.n - s.n)
  from y, o, d, b, ob, a, s
$$;
revoke all on function public._points(uuid) from public, anon, authenticated;

-- 2) 칭호마다 고유 디자인 (st)
update public.items set data = data::jsonb || '{"st":"dawn"}'::jsonb     where id = 't_dawn';
update public.items set data = data::jsonb || '{"st":"lucky"}'::jsonb    where id = 't_lucky';
update public.items set data = data::jsonb || '{"st":"sakura"}'::jsonb   where id = 't_sakura';
update public.items set data = data::jsonb || '{"st":"straight"}'::jsonb where id = 't_straight';
update public.items set data = data::jsonb || '{"st":"lastcard"}'::jsonb where id = 't_lastcard';
update public.items set data = data::jsonb || '{"st":"hunter"}'::jsonb   where id = 't_hunter';
update public.items set data = data::jsonb || '{"st":"yacht"}'::jsonb    where id = 't_yacht';
update public.items set data = data::jsonb || '{"st":"comeback"}'::jsonb where id = 't_comeback';
update public.items set data = data::jsonb || '{"st":"jewel"}'::jsonb    where id = 't_jewel';
update public.items set data = data::jsonb || '{"st":"legend"}'::jsonb   where id = 't_legend';
update public.items set data = data::jsonb || '{"st":"cardking"}'::jsonb where id = 't_cardking';
update public.items set data = data::jsonb || '{"st":"cyber"}'::jsonb    where id = 't_cyber';

-- 3) 가격: 효과가 화려한 고급 상품일수록 비싸게
update public.items p set price = v.price from (values
  ('d_ruby',60),('d_mint',50),('d_sakura',90),('d_ocean',90),('d_pumpkin',90),('d_xmas',120),('d_marble',130),('d_pearl',200),
  ('d_cyber',260),('d_emerald',240),('d_sapphire',240),('d_gold',300),('d_fire',380),('d_galaxy',450),
  ('f_sakura',80),('f_ocean',80),('f_pumpkin',90),('f_xmas',100),('f_black',150),('f_cyber',300),('f_royal',320),('f_jewel',340),('f_galaxy',450),
  ('cb_sakura',60),('cb_ocean',60),('cb_pumpkin',90),('cb_xmas',90),('cb_noir',110),('cb_royal',160),('cb_cyber',240),('cb_jewel',260),('cb_galaxy',280),('cb_dragon',320),
  ('cf_sakura',50),('cf_kraft',40),('cf_ocean',70),('cf_night',90),('cf_gold',200),('cf_cyber',240),('cf_holo',260),
  ('t_dawn',20),('t_sakura',60),('t_yacht',150),('t_comeback',150),('t_jewel',160),('t_legend',320),('t_cardking',320),('t_cyber',500)
) as v(id, price) where p.id = v.id;

select (select count(*) from public.owned where paid is null) as unpaid_left,
       (select count(*) from public.items where data::jsonb ? 'st') as styled_titles;
