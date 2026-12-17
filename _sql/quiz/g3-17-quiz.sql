-- g3-17: 퀴즈쇼(quiz) 서버 기능 · 2026-12-16 (Claude) · 아직 실행 안 함(수한님 승인 뒤 실행)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 한 판 기록(2~20명, 로그인한 사람 2명 이상일 때만):
--     g3q_open(자리 잡기, 20자리까지, 모드 f=끝까지·s=틀리면 탈락, 문제당 10·15·20초) / g3q_report(각자 판 결과 알리기)
--     / g3q_close(알린 결과가 모두 같을 때만 g3_results 에 남김, 1분 안에 끝난 판은 안 남김)
--     결과 한 사람 몫 = {r 등수(봇 포함, 맞힌 수가 같으면 맞힌 문제에 쓴 시간이 짧은 쪽이 앞), c 맞힌 수(0~30),
--                       t 맞힌 문제에 쓴 시간 합(0.1초 단위), o 탈락한 문제 번호(탈락 안 했으면 0)}
--     quiz/game.js 의 resOf()·srvPractice() 와 같음
--   · g3q_claim(업적), g3q_best_board(많이 맞힌 순 기록 판, 사람끼리 판+봇전, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 13개(합계 355P, kind='auto', metric 'g3qz_…'), 상점 품목(qzstage 8 · qzbtn 8 · qzplate 6), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · items_kind_check 에 'qzstage','qzbtn','qzplate'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'quiz'
--   · g3_practice_add 의 게임 목록에 'quiz' + 퀴즈쇼 결과 범위 확인 한 덩어리
--   · stat_bump2 의 게임 정규식에 quiz
--   · wrap_g3 의 게임 배열에 'quiz'
-- ★ 정의 전체를 다시 쓰지 않고 "실행하는 그 순간의 운영 정의"를 읽어 quiz 자리에만 값을 끼워 넣습니다.
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 quiz 가 있거나, g3q_ 함수가 이미 있으면 오류를 내고 전체 취소(아무것도 안 바뀜).
--   (만든 바탕: 2026-12-16 운영 정의. 체크 끝 값 'curling'·'cusheet', g3_practice_add md5 0b31277b… / stat_bump2 73a1ebab… / wrap_g3 963288ad…
--    값 끼워 넣는 방식이라 다른 게임이 먼저 들어가도 됨)
-- 봇전(사람 1명 + 봇 1~7명): g3_practice_add(p_game 'quiz', p_mode 'f-15' 꼴, p_score = 맞힌 수, p_stat {c,t,o}).
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 다른 새 게임 SQL 과 동시에 돌리지 말고 하나씩.
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0)~1) 안전장치 + 기존 정의에 quiz 끼워 넣기 ---------------------------------------------
do $$
declare
  src text; nsrc text; n int; anchor text; blk text; r record; def text; ndef text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3q_') then
    raise exception 'g3q_ 함수가 이미 있음(이미 적용됐는지 확인)';
  end if;

  -- (가) 체크 조건 4개: 끝 값 뒤에 새 값
  n := 0;
  for r in select c.conname, c.conrelid::regclass as tbl, pg_get_constraintdef(c.oid) as def from pg_constraint c
           where c.conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check')
             and c.connamespace = 'public'::regnamespace loop
    n := n + 1;
    def := r.def;
    if def ~ '''(quiz|qzstage|qzbtn|qzplate)''' then raise exception '체크 조건에 이미 퀴즈쇼 값이 있음: % %', r.conname, def; end if;
    if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then
      raise exception '체크 조건 모양이 예상과 다름: % %', r.conname, def;
    end if;
    if r.conname = 'items_kind_check' then
      if def !~ 'cusheet' then raise exception 'items_kind_check 에 cusheet 가 없음(바탕과 다름): %', def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'qzstage'::text, 'qzbtn'::text, 'qzplate'::text])$q$);
    else
      if def !~ 'curling' then raise exception '% 에 curling 이 없음(바탕과 다름): %', r.conname, def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'quiz'::text])$q$);
    end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, ndef);
  end loop;
  if n <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', n; end if;

  -- (나) g3_practice_add: 게임 목록에 'quiz' + 퀴즈쇼 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''quiz''' then raise exception 'g3_practice_add 에 이미 quiz 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'quiz')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;$q$;
  if (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)를 찾지 못함'; end if;
  -- c = 맞힌 수 = p_score(0~30), t = 맞힌 문제에 쓴 시간(0.1초, 한 문제 제한 시간 × 맞힌 수 넘지 않음), o = 탈락한 문제 번호
  -- 끝까지 모드(f)는 o = 0. 탈락 모드(s)는 틀리거나 못 고른 문제에서 바로 탈락하므로 o > 0 이면 c = o - 1, 끝까지 살아남으면 c = 30
  blk := $b$  if p_game = 'quiz' then
    if coalesce(p_mode, '') !~ '^[fs]-(10|15|20)$' or p_score > 30
       or exists (select 1 from unnest(array['c', 't', 'o']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,4}$') then raise exception 'bad result'; end if;
    if (st ->> 'c')::int <> p_score or (st ->> 'o')::int > 30
       or (st ->> 't')::int > p_score * split_part(p_mode, '-', 2)::int * 10 + 1
       or (left(p_mode, 1) = 'f' and (st ->> 'o')::int <> 0)
       or (left(p_mode, 1) = 's' and (st ->> 'o')::int > 0 and p_score <> (st ->> 'o')::int - 1)
       or (left(p_mode, 1) = 's' and (st ->> 'o')::int = 0 and p_score <> 30) then raise exception 'bad result'; end if;
  end if;
$b$;
  nsrc := replace(nsrc, anchor, blk || anchor);
  execute nsrc;

  -- (다) stat_bump2: 정규식에 quiz
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|quiz\|' then raise exception 'stat_bump2 에 이미 quiz 가 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|quiz|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'quiz'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''quiz''' then raise exception 'wrap_g3 에 이미 quiz 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'quiz']) as game$q$);
end $$;

-- 2) 사람끼리 한 판: 자리 잡기 -----------------------------------------------------------
-- p_md 'f'(끝까지) 또는 's'(틀리면 탈락), p_qt 문제당 초(10·15·20), p_n 판의 자리 수(봇 포함 2~20).
create or replace function public.g3q_open(p_key text, p_cid text, p_md text, p_qt integer, p_n integer)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[A-Za-z0-9]{1,16}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_md is null or p_md not in ('f', 's') or p_qt is null or p_qt not in (10, 15, 20)
     or p_n is null or p_n not between 2 and 20 then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'quiz' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'quiz' and game_key = p_key) >= 20 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'quiz' and game_key = p_key
             and (opts ->> 'md' <> p_md or (opts ->> 'qt')::int <> p_qt or (opts ->> 'n')::int <> p_n or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'quiz' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('quiz', p_key, p_cid, u, jsonb_build_object('md', p_md, 'qt', p_qt, 'n', p_n), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $$;

-- 3) 결과 알리기. p_res = {자리: 결과(위 설명)} 판의 사람 자리 모두. null 이면 스스로 나감 ------------------
create or replace function public.g3q_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare b public.g3_seats; n int; k text; v jsonb; f text; md text; qt int; np int; c int; o int;
begin
  select * into b from public.g3_seats where game = 'quiz' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'quiz' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  md := b.opts ->> 'md'; qt := (b.opts ->> 'qt')::int; np := (b.opts ->> 'n')::int;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 4000 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n not between 2 and np then return json_build_object('err', 'bad'); end if;
  for k, v in select * from jsonb_each(p_res) loop
    if k !~ '^[a-z0-9]{8,40}$' or jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'c', 't', 'o'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,4}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    c := (v ->> 'c')::int; o := (v ->> 'o')::int;
    if (v ->> 'r')::int not between 1 and np or c > 30 or o > 30 or (v ->> 't')::int > c * qt * 10 + 1
       or (md = 'f' and o <> 0) or (md = 's' and o > 0 and c <> o - 1) or (md = 's' and o = 0 and c <> 30) then return json_build_object('err', 'bad'); end if;
  end loop;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'quiz' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $$;

-- 4) 남기기: 알린 결과가 모두 같을 때만. 1분 안에 끝난 판은 안 남김.
--    판 중간에 나간 사람도 판에는 남아 있으므로(못 고른 문제는 틀린 것) 다른 사람들이 알린 결과대로 남김 ----------------
create or replace function public.g3q_close(p_key text, p_cid text, p_secret uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int;
begin
  if not exists (select 1 from public.g3_seats where game = 'quiz' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3q:' || p_key));
  if exists (select 1 from public.g3_results where game = 'quiz' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'quiz' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'quiz' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'quiz' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'quiz' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'quiz' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'quiz' and game_key = p_key) > now() - interval '60 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'quiz', (s.opts ->> 'md') || '-' || (s.opts ->> 'qt'), p_key, s.user_id,
         (pick -> s.cid ->> 'r')::int, (pick -> s.cid ->> 'c')::int, (s.opts ->> 'n')::int,
         (pick -> s.cid) || jsonb_build_object('quit', case when (s.st ->> 'quit') = 'true' then 1 else 0 end)
  from public.g3_seats s where s.game = 'quiz' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'quiz' and game_key = p_key));
end $$;

-- 5) 많이 맞힌 순 (사람끼리 판 + 봇전). best = 한 판 최고 맞힌 수, avg = 평균 맞힌 수 ------------------------
create or replace function public.g3q_best_board(p_period text)
returns table(user_id uuid, name text, best integer, avg numeric, games integer)
language sql stable security definer set search_path = '' as $$
  with a as (select x.user_id, x.score from public.g3_results x where x.game = 'quiz' and x.at >= public.period_start(p_period)
             union all
             select y.user_id, y.score from public.g3_practice y where y.game = 'quiz' and y.score <= 30 and y.created_at >= public.period_start(p_period)),
       b as (select a.user_id, max(a.score)::int m, round(avg(a.score), 1) v, count(*)::int g from a group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.v, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;

-- 6) 업적 받기 (game='quiz' 기록만. 봇전은 g3_practice_add 가 범위를 확인한 기록) ----------------------------
create or replace function public.g3q_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select x.rank, x.score, x.mode, x.players from public.g3_results x where x.user_id = u and x.game = 'quiz' and x.score <= 30),
       p as (select y.rank, y.score, y.mode, y.level from public.g3_practice y where y.user_id = u and y.game = 'quiz' and y.score <= 30),
       al as (select rank, score, mode from r union all select rank, score, mode from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games,
         (select count(*) from p where rank = 1 and level = 'hard') hardw,
         (select count(*) from r where rank = 1 and left(mode, 1) = 's' and players >= 3) lastman,
         (select count(*) from r where rank = 1 and players >= 10) bigwin,
         count(*) plays, count(*) filter (where rank = 1) winall, coalesce(sum(score), 0) csum, coalesce(max(score), 0) best,
         coalesce(max(score) filter (where left(mode, 1) = 's'), 0) survbest from al),
       ok as (select a.id from public.achievements a, st where a.game = 'quiz' and a.kind = 'auto' and (case a.metric
           when 'g3qz_play' then st.plays when 'g3qz_winall' then st.winall when 'g3qz_wins' then st.wins when 'g3qz_games' then st.games
           when 'g3qz_hardw' then st.hardw when 'g3qz_csum' then st.csum when 'g3qz_best' then st.best when 'g3qz_survbest' then st.survbest
           when 'g3qz_lastman' then st.lastman when 'g3qz_big' then st.bigwin else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;

revoke all on function public.g3q_open(text, text, text, integer, integer), public.g3q_report(text, text, uuid, jsonb), public.g3q_close(text, text, uuid),
  public.g3q_claim(), public.g3q_best_board(text) from public, anon;
grant execute on function public.g3q_open(text, text, text, integer, integer), public.g3q_report(text, text, uuid, jsonb), public.g3q_close(text, text, uuid),
  public.g3q_claim(), public.g3q_best_board(text) to authenticated;
-- 기록 판은 로그인 안 한 손님도 볼 수 있게(컬링·스파이더 기록 판과 같음)
grant execute on function public.g3q_best_board(text) to anon;

-- 7) 업적 13개 (합계 355P) --------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('qz_first',   'quiz', '첫 무대',          '퀴즈쇼 한 판 끝까지 하기 (봇전 포함)',                 'auto', 'g3qz_play',     1,   10, false, 1700),
  ('qz_win1',    'quiz', '첫 우승',          '퀴즈쇼에서 처음으로 1등 하기 (봇전 포함)',             'auto', 'g3qz_winall',   1,   15, false, 1701),
  ('qz_wins10',  'quiz', '퀴즈 단골 우승',   '사람끼리 한 판에서 1등 10번 하기',                     'auto', 'g3qz_wins',     10,  40, false, 1702),
  ('qz_games30', 'quiz', '서른 번의 무대',   '사람끼리 한 판 30번 하기',                             'auto', 'g3qz_games',    30,  20, false, 1703),
  ('qz_hard',    'quiz', '봇보다 똑똑하게',  '어려움 봇과 한 판에서 1등 하기',                       'auto', 'g3qz_hardw',    1,   25, false, 1704),
  ('qz_c100',    'quiz', '정답 백 개',       '모두 합쳐 100문제 맞히기 (봇전 포함)',                 'auto', 'g3qz_csum',     100, 20, false, 1705),
  ('qz_c500',    'quiz', '오백 정답',        '모두 합쳐 500문제 맞히기 (봇전 포함)',                 'auto', 'g3qz_csum',     500, 40, false, 1706),
  ('qz_20',      'quiz', '스무 고개',        '한 판에서 20문제 넘게 맞히기',                         'auto', 'g3qz_best',     20,  15, false, 1707),
  ('qz_25',      'quiz', '스물다섯 고개',    '한 판에서 25문제 넘게 맞히기',                         'auto', 'g3qz_best',     25,  30, false, 1708),
  ('qz_surv15',  'quiz', '버티기 달인',      '탈락 모드에서 15문제 넘게 맞히기',                     'auto', 'g3qz_survbest', 15,  30, false, 1709),
  ('qz_lastman', 'quiz', '마지막 생존자',    '셋 넘게 한 사람끼리 탈락 모드에서 1등 하기',           'auto', 'g3qz_lastman',  1,   30, false, 1710),
  ('qz_big',     'quiz', '큰 무대의 주인',   '열 자리 넘는 사람끼리 한 판에서 1등 하기',             'auto', 'g3qz_big',      1,   35, false, 1711),
  ('qz_perfect', 'quiz', '만점',             '한 판 30문제를 모두 맞히기',                           'auto', 'g3qz_best',     30,  45, true,  1720)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 8) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 quiz/game.js 의 CAT 과 같음, 기본 'classic' 은 품목 없음) ---------------
insert into public.items (id, kind, name, price, data, sort) values
  ('qzs_sunny',  'qzstage', '아침 스튜디오',  80,  '{"k":"sunny","tier":"rare"}', 1),
  ('qzs_forest', 'qzstage', '숲속 무대',      100, '{"k":"forest","tier":"rare"}', 2),
  ('qzs_ocean',  'qzstage', '바다 무대',      120, '{"k":"ocean","tier":"rare"}', 3),
  ('qzs_retro',  'qzstage', '복고 무대',      160, '{"k":"retro","tier":"epic"}', 4),
  ('qzs_night',  'qzstage', '별밤 무대',      200, '{"k":"night","tier":"epic"}', 5),
  ('qzs_gold',   'qzstage', '황금 무대',      280, '{"k":"gold","tier":"legend"}', 6),
  ('qzs_aurora', 'qzstage', '오로라 무대',    0,   '{"k":"aurora","lv":20,"tier":"epic"}', 910),
  ('qzs_galaxy', 'qzstage', '은하 무대',      0,   '{"k":"galaxy","lv":999,"ach":"qz_25","tier":"legend"}', 920),
  ('qzb_mint',   'qzbtn',   '박하 단추',      60,  '{"k":"mint","tier":"rare"}', 1),
  ('qzb_candy',  'qzbtn',   '사탕 단추',      80,  '{"k":"candy","tier":"rare"}', 2),
  ('qzb_wood',   'qzbtn',   '나무 단추',      100, '{"k":"wood","tier":"rare"}', 3),
  ('qzb_paper',  'qzbtn',   '원고지 단추',    120, '{"k":"paper","tier":"rare"}', 4),
  ('qzb_neon',   'qzbtn',   '네온 단추',      160, '{"k":"neon","tier":"epic"}', 5),
  ('qzb_gold',   'qzbtn',   '황금 단추',      260, '{"k":"gold","tier":"legend"}', 6),
  ('qzb_jewel',  'qzbtn',   '보석 단추',      0,   '{"k":"jewel","lv":15,"tier":"epic"}', 910),
  ('qzb_star',   'qzbtn',   '별빛 단추',      0,   '{"k":"star","lv":999,"ach":"qz_c500","tier":"legend"}', 920),
  ('qzp_red',    'qzplate', '빨강 이름표',    60,  '{"k":"red","tier":"rare"}', 1),
  ('qzp_sky',    'qzplate', '하늘 이름표',    80,  '{"k":"sky","tier":"rare"}', 2),
  ('qzp_lime',   'qzplate', '라임 이름표',    100, '{"k":"lime","tier":"rare"}', 3),
  ('qzp_violet', 'qzplate', '보라 이름표',    160, '{"k":"violet","tier":"epic"}', 4),
  ('qzp_gold',   'qzplate', '황금 이름표',    260, '{"k":"gold","tier":"legend"}', 5),
  ('qzp_crown',  'qzplate', '왕관 이름표',    0,   '{"k":"crown","lv":999,"ach":"qz_wins10","tier":"legend"}', 920),
  ('t_g3_qzking',  'title', '퀴즈 왕',        0,   '{"t":"퀴즈 왕","lv":999,"ach":"qz_wins10","tier":"legend"}', 985),
  ('t_g3_qzgenius','title', '만점왕',         0,   '{"t":"만점왕","lv":999,"ach":"qz_perfect","tier":"gold"}', 986)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'quiz';                                -- 13 · 355
-- select kind, count(*) from public.items where kind in ('qzstage', 'qzbtn', 'qzplate') group by 1;          -- 8 · 8 · 6
-- select id from public.items where id in ('t_g3_qzking', 't_g3_qzgenius');                                 -- 2줄
-- select proname from pg_proc where proname ~ '^g3q_' order by 1;                                            -- best_board, claim, close, open, report
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check');
--   → 앞의 값(curling·cusheet 와 그 전)이 모두 남고 끝에 quiz·qzstage·qzbtn·qzplate
-- select proname, prosrc ~ 'quiz', prosrc ~ 'curling' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');  -- 모두 true · true
-- select has_function_privilege('anon', 'public.g3q_best_board(text)', 'execute');                         -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('qzstage', 'qzbtn', 'qzplate') or id in ('t_g3_qzking', 't_g3_qzgenius');
-- delete from public.achievements where game = 'quiz';          -- user_achievements 는 on delete cascade
-- delete from public.g3_results where game = 'quiz'; delete from public.g3_practice where game = 'quiz'; delete from public.g3_seats where game = 'quiz';
-- drop function public.g3q_open(text, text, text, integer, integer), public.g3q_report(text, text, uuid, jsonb), public.g3q_close(text, text, uuid),
--   public.g3q_claim(), public.g3q_best_board(text);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 는 quiz 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
