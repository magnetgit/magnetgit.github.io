-- g3-11: 프리셀 "시간제한 없음" 판 · 2026-12-15 · 아직 실행 안 함 (사용자 승인 뒤 실행)
-- ─────────────────────────────────────────────────────────────────────────────
-- 판 시간 0 = 시간제한 없음. 5·10·15분 판의 동작은 글자 하나 바뀌지 않음(조건에 0일 때만 다른 길).
--   · g3f_open: p_lim 0 허용. 0 판은 첫 자리부터 20분까지 새 자리(중간 참가)
--   · g3f_report: 0 판은 1시간 판으로 셈(다 맞춘 시간 상한 1시간, 판 시작 뒤 1시간 3분까지 알림 받음)
--   · g3f_close: 0 판은 1시간 판으로 기다림. 순위 셈은 그대로(다 맞춘 사람 → 빠른 시간 → 적은 이동, 못 맞추면 올린 장수)
--       점수 = 올린 카드×10 + 다 맞추면 100 + (3600000 − ms) ÷ 4000 (최대 900). 이 점수 순서가 곧 등수 순서. mode 는 '0'
--   · g3_practice_add: 프리셀 mode 에 '0'(다 맞춘 시간 상한 1시간). 점수 상한 1520 그대로(0 판 최대 1516)
-- 다른 게임(darts·bowling·ludo·pool·golf·yut·carom·hockey·tabletennis)의 g3_practice_add 줄은 그대로. 표·제약·업적·상품은 안 건드림.
-- 순서: 한 번에 실행(한 트랜잭션). "0) 안전장치"가 네 함수의 운영 본문 md5 를 2026-12-15 에 읽은 값과 대조하고, 다르면 전체 취소.
--   (다르면, 예를 들어 다른 게임이 g3_practice_add 를 먼저 바꿨으면, 운영 정의를 다시 읽어 위 몇 줄만 다시 더할 것)
-- 되돌리기: g3-10-freecell.sql 의 같은 네 함수 정의를 다시 실행(그 사이 g3_practice_add 가 바뀌었으면 그 줄만 되돌림).
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 -------------------------------------------------------------------------
do $$
declare m_pa text; m_op text; m_rp text; m_cl text;
begin
  select md5(prosrc) into m_pa from pg_proc where oid = 'public.g3_practice_add'::regproc;
  select md5(prosrc) into m_op from pg_proc where oid = 'public.g3f_open'::regproc;
  select md5(prosrc) into m_rp from pg_proc where oid = 'public.g3f_report'::regproc;
  select md5(prosrc) into m_cl from pg_proc where oid = 'public.g3f_close'::regproc;
  if m_pa <> 'be8766a2dda3674a13cc6c51fbedd3dd' or m_op <> '6b1e8fe70cb40fb58c6651cd3e604b05'
     or m_rp <> '3c0ee2efcc93a454301e99a48ac426b7' or m_cl <> 'd2c5d84f450436e1da2a14a6045643a7' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, g3f_open %, g3f_report %, g3f_close %. 다시 읽어 0 판 줄만 더할 것', m_pa, m_op, m_rp, m_cl;
  end if;
end $$;

-- 1) g3_practice_add: 프리셀 mode '0' ------------------------------------------------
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
    if p_mode not in ('0', '5', '10', '15') or p_score > 1520
       or coalesce(st ->> 'home', '') !~ '^[0-9]{1,2}$' or (st ->> 'home')::int > 52
       or coalesce(st ->> 'clr', '') not in ('0', '1') or ((st ->> 'clr') = '1') <> ((st ->> 'home')::int = 52)
       or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
       or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 15000 and case when p_mode = '0' then 3600000 else p_mode::int * 60000 end) then raise exception 'bad result'; end if;
  end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat) values (u, p_game, coalesce(p_mode, ''), p_key, p_level, p_bots, p_rank, p_score, st);
  return json_build_object('ok', true);
end $function$;

-- 2) g3f_open: 0 판, 20분까지 새 자리 ---------------------------------------------------
create or replace function public.g3f_open(p_key text, p_cid text, p_seed integer, p_lim integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_seed is null or p_seed < 1 or p_seed > 32000 or p_lim is null or p_lim not in (0, 5, 10, 15) then return json_build_object('err', 'bad'); end if;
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
  if t0 is not null and t0 + make_interval(mins => p_lim) < now() + interval '60 seconds' and p_lim > 0 then return json_build_object('err', 'late'); end if;
  if t0 is not null and p_lim = 0 and t0 + interval '20 minutes' < now() then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'freecell' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('freecell', p_key, p_cid, u, jsonb_build_object('seed', p_seed, 'lim', p_lim), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 3) g3f_report: 0 판은 1시간으로 셈 ----------------------------------------------------
create or replace function public.g3f_report(p_key text, p_cid text, p_secret uuid, p_log text, p_ms integer, p_gave boolean)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int; h int; clr boolean; ms int; el bigint;
begin
  select * into b from public.g3_seats where game = 'freecell' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int; if lim = 0 then lim := 60; end if;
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

-- 4) g3f_close: 0 판 점수(빠르기 점수 최대 900) --------------------------------------------
create or replace function public.g3f_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; lim int; t0 timestamptz; nl boolean := false;
begin
  if not exists (select 1 from public.g3_seats where game = 'freecell' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3f:' || p_key));
  if exists (select 1 from public.g3_results where game = 'freecell' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'freecell' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done and st ? 'h'), min(started_at), max((opts ->> 'lim')::int)
    into n_users, n_wait, n_rep, t0, lim from public.g3_seats where game = 'freecell' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if lim = 0 then lim := 60; nl := true; end if;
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
  select 'freecell', case when nl then '0' else lim::text end, p_key, rk.user_id, rk.r,
         rk.h * 10 + case when not rk.clr then 0 when nl then 100 + greatest(0, (3600000 - rk.ms) / 4000) else 100 + greatest(0, (lim * 60000 - rk.ms) / 1000) end, n_rep,
         jsonb_build_object('home', rk.h, 'clr', case when rk.clr then 1 else 0 end, 'ms', rk.ms, 'mv', rk.mv, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'freecell' and game_key = p_key));
end $function$;

-- 권한은 create or replace 로 바뀌지 않음(기존 grant 유지). 확인용으로 한 번 더:
revoke all on function public.g3f_open(text, text, integer, integer), public.g3f_report(text, text, uuid, text, integer, boolean), public.g3f_close(text, text, uuid) from public, anon;
grant execute on function public.g3f_open(text, text, integer, integer), public.g3f_report(text, text, uuid, text, integer, boolean), public.g3f_close(text, text, uuid) to authenticated;

commit;

-- 확인 ---------------------------------------------------------------------------------
-- select proname, md5(prosrc) from pg_proc where proname in ('g3_practice_add', 'g3f_open', 'g3f_report', 'g3f_close') order by 1;
--   적용 뒤 기대값: g3_practice_add c54a8465143283eecaf16edeb3a75bed, g3f_close b3f0ed86b7ac096a1f64327c59faab12, g3f_open 6afffae3a38d281f332197b86ac15728, g3f_report 2839784be418dda0409341b54e6b7ab1
-- select game, count(*), sum(points) from public.achievements where game in ('freecell', 'yut', 'carom', 'hockey', 'tabletennis') group by 1 order by 1;
