-- ─────────────────────────────────────────────────────────────────────────────
-- 3구·4구(game = 'carom') 서버 기록: 순위 · 전적 · 업적 · 봇전 기록 · 이용 통계 · 연말 결산
-- 만든 날 2026-12-14 (Claude). 아직 운영 DB 에 적용하지 않았음. 확인 뒤 Supabase SQL Editor 에서 한 번에 실행.
--
-- ■ 더하는 것 (새로 만듦)
--   1. 함수 g3c_open / g3c_report / g3c_close : 사람끼리 1:1 3구·4구 결과 남기기 (포켓볼 g3p_* 와 같은 흐름, game='carom')
--   2. 함수 g3c_claim      : 3구·4구 업적 받기. game='carom' 기록만 셈 → 포켓볼 업적(g3p_claim, game='pool')과 섞이지 않음
--   3. 함수 g3c_rate_board : 3구·4구 승률 순위 (3판 이상)
--   4. 업적 13개 (achievements, game='carom', id 'cr_…', metric 'g3cr_…', 합계 315P)
--
-- ■ 바꾸는 것 (기존 것에 값 하나씩만 더함, 로직은 그대로)
--   ★ 윷놀이 SQL(_sql/yut/g3-8-yut.sql)이 먼저 적용된 운영 정의(2026-12-14 04시에 다시 읽음, 'yut' 들어 있음) 위에 'carom' 만 더함.
--     items_kind_check 는 3구·4구가 새 상점 종류를 안 써서 건드리지 않음(ystick·ytoken·yboard 그대로).
--   5. 표 검사 조건 g3_seats_game_check · g3_results_game_check · g3_practice_game_check 에 'carom' 추가 ('yut' 은 그대로)
--      (Postgres 는 검사 조건을 고칠 수 없어서 drop → 같은 이름으로 add. 기존 값은 그대로 다 들어 있음)
--   6. g3_practice_add : 받는 게임 목록에 'carom' + 3구·4구 값 검사 한 덩어리 추가 (다트·윷놀이 값 검사 등 나머지는 운영 정의 그대로)
--   7. stat_bump2      : 게임 이름 정규식에 carom 추가 (yut 그대로)
--   8. wrap_g3         : 결산 게임 배열에 'carom' 추가 (yut 그대로)
--   ※ g3_rank_board · g3_my_history 는 p_game 을 받는 공통 함수라 고칠 것 없음
--
-- ■ 실행 순서: 이 파일 전체를 한 번에(트랜잭션). 실행 전에 아래 "확인 1" 로 6~8 의 운영 정의가 이 파일이 바탕으로 한 것과 같은지 대조.
--   파일 맨 앞의 "0. 안전장치" 도 같은 대조를 하고, 다르면 오류를 내서 아무것도 바뀌지 않게 함(트랜잭션 전체 취소).
--   다르면: 운영 정의를 다시 읽어 그 위에 'carom' 만 다시 더한 뒤 길이 값을 고칠 것.
--
-- ■ 확인 1 (실행 전): 길이가 차례로 g3_practice_add 2468, stat_bump2 1423, wrap_g3 2620 이면 이 파일이 바탕으로 한 정의와 같음
--   select proname, length(pg_get_functiondef(oid)) from pg_proc where proname in ('g3_practice_add','stat_bump2','wrap_g3') and pronamespace = 'public'::regnamespace order by 1;
--   select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check','g3_results_game_check','g3_practice_game_check');  -- 셋 다 …'golf'::text, 'yut'::text]
--   (윷놀이 적용 전 길이는 1996, 1419, 2613 이었음)
--
-- ■ 되돌리기 (맨 아래 주석에 전체 문장)
--   drop function g3c_*; delete from achievements where game='carom'; 검사 조건·g3_practice_add·stat_bump2·wrap_g3 를 이전 정의로.
--
-- ■ 확인 select (맨 아래)
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0. 안전장치: 운영 정의가 이 파일이 바탕으로 한 것과 다르면 멈춤 ----------------------
do $$
declare n_pa int; n_sb int; n_wr int; c text;
begin
  select length(pg_get_functiondef('public.g3_practice_add'::regproc)), length(pg_get_functiondef('public.stat_bump2'::regproc)), length(pg_get_functiondef('public.wrap_g3'::regproc))
    into n_pa, n_sb, n_wr;
  if (n_pa, n_sb, n_wr) <> (2468, 1423, 2620) then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 % (기대 2468, 1423, 2620). 다시 읽어 carom 만 더할 것', n_pa, n_sb, n_wr;
  end if;
  for c in select pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check') loop
    if c <> 'CHECK ((game = ANY (ARRAY[''darts''::text, ''bowling''::text, ''ludo''::text, ''pool''::text, ''golf''::text, ''yut''::text])))' then
      raise exception '검사 조건이 바뀜: %', c;
    end if;
  end loop;
end $$;

-- 5. 검사 조건에 'carom' ('yut' 그대로) ----------------------------------------
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom']));

-- 1. 사람끼리 결과 -------------------------------------------------------------
-- 자리 잡기. p_mode '4'(4구) / '3'(3구), p_goal 목표 점수(4구 5·10·20, 3구 3·5·10)
create or replace function public.g3c_open(p_key text, p_cid text, p_mode text, p_goal integer)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_mode is null or p_mode not in ('3', '4')
     or p_goal is null or not ((p_mode = '4' and p_goal in (5, 10, 20)) or (p_mode = '3' and p_goal in (3, 5, 10))) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'carom' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'carom' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'carom' and game_key = p_key and (opts ->> 'mode' <> p_mode or (opts ->> 'goal')::int <> p_goal or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'carom' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('carom', p_key, p_cid, u, jsonb_build_object('mode', p_mode, 'goal', p_goal), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $$;

-- 결과 알리기. p_res = {자리: {r 등수, p 낸 점수, b 최다 연속 득점, f 파울, m 마세 득점}} (두 자리). 무승부면 둘 다 r=1.
-- p_res 가 null 이면 스스로 나감
create or replace function public.g3c_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare b public.g3_seats; n int; k text; v jsonb; f text; goal int;
begin
  select * into b from public.g3_seats where game = 'carom' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'carom' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 800 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  goal := (b.opts ->> 'goal')::int;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'p', 'b', 'f', 'm'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,3}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and 2 or (v ->> 'p')::int > goal + 60 or (v ->> 'b')::int > goal or (v ->> 'm')::int > (v ->> 'p')::int then return json_build_object('err', 'bad'); end if;
  end loop;
  if (select count(*) from jsonb_each(p_res) x where (x.value ->> 'r') = '1') < 1 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'carom' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $$;

-- 남기기: 둘이 알린 결과가 같을 때만. 너무 빠른 판(1분 미만)은 남기지 않음
create or replace function public.g3c_close(p_key text, p_cid text, p_secret uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'carom' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3c:' || p_key));
  if exists (select 1 from public.g3_results where game = 'carom' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'carom' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'carom' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'carom' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'carom' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'carom' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'carom' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'carom' and game_key = p_key) > now() - interval '60 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'carom', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, least((pick -> s.cid ->> 'p')::int, 20), n_all,
         jsonb_build_object('pts', least((pick -> s.cid ->> 'p')::int, 20), 'best', least((pick -> s.cid ->> 'b')::int, 20), 'foul', (pick -> s.cid ->> 'f')::int,
                            'ms', least((pick -> s.cid ->> 'm')::int, 20), 'goal', (s.opts ->> 'goal')::int)
  from public.g3_seats s where s.game = 'carom' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'carom' and game_key = p_key));
end $$;

-- 3. 승률 순위 -------------------------------------------------------------------
create or replace function public.g3c_rate_board(p_period text)
returns table(user_id uuid, name text, rate integer, games integer, best integer)
language sql stable security definer set search_path = '' as $$
  with b as (select x.user_id, count(*)::int g, (count(*) filter (where x.rank = 1))::int w, coalesce(max((x.stat ->> 'best')::int), 0) m
             from public.g3_results x where x.game = 'carom' and x.at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), round(100.0 * b.w / b.g)::int, b.g, b.m from b join public.profiles p on p.id = b.user_id
  where b.g >= 3 order by 3 desc, b.g desc limit 50
$$;

-- 2. 업적 받기 (game='carom' 기록만) ---------------------------------------------
-- 봇전은 점수 20 이하만 셈(목표 점수 최대 20). 무승부(둘 다 1등)는 승리로 세지 않음.
create or replace function public.g3c_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select x.*, (x.rank = 1 and not exists (select 1 from public.g3_results y where y.game = 'carom' and y.game_key = x.game_key and y.user_id <> x.user_id and y.rank = 1)) win
             from public.g3_results x where x.user_id = u and x.game = 'carom'),
       p as (select y.*, (y.rank = 1 and coalesce((y.stat ->> 'draw')::int, 0) = 0) win from public.g3_practice y where y.user_id = u and y.game = 'carom' and y.score <= 20),
       al as (select mode, win, score, stat from r union all select mode, win, score, stat from p),
       st as (select (select count(*) from r where win) wins, (select count(*) from r) games, (select count(*) from p where win and level = 'hard') hardw,
         count(*) filter (where win and mode = '4') w4, count(*) filter (where win and mode = '3') w3,
         coalesce(sum(least(score, 20)), 0) pts, coalesce(max(least((stat ->> 'best')::int, 20)), 0) run,
         coalesce(max(least((stat ->> 'best')::int, 20)) filter (where mode = '3'), 0) run3,
         coalesce(sum(least((stat ->> 'ms')::int, 20)), 0) ms,
         count(*) filter (where win and mode = '4' and coalesce((stat ->> 'foul')::int, 1) = 0 and score >= 5) clean from al),
       ok as (select a.id from public.achievements a, st where a.game = 'carom' and a.kind = 'auto' and (case a.metric
           when 'g3cr_wins' then st.wins when 'g3cr_games' then st.games when 'g3cr_hardw' then st.hardw when 'g3cr_w4' then st.w4 when 'g3cr_w3' then st.w3
           when 'g3cr_pts' then st.pts when 'g3cr_run' then st.run when 'g3cr_run3' then st.run3 when 'g3cr_ms' then st.ms when 'g3cr_clean' then st.clean else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;

-- 4. 업적 13개 (합계 315P). sort 740~ (포켓볼 710~731 다음) ----------------------
insert into public.achievements (id, kind, metric, threshold, name, descr, hidden, points, sort, game) values
  ('cr_first_win', 'auto', 'g3cr_wins',  1,   '첫 캐롬 승리',     '3구·4구 온라인 대전에서 처음으로 이기기',              false, 10, 740, 'carom'),
  ('cr_wins_10',   'auto', 'g3cr_wins',  10,  '캐롬 단골',        '3구·4구 온라인 대전에서 10번 이기기',                  false, 40, 741, 'carom'),
  ('cr_games_30',  'auto', 'g3cr_games', 30,  '서른 판의 큐',      '3구·4구 온라인 대전 30판 하기',                        false, 20, 742, 'carom'),
  ('cr_hardbot',   'auto', 'g3cr_hardw', 1,   '봇보다 한 쿠션 위', '3구·4구에서 어려움 봇을 이기기',                       false, 20, 743, 'carom'),
  ('cr_win4',      'auto', 'g3cr_w4',    5,   '빨간 공 둘',        '4구를 다섯 번 이기기 (봇전 포함)',                     false, 15, 744, 'carom'),
  ('cr_win3',      'auto', 'g3cr_w3',    5,   '쿠션 셋',           '3구를 다섯 번 이기기 (봇전 포함)',                     false, 15, 745, 'carom'),
  ('cr_pt1',       'auto', 'g3cr_pts',   1,   '첫 득점',           '3구·4구에서 처음으로 점수 내기',                       false, 5,  750, 'carom'),
  ('cr_pt100',     'auto', 'g3cr_pts',   100, '득점 백',           '3구·4구에서 점수를 모두 100점 내기',                   false, 30, 751, 'carom'),
  ('cr_run3',      'auto', 'g3cr_run',   3,   '세 번 이어서',      '한 차례에 3점 이어서 내기',                            false, 10, 752, 'carom'),
  ('cr_run5',      'auto', 'g3cr_run',   5,   '하이런 다섯',       '한 차례에 5점 이어서 내기',                            false, 40, 753, 'carom'),
  ('cr_run3c',     'auto', 'g3cr_run3',  2,   '쓰리쿠션 연타',     '3구에서 한 차례에 2점 이어서 내기',                    true,  30, 760, 'carom'),
  ('cr_masse',     'auto', 'g3cr_ms',    1,   '휘어 가는 공',      '큐를 세우고 옆을 쳐서(마세) 점수 내기',                true,  30, 761, 'carom'),
  ('cr_clean',     'auto', 'g3cr_clean', 1,   '깨끗한 4구',        '파울 없이 4구를 이기기 (5점 이상 판)',                 true,  50, 762, 'carom')
on conflict (id) do update set kind = excluded.kind, metric = excluded.metric, threshold = excluded.threshold, name = excluded.name,
  descr = excluded.descr, hidden = excluded.hidden, points = excluded.points, sort = excluded.sort, game = excluded.game;

-- 6. g3_practice_add: 'carom' 추가 + 3구·4구 값 검사 -------------------------------
-- 바꾸기 전과 다른 곳: ① 게임 목록에 'carom' ② "if p_game = 'carom'" 덩어리. 나머지(윷놀이 값 검사 포함)는 운영 정의(길이 2468) 그대로.
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom') then raise exception 'bad result'; end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9:-]{4,60}$' or p_level not in ('easy', 'normal', 'hard')
     or p_bots is null or p_bots < 1 or p_bots > 7 or p_rank is null or p_rank < 1 or p_rank > p_bots + 1
     or p_score is null or p_score < 0 or p_score > 100000 or char_length(coalesce(p_mode, '')) > 12 or pg_column_size(st) > 600 then raise exception 'bad result'; end if;
  if p_game = 'darts' then
    if p_mode not in ('cu', '301', '501', '301d', '501d') or p_score > 1440
       or coalesce((st ->> 'best')::int, 0) not between 0 and 180 or coalesce((st ->> 'bulls')::int, 0) not between 0 and 45
       or coalesce((st ->> 'b3')::int, 0) not between 0 and 3 or coalesce((st ->> 'fin')::int, 6) not between 6 and 45 then raise exception 'bad result'; end if;
  end if;
  if p_game = 'yut' then
    if coalesce(p_mode, '') !~ '^[ps]-[01]-[234]$' or p_bots > 3 or p_score > 4
       or coalesce((st ->> 'home')::int, 0) not between 0 and 4 or coalesce((st ->> 'cap')::int, 0) not between 0 and 99
       or coalesce((st ->> 'lost')::int, 0) not between 0 and 99 or coalesce((st ->> 'mo')::int, 0) not between 0 and 99
       or coalesce((st ->> 'card')::int, 0) not between 0 and 99 then raise exception 'bad result'; end if;
  end if;
  if p_game = 'carom' then
    if p_mode not in ('3', '4') or p_bots <> 1 or p_score > 80
       or coalesce((st ->> 'best')::int, 0) not between 0 and 20 or coalesce((st ->> 'ms')::int, 0) not between 0 and p_score
       or coalesce((st ->> 'foul')::int, 0) not between 0 and 300 or coalesce((st ->> 'draw')::int, 0) not between 0 and 1 then raise exception 'bad result'; end if;
  end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $$;

-- 7. stat_bump2: 정규식에 carom (yut 그대로) ---------------------------------------
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
returns void language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|carom|lounge|zztest)$' then return; end if;
  if p_kind is null or p_kind !~ '^(visit|start|finish)$' then return; end if;
  if m !~ '^(online|bot|solo|rogue|-)$' then m := '-'; end if;
  if e !~ '^(pc|android|ios|kakao|other)$' then e := 'other'; end if;
  if z !~ '^(1|2|3|4|5\+|-)$' then z := '-'; end if;
  if l !~ '^(s|m|l|-)$' then l := '-'; end if;
  if p_kind = 'visit' then m := '-'; z := '-'; end if;
  if p_kind <> 'finish' then l := '-'; end if;
  insert into public.usage_detail (day, game, kind, mode, env, size, len, n) values (d, p_game, p_kind, m, e, z, l, 1)
  on conflict (day, game, kind, mode, env, size, len) do update set n = public.usage_detail.n + 1;
  begin
    insert into public.usage_daily (day, game, kind, n) values (d, p_game, p_kind, 1)
    on conflict (day, game, kind) do update set n = public.usage_daily.n + 1;
  exception when check_violation then null;
  end;
end $$;

-- 8. wrap_g3: 게임 배열에 'carom' (yut 그대로) -------------------------------------
create or replace function public.wrap_g3(yr integer)
returns json language plpgsql stable security definer set search_path = '' as $$
declare
  t0 timestamptz := make_timestamptz(yr, 1, 1, 0, 0, 0, 'Asia/Seoul');
  t1 timestamptz := make_timestamptz(yr + 1, 1, 1, 0, 0, 0, 'Asia/Seoul');
  u uuid := auth.uid();
  res json;
begin
  if yr < 2026 or yr > 2100 then return null; end if;
  with r as (select x.game, x.game_key, x.user_id, x.rank, x.score, x.players, x.at, coalesce(p.nick, p.username) as nm
             from public.g3_results x join public.profiles p on p.id = x.user_id where x.at >= t0 and x.at < t1),
       b as (select y.game, y.user_id, y.rank, y.created_at from public.g3_practice y where y.created_at >= t0 and y.created_at < t1),
       per as (select game, user_id, max(nm) as nm, count(*)::int as g, (count(*) filter (where rank = 1))::int as w from r group by 1, 2),
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut', 'carom']) as game),
       allg as (select game, at as ts from (select distinct on (game, game_key) game, game_key, at from r order by game, game_key, at) q
                union all select game, created_at from b)
  select json_build_object(
    'year', yr,
    'games', (select coalesce(json_object_agg(gl.game, json_build_object(
        'g', (select count(distinct game_key) from r where r.game = gl.game),
        'bot', (select count(*) from b where b.game = gl.game),
        'people', (select count(*) from per where per.game = gl.game),
        'king', (select row_to_json(t) from (select user_id, nm, w, g from per where per.game = gl.game and w > 0 order by w desc, g asc limit 1) t),
        'top', (select row_to_json(t) from (select user_id, nm, g, w from per where per.game = gl.game order by g desc, w desc limit 1) t))), '{}'::json) from gl),
    'total', (select count(*) from allg),
    'fav', (select row_to_json(t) from (select game, count(*)::int as n from allg group by 1 order by 2 desc, 1 limit 1) t),
    'me', case when u is null or not exists (select 1 from public.profiles where id = u) then null else (
        select coalesce(json_object_agg(gl.game, json_build_object(
          'g', (select count(*) from r where r.game = gl.game and r.user_id = u),
          'w', (select count(*) from r where r.game = gl.game and r.user_id = u and r.rank = 1),
          'bot_g', (select count(*) from b where b.game = gl.game and b.user_id = u),
          'bot_w', (select count(*) from b where b.game = gl.game and b.user_id = u and b.rank = 1))), '{}'::json) from gl) end
  ) into res;
  return res;
end $$;

-- 권한: 새 함수는 로그인한 사람만 -------------------------------------------------
revoke all on function public.g3c_open(text, text, text, integer) from public, anon;
revoke all on function public.g3c_report(text, text, uuid, jsonb) from public, anon;
revoke all on function public.g3c_close(text, text, uuid) from public, anon;
revoke all on function public.g3c_claim() from public, anon;
revoke all on function public.g3c_rate_board(text) from public, anon;
grant execute on function public.g3c_open(text, text, text, integer) to authenticated;
grant execute on function public.g3c_report(text, text, uuid, jsonb) to authenticated;
grant execute on function public.g3c_close(text, text, uuid) to authenticated;
grant execute on function public.g3c_claim() to authenticated;
grant execute on function public.g3c_rate_board(text) to authenticated;

commit;

-- ── 확인 select ────────────────────────────────────────────────────────────────
-- select id, name, points, hidden from public.achievements where game = 'carom' order by sort;          -- 13줄, 합계 315
-- select sum(points) from public.achievements where game = 'carom';                                       -- 315
-- select proname from pg_proc where proname like 'g3c\_%' order by 1;                                    -- claim, close, open, rate_board, report
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check');
-- select count(*) from public.achievements a join public.user_achievements ua on ua.ach_id = a.id where a.game = 'pool';  -- 실행 전후 같아야 함(포켓볼 업적 그대로)

-- ── 되돌리기 (필요할 때만) ──────────────────────────────────────────────────────
-- begin;
-- drop function public.g3c_open(text, text, text, integer); drop function public.g3c_report(text, text, uuid, jsonb);
-- drop function public.g3c_close(text, text, uuid); drop function public.g3c_claim(); drop function public.g3c_rate_board(text);
-- delete from public.achievements where game = 'carom';            -- user_achievements 는 on delete cascade 로 같이 지워짐
-- delete from public.g3_results where game = 'carom'; delete from public.g3_practice where game = 'carom'; delete from public.g3_seats where game = 'carom';
-- 검사 조건 3개·g3_practice_add·stat_bump2·wrap_g3 는 'carom' 이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨.
-- 꼭 되돌리려면 'yut' 은 남기고 'carom' 만 빼서 다시 drop/add·create or replace (윷놀이 값이 빠지지 않게 주의).
-- commit;
