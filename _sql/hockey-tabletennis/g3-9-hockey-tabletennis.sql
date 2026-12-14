-- g3-9: 에어하키(hockey) · 탁구(tabletennis) 서버 기능 · 2026-12-14 · 아직 실행 안 함
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 한 판 기록: g3h_open / g3h_report / g3h_close (에어하키), g3t_open / g3t_report / g3t_close (탁구)
--     포켓볼(g3p_*)과 같은 방식: 시작할 때 자리를 잡고, 끝나면 둘이 각자 결과를 알리고, 두 결과가 같을 때만 g3_results 에 남김.
--   · 업적 받기: g3h_claim, g3t_claim (g3_results + g3_practice 로만 계산)
--   · 업적 24개(에어하키 12, 탁구 12, kind='auto'), 상점 품목(hboard·hmallet·ttable·tpaddle), 업적 보상 칭호 4·닉네임 효과 2·테마 2
--     테마: th_g3rink "네온 오락실"(업적 hk_comeback), th_g3gym "오후의 체육관"(업적 tt_ace20). 장면은 yacht/theme.js 의 SCENES.g3rink·g3gym.
--     (아이템 id 에서 th_ 를 뗀 값이 장면 이름과 같아야 요트에서 적용됩니다)
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 윷놀이(yut)·3구4구(carom)가 이미 적용된 운영 정의(2026-12-14 다시 읽음) 위에 두 게임만 더함
--   · items_kind_check 에 'hboard','hmallet','ttable','tpaddle'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'hockey','tabletennis'
--   · g3_practice_add 의 게임 목록에 'hockey','tabletennis' (+ 두 게임의 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 hockey|tabletennis
--   · wrap_g3 의 게임 배열에 'hockey','tabletennis'
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의가 바탕과 같은지 대조하고, 다르면 오류로 전체 취소.
--   (바탕 길이: g3_practice_add 2869, stat_bump2 1429, wrap_g3 2629 / 체크에 'carom' 있음. 다르면 운영 정의를 다시 읽어 두 게임만 다시 더할 것)
-- 되돌리기: 맨 아래 "되돌리기" 주석의 문장을 실행(새 함수·업적·품목 지우기). 바꾼 기존 함수는 2026-12-14 서버 정의를 그대로 두고 목록 값만 더했으므로,
--           되돌릴 때는 목록에서 두 값을 빼면 됩니다.
-- 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의와 같은지 ------------------------------
do $$
declare n_pa int; n_sb int; n_wr int; c text;
begin
  select length(pg_get_functiondef('public.g3_practice_add'::regproc)), length(pg_get_functiondef('public.stat_bump2'::regproc)), length(pg_get_functiondef('public.wrap_g3'::regproc)) into n_pa, n_sb, n_wr;
  if n_pa <> 2869 or n_sb <> 1429 or n_wr <> 2629 then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 % (기대 2869, 1429, 2629). 다시 읽어 hockey·tabletennis 만 더할 것', n_pa, n_sb, n_wr;
  end if;
  for c in select pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check') loop
    if c not like '%carom%' and c not like '%yboard%' then raise exception '체크 조건이 바탕과 다름: %', c; end if;
  end loop;
end $$;

-- 1) 종류·게임 목록에 값 더하기 ------------------------------------------------
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard','hboard','hmallet','ttable','tpaddle']));
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis']));

-- 2) g3_practice_add: 게임 목록 + 두 게임의 범위 확인 ------------------------------
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom', 'hockey', 'tabletennis') then raise exception 'bad result'; end if;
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
  if p_game = 'hockey' then
    if p_mode not in ('5', '7', '11') or p_bots <> 1 or p_score > p_mode::int
       or coalesce((st ->> 'a')::int, 0) not between 0 and p_mode::int or coalesce((st ->> 'v')::int, 0) not between 0 and 60
       or coalesce((st ->> 'c')::int, 0) not between 0 and 1 then raise exception 'bad result'; end if;
  end if;
  if p_game = 'tabletennis' then
    if p_mode not in ('7', '11', '7x3', '11x3') or p_bots <> 1 or p_score > 99
       or coalesce((st ->> 'g')::int, 0) not between 0 and 2 or coalesce((st ->> 'a')::int, 0) not between 0 and 99
       or coalesce((st ->> 'm')::int, 0) not between 0 and 99 or coalesce((st ->> 'b')::int, 0) not between 0 and 999
       or coalesce((st ->> 'd')::int, 0) not between 0 and 3 then raise exception 'bad result'; end if;
  end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 3) stat_bump2: 게임 정규식에 두 게임 --------------------------------------------
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|carom|hockey|tabletennis|lounge|zztest)$' then return; end if;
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
end $function$;

-- 4) wrap_g3: 연말 결산 게임 배열에 두 게임 -----------------------------------------
create or replace function public.wrap_g3(yr integer)
 returns json language plpgsql stable security definer set search_path to ''
as $function$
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
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut', 'carom', 'hockey', 'tabletennis']) as game),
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
end $function$;

-- 5) 에어하키: 자리 잡기 · 결과 알리기 · 기록 · 업적 ---------------------------------
create or replace function public.g3h_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode not in ('5', '7', '11') then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'hockey' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'hockey' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'hockey' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'hockey' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('hockey', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과: {cid: {r 등수, p 넣은 골, a 먹은 골, v 가장 빠른 슛(km/h), c 3점 넘게 지다가 이김(0/1)}}
create or replace function public.g3h_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; f text; tgt int;
begin
  select * into b from public.g3_seats where game = 'hockey' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'hockey' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 800 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  tgt := (b.opts ->> 'mode')::int;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'p', 'a', 'v', 'c'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,3}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and 2 or (v ->> 'p')::int > tgt or (v ->> 'a')::int > tgt or (v ->> 'v')::int > 60 or (v ->> 'c')::int > 1 then return json_build_object('err', 'bad'); end if;
    if ((v ->> 'r')::int = 1) <> ((v ->> 'p')::int = tgt) then return json_build_object('err', 'bad'); end if;
  end loop;
  if (select count(*) from jsonb_each(p_res) x where (x.value ->> 'r') = '1') <> 1 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'hockey' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3h_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'hockey' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3h:' || p_key));
  if exists (select 1 from public.g3_results where game = 'hockey' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'hockey' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'hockey' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'hockey' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'hockey' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'hockey' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'hockey' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'hockey' and game_key = p_key) > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'hockey', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, (pick -> s.cid ->> 'p')::int, n_all,
         jsonb_build_object('g', (pick -> s.cid ->> 'p')::int, 'a', (pick -> s.cid ->> 'a')::int, 'v', (pick -> s.cid ->> 'v')::int, 'c', (pick -> s.cid ->> 'c')::int)
  from public.g3_seats s where s.game = 'hockey' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'hockey' and game_key = p_key));
end $function$;

create or replace function public.g3h_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'hockey'),
       p as (select * from public.g3_practice where user_id = u and game = 'hockey' and score <= 11),
       al as (select mode, rank, score, stat from r union all select mode, rank, score, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         coalesce(sum(least(score, 11)), 0) goals, coalesce(max(least((stat ->> 'v')::int, 60)), 0) fast,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'a')::int, 1) = 0) shut, count(*) filter (where rank = 1 and coalesce((stat ->> 'c')::int, 0) = 1) back,
         count(*) filter (where rank = 1 and mode = '11') w11 from al),
       ok as (select a.id from public.achievements a, st where a.game = 'hockey' and a.kind = 'auto' and (case a.metric
           when 'g3hk_wins' then st.wins when 'g3hk_games' then st.games when 'g3hk_hardw' then st.hardw when 'g3hk_goals' then st.goals
           when 'g3hk_fast' then st.fast when 'g3hk_shut' then st.shut when 'g3hk_back' then st.back when 'g3hk_w11' then st.w11 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

-- 6) 탁구: 자리 잡기 · 결과 알리기 · 기록 · 업적 -------------------------------------
create or replace function public.g3t_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode not in ('7', '11', '7x3', '11x3') then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'tabletennis' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'tabletennis' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'tabletennis' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'tabletennis' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('tabletennis', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과: {cid: {r 등수, p 얻은 점수, g 이긴 게임, a 서브 에이스, m 스매시, b 가장 긴 랠리, d 듀스 끝에 이긴 게임}}
create or replace function public.g3t_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; f text; need int;
begin
  select * into b from public.g3_seats where game = 'tabletennis' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'tabletennis' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 800 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  need := case when (b.opts ->> 'mode') like '%x3' then 2 else 1 end;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'p', 'g', 'a', 'm', 'b', 'd'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,3}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and 2 or (v ->> 'p')::int > 99 or (v ->> 'g')::int > need or (v ->> 'a')::int > (v ->> 'p')::int
       or (v ->> 'm')::int > 99 or (v ->> 'd')::int > (v ->> 'g')::int then return json_build_object('err', 'bad'); end if;
    if ((v ->> 'r')::int = 1) <> ((v ->> 'g')::int = need) then return json_build_object('err', 'bad'); end if;
  end loop;
  if (select count(*) from jsonb_each(p_res) x where (x.value ->> 'r') = '1') <> 1 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'tabletennis' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3t_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'tabletennis' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3t:' || p_key));
  if exists (select 1 from public.g3_results where game = 'tabletennis' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'tabletennis' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'tabletennis' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'tabletennis' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'tabletennis' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'tabletennis' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'tabletennis' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'tabletennis' and game_key = p_key) > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'tabletennis', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, (pick -> s.cid ->> 'p')::int, n_all,
         jsonb_build_object('p', (pick -> s.cid ->> 'p')::int, 'g', (pick -> s.cid ->> 'g')::int, 'a', (pick -> s.cid ->> 'a')::int, 'm', (pick -> s.cid ->> 'm')::int,
                            'b', (pick -> s.cid ->> 'b')::int, 'd', (pick -> s.cid ->> 'd')::int)
  from public.g3_seats s where s.game = 'tabletennis' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'tabletennis' and game_key = p_key));
end $function$;

create or replace function public.g3t_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'tabletennis'),
       p as (select * from public.g3_practice where user_id = u and game = 'tabletennis' and score <= 99),
       al as (select mode, rank, score, stat from r union all select mode, rank, score, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         coalesce(sum(least(score, 99)), 0) pts, coalesce(max(least((stat ->> 'b')::int, 999)), 0) rally,
         coalesce(sum(least((stat ->> 'a')::int, 99)), 0) aces, coalesce(sum(least((stat ->> 'm')::int, 99)), 0) smash,
         coalesce(sum(least((stat ->> 'd')::int, 3)), 0) deuce from al),
       ok as (select a.id from public.achievements a, st where a.game = 'tabletennis' and a.kind = 'auto' and (case a.metric
           when 'g3tt_wins' then st.wins when 'g3tt_games' then st.games when 'g3tt_hardw' then st.hardw when 'g3tt_pts' then st.pts
           when 'g3tt_rally' then st.rally when 'g3tt_aces' then st.aces when 'g3tt_smash' then st.smash when 'g3tt_deuce' then st.deuce else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3h_open(text, text, text), public.g3h_report(text, text, uuid, jsonb), public.g3h_close(text, text, uuid), public.g3h_claim(),
  public.g3t_open(text, text, text), public.g3t_report(text, text, uuid, jsonb), public.g3t_close(text, text, uuid), public.g3t_claim() from public, anon;
grant execute on function public.g3h_open(text, text, text), public.g3h_report(text, text, uuid, jsonb), public.g3h_close(text, text, uuid), public.g3h_claim(),
  public.g3t_open(text, text, text), public.g3t_report(text, text, uuid, jsonb), public.g3t_close(text, text, uuid), public.g3t_claim() to authenticated;

-- 7) 업적 (합계: 에어하키 300P, 탁구 270P) ------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('hk_first_win', 'hockey', '첫 에어하키 승리', '에어하키 온라인 대전에서 처음으로 이기기', 'auto', 'g3hk_wins', 1, 10, false, 910),
  ('hk_wins_10', 'hockey', '링크의 주인', '에어하키 온라인 대전에서 10번 이기기', 'auto', 'g3hk_wins', 10, 40, false, 911),
  ('hk_games_30', 'hockey', '서른 판의 땀', '에어하키 온라인 대전 30판 하기', 'auto', 'g3hk_games', 30, 20, false, 912),
  ('hk_hardbot', 'hockey', '봇보다 빠른 손', '어려움 봇을 이기기', 'auto', 'g3hk_hardw', 1, 20, false, 913),
  ('hk_win11', 'hockey', '긴 승부의 끝', '11점 판에서 이기기', 'auto', 'g3hk_w11', 1, 15, false, 914),
  ('hk_goal1', 'hockey', '첫 골', '골을 처음으로 넣기', 'auto', 'g3hk_goals', 1, 5, false, 920),
  ('hk_goal100', 'hockey', '골 백 개', '골을 모두 100개 넣기', 'auto', 'g3hk_goals', 100, 30, false, 921),
  ('hk_goal300', 'hockey', '골 삼백 개', '골을 모두 300개 넣기', 'auto', 'g3hk_goals', 300, 40, false, 922),
  ('hk_fast40', 'hockey', '번개 슛', '시속 40km 넘는 슛 치기', 'auto', 'g3hk_fast', 40, 15, false, 923),
  ('hk_fast50', 'hockey', '눈에 안 보이는 슛', '최고 속도(시속 45km) 슛 치기', 'auto', 'g3hk_fast', 45, 25, false, 924),
  ('hk_shutout', 'hockey', '철벽 수비', '한 골도 안 먹고 이기기', 'auto', 'g3hk_shut', 1, 40, true, 930),
  ('hk_comeback', 'hockey', '뒤집기', '3점 넘게 지다가 이기기', 'auto', 'g3hk_back', 1, 40, true, 931),
  ('tt_first_win', 'tabletennis', '첫 탁구 승리', '탁구 온라인 대전에서 처음으로 이기기', 'auto', 'g3tt_wins', 1, 10, false, 1010),
  ('tt_wins_10', 'tabletennis', '탁구장의 주인', '탁구 온라인 대전에서 10번 이기기', 'auto', 'g3tt_wins', 10, 40, false, 1011),
  ('tt_games_30', 'tabletennis', '서른 판의 라켓', '탁구 온라인 대전 30판 하기', 'auto', 'g3tt_games', 30, 20, false, 1012),
  ('tt_hardbot', 'tabletennis', '봇을 넘어선 손목', '어려움 봇을 이기기', 'auto', 'g3tt_hardw', 1, 20, false, 1013),
  ('tt_pt100', 'tabletennis', '백 점째', '점수를 모두 100점 얻기', 'auto', 'g3tt_pts', 100, 20, false, 1020),
  ('tt_pt500', 'tabletennis', '오백 점째', '점수를 모두 500점 얻기', 'auto', 'g3tt_pts', 500, 30, false, 1021),
  ('tt_rally10', 'tabletennis', '열 번 랠리', '한 랠리에서 10번 넘게 주고받기', 'auto', 'g3tt_rally', 10, 10, false, 1022),
  ('tt_rally20', 'tabletennis', '끝없는 랠리', '한 랠리에서 20번 넘게 주고받기', 'auto', 'g3tt_rally', 20, 30, false, 1023),
  ('tt_ace', 'tabletennis', '서브 에이스', '상대가 못 받는 서브 넣기', 'auto', 'g3tt_aces', 1, 10, false, 1024),
  ('tt_ace20', 'tabletennis', '에이스 스무 개', '서브 에이스를 모두 20개 넣기', 'auto', 'g3tt_aces', 20, 25, false, 1025),
  ('tt_smash50', 'tabletennis', '스매시 오십 번', '스매시를 모두 50번 치기', 'auto', 'g3tt_smash', 50, 25, false, 1026),
  ('tt_deuce', 'tabletennis', '듀스의 승자', '듀스 끝에 게임 이기기', 'auto', 'g3tt_deuce', 1, 30, true, 1030)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 8) 상점 품목 · 레벨 보상 · 업적 보상 -------------------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('hb_ice', 'hboard', '얼음 링크 탁자', 60, '{"k":"ice","tier":"rare"}', 1),
  ('hb_wood', 'hboard', '나무 탁자', 80, '{"k":"wood","tier":"rare"}', 2),
  ('hb_candy', 'hboard', '사탕 탁자', 100, '{"k":"candy","tier":"rare"}', 3),
  ('hb_neon', 'hboard', '네온 오락실', 150, '{"k":"neon","tier":"epic"}', 4),
  ('hb_space', 'hboard', '별빛 탁자', 0, '{"k":"space","lv":30,"tier":"legend"}', 910),
  ('hm_glass', 'hmallet', '유리 말렛', 60, '{"k":"glass","tier":"rare"}', 1),
  ('hm_wood', 'hmallet', '나무 말렛', 80, '{"k":"wood","tier":"rare"}', 2),
  ('hm_neon', 'hmallet', '네온 말렛', 120, '{"k":"neon","tier":"rare"}', 3),
  ('hm_chrome', 'hmallet', '크롬 말렛', 150, '{"k":"chrome","tier":"epic"}', 4),
  ('hm_star', 'hmallet', '별밤 말렛', 0, '{"k":"star","lv":999,"ach":"hk_goal100","tier":"epic"}', 920),
  ('hm_gold', 'hmallet', '황금 말렛', 0, '{"k":"gold","lv":999,"ach":"hk_wins_10","tier":"legend"}', 921),
  ('tb_green', 'ttable', '초록 탁구대', 60, '{"k":"green","tier":"rare"}', 1),
  ('tb_wood', 'ttable', '나무 탁구대', 80, '{"k":"wood","tier":"rare"}', 2),
  ('tb_sakura', 'ttable', '벚꽃 탁구대', 100, '{"k":"sakura","tier":"rare"}', 3),
  ('tb_night', 'ttable', '야간 경기 탁구대', 150, '{"k":"night","tier":"epic"}', 4),
  ('tb_gold', 'ttable', '황금 탁구대', 0, '{"k":"gold","lv":30,"tier":"legend"}', 910),
  ('tp_blue', 'tpaddle', '파랑 러버 라켓', 60, '{"k":"blue","tier":"rare"}', 1),
  ('tp_lime', 'tpaddle', '라임 라켓', 60, '{"k":"lime","tier":"rare"}', 2),
  ('tp_candy', 'tpaddle', '사탕 라켓', 100, '{"k":"candy","tier":"rare"}', 3),
  ('tp_carbon', 'tpaddle', '카본 라켓', 150, '{"k":"carbon","tier":"epic"}', 4),
  ('tp_star', 'tpaddle', '별밤 라켓', 0, '{"k":"star","lv":999,"ach":"tt_rally20","tier":"epic"}', 920),
  ('tp_gold', 'tpaddle', '황금 라켓', 0, '{"k":"gold","lv":999,"ach":"tt_wins_10","tier":"legend"}', 921),
  ('t_g3_rink', 'title', '링크의 주인', 0, '{"t":"링크의 주인","lv":999,"st":"g3rink","ach":"hk_wins_10","tier":"legend"}', 975),
  ('t_g3_wall', 'title', '철벽 수비', 0, '{"t":"철벽 수비","lv":999,"st":"g3wall","ach":"hk_shutout","tier":"gold"}', 976),
  ('t_g3_ttking', 'title', '탁구장의 주인', 0, '{"t":"탁구장의 주인","lv":999,"st":"g3ttking","ach":"tt_wins_10","tier":"legend"}', 977),
  ('t_g3_deuce', 'title', '듀스의 승자', 0, '{"t":"듀스의 승자","lv":999,"st":"g3deuce","ach":"tt_deuce","tier":"gold"}', 978),
  ('n_g3_ice', 'nick', '빙판 네온', 0, '{"fx":"g3ice","lv":999,"ach":"hk_goal100","tier":"legend"}', 970),
  ('n_g3_spin', 'nick', '회전 탁구공', 0, '{"fx":"g3spin","lv":999,"ach":"tt_rally20","tier":"legend"}', 971),
  ('th_g3rink', 'theme', '네온 오락실', 0, '{"k":"g3rink","lv":999,"ach":"hk_comeback","tier":"legend"}', 966),
  ('th_g3gym', 'theme', '오후의 체육관', 0, '{"k":"g3gym","lv":999,"ach":"tt_ace20","tier":"legend"}', 967)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select game, count(*), sum(points) from public.achievements where game in ('hockey', 'tabletennis') group by 1;          -- hockey 12·300, tabletennis 12·270
-- select kind, count(*) from public.items where kind in ('hboard', 'hmallet', 'ttable', 'tpaddle') group by 1;               -- 5·6·5·6
-- select id, name, data from public.items where id in ('th_g3rink', 'th_g3gym');                                            -- 테마 2개
-- select proname from pg_proc where proname ~ '^g3[ht]_' order by 1;                                                        -- 8개
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check');

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where id in ('hb_ice','hb_wood','hb_candy','hb_neon','hb_space','hm_glass','hm_wood','hm_neon','hm_chrome','hm_star','hm_gold',
--   'tb_green','tb_wood','tb_sakura','tb_night','tb_gold','tp_blue','tp_lime','tp_candy','tp_carbon','tp_star','tp_gold','t_g3_rink','t_g3_wall','t_g3_ttking','t_g3_deuce','n_g3_ice','n_g3_spin','th_g3rink','th_g3gym');
-- delete from public.achievements where game in ('hockey', 'tabletennis');
-- drop function public.g3h_open(text, text, text), public.g3h_report(text, text, uuid, jsonb), public.g3h_close(text, text, uuid), public.g3h_claim(),
--   public.g3t_open(text, text, text), public.g3t_report(text, text, uuid, jsonb), public.g3t_close(text, text, uuid), public.g3t_claim();
-- (기존 함수·체크는 'hockey','tabletennis' 가 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
