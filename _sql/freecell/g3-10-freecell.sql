-- g3-10: 프리셀(freecell) 서버 기능 · 2026-12-14 · 아직 실행 안 함 (미리보기용)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3f_replay: 배분 번호 + 이동 기록을 처음부터 다시 둬 보고 올린 카드 수를 돌려줌(틀린 이동이 있으면 -1). freecell/engine.js 와 같은 규칙.
--   · 사람끼리 한 판 기록: g3f_open(자리 잡기, 8자리까지, 남은 시간이 1분 넘을 때만 중간 참가) / g3f_report(내 이동 기록 알리기, 서버가 다시 둬 봄)
--     / g3f_close(알린 사람끼리 순위 매겨 g3_results 에 남김, 로그인한 사람 2명 이상일 때만)
--     순위: 다 맞춘 사람 먼저(빠른 시간 → 적은 이동) → 못 맞춘 사람은 올린 카드 많은 순(같으면 같은 등수). 점수 = 올린 카드×10 (+다 맞추면 100 + 남긴 초)
--   · g3f_claim(업적), g3f_best_board(가장 빠른 정리 순위)
--   · 업적 13개(합계 325P, kind='auto'), 상점 품목(fctable 6·fcface 6), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 2026-12-14 운영 정의(yut·carom·hockey·tabletennis 적용 뒤) 위에 freecell 만 더함
--   · items_kind_check 에 'fctable','fcface'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'freecell'
--   · g3_practice_add 의 게임 목록에 'freecell' (+ 프리셀 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 freecell
--   · wrap_g3 의 게임 배열에 'freecell'
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의가 바탕과 글자 하나까지 같은지(md5) 대조하고, 다르면 오류로 전체 취소.
--   (바탕: g3_practice_add·stat_bump2·wrap_g3 본문 md5 bec46d43…·eb97af1c…·0fcccdf2… / 체크에 'tabletennis'·'tpaddle' 있음.
--    다르면 운영 정의를 다시 읽어 freecell 만 다시 더할 것)
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의와 같은지 ------------------------------
do $$
declare m_pa text; m_sb text; m_wr text; c text; nm text;
begin
  select md5(prosrc) into m_pa from pg_proc where oid = 'public.g3_practice_add'::regproc;
  select md5(prosrc) into m_sb from pg_proc where oid = 'public.stat_bump2'::regproc;
  select md5(prosrc) into m_wr from pg_proc where oid = 'public.wrap_g3'::regproc;
  if m_pa <> 'bec46d43cf3126cebe609c7e3da5b09d' or m_sb <> 'eb97af1caa85a4aa46b98e901205ef35' or m_wr <> '0fcccdf23f584701669658a46945cfdb' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 %. 다시 읽어 freecell 만 더할 것', m_pa, m_sb, m_wr;
  end if;
  for nm, c in select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check') loop
    if (nm = 'items_kind_check' and c not like '%tpaddle%') or (nm <> 'items_kind_check' and c not like '%tabletennis%') or c like '%freecell%' or c like '%fctable%' then
      raise exception '체크 조건이 바탕과 다름: % %', nm, c;
    end if;
  end loop;
end $$;

-- 1) 종류·게임 목록에 값 더하기 (2026-12-14 운영 값 + 새 값) ----------------------------
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard','hboard','hmallet','ttable','tpaddle','fctable','fcface']));
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell']));

-- 2) g3_practice_add: 게임 목록 + 프리셀 범위 확인 (나머지는 2026-12-14 운영 정의 그대로) ------
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell') then raise exception 'bad result'; end if;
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
    if p_mode not in ('5', '10', '15') or p_score > 1520
       or coalesce(st ->> 'home', '') !~ '^[0-9]{1,2}$' or (st ->> 'home')::int > 52
       or coalesce(st ->> 'clr', '') not in ('0', '1') or ((st ->> 'clr') = '1') <> ((st ->> 'home')::int = 52)
       or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
       or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 15000 and p_mode::int * 60000) then raise exception 'bad result'; end if;
  end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 3) stat_bump2: 게임 정규식에 freecell --------------------------------------------
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|carom|hockey|tabletennis|freecell|lounge|zztest)$' then return; end if;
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

-- 4) wrap_g3: 연말 결산 게임 배열에 freecell -----------------------------------------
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
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell']) as game),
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

-- 5) 프리셀: 다시 둬 보기 ---------------------------------------------------------
-- 카드 c = 숫자*4 + 무늬(0♣ 1◆ 2♥ 3♠, ◆♥ 빨강). 이동 = 글자 셋(어디서 0~7·a~d, 어디로 0~7·a~d·f, 몇 장 1~d).
-- 줄은 52칸씩 한 배열에(줄 i 의 k번째 = col[i*52+k]), 줄 길이 cl, 빈칸 cel, 올린 장수 fnd.
create or replace function public.g3f_replay(p_seed integer, p_log text)
 returns integer language plpgsql immutable set search_path to ''
as $function$
declare st bigint := p_seed; cards int[]; col int[] := array_fill(-1, array[416]); cl int[] := array[0,0,0,0,0,0,0,0];
        cel int[] := array[-1,-1,-1,-1]; fnd int[] := array[0,0,0,0];
        i int; j int; t int; k int; fr text; tg text; n int; fcol int; fcell int; tcol int; tcell int; b int; top int; lo int; hi int; rn int; fc int; ec int;
begin
  if p_seed is null or p_seed < 1 or p_seed > 32000 or p_log is null or length(p_log) > 4500 or length(p_log) % 3 <> 0
     or p_log !~ '^([0-7a-d][0-7a-df][1-9a-d])*$' then return -1; end if;
  cards := array(select 51 - g from generate_series(0, 51) g);
  for i in 0..51 loop
    st := (st * 214013 + 2531011) % 2147483648;
    j := 51 - ((st >> 16) % (52 - i))::int;
    t := cards[i + 1]; cards[i + 1] := cards[j + 1]; cards[j + 1] := t;
  end loop;
  for i in 0..51 loop
    col[(i % 8) * 52 + cl[i % 8 + 1] + 1] := cards[i + 1]; cl[i % 8 + 1] := cl[i % 8 + 1] + 1;
  end loop;
  k := 1;
  while k <= length(p_log) loop
    fr := substr(p_log, k, 1); tg := substr(p_log, k + 1, 1); n := position(substr(p_log, k + 2, 1) in '0123456789abcd') - 1;
    k := k + 3;
    fcol := null; fcell := null; tcol := null; tcell := null;
    if fr between '0' and '7' then fcol := fr::int; else fcell := ascii(fr) - 97; end if;
    if tg = fr or n < 1 or n > 13 then return -1; end if;
    -- 옮길 카드 묶음의 맨 아래 카드 b
    if fcell is not null then
      if n <> 1 or cel[fcell + 1] < 0 then return -1; end if;
      b := cel[fcell + 1];
    else
      if cl[fcol + 1] = 0 then return -1; end if;
      rn := 1;
      while rn < cl[fcol + 1] loop
        lo := col[fcol * 52 + cl[fcol + 1] - rn + 1]; hi := col[fcol * 52 + cl[fcol + 1] - rn];
        exit when not (hi / 4 = lo / 4 + 1 and ((hi % 4) in (1, 2)) <> ((lo % 4) in (1, 2)));
        rn := rn + 1;
      end loop;
      if n > rn then return -1; end if;
      b := col[fcol * 52 + cl[fcol + 1] - n + 1];
    end if;
    if tg = 'f' then
      if n <> 1 or fnd[b % 4 + 1] <> b / 4 then return -1; end if;
    elsif tg between 'a' and 'd' then
      tcell := ascii(tg) - 97;
      if n <> 1 or cel[tcell + 1] >= 0 then return -1; end if;
    else
      tcol := tg::int;
      if cl[tcol + 1] > 0 then
        top := col[tcol * 52 + cl[tcol + 1]];
        if top / 4 <> b / 4 + 1 or ((top % 4) in (1, 2)) = ((b % 4) in (1, 2)) then return -1; end if;
      end if;
      if n > 1 then
        select count(*) into fc from unnest(cel) x where x < 0;
        select count(*) into ec from generate_series(0, 7) g where g <> tcol and cl[g + 1] = 0;
        if n > (fc + 1) * (2 ^ ec)::int then return -1; end if;
      end if;
    end if;
    -- 옮기기
    if fcell is not null then cel[fcell + 1] := -1; end if;
    if tg = 'f' then fnd[b % 4 + 1] := fnd[b % 4 + 1] + 1;
    elsif tcell is not null then cel[tcell + 1] := b;
    else
      for i in 1..n loop
        col[tcol * 52 + cl[tcol + 1] + 1] := case when fcell is not null then b else col[fcol * 52 + cl[fcol + 1] - n + i] end;
        cl[tcol + 1] := cl[tcol + 1] + 1;
      end loop;
    end if;
    if fcol is not null then cl[fcol + 1] := cl[fcol + 1] - n; end if;
  end loop;
  return fnd[1] + fnd[2] + fnd[3] + fnd[4];
end $function$;

-- 6) 프리셀: 자리 잡기 · 결과 알리기 · 기록 -------------------------------------------
-- 자리: 같은 판(배분 번호·시간)이 아니면 'late', 8자리 넘으면 'full', 첫 자리부터 판 시간이 1분 넘게 남았을 때만 새 자리.
create or replace function public.g3f_open(p_key text, p_cid text, p_seed integer, p_lim integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_seed is null or p_seed < 1 or p_seed > 32000 or p_lim is null or p_lim not in (5, 10, 15) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('g3f:' || p_key));
  select * into b from public.g3_seats where game = 'freecell' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if exists (select 1 from public.g3_seats where game = 'freecell' and game_key = p_key and ((opts ->> 'seed')::int <> p_seed or (opts ->> 'lim')::int <> p_lim)) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.g3_seats where game = 'freecell' and game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'freecell' and game_key = p_key;
  if t0 is not null and t0 + make_interval(mins => p_lim) < now() + interval '60 seconds' then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'freecell' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('freecell', p_key, p_cid, u, jsonb_build_object('seed', p_seed, 'lim', p_lim), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과 알리기: 내 이동 기록을 서버가 다시 둬 봄. 다 맞춘 시간은 내 자리를 잡은 뒤 흐른 시간(+15초 여유) 안으로, 15초 아래로는 안 됨.
-- 판이 끝난 뒤 3분까지만 받음. 한 자리에 한 번.
create or replace function public.g3f_report(p_key text, p_cid text, p_secret uuid, p_log text, p_ms integer, p_gave boolean)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int; h int; clr boolean; ms int; el bigint;
begin
  select * into b from public.g3_seats where game = 'freecell' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int;
  select min(started_at) into t0 from public.g3_seats where game = 'freecell' and game_key = p_key;
  if now() > t0 + make_interval(mins => lim) + interval '3 minutes' then return json_build_object('err', 'late'); end if;
  h := public.g3f_replay((b.opts ->> 'seed')::int, coalesce(p_log, ''));
  if h < 0 then return json_build_object('err', 'bad'); end if;
  clr := h = 52;
  el := (extract(epoch from (clock_timestamp() - b.started_at)) * 1000)::bigint + 15000;
  ms := case when clr then least(greatest(coalesce(p_ms, 0), 15000)::bigint, el, lim * 60000)::int else 0 end;
  update public.g3_seats set st = jsonb_build_object('h', h, 'clr', clr, 'ms', ms, 'mv', length(p_log) / 3, 'gave', coalesce(p_gave, false) and not clr),
         done = true, updated_at = clock_timestamp() where game = 'freecell' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true, 'h', h, 'clr', clr, 'ms', ms);
end $function$;

-- 기록: 알린 사람(로그인)끼리만 순위. 아직 안 알린 사람이 있으면 마지막 알림 뒤 40초까지 기다림('wait').
-- 기록되는 판 인원 = 알린 로그인 사람 수. late = 첫 자리보다 30초 넘게 늦게 들어온 사람.
create or replace function public.g3f_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; lim int; t0 timestamptz;
begin
  if not exists (select 1 from public.g3_seats where game = 'freecell' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3f:' || p_key));
  if exists (select 1 from public.g3_results where game = 'freecell' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'freecell' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done and st ? 'h'), min(started_at), max((opts ->> 'lim')::int)
    into n_users, n_wait, n_rep, t0, lim from public.g3_seats where game = 'freecell' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and now() < t0 + make_interval(mins => lim) + interval '3 minutes'
     and (select max(updated_at) from public.g3_seats where game = 'freecell' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  if n_rep < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if t0 > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  with s as (select x.user_id, (x.st ->> 'h')::int h, (x.st ->> 'clr')::boolean clr, (x.st ->> 'ms')::int ms, (x.st ->> 'mv')::int mv,
                    (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'freecell' and x.game_key = p_key and x.user_id is not null and x.done and x.st ? 'h'),
       rk as (select a.*, 1 + (select count(*) from s b where (b.clr and not a.clr) or (b.clr and a.clr and (b.ms < a.ms or (b.ms = a.ms and b.mv < a.mv)))
                                                          or (not b.clr and not a.clr and b.h > a.h))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'freecell', lim::text, p_key, rk.user_id, rk.r, rk.h * 10 + case when rk.clr then 100 + greatest(0, (lim * 60000 - rk.ms) / 1000) else 0 end, n_rep,
         jsonb_build_object('home', rk.h, 'clr', case when rk.clr then 1 else 0 end, 'ms', rk.ms, 'mv', rk.mv, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'freecell' and game_key = p_key));
end $function$;

-- 7) 프리셀: 업적 · 빠른 정리 순위 ------------------------------------------------------
create or replace function public.g3f_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'freecell'),
       p as (select * from public.g3_practice where user_id = u and game = 'freecell' and score <= 1520),
       al as (select rank, stat from r union all select rank, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         (select count(*) from r where rank = 1 and players >= 4) bigw, (select count(*) from r where rank = 1 and coalesce((stat ->> 'late')::int, 0) = 1) latew,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1) clears,
         coalesce(sum(least(greatest(coalesce((stat ->> 'home')::int, 0), 0), 52)), 0) cards,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ms')::int, 0) between 15000 and 300000) f5,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ms')::int, 0) between 15000 and 120000) f2 from al),
       ok as (select a.id from public.achievements a, st where a.game = 'freecell' and a.kind = 'auto' and (case a.metric
           when 'g3fc_wins' then st.wins when 'g3fc_games' then st.games when 'g3fc_hardw' then st.hardw when 'g3fc_bigw' then st.bigw
           when 'g3fc_latew' then st.latew when 'g3fc_clears' then st.clears when 'g3fc_cards' then st.cards when 'g3fc_f5' then st.f5
           when 'g3fc_f2' then st.f2 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

-- 가장 빠른 정리(사람끼리 한 판 기록만): 사람마다 가장 빠른 시간·그때 이동 수·다 맞춘 판 수
create or replace function public.g3f_best_board(p_period text)
 returns table(user_id uuid, name text, best_ms integer, moves integer, clears integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, (x.stat ->> 'ms')::int ms, (x.stat ->> 'mv')::int mv from public.g3_results x
             where x.game = 'freecell' and (x.stat ->> 'clr') = '1' and x.at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.ms, c.mv, count(*) over (partition by c.user_id) n from c order by c.user_id, c.ms, c.mv)
  select p.id, coalesce(p.nick, p.username), b.ms, b.mv, b.n::int from b join public.profiles p on p.id = b.user_id
  order by 3 asc, 4 asc, 5 desc limit 50
$function$;

revoke all on function public.g3f_replay(integer, text), public.g3f_open(text, text, integer, integer), public.g3f_report(text, text, uuid, text, integer, boolean),
  public.g3f_close(text, text, uuid), public.g3f_claim(), public.g3f_best_board(text) from public, anon;
grant execute on function public.g3f_open(text, text, integer, integer), public.g3f_report(text, text, uuid, text, integer, boolean),
  public.g3f_close(text, text, uuid), public.g3f_claim(), public.g3f_best_board(text) to authenticated;

-- 8) 업적 13개 (합계 325P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('fc_first_clear', 'freecell', '첫 정리', '카드 52장을 모두 올리기', 'auto', 'g3fc_clears', 1, 10, false, 1110),
  ('fc_clear_10', 'freecell', '열 번의 정리', '카드 52장을 모두 올린 판 10번', 'auto', 'g3fc_clears', 10, 20, false, 1111),
  ('fc_clear_50', 'freecell', '쉰 번의 정리', '카드 52장을 모두 올린 판 50번', 'auto', 'g3fc_clears', 50, 40, false, 1112),
  ('fc_first_win', 'freecell', '첫 프리셀 1등', '사람끼리 한 판에서 처음으로 1등 하기', 'auto', 'g3fc_wins', 1, 10, false, 1113),
  ('fc_wins_10', 'freecell', '카드 탁자의 주인', '사람끼리 한 판에서 10번 1등 하기', 'auto', 'g3fc_wins', 10, 40, false, 1114),
  ('fc_games_30', 'freecell', '서른 판의 패', '사람끼리 한 판 30번 하기', 'auto', 'g3fc_games', 30, 20, false, 1115),
  ('fc_hardbot', 'freecell', '봇보다 빠른 손', '어려움 봇이 있는 혼자 하기에서 1등 하기', 'auto', 'g3fc_hardw', 1, 20, false, 1116),
  ('fc_cards_500', 'freecell', '오백 장', '올린 카드를 모두 500장 모으기', 'auto', 'g3fc_cards', 500, 20, false, 1120),
  ('fc_cards_2000', 'freecell', '이천 장', '올린 카드를 모두 2000장 모으기', 'auto', 'g3fc_cards', 2000, 30, false, 1121),
  ('fc_fast5', 'freecell', '오 분 정리', '5분 안에 52장을 모두 올리기', 'auto', 'g3fc_f5', 1, 15, false, 1122),
  ('fc_fast2', 'freecell', '번개 손', '2분 안에 52장을 모두 올리기', 'auto', 'g3fc_f2', 1, 40, false, 1123),
  ('fc_big_win', 'freecell', '넓은 탁자의 1등', '사람 4명 넘게 함께한 판에서 1등 하기', 'auto', 'g3fc_bigw', 1, 30, true, 1130),
  ('fc_late_win', 'freecell', '늦게 와도 1등', '중간에 들어간 판에서 1등 하기', 'auto', 'g3fc_latew', 1, 30, true, 1131)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 9) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 freecell/game.js 의 CAT 과 같음) ---------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('ft_navy', 'fctable', '남색 펠트', 60, '{"k":"navy","tier":"rare"}', 1),
  ('ft_wine', 'fctable', '포도주색 펠트', 80, '{"k":"wine","tier":"rare"}', 2),
  ('ft_wood', 'fctable', '나무 탁자', 100, '{"k":"wood","tier":"rare"}', 3),
  ('ft_slate', 'fctable', '돌 탁자', 150, '{"k":"slate","tier":"epic"}', 4),
  ('ft_night', 'fctable', '밤하늘 탁자', 0, '{"k":"night","lv":30,"tier":"legend"}', 910),
  ('ft_gold', 'fctable', '금빛 무늬 탁자', 0, '{"k":"gold","lv":999,"ach":"fc_wins_10","tier":"legend"}', 920),
  ('ff_big', 'fcface', '큰 글씨 카드', 60, '{"k":"big","tier":"rare"}', 1),
  ('ff_retro', 'fcface', '옛날 종이 카드', 80, '{"k":"retro","tier":"rare"}', 2),
  ('ff_pastel', 'fcface', '파스텔 카드', 100, '{"k":"pastel","tier":"rare"}', 3),
  ('ff_ink', 'fcface', '먹색 밤 카드', 150, '{"k":"ink","tier":"epic"}', 4),
  ('ff_neon', 'fcface', '네온 카드', 0, '{"k":"neon","lv":999,"ach":"fc_fast2","tier":"epic"}', 920),
  ('ff_gold', 'fcface', '금박 카드', 0, '{"k":"gold","lv":999,"ach":"fc_clear_50","tier":"legend"}', 921),
  ('t_g3_fcking', 'title', '카드 탁자의 주인', 0, '{"t":"카드 탁자의 주인","lv":999,"ach":"fc_wins_10","tier":"legend"}', 979),
  ('t_g3_fcfast', 'title', '번개 손', 0, '{"t":"번개 손","lv":999,"ach":"fc_fast2","tier":"gold"}', 980)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'freecell';                          -- 13 · 325
-- select kind, count(*) from public.items where kind in ('fctable', 'fcface') group by 1;                 -- 6 · 6
-- select proname from pg_proc where proname ~ '^g3f_' order by 1;                                          -- 6개
-- select public.g3f_replay(1, '');                                                                          -- 0
-- select public.g3f_replay(1, '0f1');                                                                       -- -1 (1번 판 0번 줄 맨 위는 A 가 아님)
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check');

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where id in ('ft_navy','ft_wine','ft_wood','ft_slate','ft_night','ft_gold','ff_big','ff_retro','ff_pastel','ff_ink','ff_neon','ff_gold','t_g3_fcking','t_g3_fcfast');
-- delete from public.achievements where game = 'freecell';
-- drop function public.g3f_replay(integer, text), public.g3f_open(text, text, integer, integer), public.g3f_report(text, text, uuid, text, integer, boolean),
--   public.g3f_close(text, text, uuid), public.g3f_claim(), public.g3f_best_board(text);
-- (기존 함수·체크는 'freecell' 이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
