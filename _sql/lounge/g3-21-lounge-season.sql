-- g3-21: 라운지 주간 랭킹 · 시즌 보상 · 매일 출석 포인트 · 운영 적용 2026-12-18 01:52 UTC(사용자 "추천안으로 적용해") · 적용 뒤 md5 attend 551539196337e2c39c8ca602051055b4, _points 9405b654f694b20265b5f65399fe1603
-- ─────────────────────────────────────────────────────────────────────────────
-- 왜: 다시 들어올 이유. 모든 게임을 합친 주간 랭킹과 4주 시즌, 매일 한 번 받는 출석 포인트.
-- 점수(주간·시즌 같음): 온라인 대전(로그인한 사람 2명 이상) 한 판에 1점, 1등이면 2점 더.
--   들어가는 기록: 요트(results), 원카드(oc_results), 3D 게임(g3_results). 봇전·혼자 하기는 빠짐(기존 순위·승수 규칙과 같음).
--   닫아 둔 블랙잭·홀덤(tg_results)은 빠짐. 'zztest' 로 시작하는 시험 계정은 정산·남의 화면에서 빠짐.
-- 숫자는 모두 _ls_cfg() 한 곳에 있음(보상 표를 바꾸려면 이 함수만 다시 만들면 됨. 이미 준 보상은 그대로).
-- 새 것
--   · att_pts      : 출석 포인트 장부(사람·날짜마다 한 줄, 기본 키로 하루 한 번만)
--   · ls_settled   : 주간·시즌 정산 기록(한 번만 정산)
--   · ls_rewards   : 주간·시즌 보상 장부(포인트·칭호, 알림 봤는지)
--   · _ls_cfg, _ls_season_no, _ls_scores, _ls_ranked, _ls_settle : 서버 안에서만(손님·로그인 역할 실행 불가)
--   · lounge_board(kind) : 주간·지난주·시즌 순위표(누구나)
--   · lounge_claim()     : 지난 주·시즌을 정산하고, 아직 안 본 내 보상을 알려 줌(로그인)
-- 바꾸는 것(기존 함수 둘, 나머지는 그대로)
--   · attend()  : 출석 도장과 함께 att_pts 에 오늘 출석 포인트 한 줄(이미 있으면 그대로). 돌려주는 값에 day_pts 를 더함.
--   · _points() : 잔액에 출석 포인트(att_day_pts)와 주간·시즌 보상(ls_pts)을 더함.
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). "0) 안전장치"가 두 함수 본문이 바탕(2026-12-18 운영)과 같은지 md5 로 대조하고,
--       다르면 전체 취소. 새 테이블이 이미 있으면(두 번 실행) 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 -----------------------------------------------------------------
do $$
declare m_pt text; m_at text;
begin
  select md5(prosrc) into m_pt from pg_proc where oid = 'public._points(uuid)'::regprocedure;
  select md5(prosrc) into m_at from pg_proc where oid = 'public.attend()'::regprocedure;
  if m_pt <> '00fbc74841e108adb71be69dd1d3b987' or m_at <> '798912721dc891ed844f7c91f68aeddb' then
    raise exception '운영 정의가 바뀜: _points %, attend %. 다시 읽어 출석·랭킹 줄만 더할 것', m_pt, m_at;
  end if;
  if to_regclass('public.ls_rewards') is not null or to_regclass('public.att_pts') is not null then
    raise exception '이미 적용됨(ls_rewards 또는 att_pts 있음)';
  end if;
end $$;

-- 1) 테이블 -------------------------------------------------------------------
create table public.att_pts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  pts int not null check (pts between 1 and 100),
  at timestamptz not null default now(),
  primary key (user_id, day));

create table public.ls_settled (
  kind text not null check (kind in ('week', 'season')),
  pstart date not null,
  players int not null,
  at timestamptz not null default now(),
  primary key (kind, pstart));

create table public.ls_rewards (
  kind text not null check (kind in ('week', 'season')),
  pstart date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rank int not null,
  score int not null,
  tier text check (tier in ('bronze', 'silver', 'gold')),
  pts int not null default 0 check (pts between 0 and 2000),
  titles text[] not null default '{}',
  seen boolean not null default false,
  at timestamptz not null default now(),
  primary key (kind, pstart, user_id));
create index ls_rewards_user on public.ls_rewards (user_id);

-- 읽기·쓰기는 모두 아래 서버 함수로만(정책 없음 = 손님·로그인 역할은 직접 못 봄)
alter table public.att_pts enable row level security;
alter table public.ls_settled enable row level security;
alter table public.ls_rewards enable row level security;
revoke all on public.att_pts, public.ls_settled, public.ls_rewards from public, anon, authenticated;

-- 2) 숫자 한 곳 ----------------------------------------------------------------
-- att: 출석 하루 포인트 · week: 주간 1~10위 포인트 · week_rest: 11위 아래(한 판 이상) · min: 정산에 필요한 최소 인원
-- s0: 시즌 1 시작(월요일) · slen: 시즌 길이(일) · tiers: 시즌 단계(점수 at 이상이면 그 단계 포인트 pts 를 받음, 단계 하나만)
-- title: 그 단계 칭호를 줄지 · champ: 시즌 1위(인원 min 이상, 브론즈 이상) 칭호
create function public._ls_cfg()
 returns jsonb
 language sql
 immutable
 set search_path to ''
as $function$
  select jsonb_build_object(
    'att', 5,
    'week', jsonb_build_array(100, 80, 65, 50, 40, 32, 26, 20, 15, 10),
    'week_rest', 5,
    'min', 3,
    's0', '2026-12-14',
    'slen', 28,
    'tiers', jsonb_build_array(
      jsonb_build_object('k', 'bronze', 'n', '브론즈', 'at', 20,  'pts', 50,  'title', false),
      jsonb_build_object('k', 'silver', 'n', '실버',   'at', 60,  'pts', 150, 'title', true),
      jsonb_build_object('k', 'gold',   'n', '골드',   'at', 120, 'pts', 300, 'title', true)),
    'champ', true)
$function$;

create function public._ls_season_no(d date)
 returns int
 language sql
 immutable
 set search_path to ''
as $function$
  select greatest(1, ((d - (public._ls_cfg() ->> 's0')::date) / (public._ls_cfg() ->> 'slen')::int) + 1)
$function$;

-- 한 기간의 사람별 점수. t0 이상 t1 미만(한국 날짜 경계를 timestamptz 로 넘김)
create function public._ls_scores(t0 timestamptz, t1 timestamptz)
 returns table(user_id uuid, score int, games int, wins int, first_at timestamptz)
 language sql
 stable
 set search_path to ''
as $function$
  with r as (
    select x.user_id, x.rank, x.played_at at0 from public.results x where x.played_at >= t0 and x.played_at < t1 and x.players >= 2
    union all
    select x.user_id, x.rank, x.played_at from public.oc_results x where x.played_at >= t0 and x.played_at < t1 and x.players >= 2
    union all
    select x.user_id, x.rank, x.at from public.g3_results x where x.at >= t0 and x.at < t1 and x.players >= 2)
  select r.user_id,
         (count(*) + 2 * count(*) filter (where r.rank = 1))::int,
         count(*)::int,
         (count(*) filter (where r.rank = 1))::int,
         min(r.at0)
  from r group by r.user_id
$function$;

-- 3) 정산(한 번만) --------------------------------------------------------------
-- 정산용 순위(시험 계정 빼고, 한 판 이상): 점수 → 1등 수 → 판 수 → 먼저 한 사람
create function public._ls_ranked(ps date, pe date)
 returns table(user_id uuid, score int, games int, wins int, rk int)
 language sql
 stable
 set search_path to ''
as $function$
  select s.user_id, s.score, s.games, s.wins,
         (row_number() over (order by s.score desc, s.wins desc, s.games desc, s.first_at asc, s.user_id))::int
  from public._ls_scores(ps::timestamp at time zone 'Asia/Seoul', pe::timestamp at time zone 'Asia/Seoul') s
  join public.profiles p on p.id = s.user_id
  where lower(p.username) not like 'zztest%' and s.games > 0
$function$;

create function public._ls_settle(p_kind text, p_start date)
 returns void
 language plpgsql
 set search_path to ''
as $function$
declare c jsonb := public._ls_cfg(); p_end date; n int; sno int; t jsonb;
begin
  if p_kind = 'week' then p_end := p_start + 7;
  elsif p_kind = 'season' then p_end := p_start + (c ->> 'slen')::int;
  else return; end if;
  if (now() at time zone 'Asia/Seoul')::date < p_end then return; end if;   -- 아직 안 끝남

  select count(*) into n from public._ls_ranked(p_start, p_end);
  insert into public.ls_settled (kind, pstart, players) values (p_kind, p_start, n) on conflict do nothing;
  if not found then return; end if;   -- 이미 다른 사람이 정산함

  if p_kind = 'week' then
    if n < (c ->> 'min')::int then return; end if;
    insert into public.ls_rewards (kind, pstart, user_id, rank, score, pts)
    select 'week', p_start, x.user_id, x.rk, x.score,
           case when x.rk <= jsonb_array_length(c -> 'week') then (c -> 'week' ->> (x.rk - 1))::int else (c ->> 'week_rest')::int end
    from public._ls_ranked(p_start, p_end) x
    on conflict do nothing;
    return;
  end if;

  -- 시즌: 점수 단계(브론즈·실버·골드)마다 포인트, 실버·골드는 시즌 칭호, 1위는 챔피언 칭호
  sno := public._ls_season_no(p_start);
  for t in select * from jsonb_array_elements(c -> 'tiers') loop
    if (t ->> 'title')::boolean then
      insert into public.items (id, kind, name, price, data, sort)
      values ('t_ls' || sno || '_' || (t ->> 'k'), 'title', '시즌 ' || sno || ' ' || (t ->> 'n'), 0,
              jsonb_build_object('t', 'S' || sno || ' ' || (t ->> 'n'), 'tier', t ->> 'k', 'ss', sno), 90000 + sno * 10 + (case t ->> 'k' when 'silver' then 1 else 2 end))
      on conflict do nothing;
    end if;
  end loop;
  if (c ->> 'champ')::boolean then
    insert into public.items (id, kind, name, price, data, sort)
    values ('t_ls' || sno || '_champ', 'title', '시즌 ' || sno || ' 챔피언', 0,
            jsonb_build_object('t', 'S' || sno || ' 챔피언', 'tier', 'legend', 'ss', sno), 90000 + sno * 10 + 3)
    on conflict do nothing;
  end if;

  insert into public.ls_rewards (kind, pstart, user_id, rank, score, tier, pts, titles)
  select 'season', p_start, x.user_id, x.rk, x.score, tt.k, coalesce(tt.pts, 0),
         array_remove(array[
           case when tt.title then 't_ls' || sno || '_' || tt.k end,
           case when (c ->> 'champ')::boolean and x.rk = 1 and n >= (c ->> 'min')::int and tt.k is not null then 't_ls' || sno || '_champ' end], null)
  from public._ls_ranked(p_start, p_end) x
  left join lateral (
    select e ->> 'k' k, (e ->> 'pts')::int pts, (e ->> 'title')::boolean title
    from jsonb_array_elements(c -> 'tiers') e where x.score >= (e ->> 'at')::int
    order by (e ->> 'at')::int desc limit 1) tt on true
  where tt.k is not null
  on conflict do nothing;

  insert into public.owned (user_id, item_id, paid)
  select r.user_id, unnest(r.titles), 0 from public.ls_rewards r
  where r.kind = 'season' and r.pstart = p_start and cardinality(r.titles) > 0
  on conflict do nothing;
end $function$;

-- 4) 순위표: kind = 'week'(이번 주) · 'lastweek'(지난주) · 'season'(이번 시즌) ---------
create function public.lounge_board(p_kind text default 'week')
 returns json
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
declare c jsonb := public._ls_cfg(); u uuid := auth.uid(); today date := (now() at time zone 'Asia/Seoul')::date;
        s0 date := (c ->> 's0')::date; slen int := (c ->> 'slen')::int; ps date; pe date; sno int := null; rows json; mine json; n int;
begin
  if p_kind = 'lastweek' then ps := date_trunc('week', today::timestamp)::date - 7; pe := ps + 7;
  elsif p_kind = 'season' then sno := public._ls_season_no(today); ps := s0 + (sno - 1) * slen; pe := ps + slen;
  else p_kind := 'week'; ps := date_trunc('week', today::timestamp)::date; pe := ps + 7; end if;

  with s as (
    select x.*, p.username, coalesce(p.nick, p.username) nm
    from public._ls_scores(ps::timestamp at time zone 'Asia/Seoul', pe::timestamp at time zone 'Asia/Seoul') x
    join public.profiles p on p.id = x.user_id
    where x.games > 0 and (lower(p.username) not like 'zztest%' or p.id = u)),
  r as (select s.*, (row_number() over (order by s.score desc, s.wins desc, s.games desc, s.first_at asc, s.user_id))::int rk from s)
  select (select count(*) from r where lower(r.username) not like 'zztest%')::int,
         coalesce((select json_agg(json_build_object('rank', r.rk, 'user_id', r.user_id, 'name', r.nm, 'score', r.score, 'games', r.games, 'wins', r.wins) order by r.rk)
                   from r where r.rk <= 50), '[]'::json),
         (select json_build_object('rank', r.rk, 'score', r.score, 'games', r.games, 'wins', r.wins) from r where r.user_id = u)
    into n, rows, mine;

  return json_build_object('kind', p_kind, 'start', ps, 'end', pe - 1, 'today', today, 'season', sno,
    'players', n, 'rows', rows, 'me', mine, 'reward', ps >= s0,
    'cfg', json_build_object('week', c -> 'week', 'week_rest', c -> 'week_rest', 'min', c -> 'min', 'tiers', c -> 'tiers', 'champ', c -> 'champ', 'att', c -> 'att'));
end $function$;

-- 5) 정산하고 내 새 보상 알려 주기 ------------------------------------------------
create function public.lounge_claim()
 returns json
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid := auth.uid(); c jsonb := public._ls_cfg(); today date := (now() at time zone 'Asia/Seoul')::date;
        wk date := date_trunc('week', today::timestamp)::date; s0 date := (c ->> 's0')::date; slen int := (c ->> 'slen')::int;
        i int; d date; sno int; res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then return json_build_object('new', '[]'::json); end if;
  for i in 1..2 loop d := wk - 7 * i;
    if d >= s0 and not exists (select 1 from public.ls_settled s where s.kind = 'week' and s.pstart = d) then perform public._ls_settle('week', d); end if;
  end loop;
  sno := public._ls_season_no(today);
  for i in 1..2 loop
    if sno - i >= 1 then d := s0 + (sno - i - 1) * slen;
      if not exists (select 1 from public.ls_settled s where s.kind = 'season' and s.pstart = d) then perform public._ls_settle('season', d); end if;
    end if;
  end loop;
  with up as (update public.ls_rewards r set seen = true where r.user_id = u and not r.seen
              returning r.kind, r.pstart, r.rank, r.score, r.tier, r.pts, r.titles)
  select coalesce(json_agg(json_build_object('kind', up.kind, 'start', up.pstart, 'season', case when up.kind = 'season' then public._ls_season_no(up.pstart) end,
           'rank', up.rank, 'score', up.score, 'tier', up.tier, 'pts', up.pts,
           'titles', (select coalesce(json_agg(i2.name), '[]'::json) from public.items i2 where i2.id = any(up.titles)))
         order by up.pstart, up.kind), '[]'::json) into res from up;
  return json_build_object('new', res);
end $function$;

-- 6) attend: 출석 포인트 한 줄 더하기(나머지 그대로) -----------------------------
create or replace function public.attend()
 returns json
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Seoul')::date; ins int; n int; nx int; dp int;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  insert into public.attendance (user_id, day) values (u, d) on conflict do nothing;
  get diagnostics ins = row_count;
  insert into public.att_pts (user_id, day, pts) values (u, d, (public._ls_cfg() ->> 'att')::int) on conflict do nothing;
  get diagnostics dp = row_count;
  select count(*) into n from public.attendance where user_id = u;
  select min(x) into nx from generate_series(n + 1, n + 60) x where public._att_bonus(x) > public._att_bonus(n);
  return json_build_object('days', n, 'new', ins > 0,
    'bonus', case when ins > 0 then public._att_bonus(n) - public._att_bonus(n - 1) else 0 end,
    'day_pts', case when dp > 0 then (public._ls_cfg() ->> 'att')::int else 0 end,
    'next_at', nx, 'next_pts', public._att_bonus(nx) - public._att_bonus(nx - 1));
end $function$;

-- 7) _points: 출석 포인트·주간·시즌 보상을 잔액에(나머지 그대로) -----------------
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
               from public.g3_practice where user_id = uid and rank = 1 group by 1, 2) x),
       ap as (select coalesce(sum(pts), 0)::int n from public.att_pts where user_id = uid),
       lr as (select coalesce(sum(pts), 0)::int n from public.ls_rewards where user_id = uid)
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
    'att_day_pts', ap.n, 'ls_pts', lr.n,
    'balance', y.p + o.p + d.n * 10 + b.n + ob.n + a.n + public._att_bonus(t.n) + tg.p + tgb.n + 20 * (lv.l - 1) + 50 * (lv.l / 5) + rg.n + rk.n + qs.n + g3.p + g3b.n + ap.n + lr.n - s.n)
  from y, o, d, b, ob, a, s, t, tg, tgb, lv, rg, rk, qs, g3, g3b, ap, lr
$function$;

-- 8) 실행 권한: 서버 안 함수는 막고, 화면이 부르는 둘만 ---------------------------
revoke all on function public._ls_cfg(), public._ls_season_no(date), public._ls_scores(timestamptz, timestamptz),
  public._ls_ranked(date, date), public._ls_settle(text, date), public.lounge_board(text), public.lounge_claim() from public, anon, authenticated;
grant execute on function public.lounge_board(text) to anon, authenticated;   -- 순위표는 로그인 안 한 사람도 봄(이름·점수만, 시험 계정 숨김)
grant execute on function public.lounge_claim() to authenticated;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 확인(적용 뒤)
--   select public.lounge_board('week');  select public.lounge_board('season');
--   select md5(prosrc) from pg_proc where oid = 'public.attend()'::regprocedure;  -- 새 정의 md5 를 다음 SQL 안전장치에
-- 되돌리기(보상 장부를 지우면 그만큼 잔액이 줄어듦. 되돌릴 때는 사용자와 먼저 정할 것)
--   begin;
--   -- 먼저 attend(), _points() 를 이 파일 적용 전 정의로 다시 만듦(새 테이블을 부르므로 테이블보다 먼저). 옛 정의는 _sql/lounge/g3-21-before.sql
--   drop function public.lounge_claim(); drop function public.lounge_board(text); drop function public._ls_settle(text, date); drop function public._ls_ranked(date, date);
--   drop function public._ls_scores(timestamptz, timestamptz); drop function public._ls_season_no(date); drop function public._ls_cfg();
--   drop table public.ls_rewards; drop table public.ls_settled; drop table public.att_pts;
--   delete from public.owned where item_id like 't\_ls%'; delete from public.items where id like 't\_ls%';
--   commit;
