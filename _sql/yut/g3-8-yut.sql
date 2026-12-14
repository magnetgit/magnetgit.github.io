-- 윷놀이(yut) 서버 준비 · 2026-12-14 · 아직 실행 안 함
-- ─────────────────────────────────────────────────────────────────────────────
-- 무엇을 하나
--   [새로 더함]
--     g3y_open    판이 시작되면 로그인한 사람마다 자기 자리를 엶(비밀값을 받음)
--     g3y_report  판이 끝나면 각자 자기 화면에서 본 결과(등수·난 말·잡음·잡힘·모·카드)를 알림. 중간에 나가면 null 로 "나감"
--     g3y_close   알린 결과가 모두 같고(로그인 2명 이상), 판이 45초 넘게 걸렸으면 g3_results 에 남김 (포켓볼 g3p_* 과 같은 방식)
--     g3y_claim   윷놀이 업적 13개 확인(대전 기록 + 봇전 기록)
--     achievements 13개(합계 305P), 상점 아이템 17개(윷 6 · 말 6 · 윷판 5), 업적 보상 계정 꾸미기 3개(칭호 2 · 닉네임 효과 1)
--   [값만 더함] (기존 정의를 2026-12-14 서버에서 읽어 'yut' 만 더했습니다. 실행 직전에 아래 "확인 1" 로 다시 대조하세요)
--     items_kind_check            + ystick, ytoken, yboard
--     g3_seats/g3_results/g3_practice 의 game 체크   + yut
--     g3_practice_add             게임 목록 + yut (윷놀이 값 검사 한 줄 추가)
--     stat_bump2                  게임 정규식 + yut
--     wrap_g3                     게임 배열 + yut
-- 순서: 이 파일을 위에서 아래로 한 번에 실행(트랜잭션 하나).
-- 되돌리기: 맨 아래 "되돌리기" 주석 블록.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 1) 체크 제약: 값 더하기
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard']));
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut']));

-- 2) g3_practice_add: 게임 목록 + yut, 윷놀이 값 검사
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut') then raise exception 'bad result'; end if;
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
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 3) stat_bump2: 게임 정규식 + yut
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|lounge|zztest)$' then return; end if;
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

-- 4) wrap_g3: 게임 배열 + yut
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
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut']) as game),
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

-- 5) 새 함수: 자리 열기 · 결과 알리기 · 기록 남기기 · 업적
create or replace function public.g3y_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode !~ '^[ps]-[01]-[234]$' then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'yut' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'yut' and game_key = p_key) >= 4 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'yut' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'yut' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('yut', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

create or replace function public.g3y_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; f text;
begin
  select * into b from public.g3_seats where game = 'yut' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'yut' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 1200 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n < 2 or n > 4 then return json_build_object('err', 'bad'); end if;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'h', 'c', 'l', 'm', 'd'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,3}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and n or (v ->> 'h')::int > 4 then return json_build_object('err', 'bad'); end if;
    v := null;
  end loop;
  if (select count(*) from jsonb_each(p_res) x where (x.value ->> 'r') = '1') <> 1 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'yut' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3y_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'yut' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3y:' || p_key));
  if exists (select 1 from public.g3_results where game = 'yut' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'yut' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'yut' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'yut' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'yut' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'yut' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  -- 알린 사람이 모두 같은 결과여야 하고, 둘 이상이 알렸거나(스스로 나간 사람 포함) 해야 한다
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  -- 나간 사람이 1등으로 적혀 있으면 남기지 않는다
  if exists (select 1 from public.g3_seats s where s.game = 'yut' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'yut' and game_key = p_key) > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'yut', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, least((pick -> s.cid ->> 'h')::int, 4), n_all,
         jsonb_build_object('home', least((pick -> s.cid ->> 'h')::int, 4), 'cap', least((pick -> s.cid ->> 'c')::int, 30), 'lost', least((pick -> s.cid ->> 'l')::int, 30),
                            'mo', least((pick -> s.cid ->> 'm')::int, 30), 'card', least((pick -> s.cid ->> 'd')::int, 30))
  from public.g3_seats s where s.game = 'yut' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'yut' and game_key = p_key));
end $function$;

create or replace function public.g3y_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'yut'),
       p as (select * from public.g3_practice where user_id = u and game = 'yut' and score <= 4),
       al as (select stat from r union all select stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         coalesce(sum(least((stat ->> 'cap')::int, 12)), 0) cap, coalesce(sum(least((stat ->> 'home')::int, 4)), 0) home, coalesce(sum(least((stat ->> 'mo')::int, 10)), 0) mo,
         coalesce(max(least((stat ->> 'cap')::int, 16)), 0) cap1g, coalesce(sum(least((stat ->> 'card')::int, 10)), 0) card,
         (select count(*) from r where rank = 1 and mode like 'p%') purew, (select count(*) from r where rank = 1 and mode like 's%') skillw,
         (select count(*) from r where rank = 1 and (r.stat ->> 'lost')::int = 0) nolost from al),
       ok as (select a.id from public.achievements a, st where a.game = 'yut' and a.kind = 'auto' and (case a.metric
           when 'g3yt_wins' then st.wins when 'g3yt_games' then st.games when 'g3yt_hardw' then st.hardw when 'g3yt_cap' then st.cap when 'g3yt_home' then st.home
           when 'g3yt_mo' then st.mo when 'g3yt_cap1g' then st.cap1g when 'g3yt_card' then st.card when 'g3yt_purew' then st.purew when 'g3yt_skillw' then st.skillw
           when 'g3yt_nolost' then st.nolost else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3y_open(text, text, text) from public, anon;
revoke all on function public.g3y_report(text, text, uuid, jsonb) from public, anon;
revoke all on function public.g3y_close(text, text, uuid) from public, anon;
revoke all on function public.g3y_claim() from public, anon;
grant execute on function public.g3y_open(text, text, text) to authenticated;
grant execute on function public.g3y_report(text, text, uuid, jsonb) to authenticated;
grant execute on function public.g3y_close(text, text, uuid) to authenticated;
grant execute on function public.g3y_claim() to authenticated;

-- 6) 업적 13개 (합계 305P)
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
 ('yt_first_win', 'yut', '첫 윷판 승리', '윷놀이 온라인 대전에서 처음으로 1등 하기', 'auto', 'g3yt_wins', 1, 10, false, 810),
 ('yt_wins_10', 'yut', '마당의 왕', '윷놀이 온라인 대전에서 1등 10번', 'auto', 'g3yt_wins', 10, 40, false, 811),
 ('yt_games_30', 'yut', '서른 판의 윷가락', '윷놀이 온라인 대전 30판 하기', 'auto', 'g3yt_games', 30, 20, false, 812),
 ('yt_hardbot', 'yut', '봇도 놀란 솜씨', '어려움 봇을 상대로 1등 하기', 'auto', 'g3yt_hardw', 1, 20, false, 813),
 ('yt_pure5', 'yut', '순정의 맛', '순정 윷놀이 대전에서 1등 5번', 'auto', 'g3yt_purew', 5, 30, false, 814),
 ('yt_skill5', 'yut', '재주꾼', '재주 윷놀이 대전에서 1등 5번', 'auto', 'g3yt_skillw', 5, 30, false, 815),
 ('yt_cap1', 'yut', '잡았다!', '상대 말을 처음으로 잡기', 'auto', 'g3yt_cap', 1, 5, false, 820),
 ('yt_cap50', 'yut', '윷판 사냥꾼', '상대 말을 모두 50개 잡기', 'auto', 'g3yt_cap', 50, 40, false, 821),
 ('yt_home30', 'yut', '다 왔다', '말을 모두 30개 내보내기', 'auto', 'g3yt_home', 30, 20, false, 822),
 ('yt_mo10', 'yut', '모야 모!', '모를 모두 10번 던지기', 'auto', 'g3yt_mo', 10, 20, false, 823),
 ('yt_cap4', 'yut', '한 판에 네 마리', '한 판에 상대 말 4개 잡기', 'auto', 'g3yt_cap1g', 4, 20, false, 824),
 ('yt_card20', 'yut', '보물 사냥', '재주 카드를 모두 20장 얻기', 'auto', 'g3yt_card', 20, 20, false, 825),
 ('yt_nolost', 'yut', '털끝 하나 안 다침', '온라인 대전에서 한 번도 안 잡히고 1등 하기', 'auto', 'g3yt_nolost', 1, 30, true, 830)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 7) 상점 아이템 (보이기만, 승패와 관계없음)
insert into public.items (id, kind, name, price, data, sort) values
 ('ys_bamboo', 'ystick', '대나무 윷', 60, '{"k":"bamboo","tier":"rare"}', 1),
 ('ys_lacquer', 'ystick', '붉은 옻칠 윷', 100, '{"k":"lacquer","tier":"rare"}', 2),
 ('ys_jade', 'ystick', '옥 윷', 150, '{"k":"jade","tier":"epic"}', 3),
 ('ys_najeon', 'ystick', '자개 윷', 200, '{"k":"najeon","tier":"epic"}', 4),
 ('ys_gold', 'ystick', '금박 윷', 0, '{"k":"gold","lv":30,"tier":"legend"}', 910),
 ('ys_star', 'ystick', '별빛 윷', 0, '{"k":"star","lv":999,"ach":"yt_wins_10","tier":"legend"}', 920),
 ('ytk_jar', 'ytoken', '항아리 말', 60, '{"k":"jar","tier":"rare"}', 1),
 ('ytk_pebble', 'ytoken', '조약돌 말', 80, '{"k":"pebble","tier":"rare"}', 2),
 ('ytk_lantern', 'ytoken', '청사초롱 말', 120, '{"k":"lantern","tier":"rare"}', 3),
 ('ytk_bead', 'ytoken', '유리구슬 말', 150, '{"k":"bead","tier":"epic"}', 4),
 ('ytk_gold', 'ytoken', '금 말', 0, '{"k":"gold","lv":35,"tier":"legend"}', 910),
 ('ytk_gat', 'ytoken', '갓 쓴 말', 0, '{"k":"gat","lv":999,"ach":"yt_cap50","tier":"epic"}', 920),
 ('yb_mat', 'yboard', '멍석 윷판', 60, '{"k":"mat","tier":"rare"}', 1),
 ('yb_silk', 'yboard', '비단 윷판', 100, '{"k":"silk","tier":"rare"}', 2),
 ('yb_snow', 'yboard', '눈밭 윷판', 120, '{"k":"snow","tier":"rare"}', 3),
 ('yb_night', 'yboard', '달밤 윷판', 150, '{"k":"night","tier":"epic"}', 4),
 ('yb_royal', 'yboard', '단청 윷판', 0, '{"k":"royal","lv":25,"tier":"legend"}', 910),
 ('t_g3_yard', 'title', '마당의 왕', 0, '{"t":"마당의 왕","lv":999,"st":"g3yard","ach":"yt_wins_10","tier":"legend"}', 970),
 ('t_g3_yhunt', 'title', '윷판 사냥꾼', 0, '{"t":"윷판 사냥꾼","lv":999,"st":"g3yhunt","ach":"yt_cap50","tier":"gold"}', 971),
 ('n_g3_ohbang', 'nick', '오방색', 0, '{"fx":"g3ohbang","lv":999,"ach":"yt_home30","tier":"legend"}', 965)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 확인 1 (실행 전, 기존 정의가 위에서 복사한 것과 같은지): 결과의 길이가 차례로 1996, 1419, 2613 이면 2026-12-14 과 같음
--   select proname, length(pg_get_functiondef(oid)) from pg_proc where proname in ('g3_practice_add','stat_bump2','wrap_g3') and pronamespace = 'public'::regnamespace;
-- 확인 2 (실행 뒤)
--   select count(*) from public.achievements where game = 'yut';                         -- 13
--   select kind, count(*) from public.items where kind in ('ystick','ytoken','yboard') group by 1;   -- 6, 6, 5
--   select id from public.items where id in ('t_g3_yard','t_g3_yhunt','n_g3_ohbang');    -- 3줄
--   select proname from pg_proc where proname like 'g3y\_%' and pronamespace = 'public'::regnamespace;  -- g3y_claim, g3y_close, g3y_open, g3y_report
-- 되돌리기 (윷놀이 기록이 아직 없을 때만)
--   begin;
--   drop function public.g3y_open(text, text, text); drop function public.g3y_report(text, text, uuid, jsonb);
--   drop function public.g3y_close(text, text, uuid); drop function public.g3y_claim();
--   delete from public.items where kind in ('ystick','ytoken','yboard') or id in ('t_g3_yard','t_g3_yhunt','n_g3_ohbang');
--   delete from public.achievements where game = 'yut';
--   -- g3_practice_add·stat_bump2·wrap_g3·체크 제약은 'yut' 이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됩니다.
--   commit;
