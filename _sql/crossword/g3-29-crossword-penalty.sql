-- g3-29: 십자말풀이 멀티 감점(틀리면 글자당 1점) · 2026-12-22 · 운영 적용 2026-12-22 10:57 KST(사용자 승인, 이 스레드)
-- ─────────────────────────────────────────────────────────────────────────────
-- 바꾸는 것(모두 g3-28 이 만든 십자말풀이 것만. 다른 게임은 그대로)
--   · g3cw_report: 점수(p_sc)를 함께 받음. 0 ~ 낱말 수×10 사이만 받음(감점은 점수를 줄이기만 하므로)
--   · g3cw_close: 순위와 기록 점수를 "낱말 수×10" 대신 감점된 점수로. 점수 → 글자 수 → 먼저 닿은 순(0점끼리는 글자 수까지만)
--   · g3_practice_add: 십자말풀이 봇전 점수 확인을 "= 낱말 수×10" 에서 "낱말 수×10 이하" 로(글자 한 곳만 바꿈)
-- 되돌리기: g3cw_report(…7개), g3cw_close 를 g3-28 의 정의로 다시 만들고 g3_practice_add 의 '>' 를 '<>' 로. 기록은 지우지 않음.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: g3-28 을 적용한 직후의 운영 정의와 같은지
do $$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.g3_practice_add'::regproc) <> '8692282a6bc79507c88bae8a076c65f9'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3cw_report'::regproc) <> 'ba51eee26da94578214cc50e51446b2e'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3cw_close'::regproc) <> 'a66929daff8531d9c5cbcc7a8ec65206' then
    raise exception '운영 정의가 바뀜. 다시 읽고 고칠 것';
  end if;
end $$;

-- 1) 봇전 점수 확인
do $do$
declare d text; n int;
  a text := $q$    if p_score <> (st ->> 'n')::int * 10 or (st ->> 'n')::int > (st ->> 'w')::int$q$;
  b text := $q$    if p_score > (st ->> 'n')::int * 10 or (st ->> 'n')::int > (st ->> 'w')::int$q$;
begin
  d := pg_get_functiondef('public.g3_practice_add'::regproc);
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception 'g3_practice_add 자리 % 번', n; end if;
  execute replace(d, a, b);
end $do$;

-- 2) 결과 알리기: 점수를 함께
drop function public.g3cw_report(text, text, uuid, integer, integer, integer, integer);
create function public.g3cw_report(p_key text, p_cid text, p_secret uuid, p_n integer, p_ch integer, p_at integer, p_bad integer, p_sc integer)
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
  if p_n is null or p_n < 0 or p_n > (b.opts ->> 'w')::int or p_ch is null or p_ch < 0 or p_ch > p_n * 12 or p_sc is null or p_sc < 0 or p_sc > p_n * 10
     or p_at is null or p_at < 0 or p_at > lim * 60000 or p_bad is null or p_bad < 0 or p_bad > 999 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('n', p_n, 'ch', p_ch, 'at', p_at, 'bad', p_bad, 'sc', p_sc),
         done = true, updated_at = clock_timestamp() where game = 'crossword' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;
revoke all on function public.g3cw_report(text, text, uuid, integer, integer, integer, integer, integer) from public, anon;
grant execute on function public.g3cw_report(text, text, uuid, integer, integer, integer, integer, integer) to authenticated;

-- 3) 기록: 감점된 점수로 순위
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
  with s as (select x.user_id, (x.st ->> 'n')::int n, (x.st ->> 'ch')::int ch, (x.st ->> 'at')::int ta, (x.st ->> 'bad')::int bad, (x.st ->> 'sc')::int sc,
                    (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'crossword' and x.game_key = p_key and x.user_id is not null and x.done),
       rk as (select a.*, 1 + (select count(*) from s b where b.sc > a.sc or (b.sc = a.sc and b.ch > a.ch) or (b.sc = a.sc and b.ch = a.ch and a.sc > 0 and b.ta < a.ta))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'crossword', (o ->> 'sz') || '-' || (o ->> 'df') || '-' || (o ->> 'lim'), p_key, rk.user_id, rk.r, rk.sc, n_rep,
         jsonb_build_object('sz', o ->> 'sz', 'df', (o ->> 'df')::int, 'w', (o ->> 'w')::int, 'n', rk.n, 'ch', rk.ch, 'bad', rk.bad, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'crossword' and game_key = p_key));
end $function$;

commit;

-- 확인 -----------------------------------------------------------------------
-- select pronargs from pg_proc where proname = 'g3cw_report';                                                -- 8 (하나만)
-- select prosrc ~ 'p_score > \(st ->> ''n''\)::int \* 10' from pg_proc where proname = 'g3_practice_add';      -- true
-- select has_function_privilege('anon', 'public.g3cw_report(text, text, uuid, integer, integer, integer, integer, integer)', 'execute');  -- false
