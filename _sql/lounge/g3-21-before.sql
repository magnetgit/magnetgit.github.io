-- g3-21 적용 전 운영 정의(2026-12-18 확인, 본문 md5: _points 00fbc74841e108adb71be69dd1d3b987, attend 798912721dc891ed844f7c91f68aeddb)
-- g3-21 을 되돌릴 때만 씀: 이 두 함수를 먼저 다시 만든 뒤 새 테이블·함수를 지움.
-- 0) 안전장치: 지금 운영 정의가 g3-21 적용 직후와 같을 때만(다르면 다른 SQL 이 그 뒤에 고친 것이니 다시 읽고 정할 것)
do $$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.attend()'::regprocedure) <> '551539196337e2c39c8ca602051055b4'
     or (select md5(prosrc) from pg_proc where oid = 'public._points(uuid)'::regprocedure) <> '9405b654f694b20265b5f65399fe1603' then
    raise exception '운영 정의가 g3-21 직후와 다름. 되돌리기 전에 다시 읽을 것';
  end if;
end $$;
create or replace function public.attend()
 returns json
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Seoul')::date; ins int; n int; nx int;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  insert into public.attendance (user_id, day) values (u, d) on conflict do nothing;
  get diagnostics ins = row_count;
  select count(*) into n from public.attendance where user_id = u;
  select min(x) into nx from generate_series(n + 1, n + 60) x where public._att_bonus(x) > public._att_bonus(n);
  return json_build_object('days', n, 'new', ins > 0,
    'bonus', case when ins > 0 then public._att_bonus(n) - public._att_bonus(n - 1) else 0 end,
    'next_at', nx, 'next_pts', public._att_bonus(nx) - public._att_bonus(nx - 1));
end $function$;

create or replace function public._points(uid uuid)
 returns json
 language sql
 stable security definer
 set search_path to ''
as $function$
  with yr as (select rank, players, played_at from public.results where user_id = uid),
       orr as (select rank, players, played_at from public.oc_results where user_id = uid),
       tgr as (select rank, players, played_at from public.tg_results where user_id = uid),
       g3r as (select rank, players, at as played_at from public.g3_results where user_id = uid),
       y as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from yr),
       o as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from orr),
       d as (select count(distinct (played_at at time zone 'Asia/Seoul')::date)::int n from (select played_at from yr union all select played_at from orr union all select played_at from tgr union all select played_at from g3r) x),
       b as (select coalesce(sum(least(40, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 3 when 'normal' then 5 else 8 end) p
               from public.practice where user_id = uid and kind = 'bot' and result = 'win' group by 1) x),
       ob as (select coalesce(sum(least(40, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 3 when 'normal' then 5 else 8 end) p
               from public.oc_practice where user_id = uid and rank = 1 group by 1) x),
       a as (select coalesce(sum(ac.points), 0)::int n from public.user_achievements ua join public.achievements ac on ac.id = ua.ach_id where ua.user_id = uid),
       s as (select coalesce(sum(coalesce(o.paid, i.price)), 0)::int n from public.owned o join public.items i on i.id = o.item_id where o.user_id = uid),
       t as (select count(*)::int n from public.attendance where user_id = uid),
       tg as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from tgr),
       tgb as (select coalesce(sum(least(40, p)), 0)::int n from (
               select game, date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case when bots = 0 then 2 else case level when 'easy' then 3 when 'normal' then 5 else 8 end end) p
               from public.tg_practice where user_id = uid and rank = 1 group by 1, 2) x),
       lv as (select public._level_of(public._xp(uid)) l),
       rg as (select coalesce(sum(pts), 0)::int n from public.rogue_runs where user_id = uid),
       rk as (select coalesce(sum(pts), 0)::int n from public.rank_rewards where user_id = uid),
       qs as (select coalesce(sum(pts), 0)::int n from public.quest_claims where user_id = uid),
       g3 as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from g3r),
       g3b as (select coalesce(sum(least(40, p)), 0)::int n from (
               select game, date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 3 when 'normal' then 5 else 8 end) p
               from public.g3_practice where user_id = uid and rank = 1 group by 1, 2) x)
  select json_build_object(
    'wins', y.w, 'games', y.g, 'win_pts', y.p, 'bot_pts', b.n,
    'oc_wins', o.w, 'oc_games', o.g, 'oc_win_pts', o.p, 'oc_bot_pts', ob.n,
    'daily_pts', d.n * 10, 'ach_pts', a.n, 'spent', s.n,
    'att_days', t.n, 'att_pts', public._att_bonus(t.n),
    'tg_games', tg.g, 'tg_wins', tg.w, 'tg_win_pts', tg.p, 'tg_bot_pts', tgb.n,
    'level', lv.l, 'lv_pts', 20 * (lv.l - 1) + 50 * (lv.l / 5),
    'rg_pts', rg.n,
    'rk_pts', rk.n,
    'q_pts', qs.n,
    'g3_games', g3.g, 'g3_wins', g3.w, 'g3_win_pts', g3.p, 'g3_bot_pts', g3b.n,
    'balance', y.p + o.p + d.n * 10 + b.n + ob.n + a.n + public._att_bonus(t.n) + tg.p + tgb.n + 20 * (lv.l - 1) + 50 * (lv.l / 5) + rg.n + rk.n + qs.n + g3.p + g3b.n - s.n)
  from y, o, d, b, ob, a, s, t, tg, tgb, lv, rg, rk, qs, g3, g3b
$function$;
