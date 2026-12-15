-- g3-12: 스파이더(spider) 서버 기능 · 2026-12-15 · 아직 실행 안 함 (미리보기용, 사용자 승인 뒤에 실행)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3s_replay: 배분 번호 + 무늬 수 + 이동 기록을 처음부터 다시 둬 보고 (완성한 줄×100 + 뒤집은 카드)를 돌려줌(틀린 이동이 있으면 -1).
--     spider/engine.js 와 같은 규칙(카드 104장, 10줄, 더미 5번, K~A 같은 무늬 13장이면 저절로 빠짐).
--   · 사람끼리 한 판 기록: g3s_open(자리 잡기, 8자리까지, 남은 시간이 1분 넘을 때만 중간 참가) / g3s_report(내 이동 기록 알리기, 서버가 다시 둬 봄)
--     / g3s_close(알린 사람끼리 순위 매겨 g3_results 에 남김, 로그인한 사람 2명 이상일 때만)
--     순위: 다 맞춘 사람 먼저(빠른 시간 → 적은 이동) → 못 맞춘 사람은 완성한 줄 많은 순, 같으면 뒤집은 카드 많은 순(그것도 같으면 같은 등수).
--     점수 = 완성 줄×100 + 뒤집은 카드×5 (+다 맞추면 200 + 남긴 초). spider/engine.js 의 cmp·points 와 같음
--   · g3s_claim(업적), g3s_best_board(무늬 수별 가장 빠른 정리 순위, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 13개(합계 320P, kind='auto'), 상점 품목(sptable 6·spback 6·spface 6), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 2026-12-15 운영 정의(freecell 적용 뒤) 위에 spider 만 더함
--   · items_kind_check 에 'sptable','spback','spface'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'spider'
--   · g3_practice_add 의 게임 목록에 'spider' (+ 스파이더 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 spider
--   · wrap_g3 의 게임 배열에 'spider'
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의가 바탕과 글자 하나까지 같은지(md5) 대조하고, 다르면 오류로 전체 취소.
--   (바탕: g3_practice_add·stat_bump2·wrap_g3 본문 md5 c54a8465…(프리셀 무제한 g3-11 적용 뒤)·2237d348…·a05d45e0… / 체크에 'freecell'·'fcface' 있고 'spider' 없음.
--    다르면 운영 정의를 다시 읽어 spider 만 다시 더할 것)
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
  if m_pa <> 'c54a8465143283eecaf16edeb3a75bed' or m_sb <> '2237d3486c3f84c622b11d30ec83c26a' or m_wr <> 'a05d45e02ad6f4ff8ab19d2aaf1f0438' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 %. 다시 읽어 spider 만 더할 것', m_pa, m_sb, m_wr;
  end if;
  for nm, c in select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check') loop
    n := n + 1;
    if (nm = 'items_kind_check' and c not like '%fcface%') or (nm <> 'items_kind_check' and c not like '%freecell%') or c like '%spider%' or c like '%sptable%' then
      raise exception '체크 조건이 바탕과 다름: % %', nm, c;
    end if;
  end loop;
  if n <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', n; end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') <> '623e7f7d3ef5116affe9ca7c1fa98fcd' then
    raise exception 'items_kind_check 가 바탕과 다름(다시 읽어 sptable·spback·spface 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3s_') then raise exception 'g3s_ 함수가 이미 있음'; end if;
end $$;

-- 1) 종류·게임 목록에 값 더하기 (2026-12-15 운영 값 + 새 값) ----------------------------
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard','hboard','hmallet','ttable','tpaddle','fctable','fcface','sptable','spback','spface']));
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider']));

-- 2) g3_practice_add: 게임 목록 + 스파이더 범위 확인 (나머지는 2026-12-15 운영 정의, 프리셀 무제한 g3-11 적용 뒤 그대로) ------
create or replace function public.g3_practice_add(p_game text, p_mode text, p_key text, p_level text, p_bots integer, p_rank integer, p_score integer, p_stat jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); st jsonb := coalesce(p_stat, '{}'::jsonb);
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_game is null or p_game not in ('darts', 'bowling', 'ludo', 'pool', 'golf', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell', 'spider') then raise exception 'bad result'; end if;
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
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 3) stat_bump2: 게임 정규식에 spider --------------------------------------------
create or replace function public.stat_bump2(p_game text, p_kind text, p_mode text, p_env text, p_size text, p_len text)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date;
        m text := coalesce(p_mode, '-'); e text := coalesce(p_env, 'other'); z text := coalesce(p_size, '-'); l text := coalesce(p_len, '-');
begin
  if p_game is null or p_game !~ '^(yacht|onecard|blackjack|holdem|bowling|golf|pool|ludo|darts|yut|carom|hockey|tabletennis|freecell|spider|lounge|zztest)$' then return; end if;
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

-- 4) wrap_g3: 연말 결산 게임 배열에 spider -----------------------------------------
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
       gl as (select unnest(array['bowling', 'golf', 'pool', 'ludo', 'darts', 'yut', 'carom', 'hockey', 'tabletennis', 'freecell', 'spider']) as game),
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

-- 5) 스파이더: 다시 둬 보기 -------------------------------------------------------
-- 카드 c(0~103): 숫자 = c%13 (0=A … 12=K), 묶음 = c/13. 무늬는 무늬 수에 따라 묶음에서(1무늬 모두 ♠, 2무늬 ♠♥ 번갈아, 4무늬 ♣◆♥♠).
-- 줄 10개는 104칸씩 한 배열에(줄 i 의 k번째 = col[i*104+k]), 줄 길이 cl, 뒷면 장수 dn, 더미는 섞은 카드의 55번째부터(kp).
-- 이동 = 글자 셋(어디서 0~9, 어디로 0~9, 몇 장 1~d). 더미 나누기 "s00"(빈 줄이 없을 때만).
-- 돌려주는 값 = 완성한 줄 × 100 + 뒤집은 카드(처음 뒷면 44장 중), 틀린 이동이 있으면 -1.
create or replace function public.g3s_replay(p_seed integer, p_ns integer, p_log text)
 returns integer language plpgsql immutable set search_path to ''
as $function$
declare st bigint := p_seed; cards int[]; col int[] := array_fill(-1, array[1040]); cl int[] := array_fill(0, array[10]); dn int[] := array_fill(0, array[10]);
        sa int[]; kp int := 55; runs int := 0; i int; j int; t int; k int; fr text; tg text; n int; f int; tc int; b int; rn int; x int; lo int; hi int; todo int[];
begin
  if p_seed is null or p_seed < 1 or p_seed > 32000 or p_ns is null or p_ns not in (1, 2, 4)
     or p_log is null or length(p_log) > 6000 or length(p_log) % 3 <> 0 or p_log !~ '^([0-9][0-9][1-9a-d]|s00)*$' then return -1; end if;
  sa := case p_ns when 1 then array[3,3,3,3,3,3,3,3] when 2 then array[3,2,3,2,3,2,3,2] else array[0,1,2,3,0,1,2,3] end;
  cards := array(select 103 - g from generate_series(0, 103) g);
  for i in 0..103 loop
    st := (st * 214013 + 2531011) % 2147483648;
    j := 103 - ((st >> 16) % (104 - i))::int;
    t := cards[i + 1]; cards[i + 1] := cards[j + 1]; cards[j + 1] := t;
  end loop;
  for i in 0..53 loop
    col[(i % 10) * 104 + cl[i % 10 + 1] + 1] := cards[i + 1]; cl[i % 10 + 1] := cl[i % 10 + 1] + 1;
  end loop;
  for i in 1..10 loop dn[i] := cl[i] - 1; end loop;
  k := 1;
  while k <= length(p_log) loop
    fr := substr(p_log, k, 1); tg := substr(p_log, k + 1, 1); n := position(substr(p_log, k + 2, 1) in '0123456789abcd') - 1;
    k := k + 3;
    if fr = 's' then
      -- 더미 나누기: 10장 넘게 남았고 빈 줄이 없을 때만
      if kp > 95 or 0 = any (cl) then return -1; end if;
      for i in 0..9 loop
        col[i * 104 + cl[i + 1] + 1] := cards[kp + i]; cl[i + 1] := cl[i + 1] + 1;
      end loop;
      kp := kp + 10;
      todo := array[0,1,2,3,4,5,6,7,8,9];
    else
      f := fr::int; tc := tg::int;
      if f = tc or n < 1 or n > 13 or cl[f + 1] = 0 then return -1; end if;
      -- 맨 위에서 같은 무늬로 하나씩 작아지는 앞면 장수
      rn := 1;
      while rn < cl[f + 1] - dn[f + 1] loop
        lo := col[f * 104 + cl[f + 1] - rn + 1]; hi := col[f * 104 + cl[f + 1] - rn];
        exit when not (hi % 13 = lo % 13 + 1 and sa[hi / 13 + 1] = sa[lo / 13 + 1]);
        rn := rn + 1;
      end loop;
      if n > rn then return -1; end if;
      b := col[f * 104 + cl[f + 1] - n + 1];
      if cl[tc + 1] > 0 and col[tc * 104 + cl[tc + 1]] % 13 <> b % 13 + 1 then return -1; end if;
      for i in 1..n loop
        col[tc * 104 + cl[tc + 1] + 1] := col[f * 104 + cl[f + 1] - n + i]; cl[tc + 1] := cl[tc + 1] + 1;
      end loop;
      cl[f + 1] := cl[f + 1] - n;
      todo := array[tc, f];
    end if;
    -- 정리: K~A 같은 무늬 13장이면 빼고, 뒷면만 남은 맨 위는 뒤집음
    foreach x in array todo loop
      if cl[x + 1] >= 13 and cl[x + 1] - dn[x + 1] >= 13 and col[x * 104 + cl[x + 1]] % 13 = 0 then
        rn := 1;
        while rn < cl[x + 1] - dn[x + 1] loop
          lo := col[x * 104 + cl[x + 1] - rn + 1]; hi := col[x * 104 + cl[x + 1] - rn];
          exit when not (hi % 13 = lo % 13 + 1 and sa[hi / 13 + 1] = sa[lo / 13 + 1]);
          rn := rn + 1;
        end loop;
        if rn >= 13 then runs := runs + 1; cl[x + 1] := cl[x + 1] - 13; end if;
      end if;
      if cl[x + 1] > 0 and dn[x + 1] >= cl[x + 1] then dn[x + 1] := cl[x + 1] - 1; end if;
    end loop;
  end loop;
  return runs * 100 + 44 - (select sum(v) from unnest(dn) v)::int;
end $function$;

-- 6) 스파이더: 자리 잡기 · 결과 알리기 · 기록 -----------------------------------------
-- 자리: 같은 판(배분 번호·무늬 수·시간)이 아니면 'late', 8자리 넘으면 'full', 첫 자리부터 판 시간이 1분 넘게 남았을 때만 새 자리.
create or replace function public.g3s_open(p_key text, p_cid text, p_seed integer, p_ns integer, p_lim integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_seed is null or p_seed < 1 or p_seed > 32000 or p_ns is null or p_ns not in (1, 2, 4)
     or p_lim is null or p_lim not in (10, 15, 20) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('g3s:' || p_key));
  select * into b from public.g3_seats where game = 'spider' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if exists (select 1 from public.g3_seats where game = 'spider' and game_key = p_key
             and ((opts ->> 'seed')::int <> p_seed or (opts ->> 'ns')::int <> p_ns or (opts ->> 'lim')::int <> p_lim)) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.g3_seats where game = 'spider' and game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'spider' and game_key = p_key;
  if t0 is not null and t0 + make_interval(mins => p_lim) < now() + interval '60 seconds' then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'spider' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('spider', p_key, p_cid, u, jsonb_build_object('seed', p_seed, 'ns', p_ns, 'lim', p_lim), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과 알리기: 내 이동 기록을 서버가 다시 둬 봄. 다 맞춘 시간은 내 자리를 잡은 뒤 흐른 시간(+15초 여유) 안으로, 15초 아래로는 안 됨.
-- 판이 끝난 뒤 3분까지만 받음. 한 자리에 한 번.
create or replace function public.g3s_report(p_key text, p_cid text, p_secret uuid, p_log text, p_ms integer, p_gave boolean)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int; h int; rn int; up int; clr boolean; ms int; el bigint;
begin
  select * into b from public.g3_seats where game = 'spider' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int;
  select min(started_at) into t0 from public.g3_seats where game = 'spider' and game_key = p_key;
  if now() > t0 + make_interval(mins => lim) + interval '3 minutes' then return json_build_object('err', 'late'); end if;
  h := public.g3s_replay((b.opts ->> 'seed')::int, (b.opts ->> 'ns')::int, coalesce(p_log, ''));
  if h < 0 then return json_build_object('err', 'bad'); end if;
  rn := h / 100; up := h % 100; clr := rn = 8;
  el := (extract(epoch from (clock_timestamp() - b.started_at)) * 1000)::bigint + 15000;
  ms := case when clr then least(greatest(coalesce(p_ms, 0), 15000)::bigint, el, lim * 60000)::int else 0 end;
  update public.g3_seats set st = jsonb_build_object('runs', rn, 'up', up, 'clr', clr, 'ms', ms, 'mv', length(p_log) / 3, 'gave', coalesce(p_gave, false) and not clr),
         done = true, updated_at = clock_timestamp() where game = 'spider' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true, 'runs', rn, 'up', up, 'clr', clr, 'ms', ms);
end $function$;

-- 기록: 알린 사람(로그인)끼리만 순위. 아직 안 알린 사람이 있으면 마지막 알림 뒤 40초까지 기다림('wait').
-- 기록되는 판 인원 = 알린 로그인 사람 수. late = 첫 자리보다 30초 넘게 늦게 들어온 사람. mode = '무늬 수-분'(예 '2-15')
create or replace function public.g3s_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; lim int; ns int; t0 timestamptz;
begin
  if not exists (select 1 from public.g3_seats where game = 'spider' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3s:' || p_key));
  if exists (select 1 from public.g3_results where game = 'spider' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'spider' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done and st ? 'runs'), min(started_at),
         max((opts ->> 'lim')::int), max((opts ->> 'ns')::int)
    into n_users, n_wait, n_rep, t0, lim, ns from public.g3_seats where game = 'spider' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and now() < t0 + make_interval(mins => lim) + interval '3 minutes'
     and (select max(updated_at) from public.g3_seats where game = 'spider' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  if n_rep < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if t0 > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  with s as (select x.user_id, (x.st ->> 'runs')::int rn, (x.st ->> 'up')::int up, (x.st ->> 'clr')::boolean clr, (x.st ->> 'ms')::int ms, (x.st ->> 'mv')::int mv,
                    (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'spider' and x.game_key = p_key and x.user_id is not null and x.done and x.st ? 'runs'),
       rk as (select a.*, 1 + (select count(*) from s b where (b.clr and not a.clr) or (b.clr and a.clr and (b.ms < a.ms or (b.ms = a.ms and b.mv < a.mv)))
                                                          or (not b.clr and not a.clr and (b.rn > a.rn or (b.rn = a.rn and b.up > a.up))))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'spider', ns || '-' || lim, p_key, rk.user_id, rk.r, rk.rn * 100 + rk.up * 5 + case when rk.clr then 200 + greatest(0, (lim * 60000 - rk.ms) / 1000) else 0 end, n_rep,
         jsonb_build_object('ns', ns, 'runs', rk.rn, 'up', rk.up, 'clr', case when rk.clr then 1 else 0 end, 'ms', rk.ms, 'mv', rk.mv, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'spider' and game_key = p_key));
end $function$;

-- 7) 스파이더: 업적 · 빠른 정리 순위 ----------------------------------------------------
create or replace function public.g3s_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'spider'),
       p as (select * from public.g3_practice where user_id = u and game = 'spider' and score <= 2420),
       al as (select rank, stat from r union all select rank, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         (select count(*) from r where rank = 1 and players >= 4) bigw, (select count(*) from r where rank = 1 and coalesce((stat ->> 'late')::int, 0) = 1) latew,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1) clears,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ns')::int, 0) = 2) clr2,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ns')::int, 0) = 4) clr4,
         coalesce(sum(least(greatest(coalesce((stat ->> 'runs')::int, 0), 0), 8)), 0) runs,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ms')::int, 0) between 15000 and 300000) f5 from al),
       ok as (select a.id from public.achievements a, st where a.game = 'spider' and a.kind = 'auto' and (case a.metric
           when 'g3sp_wins' then st.wins when 'g3sp_games' then st.games when 'g3sp_hardw' then st.hardw when 'g3sp_bigw' then st.bigw
           when 'g3sp_latew' then st.latew when 'g3sp_clears' then st.clears when 'g3sp_clr2' then st.clr2 when 'g3sp_clr4' then st.clr4
           when 'g3sp_runs' then st.runs when 'g3sp_f5' then st.f5 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

-- 가장 빠른 정리(사람끼리 한 판 기록만, 무늬 수별): 사람마다 가장 빠른 시간·그때 이동 수·다 맞춘 판 수
create or replace function public.g3s_best_board(p_period text, p_ns integer)
 returns table(user_id uuid, name text, best_ms integer, moves integer, clears integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, (x.stat ->> 'ms')::int ms, (x.stat ->> 'mv')::int mv from public.g3_results x
             where x.game = 'spider' and (x.stat ->> 'clr') = '1' and (x.stat ->> 'ns') = p_ns::text and x.at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.ms, c.mv, count(*) over (partition by c.user_id) n from c order by c.user_id, c.ms, c.mv)
  select p.id, coalesce(p.nick, p.username), b.ms, b.mv, b.n::int from b join public.profiles p on p.id = b.user_id
  order by 3 asc, 4 asc, 5 desc limit 50
$function$;

revoke all on function public.g3s_replay(integer, integer, text), public.g3s_open(text, text, integer, integer, integer), public.g3s_report(text, text, uuid, text, integer, boolean),
  public.g3s_close(text, text, uuid), public.g3s_claim(), public.g3s_best_board(text, integer) from public, anon;
grant execute on function public.g3s_open(text, text, integer, integer, integer), public.g3s_report(text, text, uuid, text, integer, boolean),
  public.g3s_close(text, text, uuid), public.g3s_claim(), public.g3s_best_board(text, integer) to authenticated;
-- 기록 판은 로그인 안 한 손님도 볼 수 있게(프리셀 g3-10b 와 같은 까닭: 다른 게임의 기록 판도 손님에게 열려 있음)
grant execute on function public.g3s_best_board(text, integer) to anon;

-- 8) 업적 13개 (합계 320P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('sp_first_clear', 'spider', '첫 거미줄', '여덟 줄을 모두 완성해 판 다 맞추기', 'auto', 'g3sp_clears', 1, 10, false, 1140),
  ('sp_clear_10', 'spider', '열 판 풀기', '판을 다 맞춘 것이 10번', 'auto', 'g3sp_clears', 10, 20, false, 1141),
  ('sp_clear_50', 'spider', '쉰 판 풀기', '판을 다 맞춘 것이 50번', 'auto', 'g3sp_clears', 50, 40, false, 1142),
  ('sp_two_clear', 'spider', '두 무늬 풀이', '2무늬 판을 다 맞추기', 'auto', 'g3sp_clr2', 1, 20, false, 1143),
  ('sp_four_clear', 'spider', '네 무늬 정복', '4무늬 판을 다 맞추기', 'auto', 'g3sp_clr4', 1, 40, false, 1144),
  ('sp_first_win', 'spider', '첫 스파이더 1등', '사람끼리 한 판에서 처음으로 1등 하기', 'auto', 'g3sp_wins', 1, 10, false, 1145),
  ('sp_wins_10', 'spider', '거미줄의 주인', '사람끼리 한 판에서 10번 1등 하기', 'auto', 'g3sp_wins', 10, 40, false, 1146),
  ('sp_games_30', 'spider', '서른 판의 거미', '사람끼리 한 판 30번 하기', 'auto', 'g3sp_games', 30, 20, false, 1147),
  ('sp_hardbot', 'spider', '봇보다 빠른 거미', '어려움 봇이 있는 혼자 하기에서 1등 하기', 'auto', 'g3sp_hardw', 1, 20, false, 1148),
  ('sp_runs_100', 'spider', '백 줄 완성', '완성한 줄을 모두 100줄 모으기', 'auto', 'g3sp_runs', 100, 20, false, 1150),
  ('sp_fast5', 'spider', '오 분 거미줄', '5분 안에 판을 다 맞추기', 'auto', 'g3sp_f5', 1, 20, false, 1151),
  ('sp_big_win', 'spider', '넓은 거미줄의 1등', '사람 4명 넘게 함께한 판에서 1등 하기', 'auto', 'g3sp_bigw', 1, 30, true, 1160),
  ('sp_late_win', 'spider', '늦게 와도 거미줄', '중간에 들어간 판에서 1등 하기', 'auto', 'g3sp_latew', 1, 30, true, 1161)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 9) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 spider/game.js 의 CAT 과 같음) -----------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('st_navy', 'sptable', '남색 펠트', 60, '{"k":"navy","tier":"rare"}', 1),
  ('st_wine', 'sptable', '포도주색 펠트', 80, '{"k":"wine","tier":"rare"}', 2),
  ('st_wood', 'sptable', '나무 탁자', 100, '{"k":"wood","tier":"rare"}', 3),
  ('st_slate', 'sptable', '돌 탁자', 150, '{"k":"slate","tier":"epic"}', 4),
  ('st_night', 'sptable', '밤하늘 탁자', 0, '{"k":"night","lv":30,"tier":"legend"}', 910),
  ('st_gold', 'sptable', '금빛 무늬 탁자', 0, '{"k":"gold","lv":999,"ach":"sp_wins_10","tier":"legend"}', 920),
  ('sb_red', 'spback', '붉은 격자 뒷면', 60, '{"k":"red","tier":"rare"}', 1),
  ('sb_forest', 'spback', '숲 뒷면', 80, '{"k":"forest","tier":"rare"}', 2),
  ('sb_wave', 'spback', '물결 뒷면', 100, '{"k":"wave","tier":"rare"}', 3),
  ('sb_check', 'spback', '바둑판 뒷면', 150, '{"k":"check","tier":"epic"}', 4),
  ('sb_moon', 'spback', '달밤 뒷면', 0, '{"k":"moon","lv":20,"tier":"epic"}', 910),
  ('sb_gold', 'spback', '금빛 거미줄 뒷면', 0, '{"k":"gold","lv":999,"ach":"sp_clear_50","tier":"legend"}', 920),
  ('sf_big', 'spface', '큰 글씨 카드', 60, '{"k":"big","tier":"rare"}', 1),
  ('sf_retro', 'spface', '옛날 종이 카드', 80, '{"k":"retro","tier":"rare"}', 2),
  ('sf_pastel', 'spface', '파스텔 카드', 100, '{"k":"pastel","tier":"rare"}', 3),
  ('sf_ink', 'spface', '먹색 밤 카드', 150, '{"k":"ink","tier":"epic"}', 4),
  ('sf_neon', 'spface', '네온 카드', 0, '{"k":"neon","lv":999,"ach":"sp_four_clear","tier":"epic"}', 920),
  ('sf_gold', 'spface', '금박 카드', 0, '{"k":"gold","lv":999,"ach":"sp_fast5","tier":"legend"}', 921),
  ('t_g3_spking', 'title', '거미줄의 주인', 0, '{"t":"거미줄의 주인","lv":999,"ach":"sp_wins_10","tier":"legend"}', 981),
  ('t_g3_sp4', 'title', '네 무늬 정복자', 0, '{"t":"네 무늬 정복자","lv":999,"ach":"sp_four_clear","tier":"gold"}', 982)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'spider';                              -- 13 · 320
-- select kind, count(*) from public.items where kind in ('sptable', 'spback', 'spface') group by 1;         -- 6 · 6 · 6
-- select id from public.items where id in ('t_g3_spking', 't_g3_sp4');                                      -- 2줄
-- select proname from pg_proc where proname ~ '^g3s_' order by 1;                                            -- 6개
-- select public.g3s_replay(1, 1, '');                                                                        -- 0 (줄 0, 뒤집은 카드 0)
-- select public.g3s_replay(1, 1, 's00s00s00s00s00s00');                                                      -- -1 (더미는 5번뿐)
-- select has_function_privilege('anon', 'public.g3s_best_board(text, integer)', 'execute');                  -- true
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check');

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where id in ('st_navy','st_wine','st_wood','st_slate','st_night','st_gold','sb_red','sb_forest','sb_wave','sb_check','sb_moon','sb_gold',
--   'sf_big','sf_retro','sf_pastel','sf_ink','sf_neon','sf_gold','t_g3_spking','t_g3_sp4');
-- delete from public.achievements where game = 'spider';
-- drop function public.g3s_replay(integer, integer, text), public.g3s_open(text, text, integer, integer, integer), public.g3s_report(text, text, uuid, text, integer, boolean),
--   public.g3s_close(text, text, uuid), public.g3s_claim(), public.g3s_best_board(text, integer);
-- (기존 함수·체크는 'spider' 가 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
