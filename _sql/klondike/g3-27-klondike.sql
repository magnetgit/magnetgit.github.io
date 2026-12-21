-- g3-27: 클론다이크(klondike) 서버 기능 · 2026-12-21 · 운영 적용 2026-12-21 19:22 KST(사용자 승인, 이 스레드)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3k_replay: 배분 번호 + 뒤집기(1·3장) + 이동 기록을 처음부터 다시 둬 보고 (올린 카드×100 + 뒤집은 카드)를 돌려줌(틀린 이동이 있으면 -1).
--     klondike/engine.js 와 같은 규칙(카드 52장, 7줄 1~7장, 더미 24장, 더미 다시 돌리기 횟수 제한 없음).
--   · 사람끼리 한 판 기록: g3k_open(자리 잡기) / g3k_report(내 이동 기록 알리기, 서버가 다시 둬 봄) / g3k_close(순위를 g3_results 에, 로그인 2명 이상)
--     순위: 다 맞춘 사람 먼저(빠른 시간 → 적은 이동) → 못 맞춘 사람은 올린 카드 많은 순, 같으면 뒤집은 카드 많은 순(그것도 같으면 같은 등수).
--     점수 = 올린 카드×10 + 뒤집은 카드×5 (+다 맞추면 200 + 남긴 초). klondike/engine.js 의 cmp·points 와 같음
--   · g3k_claim(업적), g3k_best_board(뒤집기별 가장 빠른 정리 순위, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 12개(합계 290P, kind='auto'). 상점 물건은 새로 안 만듦(카드 앞면·뒷면·탁자는 공용 꾸미기 cback·cface·cdtable 을 씀)
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 2026-12-21 운영 정의(hills·mage 적용 뒤) 위에 klondike 만 더함
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'klondike'
--   · g3_practice_add 의 게임 목록에 'klondike' + 클론다이크 결과 범위 확인 몇 줄(mage 확인 뒤, 중복 확인 앞에 끼움)
--   · stat_bump2 의 게임 정규식에 klondike, wrap_g3 의 게임 배열에 'klondike'
--   세 함수는 운영 본문을 읽어 글자 바꾸기(replace)로 고친 뒤 다시 만듦. 바꿀 자리가 정확히 한 번 있는지 확인하고, 없으면 전체 취소.
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
--   (바탕 md5 2026-12-21: g3_practice_add 98cbe480…, stat_bump2 2166178e…, wrap_g3 a6f34981…,
--    체크 g3_results·g3_seats 6d9299c0…, g3_practice 57db31e0…. 다르면 운영 정의를 다시 읽어 klondike 만 다시 더할 것)
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의와 같은지 ------------------------------
do $$
declare m_pa text; m_sb text; m_wr text;
begin
  select md5(prosrc) into m_pa from pg_proc where oid = 'public.g3_practice_add'::regproc;
  select md5(prosrc) into m_sb from pg_proc where oid = 'public.stat_bump2'::regproc;
  select md5(prosrc) into m_wr from pg_proc where oid = 'public.wrap_g3'::regproc;
  if m_pa <> '98cbe480caaa497ee2f4e3db3367e62b' or m_sb <> '2166178e40d3d2e13969a992cba70036' or m_wr <> 'a6f34981890c299938bac974b09eae94' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 %. 다시 읽어 klondike 만 더할 것', m_pa, m_sb, m_wr;
  end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_results_game_check') <> '6d9299c0bff5e43045d4a95f55c02113'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_seats_game_check') <> '6d9299c0bff5e43045d4a95f55c02113'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_practice_game_check') <> '57db31e0b4d6a4ef5c1aa87dbc26aeaa' then
    raise exception '게임 체크 조건이 바탕과 다름(다시 읽어 klondike 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3k_') then raise exception 'g3k_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'klondike') then raise exception '클론다이크 업적이 이미 있음'; end if;
end $$;

-- 1) 게임 체크에 klondike 더하기 (2026-12-21 운영 값 + 새 값) ------------------------------
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','klondike']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','klondike']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','hills','mage','klondike']));

-- 2) g3_practice_add · stat_bump2 · wrap_g3: 운영 본문에서 글자만 바꿔 다시 만듦 ----------------------
do $do$
declare d text; n int;
  pa_list_old text := $q$'quiz', 'hills', 'mage') then raise exception 'bad result'; end if;$q$;
  pa_list_new text := $q$'quiz', 'hills', 'mage', 'klondike') then raise exception 'bad result'; end if;$q$;
  pa_anchor text := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then$q$;
  pa_block text := $q$  if p_game = 'klondike' then
    if coalesce(p_mode, '') !~ '^[13]-(10|15|20)$' or p_score > 2030
       or coalesce(st ->> 'dr', '') <> split_part(p_mode, '-', 1)
       or coalesce(st ->> 'home', '') !~ '^[0-9]{1,2}$' or (st ->> 'home')::int > 52 or coalesce(st ->> 'up', '') !~ '^[0-9]{1,2}$' or (st ->> 'up')::int > 21
       or coalesce(st ->> 'clr', '') not in ('0', '1') or ((st ->> 'clr') = '1') <> ((st ->> 'home')::int = 52)
       or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
       or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 15000 and split_part(p_mode, '-', 2)::int * 60000) then raise exception 'bad result'; end if;
  end if;
$q$;
  sb_old text := $q$|hills|mage|lounge|zztest)$$q$;
  sb_new text := $q$|hills|mage|klondike|lounge|zztest)$$q$;
  wr_old text := $q$'quiz', 'hills', 'mage']) as game)$q$;
  wr_new text := $q$'quiz', 'hills', 'mage', 'klondike']) as game)$q$;
begin
  d := pg_get_functiondef('public.g3_practice_add'::regproc);
  n := (length(d) - length(replace(d, pa_list_old, ''))) / length(pa_list_old);
  if n <> 1 then raise exception 'g3_practice_add 게임 목록 자리 % 번', n; end if;
  n := (length(d) - length(replace(d, pa_anchor, ''))) / length(pa_anchor);
  if n <> 1 then raise exception 'g3_practice_add 끼울 자리 % 번', n; end if;
  d := replace(replace(d, pa_list_old, pa_list_new), pa_anchor, pa_block || pa_anchor);
  execute d;
  d := pg_get_functiondef('public.stat_bump2'::regproc);
  n := (length(d) - length(replace(d, sb_old, ''))) / length(sb_old);
  if n <> 1 then raise exception 'stat_bump2 자리 % 번', n; end if;
  execute replace(d, sb_old, sb_new);
  d := pg_get_functiondef('public.wrap_g3'::regproc);
  n := (length(d) - length(replace(d, wr_old, ''))) / length(wr_old);
  if n <> 1 then raise exception 'wrap_g3 자리 % 번', n; end if;
  execute replace(d, wr_old, wr_new);
end $do$;

-- 3) 클론다이크: 다시 둬 보기 -------------------------------------------------------
-- 카드 c(0~51): 숫자 = c%13 (0=A … 12=K), 무늬 = c/13 (0=♣ 1=◆ 2=♥ 3=♠, ◆♥ 빨강).
-- 줄 7개는 52칸씩 한 배열에(줄 i 의 k번째 = col[i*52+k], 1부터), 줄 길이 cl, 뒷면 장수 dn, 더미 kk, 버린 더미 ww(끝이 맨 위), 올린 칸 fd(무늬마다 장수).
-- 이동 = 글자 셋(어디서 0~6·w·a~d, 어디로 0~6·a~d, 몇 장 1~d). 더미 뒤집기 "s00"(더미가 비면 버린 더미를 그대로 다시 더미로).
-- 돌려주는 값 = 올린 카드 × 100 + 뒤집은 카드(처음 뒷면 21장 중), 틀린 이동이 있으면 -1.
create or replace function public.g3k_replay(p_seed integer, p_dr integer, p_log text)
 returns integer language plpgsql immutable set search_path to ''
as $function$
declare st bigint := p_seed; cards int[]; col int[] := array_fill(-1, array[364]); cl int[] := array_fill(0, array[7]); dn int[] := array[0,1,2,3,4,5,6];
        kk int[]; ww int[] := '{}'; fd int[] := array[0,0,0,0]; i int; j int; t int; r int; k int; m int; fr text; tg text; n int;
        sf int; tc int; su int; tu int; b int; top int;
begin
  if p_seed is null or p_seed < 1 or p_seed > 32000 or p_dr is null or p_dr not in (1, 3)
     or p_log is null or length(p_log) > 6000 or length(p_log) % 3 <> 0 or p_log !~ '^([0-6wabcd][0-6abcd][1-9a-d]|s00)*$' then return -1; end if;
  cards := array(select 51 - g from generate_series(0, 51) g);
  for i in 0..51 loop
    st := (st * 214013 + 2531011) % 2147483648;
    j := 51 - ((st >> 16) % (52 - i))::int;
    t := cards[i + 1]; cards[i + 1] := cards[j + 1]; cards[j + 1] := t;
  end loop;
  k := 1;
  for r in 0..6 loop
    for i in r..6 loop col[i * 52 + cl[i + 1] + 1] := cards[k]; cl[i + 1] := cl[i + 1] + 1; k := k + 1; end loop;
  end loop;
  kk := cards[29:52];
  k := 1;
  while k <= length(p_log) loop
    fr := substr(p_log, k, 1); tg := substr(p_log, k + 1, 1); n := position(substr(p_log, k + 2, 1) in '0123456789abcd') - 1;
    k := k + 3;
    if fr = 's' then
      -- 더미 뒤집기: 1장·3장씩 버린 더미로. 더미가 비었으면 버린 더미를 그대로 다시 더미로
      if coalesce(array_length(kk, 1), 0) = 0 then
        if coalesce(array_length(ww, 1), 0) = 0 then return -1; end if;
        kk := ww; ww := '{}';
      else
        m := least(p_dr, array_length(kk, 1));
        ww := ww || kk[1:m]; kk := kk[m + 1:];
      end if;
      continue;
    end if;
    if fr = tg or n < 1 or n > 13 then return -1; end if;
    sf := position(fr in '0123456') - 1; su := position(fr in 'abcd') - 1;
    tc := position(tg in '0123456') - 1; tu := position(tg in 'abcd') - 1;
    if su >= 0 and tu >= 0 then return -1; end if;
    -- 집는 카드(묶음의 맨 아래) b
    if sf >= 0 then
      if n > cl[sf + 1] - dn[sf + 1] then return -1; end if;
      b := col[sf * 52 + cl[sf + 1] - n + 1];
    elsif fr = 'w' then
      if n <> 1 or coalesce(array_length(ww, 1), 0) = 0 then return -1; end if;
      b := ww[array_length(ww, 1)];
    else
      if n <> 1 or fd[su + 1] = 0 then return -1; end if;
      b := su * 13 + fd[su + 1] - 1;
    end if;
    -- 놓을 곳
    if tc >= 0 then
      if cl[tc + 1] = 0 then
        if b % 13 <> 12 then return -1; end if;
      else
        top := col[tc * 52 + cl[tc + 1]];
        if top % 13 <> b % 13 + 1 or ((top / 13) in (1, 2)) = ((b / 13) in (1, 2)) then return -1; end if;
      end if;
    else
      if n <> 1 or b / 13 <> tu or fd[tu + 1] <> b % 13 then return -1; end if;
    end if;
    -- 옮기기
    if tc >= 0 then
      for i in 1..n loop
        col[tc * 52 + cl[tc + 1] + 1] := case when sf >= 0 then col[sf * 52 + cl[sf + 1] - n + i] else b end; cl[tc + 1] := cl[tc + 1] + 1;
      end loop;
    else
      fd[tu + 1] := fd[tu + 1] + 1;
    end if;
    if sf >= 0 then
      cl[sf + 1] := cl[sf + 1] - n;
      if cl[sf + 1] > 0 and dn[sf + 1] >= cl[sf + 1] then dn[sf + 1] := cl[sf + 1] - 1; end if;
    elsif fr = 'w' then
      ww := ww[1:array_length(ww, 1) - 1];
    else
      fd[su + 1] := fd[su + 1] - 1;
    end if;
  end loop;
  return (fd[1] + fd[2] + fd[3] + fd[4]) * 100 + 21 - (dn[1] + dn[2] + dn[3] + dn[4] + dn[5] + dn[6] + dn[7]);
end $function$;

-- 4) 클론다이크: 자리 잡기 · 결과 알리기 · 기록 (스파이더 g3s_* 와 같은 틀) -----------------------------
create or replace function public.g3k_open(p_key text, p_cid text, p_seed integer, p_dr integer, p_lim integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_seed is null or p_seed < 1 or p_seed > 32000 or p_dr is null or p_dr not in (1, 3)
     or p_lim is null or p_lim not in (10, 15, 20) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('g3k:' || p_key));
  select * into b from public.g3_seats where game = 'klondike' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if exists (select 1 from public.g3_seats where game = 'klondike' and game_key = p_key
             and ((opts ->> 'seed')::int <> p_seed or (opts ->> 'dr')::int <> p_dr or (opts ->> 'lim')::int <> p_lim)) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.g3_seats where game = 'klondike' and game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'klondike' and game_key = p_key;
  if t0 is not null and t0 + make_interval(mins => p_lim) < now() + interval '60 seconds' then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'klondike' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('klondike', p_key, p_cid, u, jsonb_build_object('seed', p_seed, 'dr', p_dr, 'lim', p_lim), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

create or replace function public.g3k_report(p_key text, p_cid text, p_secret uuid, p_log text, p_ms integer, p_gave boolean)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int; h int; hm int; up int; clr boolean; ms int; el bigint;
begin
  select * into b from public.g3_seats where game = 'klondike' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int;
  select min(started_at) into t0 from public.g3_seats where game = 'klondike' and game_key = p_key;
  if now() > t0 + make_interval(mins => lim) + interval '3 minutes' then return json_build_object('err', 'late'); end if;
  h := public.g3k_replay((b.opts ->> 'seed')::int, (b.opts ->> 'dr')::int, coalesce(p_log, ''));
  if h < 0 then return json_build_object('err', 'bad'); end if;
  hm := h / 100; up := h % 100; clr := hm = 52;
  el := (extract(epoch from (clock_timestamp() - b.started_at)) * 1000)::bigint + 15000;
  ms := case when clr then least(greatest(coalesce(p_ms, 0), 15000)::bigint, el, lim * 60000)::int else 0 end;
  update public.g3_seats set st = jsonb_build_object('home', hm, 'up', up, 'clr', clr, 'ms', ms, 'mv', length(p_log) / 3, 'gave', coalesce(p_gave, false) and not clr),
         done = true, updated_at = clock_timestamp() where game = 'klondike' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true, 'home', hm, 'up', up, 'clr', clr, 'ms', ms);
end $function$;

create or replace function public.g3k_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; lim int; dr int; t0 timestamptz;
begin
  if not exists (select 1 from public.g3_seats where game = 'klondike' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3k:' || p_key));
  if exists (select 1 from public.g3_results where game = 'klondike' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'klondike' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done and st ? 'home'), min(started_at),
         max((opts ->> 'lim')::int), max((opts ->> 'dr')::int)
    into n_users, n_wait, n_rep, t0, lim, dr from public.g3_seats where game = 'klondike' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and now() < t0 + make_interval(mins => lim) + interval '3 minutes'
     and (select max(updated_at) from public.g3_seats where game = 'klondike' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  if n_rep < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if t0 > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  with s as (select x.user_id, (x.st ->> 'home')::int hm, (x.st ->> 'up')::int up, (x.st ->> 'clr')::boolean clr, (x.st ->> 'ms')::int ms, (x.st ->> 'mv')::int mv,
                    (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'klondike' and x.game_key = p_key and x.user_id is not null and x.done and x.st ? 'home'),
       rk as (select a.*, 1 + (select count(*) from s b where (b.clr and not a.clr) or (b.clr and a.clr and (b.ms < a.ms or (b.ms = a.ms and b.mv < a.mv)))
                                                          or (not b.clr and not a.clr and (b.hm > a.hm or (b.hm = a.hm and b.up > a.up))))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'klondike', dr || '-' || lim, p_key, rk.user_id, rk.r, rk.hm * 10 + rk.up * 5 + case when rk.clr then 200 + greatest(0, (lim * 60000 - rk.ms) / 1000) else 0 end, n_rep,
         jsonb_build_object('dr', dr, 'home', rk.hm, 'up', rk.up, 'clr', case when rk.clr then 1 else 0 end, 'ms', rk.ms, 'mv', rk.mv, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'klondike' and game_key = p_key));
end $function$;

-- 5) 클론다이크: 업적 · 빠른 정리 순위 ----------------------------------------------------
create or replace function public.g3k_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'klondike'),
       p as (select * from public.g3_practice where user_id = u and game = 'klondike' and score <= 2030),
       al as (select rank, stat from r union all select rank, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         (select count(*) from r where rank = 1 and players >= 4) bigw, (select count(*) from r where rank = 1 and coalesce((stat ->> 'late')::int, 0) = 1) latew,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1) clears,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'dr')::int, 0) = 3) clr3,
         coalesce(sum(least(greatest(coalesce((stat ->> 'home')::int, 0), 0), 52)), 0) homes,
         count(*) filter (where coalesce((stat ->> 'clr')::int, 0) = 1 and coalesce((stat ->> 'ms')::int, 0) between 15000 and 180000) f3 from al),
       ok as (select a.id from public.achievements a, st where a.game = 'klondike' and a.kind = 'auto' and (case a.metric
           when 'g3kl_wins' then st.wins when 'g3kl_games' then st.games when 'g3kl_hardw' then st.hardw when 'g3kl_bigw' then st.bigw
           when 'g3kl_latew' then st.latew when 'g3kl_clears' then st.clears when 'g3kl_clr3' then st.clr3
           when 'g3kl_homes' then st.homes when 'g3kl_f3' then st.f3 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

create or replace function public.g3k_best_board(p_period text, p_dr integer)
 returns table(user_id uuid, name text, best_ms integer, moves integer, clears integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, (x.stat ->> 'ms')::int ms, (x.stat ->> 'mv')::int mv from public.g3_results x
             where x.game = 'klondike' and (x.stat ->> 'clr') = '1' and (x.stat ->> 'dr') = p_dr::text and x.at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.ms, c.mv, count(*) over (partition by c.user_id) n from c order by c.user_id, c.ms, c.mv)
  select p.id, coalesce(p.nick, p.username), b.ms, b.mv, b.n::int from b join public.profiles p on p.id = b.user_id
  order by 3 asc, 4 asc, 5 desc limit 50
$function$;

revoke all on function public.g3k_replay(integer, integer, text), public.g3k_open(text, text, integer, integer, integer), public.g3k_report(text, text, uuid, text, integer, boolean),
  public.g3k_close(text, text, uuid), public.g3k_claim(), public.g3k_best_board(text, integer) from public, anon;
grant execute on function public.g3k_open(text, text, integer, integer, integer), public.g3k_report(text, text, uuid, text, integer, boolean),
  public.g3k_close(text, text, uuid), public.g3k_claim(), public.g3k_best_board(text, integer) to authenticated;
-- 기록 판은 로그인 안 한 손님도 볼 수 있게(스파이더 g3s_best_board 와 같음)
grant execute on function public.g3k_best_board(text, integer) to anon;

-- 6) 업적 12개 (합계 290P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('kl_first_clear', 'klondike', '첫 솔리테어', '카드 52장을 모두 올려 판 다 맞추기', 'auto', 'g3kl_clears', 1, 10, false, 1170),
  ('kl_clear_10', 'klondike', '열 판 올리기', '판을 다 맞춘 것이 10번', 'auto', 'g3kl_clears', 10, 20, false, 1171),
  ('kl_clear_50', 'klondike', '쉰 판 올리기', '판을 다 맞춘 것이 50번', 'auto', 'g3kl_clears', 50, 40, false, 1172),
  ('kl_three_clear', 'klondike', '석 장씩 풀이', '3장씩 뒤집기 판을 다 맞추기', 'auto', 'g3kl_clr3', 1, 20, false, 1173),
  ('kl_first_win', 'klondike', '첫 클론다이크 1등', '사람끼리 한 판에서 처음으로 1등 하기', 'auto', 'g3kl_wins', 1, 10, false, 1174),
  ('kl_wins_10', 'klondike', '카드 탑의 주인', '사람끼리 한 판에서 10번 1등 하기', 'auto', 'g3kl_wins', 10, 40, false, 1175),
  ('kl_games_30', 'klondike', '서른 판의 솔리테어', '사람끼리 한 판 30번 하기', 'auto', 'g3kl_games', 30, 20, false, 1176),
  ('kl_hardbot', 'klondike', '봇보다 빠른 손', '어려움 봇이 있는 혼자 하기에서 1등 하기', 'auto', 'g3kl_hardw', 1, 20, false, 1177),
  ('kl_homes_500', 'klondike', '오백 장 올리기', '올린 카드를 모두 500장 모으기', 'auto', 'g3kl_homes', 500, 20, false, 1178),
  ('kl_fast3', 'klondike', '삼 분 솔리테어', '3분 안에 판을 다 맞추기', 'auto', 'g3kl_f3', 1, 30, false, 1179),
  ('kl_big_win', 'klondike', '큰 판의 1등', '사람 4명 넘게 함께한 판에서 1등 하기', 'auto', 'g3kl_bigw', 1, 30, true, 1180),
  ('kl_late_win', 'klondike', '늦게 와도 1등', '중간에 들어간 판에서 1등 하기', 'auto', 'g3kl_latew', 1, 30, true, 1181)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'klondike';                            -- 12 · 290
-- select proname from pg_proc where proname ~ '^g3k_' order by 1;                                            -- 6개
-- select public.g3k_replay(1, 1, '');                                                                        -- 0 (올린 카드 0, 뒤집은 카드 0)
-- select public.g3k_replay(1, 1, 'w01');                                                                     -- -1 (버린 더미가 비어 있음)
-- select has_function_privilege('anon', 'public.g3k_best_board(text, integer)', 'execute');                  -- true
-- select position('klondike' in pg_get_functiondef('public.g3_practice_add'::regproc)) > 0;                  -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.achievements where game = 'klondike';
-- drop function public.g3k_replay(integer, integer, text), public.g3k_open(text, text, integer, integer, integer), public.g3k_report(text, text, uuid, text, integer, boolean),
--   public.g3k_close(text, text, uuid), public.g3k_claim(), public.g3k_best_board(text, integer);
-- (기존 함수·체크는 'klondike' 가 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
