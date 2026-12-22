-- g3-28: 십자말풀이(crossword) 서버 기능 · 2026-12-22 · 운영 적용 2026-12-22 10:28 KST(사용자 승인, 이 스레드)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 한 판 기록: g3cw_open(자리 잡기) / g3cw_report(내가 맞힌 낱말 수 알리기) / g3cw_close(순위를 g3_results 에, 로그인 2명 이상)
--     순위: 점수(맞힌 낱말×10) 많은 순 → 맞힌 글자 많은 순 → 그 점수에 먼저 닿은 순. crossword/engine.js 의 ranks 와 같음
--     모두가 알린 낱말 수의 합이 판의 낱말 수를 넘으면 남기지 않음.
--   · g3cw_solo: 솔로 판을 끝까지 푼 기록(g3_practice, mode 'solo-크기-난이도'). 낱말마다 1.5초보다 빠르면 안 남김.
--     등수는 같은 크기·난이도의 내 최고 기록(힌트 하나에 20초 더함)을 깨면 1, 아니면 2(눈썰매 혼자 달리기와 같은 방식)
--   · g3cw_claim(업적), g3cw_best_board(크기·난이도별 가장 빠른 솔로 기록, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 14개(합계 350P, kind='auto'), 상점 물건 19개(책상 7 · 종이 6 · 글씨 6), 업적 보상 칭호 2개. 모두 겉모습만 바뀜
-- 바꾸는 것(값만 더함, 로직은 그대로) ★ 2026-12-22 운영 정의(klondike 적용 뒤) 위에 crossword 만 더함
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'crossword', items_kind_check 에 cwdesk·cwpaper·cwpen
--   · g3_practice_add 의 게임 목록에 'crossword' + 십자말풀이 결과 범위 확인 몇 줄(중복 확인 앞에 끼움)
--   · stat_bump2 의 게임 정규식에 crossword, wrap_g3 의 게임 배열에 'crossword'
--   세 함수는 운영 본문을 읽어 글자 바꾸기(replace)로 고친 뒤 다시 만듦. 바꿀 자리가 정확히 한 번 있는지 확인하고, 없으면 전체 취소.
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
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
  if m_pa <> 'c94450733295b80765e8787fcd8f5ae2' or m_sb <> '5923c6cf49870572fba377f696639e25' or m_wr <> '841cd9ca8a75ebde7478819848822c50' then
    raise exception '운영 정의가 바뀜: g3_practice_add %, stat_bump2 %, wrap_g3 %. 다시 읽어 crossword 만 더할 것', m_pa, m_sb, m_wr;
  end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_results_game_check') <> '8d9cc4556aef8c842f0ec2234f9857fd'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_seats_game_check') <> '8d9cc4556aef8c842f0ec2234f9857fd'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_practice_game_check') <> '43bfb77c91fbbb894604207eddc631d6'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') <> 'dcf97742f0dc044240b465061a3b5d4d' then
    raise exception '체크 조건이 바탕과 다름(다시 읽어 crossword 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3cw_') then raise exception 'g3cw_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'crossword') then raise exception '십자말풀이 업적이 이미 있음'; end if;
end $$;

-- 1) 체크에 값 더하기 (2026-12-22 운영 값 + 새 값) ------------------------------
alter table public.g3_seats drop constraint g3_seats_game_check;
alter table public.g3_seats add constraint g3_seats_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','klondike','crossword']));
alter table public.g3_results drop constraint g3_results_game_check;
alter table public.g3_results add constraint g3_results_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','klondike','crossword']));
alter table public.g3_practice drop constraint g3_practice_game_check;
alter table public.g3_practice add constraint g3_practice_game_check check (game = any (array['darts','bowling','ludo','pool','golf','yut','carom','hockey','tabletennis','freecell','spider','omok','alkkagi','mines','curling','quiz','hills','mage','klondike','crossword']));
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind = any (array['nick','title','dice','felt','cback','cface','theme','bgm','rhat','dboard','ddart','dfont','blane','bball','bpin','bsign','bfx','pball','pcue','ptable','gball','gtrail','gclub','lboard','ltoken','ystick','ytoken','yboard','hboard','hmallet','ttable','tpaddle','fctable','fcface','sptable','spback','spface','oboard','ostone','akboard','akstone','mntable','mncover','mnflag','custone','cubroom','cusheet','qzstage','qzbtn','qzplate','hlhat','hlbag','hlfield','mgrobe','mgtrail','cwdesk','cwpaper','cwpen']));

-- 2) g3_practice_add · stat_bump2 · wrap_g3: 운영 본문에서 글자만 바꿔 다시 만듦 ----------------------
do $do$
declare d text; n int;
  pa_list_old text := $q$'quiz', 'hills', 'mage', 'klondike') then raise exception 'bad result'; end if;$q$;
  pa_list_new text := $q$'quiz', 'hills', 'mage', 'klondike', 'crossword') then raise exception 'bad result'; end if;$q$;
  pa_anchor text := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then$q$;
  pa_block text := $q$  if p_game = 'crossword' then
    if coalesce(p_mode, '') !~ '^[bh]-[123]-(10|15|20)$' or p_score > 600
       or coalesce(st ->> 'sz', '') <> split_part(p_mode, '-', 1) or coalesce(st ->> 'df', '') <> split_part(p_mode, '-', 2)
       or exists (select 1 from unnest(array['n', 'ch', 'w', 'bad']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,3}$') then raise exception 'bad result'; end if;
    if p_score <> (st ->> 'n')::int * 10 or (st ->> 'n')::int > (st ->> 'w')::int
       or (st ->> 'w')::int > (case split_part(p_mode, '-', 1) when 'b' then 40 else 60 end)
       or (st ->> 'ch')::int > (st ->> 'n')::int * 12 then raise exception 'bad result'; end if;
  end if;
$q$;
  sb_old text := $q$|hills|mage|klondike|lounge|zztest)$$q$;
  sb_new text := $q$|hills|mage|klondike|crossword|lounge|zztest)$$q$;
  wr_old text := $q$'quiz', 'hills', 'mage', 'klondike']) as game)$q$;
  wr_new text := $q$'quiz', 'hills', 'mage', 'klondike', 'crossword']) as game)$q$;
begin
  d := pg_get_functiondef('public.g3_practice_add'::regproc);
  n := (length(d) - length(replace(d, pa_list_old, ''))) / length(pa_list_old);
  if n <> 1 then raise exception 'g3_practice_add 게임 목록 자리 % 번', n; end if;
  n := (length(d) - length(replace(d, pa_anchor, ''))) / length(pa_anchor);
  if n <> 1 then raise exception 'g3_practice_add 끼울 자리 % 번', n; end if;
  execute replace(replace(d, pa_list_old, pa_list_new), pa_anchor, pa_block || pa_anchor);
  d := pg_get_functiondef('public.stat_bump2'::regproc);
  n := (length(d) - length(replace(d, sb_old, ''))) / length(sb_old);
  if n <> 1 then raise exception 'stat_bump2 자리 % 번', n; end if;
  execute replace(d, sb_old, sb_new);
  d := pg_get_functiondef('public.wrap_g3'::regproc);
  n := (length(d) - length(replace(d, wr_old, ''))) / length(wr_old);
  if n <> 1 then raise exception 'wrap_g3 자리 % 번', n; end if;
  execute replace(d, wr_old, wr_new);
end $do$;

-- 3) 사람끼리 한 판: 자리 잡기 · 결과 알리기 · 기록 (클론다이크 g3k_* 와 같은 틀) ----------------------
create or replace function public.g3cw_open(p_key text, p_cid text, p_sz text, p_df integer, p_lim integer, p_words integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz; o jsonb;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_sz is null or p_sz not in ('b', 'h') or p_df is null or p_df not in (1, 2, 3)
     or p_lim is null or p_lim not in (10, 15, 20) or p_words is null or p_words < 20
     or p_words > (case p_sz when 'b' then 40 else 60 end) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  o := jsonb_build_object('sz', p_sz, 'df', p_df, 'lim', p_lim, 'w', p_words);
  perform pg_advisory_xact_lock(hashtext('g3cw:' || p_key));
  select * into b from public.g3_seats where game = 'crossword' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if exists (select 1 from public.g3_seats where game = 'crossword' and game_key = p_key and opts <> o) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.g3_seats where game = 'crossword' and game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'crossword' and game_key = p_key;
  if t0 is not null and t0 + make_interval(mins => p_lim) < now() then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'crossword' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('crossword', p_key, p_cid, u, o, '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

create or replace function public.g3cw_report(p_key text, p_cid text, p_secret uuid, p_n integer, p_ch integer, p_at integer, p_bad integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int;
begin
  select * into b from public.g3_seats where game = 'crossword' and game_key = p_key and cid = p_cid for update;
  if not found or p_secret is null or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int;
  select min(started_at) into t0 from public.g3_seats where game = 'crossword' and game_key = p_key;
  if now() > t0 + make_interval(mins => lim) + interval '3 minutes' then return json_build_object('err', 'late'); end if;
  if p_n is null or p_n < 0 or p_n > (b.opts ->> 'w')::int or p_ch is null or p_ch < 0 or p_ch > p_n * 12
     or p_at is null or p_at < 0 or p_at > lim * 60000 or p_bad is null or p_bad < 0 or p_bad > 999 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('n', p_n, 'ch', p_ch, 'at', p_at, 'bad', p_bad),
         done = true, updated_at = clock_timestamp() where game = 'crossword' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3cw_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; tot int; o jsonb; t0 timestamptz;
begin
  if not exists (select 1 from public.g3_seats where game = 'crossword' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3cw:' || p_key));
  if exists (select 1 from public.g3_results where game = 'crossword' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'crossword' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done), min(started_at),
         coalesce(sum((st ->> 'n')::int) filter (where done), 0)
    into n_users, n_wait, n_rep, t0, tot from public.g3_seats where game = 'crossword' and game_key = p_key;
  select opts into o from public.g3_seats where game = 'crossword' and game_key = p_key limit 1;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  -- 나간 사람은 알리지 않으므로 마지막 알림 뒤 20초까지만 기다림(화면은 4초마다 여덟 번 다시 물어봄)
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'crossword' and game_key = p_key and done) > now() - interval '20 seconds' then return json_build_object('wait', true); end if;
  if n_rep < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if tot > (o ->> 'w')::int then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if tot = 0 or t0 > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  with s as (select x.user_id, (x.st ->> 'n')::int n, (x.st ->> 'ch')::int ch, (x.st ->> 'at')::int ta, (x.st ->> 'bad')::int bad,
                    (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'crossword' and x.game_key = p_key and x.user_id is not null and x.done),
       rk as (select a.*, 1 + (select count(*) from s b where b.n > a.n or (b.n = a.n and b.ch > a.ch) or (b.n = a.n and b.ch = a.ch and b.ta < a.ta))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'crossword', (o ->> 'sz') || '-' || (o ->> 'df') || '-' || (o ->> 'lim'), p_key, rk.user_id, rk.r, rk.n * 10, n_rep,
         jsonb_build_object('sz', o ->> 'sz', 'df', (o ->> 'df')::int, 'w', (o ->> 'w')::int, 'n', rk.n, 'ch', rk.ch, 'bad', rk.bad, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'crossword' and game_key = p_key));
end $function$;

-- 4) 솔로: 끝까지 푼 판 남기기 ------------------------------------------------------
create or replace function public.g3cw_solo(p_key text, p_sz text, p_df integer, p_ms integer, p_hints integer, p_words integer, p_bad integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); md text; tot int; rk int; mw int;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  mw := case p_sz when 's' then 12 when 'm' then 18 when 'l' then 26 end;
  if p_key is null or p_key !~ '^solo-[A-Za-z0-9:-]{4,50}$' or mw is null or p_df is null or p_df not in (1, 2, 3)
     or p_words is null or p_words > mw or p_words < mw / 2 or p_hints is null or p_hints < 0 or p_hints > 400
     or p_bad is null or p_bad < 0 or p_bad > 999 or p_ms is null or p_ms < p_words * 1500 or p_ms > 86400000 then raise exception 'bad result'; end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = 'crossword' and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '15 seconds') then raise exception 'too fast'; end if;
  md := 'solo-' || p_sz || '-' || p_df; tot := p_ms + p_hints * 20000;
  rk := case when tot < coalesce((select min((y.stat ->> 'tot')::int) from public.g3_practice y where y.user_id = u and y.game = 'crossword' and y.mode = md), 2000000000) then 1 else 2 end;
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat)
  values (u, 'crossword', md, p_key, (array['easy', 'normal', 'hard'])[p_df], 1, rk, p_words * 10,
          jsonb_build_object('solo', 1, 'sz', p_sz, 'df', p_df, 'w', p_words, 'n', p_words, 'ms', p_ms, 'hint', p_hints, 'tot', tot, 'bad', p_bad));
  return json_build_object('ok', true, 'best', rk = 1);
end $function$;

create or replace function public.g3cw_best_board(p_period text, p_sz text, p_df integer)
 returns table(user_id uuid, name text, best_ms integer, hints integer, clears integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, (x.stat ->> 'tot')::int tot, (x.stat ->> 'hint')::int h, x.created_at from public.g3_practice x
             where x.game = 'crossword' and x.mode = 'solo-' || p_sz || '-' || p_df and x.created_at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.tot, c.h, c.created_at, count(*) over (partition by c.user_id) n from c order by c.user_id, c.tot, c.created_at)
  select p.id, coalesce(p.nick, p.username), b.tot, b.h, b.n::int from b join public.profiles p on p.id = b.user_id
  order by b.tot asc, b.created_at asc limit 50
$function$;

-- 5) 업적 받기 (서버에 남은 기록만 봄) ------------------------------------------------
create or replace function public.g3cw_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select rank, players, stat from public.g3_results where user_id = u and game = 'crossword'),
       p as (select mode, level, rank, stat from public.g3_practice where user_id = u and game = 'crossword'),
       so as (select (stat ->> 'sz') sz, (stat ->> 'df')::int df, (stat ->> 'hint')::int h, (stat ->> 'bad')::int bad, (stat ->> 'ms')::int ms, (stat ->> 'n')::int n from p where mode like 'solo-%'),
       mu as (select stat from r union all select stat from p where mode not like 'solo-%'),
       st as (select (select count(*) from so) solo, (select count(*) from so where sz = 'l' and h = 0) nohint, (select count(*) from so where df = 3) hard,
         (select count(*) from so where h = 0 and bad = 0) perf, (select count(*) from so where sz = 's' and h = 0 and ms <= 120000) fast,
         (select count(*) from r) games, (select count(*) from r where rank = 1) wins, (select count(*) from r where rank = 1 and players >= 4) bigw,
         (select count(*) from p where mode not like 'solo-%' and rank = 1 and level = 'hard') hardw,
         coalesce((select sum(n) from so), 0) + coalesce((select sum((stat ->> 'n')::int) from mu), 0) words,
         (select count(*) from mu where stat ->> 'sz' = 'h' and (stat ->> 'n')::int >= 20) big20),
       ok as (select a.id from public.achievements a, st where a.game = 'crossword' and a.kind = 'auto' and (case a.metric
           when 'g3cw_solo' then st.solo when 'g3cw_nohint' then st.nohint when 'g3cw_hard' then st.hard when 'g3cw_perf' then st.perf
           when 'g3cw_fast' then st.fast when 'g3cw_games' then st.games when 'g3cw_wins' then st.wins when 'g3cw_bigw' then st.bigw
           when 'g3cw_hardw' then st.hardw when 'g3cw_words' then st.words when 'g3cw_big20' then st.big20 else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3cw_open(text, text, text, integer, integer, integer), public.g3cw_report(text, text, uuid, integer, integer, integer, integer),
  public.g3cw_close(text, text, uuid), public.g3cw_solo(text, text, integer, integer, integer, integer, integer),
  public.g3cw_claim(), public.g3cw_best_board(text, text, integer) from public, anon;
grant execute on function public.g3cw_open(text, text, text, integer, integer, integer), public.g3cw_report(text, text, uuid, integer, integer, integer, integer),
  public.g3cw_close(text, text, uuid), public.g3cw_solo(text, text, integer, integer, integer, integer, integer),
  public.g3cw_claim(), public.g3cw_best_board(text, text, integer) to authenticated;
grant execute on function public.g3cw_best_board(text, text, integer) to anon;   -- 기록 판은 손님도 볼 수 있게

-- 6) 업적 14개 (합계 350P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('cw_first', 'crossword', '첫 십자말풀이', '솔로 판을 끝까지 풀기', 'auto', 'g3cw_solo', 1, 10, false, 1190),
  ('cw_solo10', 'crossword', '열 번째 원고지', '솔로 판을 10번 끝까지 풀기', 'auto', 'g3cw_solo', 10, 20, false, 1191),
  ('cw_solo30', 'crossword', '서른 번째 원고지', '솔로 판을 30번 끝까지 풀기', 'auto', 'g3cw_solo', 30, 40, false, 1192),
  ('cw_nohint', 'crossword', '혼자 힘으로', '솔로 큰 판을 힌트 없이 풀기', 'auto', 'g3cw_nohint', 1, 30, false, 1193),
  ('cw_hard', 'crossword', '어려운 말도 척척', '솔로 어려움 판을 끝까지 풀기', 'auto', 'g3cw_hard', 1, 30, false, 1194),
  ('cw_perfect', 'crossword', '지우개는 필요 없어', '솔로 판을 힌트도 오답도 없이 풀기', 'auto', 'g3cw_perf', 1, 20, false, 1195),
  ('cw_fast2', 'crossword', '이 분 낱말', '솔로 작은 판을 힌트 없이 2분 안에 풀기', 'auto', 'g3cw_fast', 1, 20, false, 1196),
  ('cw_first_win', 'crossword', '첫 낱말 겨루기 1등', '사람끼리 한 판에서 처음으로 1등 하기', 'auto', 'g3cw_wins', 1, 10, false, 1197),
  ('cw_wins10', 'crossword', '낱말 대장', '사람끼리 한 판에서 10번 1등 하기', 'auto', 'g3cw_wins', 10, 40, false, 1198),
  ('cw_games30', 'crossword', '서른 판의 낱말 친구', '사람끼리 한 판 30번 하기', 'auto', 'g3cw_games', 30, 20, false, 1199),
  ('cw_hardbot', 'crossword', '사전보다 빠르게', '어려움 봇들과 겨루어 1등 하기', 'auto', 'g3cw_hardw', 1, 20, false, 1200),
  ('cw_words500', 'crossword', '낱말 부자', '맞힌 낱말을 모두 500개 모으기', 'auto', 'g3cw_words', 500, 40, false, 1201),
  ('cw_big20', 'crossword', '큰 판의 스무 낱말', '아주 큰 판 하나에서 낱말 20개 맞히기', 'auto', 'g3cw_big20', 1, 20, false, 1202),
  ('cw_big_win', 'crossword', '북적이는 판의 1등', '사람 4명 넘게 함께한 판에서 1등 하기', 'auto', 'g3cw_bigw', 1, 30, true, 1203)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 7) 상점 물건 19개 + 업적 보상 칭호 2개 (겉모습만) ----------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('cwd_navy',    'cwdesk',  '남색 재단판',   60,  '{"k":"navy","tier":"rare"}', 1),
  ('cwd_pink',    'cwdesk',  '분홍 재단판',   80,  '{"k":"pink","tier":"rare"}', 2),
  ('cwd_oak',     'cwdesk',  '참나무 책상',   100, '{"k":"oak","tier":"rare"}', 3),
  ('cwd_walnut',  'cwdesk',  '호두나무 책상', 140, '{"k":"walnut","tier":"epic"}', 4),
  ('cwd_marble',  'cwdesk',  '대리석 책상',   220, '{"k":"marble","tier":"legend"}', 5),
  ('cwd_night',   'cwdesk',  '별밤 책상',     0,   '{"k":"night","lv":20,"tier":"epic"}', 910),
  ('cwd_gold',    'cwdesk',  '금빛 책상',     0,   '{"k":"gold","lv":999,"ach":"cw_wins10","tier":"legend"}', 920),
  ('cwp_graph',   'cwpaper', '모눈 공책',     60,  '{"k":"graph","tier":"rare"}', 1),
  ('cwp_news',    'cwpaper', '신문지',        80,  '{"k":"news","tier":"rare"}', 2),
  ('cwp_board',   'cwpaper', '칠판',          140, '{"k":"board","tier":"epic"}', 3),
  ('cwp_blossom', 'cwpaper', '벚꽃 편지지',   200, '{"k":"blossom","tier":"epic"}', 4),
  ('cwp_night',   'cwpaper', '밤하늘',        0,   '{"k":"night","lv":15,"tier":"epic"}', 910),
  ('cwp_gold',    'cwpaper', '금박 종이',     0,   '{"k":"gold","lv":999,"ach":"cw_solo30","tier":"legend"}', 920),
  ('cwi_pencil',  'cwpen',   '연필',          60,  '{"k":"pencil","tier":"rare"}', 1),
  ('cwi_red',     'cwpen',   '빨간 색연필',   60,  '{"k":"red","tier":"rare"}', 2),
  ('cwi_blue',    'cwpen',   '파란 만년필',   100, '{"k":"blue","tier":"rare"}', 3),
  ('cwi_chalk',   'cwpen',   '분필',          120, '{"k":"chalk","tier":"epic"}', 4),
  ('cwi_forest',  'cwpen',   '숲빛 잉크',     0,   '{"k":"forest","lv":10,"tier":"epic"}', 910),
  ('cwi_gold',    'cwpen',   '금빛 붓펜',     0,   '{"k":"gold","lv":999,"ach":"cw_words500","tier":"legend"}', 920),
  ('t_g3_cwking', 'title',   '낱말 대장',     0,   '{"t":"낱말 대장","lv":999,"ach":"cw_wins10","tier":"legend"}', 989),
  ('t_g3_cwsolo', 'title',   '원고지 장인',   0,   '{"t":"원고지 장인","lv":999,"ach":"cw_solo30","tier":"gold"}', 990)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'crossword';                           -- 14 · 350
-- select kind, count(*) from public.items where kind in ('cwdesk', 'cwpaper', 'cwpen') group by 1;           -- 7 · 6 · 6
-- select proname from pg_proc where proname ~ '^g3cw_' order by 1;                                           -- best_board, claim, close, open, report, solo
-- select proname, prosrc ~ 'crossword', prosrc ~ 'klondike' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');  -- 모두 true · true
-- select has_function_privilege('anon', 'public.g3cw_best_board(text, text, integer)', 'execute'), has_function_privilege('anon', 'public.g3cw_solo(text, text, integer, integer, integer, integer, integer)', 'execute');  -- true · false

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('cwdesk', 'cwpaper', 'cwpen') or id in ('t_g3_cwking', 't_g3_cwsolo');
-- delete from public.achievements where game = 'crossword';
-- delete from public.g3_results where game = 'crossword'; delete from public.g3_practice where game = 'crossword'; delete from public.g3_seats where game = 'crossword';
-- drop function public.g3cw_open(text, text, text, integer, integer, integer), public.g3cw_report(text, text, uuid, integer, integer, integer, integer),
--   public.g3cw_close(text, text, uuid), public.g3cw_solo(text, text, integer, integer, integer, integer, integer), public.g3cw_claim(), public.g3cw_best_board(text, text, integer);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 는 crossword 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
