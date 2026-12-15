-- g3-13: 알까기(alkkagi) 서버 기능 · 2026-12-15 · 아직 실행 안 함(사용자 승인 뒤에 실행)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 1:1 한 판 기록: g3a_open(자리 잡기, 2자리) / g3a_report(각자 결과 알리기) / g3a_close(두 사람 알린 결과가 같을 때만 g3_results 에 남김,
--     로그인한 사람 2명 이상, 45초 넘게 걸린 판만). 모드 = 알 수(5·8·10) + 'a'(한 번 더 규칙). alkkagi/game.js 의 resultOf·modeOf 와 같음.
--     결과 한 사람 몫 = r 등수, k 떨어뜨린 상대 알, l 잃은 내 알, s 남은 내 알(= 알 수 - l), m 한 번에 가장 많이 떨어뜨린 수.
--     무승부(정한 80수를 다 치고 남은 알이 같음)는 두 사람 모두 r=1, s 가 같아야 함.
--   · g3a_claim(업적)
--   · 업적 13개(합계 320P, kind='auto'), 상점 품목(akboard 6 · akstone 7), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 2026-12-15 운영 정의(spider g3-12 적용 뒤) 위에 alkkagi 만 더함
--   · items_kind_check 에 'akboard','akstone'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'alkkagi'
--   · g3_practice_add 의 게임 목록에 'alkkagi' (+ 알까기 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 alkkagi
--   · wrap_g3 의 게임 배열에 'alkkagi'
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의가 바탕과 글자 하나까지 같은지(md5) 대조하고, 다르면 오류로 전체 취소.
--   (바탕: g3_practice_add·stat_bump2·wrap_g3 본문 md5 d46f0f3a…·db29d416…·0ce8f637… / items_kind_check 78e37345… / 게임 체크 3개 fb04667c…,
--    체크에 'spider'·'spface' 있고 'alkkagi'·'akboard' 없음, g3a_ 함수 없음.)
-- ★ 같은 날 오목·컬링·지뢰찾기 SQL 도 같은 바탕 위에 만들어지고 있음. 그중 하나가 먼저 적용되면 이 파일은 안전장치에서 멈춤(다른 게임 값이 사라지지 않게).
--   그때는 운영 정의를 다시 읽어 그 위에 'alkkagi' 만 더해 다시 만들 것.
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의와 같은지 ------------------------------
do $$
declare m_pa text; m_sb text; m_wr text; c text; nm text; n int := 0;
begin
  select md5(prosrc) into m_pa from pg_proc where oid = 'public.g3_practice_add'::regproc;
  select md5(prosrc) into m_sb from pg_proc where oid = 'public.stat_bump2'::regproc;
  select md5(prosrc) into m_wr from pg_proc where oid = 'public.wrap_g3'::regproc;
  if m_pa <> 'd46f0f3a6be3c9448e53767dd873cf6f' or m_sb <> 'db29d416bc3b26948f12c66a840aad05' or m_wr <> '0ce8f6375dc969b3be4027244a6bd7df' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 %. 다시 읽어 alkkagi 만 더할 것', m_pa, m_sb, m_wr;
  end if;
  for nm, c in select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check') loop
    n := n + 1;
    if (nm = 'items_kind_check' and (c not like '%spface%' or md5(c) <> '78e37345d6265214e3b1c5eb6f1d6c0b'))
       or (nm <> 'items_kind_check' and (c not like '%spider%' or md5(c) <> 'fb04667ce7087cd82f0374565493d79e'))
       or c like '%alkkagi%' or c like '%akboard%' then
      raise exception '체크 조건이 바탕과 다름(다시 읽어 alkkagi·akboard·akstone 만 더할 것): % %', nm, c;
    end if;
  end loop;
  if n <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', n; end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3a_') then raise exception 'g3a_ 함수가 이미 있음(다른 게임이 같은 이름을 쓰는지 확인)'; end if;
  if exists (select 1 from public.achievements where id like 'ak\_%' or game = 'alkkagi') then raise exception '알까기 업적이 이미 있음'; end if;
end $$;

-- 1) 종류·게임 목록에 값 더하기 (2026-12-15 운영 값 + 새 값) ----------------------------
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard','hboard','hmallet','ttable','tpaddle','fctable','fcface','sptable','spback','spface','akboard','akstone']));
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','alkkagi']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','alkkagi']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','alkkagi']));

-- 2) g3_practice_add: 게임 목록 + 알까기 범위 확인 (나머지는 2026-12-15 운영 정의, 스파이더 g3-12 적용 뒤 그대로) ------
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell', 'spider', 'alkkagi') then raise exception 'bad result'; end if;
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
  if p_game = 'freecell' then
    if p_mode not in ('0', '5', '10', '15') or p_score > 1520
       or coalesce(st ->> 'home', '') !~ '^[0-9]{1,2}$' or (st ->> 'home')::int > 52
       or coalesce(st ->> 'clr', '') not in ('0', '1') or ((st ->> 'clr') = '1') <> ((st ->> 'home')::int = 52)
       or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
       or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 15000 and case when p_mode = '0' then 3600000 else p_mode::int * 60000 end) then raise exception 'bad result'; end if;
  end if;
  if p_game = 'spider' then
    if coalesce(p_mode, '') !~ '^[124]-(10|15|20)$' or p_score > 2420
       or coalesce(st ->> 'ns', '') <> split_part(p_mode, '-', 1)
       or coalesce(st ->> 'runs', '') !~ '^[0-8]$' or coalesce(st ->> 'up', '') !~ '^[0-9]{1,2}$' or (st ->> 'up')::int > 44
       or coalesce(st ->> 'clr', '') not in ('0', '1') or ((st ->> 'clr') = '1') <> ((st ->> 'runs')::int = 8)
       or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
       or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 15000 and split_part(p_mode, '-', 2)::int * 60000) then raise exception 'bad result'; end if;
  end if;
  if p_game = 'alkkagi' then
    if p_mode not in ('5', '8', '10', '5a', '8a', '10a') or p_bots <> 1 or p_rank > 2 or p_score > rtrim(p_mode, 'a')::int
       or coalesce(st ->> 'k', '') <> p_score::text or coalesce(st ->> 'l', '') !~ '^[0-9]{1,2}$' or (st ->> 'l')::int > rtrim(p_mode, 'a')::int
       or coalesce(st ->> 's', '') !~ '^[0-9]{1,2}$' or (st ->> 's')::int <> rtrim(p_mode, 'a')::int - (st ->> 'l')::int
       or coalesce(st ->> 'm', '') !~ '^[0-9]{1,2}$' or (st ->> 'm')::int > p_score
       or coalesce(st ->> 'draw', '') not in ('0', '1') or ((st ->> 'draw') = '1' and p_rank <> 1) then raise exception 'bad result'; end if;
  end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 3) stat_bump2: 게임 정규식에 alkkagi --------------------------------------------
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|carom|hockey|tabletennis|freecell|spider|alkkagi|lounge|zztest)$' then return; end if;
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

-- 4) wrap_g3: 연말 결산 게임 배열에 alkkagi -----------------------------------------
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
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell', 'spider', 'alkkagi']) as game),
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

-- 5) 알까기: 자리 잡기 · 결과 알리기 · 기록 · 업적 ---------------------------------
create or replace function public.g3a_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode not in ('5', '8', '10', '5a', '8a', '10a') then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'alkkagi' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'alkkagi' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'alkkagi' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'alkkagi' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('alkkagi', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과: {cid: {r 등수, k 떨어뜨린 상대 알, l 잃은 내 알, s 남은 내 알, m 한 번에 가장 많이 떨어뜨린 수}}
-- 상대 알을 떨어뜨린 수(k)는 상대가 잃은 수(l)보다 클 수 없음(상대가 제 알을 스스로 떨어뜨리기도 하므로 같거나 작음).
-- 마지막 알이 함께 떨어지면 친 사람이 지므로 이긴 사람의 남은 알이 0일 수도 있고, 시간을 세 번 넘기거나 나가면 남은 알이 적어도 짐 → 남은 알 수로 승패를 따지지 않음.
create or replace function public.g3a_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; f text; nn int; ones int; x jsonb; y jsonb;
begin
  select * into b from public.g3_seats where game = 'alkkagi' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'alkkagi' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 800 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  nn := rtrim(b.opts ->> 'mode', 'a')::int;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'k', 'l', 's', 'm'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,2}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and 2 or (v ->> 'k')::int > nn or (v ->> 'l')::int > nn or (v ->> 's')::int <> nn - (v ->> 'l')::int
       or (v ->> 'm')::int > (v ->> 'k')::int then return json_build_object('err', 'bad'); end if;
  end loop;
  select (array_agg(e.value))[1], (array_agg(e.value))[2] into x, y from jsonb_each(p_res) e;
  if (x ->> 'k')::int > (y ->> 'l')::int or (y ->> 'k')::int > (x ->> 'l')::int then return json_build_object('err', 'bad'); end if;
  select count(*) into ones from jsonb_each(p_res) e where (e.value ->> 'r') = '1';
  if ones = 0 or (ones = 2 and (x ->> 's') <> (y ->> 's')) then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'alkkagi' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3a_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int; drw int;
begin
  if not exists (select 1 from public.g3_seats where game = 'alkkagi' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3a:' || p_key));
  if exists (select 1 from public.g3_results where game = 'alkkagi' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'alkkagi' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'alkkagi' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'alkkagi' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'alkkagi' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'alkkagi' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'alkkagi' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'alkkagi' and game_key = p_key) > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  select case when count(*) = 2 then 1 else 0 end into drw from jsonb_each(pick) e where (e.value ->> 'r') = '1';
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'alkkagi', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, (pick -> s.cid ->> 'k')::int, n_all,
         jsonb_build_object('k', (pick -> s.cid ->> 'k')::int, 'l', (pick -> s.cid ->> 'l')::int, 's', (pick -> s.cid ->> 's')::int, 'm', (pick -> s.cid ->> 'm')::int, 'draw', drw)
  from public.g3_seats s where s.game = 'alkkagi' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'alkkagi' and game_key = p_key));
end $function$;

-- 업적 셈: 승리·판 수는 사람끼리 판(g3_results)만, 떨어뜨린 알·한 번에 여럿·완승·한 알 남기고 이김·10알 판 승리는 봇 판도 셈. 무승부는 이긴 것으로 안 셈.
create or replace function public.g3a_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'alkkagi'),
       p as (select * from public.g3_practice where user_id = u and game = 'alkkagi' and score <= 10),
       al as (select mode, rank, score, stat from r union all select mode, rank, score, stat from p),
       st as (select (select count(*) from r where rank = 1 and coalesce((stat ->> 'draw')::int, 0) = 0) wins, (select count(*) from r) games,
         (select count(*) from p where rank = 1 and level = 'hard' and coalesce((stat ->> 'draw')::int, 0) = 0) hardw,
         (select count(*) from p where rank = 1 and level = 'hard' and coalesce((stat ->> 'draw')::int, 0) = 0 and coalesce((stat ->> 'l')::int, 1) = 0) hperf,
         coalesce(sum(least(score, 10)), 0) ko, coalesce(max(least((stat ->> 'm')::int, 10)), 0) multi,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'draw')::int, 0) = 0 and coalesce((stat ->> 'l')::int, 1) = 0) perf,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'draw')::int, 0) = 0 and coalesce((stat ->> 's')::int, 0) = 1) clutch,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'draw')::int, 0) = 0 and rtrim(mode, 'a') = '10') w10 from al),
       ok as (select a.id from public.achievements a, st where a.game = 'alkkagi' and a.kind = 'auto' and (case a.metric
           when 'g3ak_wins' then st.wins when 'g3ak_games' then st.games when 'g3ak_hardw' then st.hardw when 'g3ak_hperf' then st.hperf
           when 'g3ak_ko' then st.ko when 'g3ak_multi' then st.multi when 'g3ak_perf' then st.perf when 'g3ak_clutch' then st.clutch
           when 'g3ak_w10' then st.w10 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3a_open(text, text, text), public.g3a_report(text, text, uuid, jsonb), public.g3a_close(text, text, uuid), public.g3a_claim() from public, anon;
grant execute on function public.g3a_open(text, text, text), public.g3a_report(text, text, uuid, jsonb), public.g3a_close(text, text, uuid), public.g3a_claim() to authenticated;

-- 6) 업적 13개 (합계 320P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('ak_first_win', 'alkkagi', '첫 알까기 승리', '알까기 온라인 대전에서 처음으로 이기기', 'auto', 'g3ak_wins', 1, 10, false, 1210),
  ('ak_wins_10', 'alkkagi', '알까기 단골', '알까기 온라인 대전에서 10번 이기기', 'auto', 'g3ak_wins', 10, 40, false, 1211),
  ('ak_games_30', 'alkkagi', '서른 판의 손가락', '알까기 온라인 대전 30판 하기', 'auto', 'g3ak_games', 30, 20, false, 1212),
  ('ak_games_100', 'alkkagi', '백 판의 손톱', '알까기 온라인 대전 100판 하기', 'auto', 'g3ak_games', 100, 30, false, 1213),
  ('ak_hardbot', 'alkkagi', '봇도 못 막는 손가락', '어려움 봇을 이기기', 'auto', 'g3ak_hardw', 1, 20, false, 1214),
  ('ak_ko_50', 'alkkagi', '알 쉰 개', '상대 알을 모두 50개 떨어뜨리기', 'auto', 'g3ak_ko', 50, 20, false, 1220),
  ('ak_ko_300', 'alkkagi', '알 삼백 개', '상대 알을 모두 300개 떨어뜨리기', 'auto', 'g3ak_ko', 300, 40, false, 1221),
  ('ak_double', 'alkkagi', '한 번에 둘', '한 번 튕겨 상대 알 2개를 함께 떨어뜨리기', 'auto', 'g3ak_multi', 2, 10, false, 1222),
  ('ak_triple', 'alkkagi', '한 번에 셋', '한 번 튕겨 상대 알 3개를 함께 떨어뜨리기', 'auto', 'g3ak_multi', 3, 30, false, 1223),
  ('ak_perfect', 'alkkagi', '한 알도 안 잃고', '내 알을 하나도 안 잃고 이기기', 'auto', 'g3ak_perf', 1, 30, false, 1224),
  ('ak_clutch', 'alkkagi', '마지막 한 알', '내 알이 하나만 남았을 때 이기기', 'auto', 'g3ak_clutch', 1, 20, false, 1225),
  ('ak_w10', 'alkkagi', '열 알 판의 승자', '한 사람 10알 판에서 이기기', 'auto', 'g3ak_w10', 1, 20, false, 1226),
  ('ak_hard_perfect', 'alkkagi', '봇 앞의 완승', '어려움 봇을 내 알 하나도 안 잃고 이기기', 'auto', 'g3ak_hperf', 1, 30, true, 1230)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 7) 상점 품목 · 레벨 보상 · 업적 보상 (data.k 는 alkkagi/view.js 의 BOARDS·STONES 열쇠와 같음) -----------
insert into public.items (id, kind, name, price, data, sort) values
  ('ab_walnut', 'akboard', '호두나무 바둑판', 60, '{"k":"walnut","tier":"rare"}', 1),
  ('ab_maple', 'akboard', '단풍나무 바둑판', 80, '{"k":"maple","tier":"rare"}', 2),
  ('ab_bamboo', 'akboard', '대나무 바둑판', 100, '{"k":"bamboo","tier":"rare"}', 3),
  ('ab_slate', 'akboard', '돌판', 150, '{"k":"slate","tier":"epic"}', 4),
  ('ab_night', 'akboard', '밤하늘 바둑판', 0, '{"k":"night","lv":30,"tier":"legend"}', 910),
  ('ab_gold', 'akboard', '황금 바둑판', 0, '{"k":"gold","lv":999,"ach":"ak_wins_10","tier":"legend"}', 920),
  ('as_jade', 'akstone', '옥돌', 60, '{"k":"jade","tier":"rare"}', 1),
  ('as_candy', 'akstone', '사탕 알', 80, '{"k":"candy","tier":"rare"}', 2),
  ('as_ember', 'akstone', '불씨 알', 100, '{"k":"ember","tier":"rare"}', 3),
  ('as_ocean', 'akstone', '바다 알', 150, '{"k":"ocean","tier":"epic"}', 4),
  ('as_moon', 'akstone', '달빛 알', 0, '{"k":"moon","lv":20,"tier":"epic"}', 910),
  ('as_gold', 'akstone', '황금 알', 0, '{"k":"gold","lv":999,"ach":"ak_triple","tier":"legend"}', 920),
  ('as_crystal', 'akstone', '수정 알', 0, '{"k":"crystal","lv":999,"ach":"ak_perfect","tier":"epic"}', 921),
  ('t_g3_akking', 'title', '알까기 고수', 0, '{"t":"알까기 고수","lv":999,"ach":"ak_wins_10","tier":"legend"}', 983),
  ('t_g3_aksnipe', 'title', '한 번에 셋', 0, '{"t":"한 번에 셋","lv":999,"ach":"ak_triple","tier":"gold"}', 984)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'alkkagi';                                   -- 13 · 320
-- select kind, count(*) from public.items where kind in ('akboard', 'akstone') group by 1;                          -- akboard 6 · akstone 7
-- select id, name from public.items where id in ('t_g3_akking', 't_g3_aksnipe');                                     -- 칭호 2
-- select proname from pg_proc where proname ~ '^g3a_' order by 1;                                                    -- 4개
-- select md5(prosrc) from pg_proc where proname = 'g3_practice_add';                                                 -- 다음 새 게임 SQL 의 바탕 값
-- select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check'); -- alkkagi·akboard·akstone 있고 spider 등 기존 값 그대로

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where id in ('ab_walnut','ab_maple','ab_bamboo','ab_slate','ab_night','ab_gold','as_jade','as_candy','as_ember','as_ocean','as_moon','as_gold','as_crystal','t_g3_akking','t_g3_aksnipe');
-- delete from public.achievements where game = 'alkkagi';
-- drop function public.g3a_open(text, text, text), public.g3a_report(text, text, uuid, jsonb), public.g3a_close(text, text, uuid), public.g3a_claim();
-- (기존 함수·체크는 'alkkagi' 가 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
