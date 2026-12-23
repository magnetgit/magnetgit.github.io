-- g3-32: 털뭉치 보더즈(board) 난이도별 코스 기록 · 2026-12-23 (Claude) · 운영 적용 2026-12-23 13:43 KST(사용자 승인, 이 스레드 결정 카드 "실행하기")
-- ─────────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-23): 산마다 쉬움·보통·어려움 코스(모두 15코스). 순위와 전적도 코스별로.
-- 바꾸는 것(기존 함수 두 개, 값만)
--   · g3bd_add: 받는 코스 이름을 5개 → 15개(pine, pine2, pine3 …). 코스 이름이 g3_practice.mode 에 그대로 들어가므로
--     순위(g3bd_best_board)·내 최고(g3bd_my_best)·내 기록 깨기 판정이 코스별로 저절로 나뉨. 그 밖의 계산은 그대로.
--   · g3bd_claim: 업적 '다섯 산 정복'이 코스 수가 아니라 산 수를 세도록(끝의 2·3 을 떼고 셈). 그 밖은 그대로.
-- 더하는 것·지우는 것: 없음. 표·권한·업적·물건은 건드리지 않음. 이미 쌓인 기록(쉬움 코스)은 그대로 남음.
-- 순서: 한 번에 실행(한 트랜잭션). "0) 안전장치"가 운영 정의 md5(2026-12-23 13:30 KST 에 읽음)를 대조하고 다르면 전체 취소.
-- 되돌리기: _sql/board/g3-31-board.sql 의 두 함수 정의를 create or replace 로 다시 실행.
-- 확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 ----------------------------------------------------------------------
do $$
declare m_a text; m_c text;
begin
  select md5(prosrc) into m_a from pg_proc where oid = 'public.g3bd_add(text, text, integer, integer, integer, integer, integer, jsonb)'::regprocedure;
  select md5(prosrc) into m_c from pg_proc where oid = 'public.g3bd_claim()'::regprocedure;
  if m_a is distinct from '48e4bf8c6b7303012e7fa410d0ada46d' or m_c is distinct from '5ab65a76e091d90d3aa5ad997f4ef197' then
    raise exception '운영 정의가 바뀜: g3bd_add %, g3bd_claim %. 다시 읽어 맞출 것', m_a, m_c;
  end if;
end $$;

-- 1) 코스 15개를 받도록 ---------------------------------------------------------------
create or replace function public.g3bd_add(p_key text, p_map text, p_md integer, p_n integer, p_place integer, p_sc integer, p_ms integer, p_st jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); bs int; bm int; pb boolean; st jsonb;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_key is null or p_key !~ '^bd-[a-z0-9-]{6,40}$' or p_map is null or p_map not in ('pine', 'pine2', 'pine3', 'glacier', 'glacier2', 'glacier3', 'town', 'town2', 'town3', 'storm', 'storm2', 'storm3', 'onsen', 'onsen2', 'onsen3')
     or p_md is null or p_md not in (0, 1, 2) or p_n is null or p_n < 1 or p_n > 8 or p_place is null or p_place < 1 or p_place > p_n
     or p_sc is null or p_sc < 0 or p_sc > 200000 or p_ms is null or p_ms < 40000 or p_ms > 900000 then raise exception 'bad result'; end if;
  perform pg_advisory_xact_lock(hashtext('g3bd:' || u::text));
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = 'board' and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  select max(y.score), min((y.stat ->> 'ms')::int) into bs, bm from public.g3_practice y where y.user_id = u and y.game = 'board' and y.mode = p_map;
  pb := p_sc > coalesce(bs, -1) or p_ms < coalesce(bm, 2000000000);
  st := jsonb_build_object('ms', p_ms, 'md', p_md, 'n', p_n, 'pl', p_place, 'pb', case when pb then 1 else 0 end,
    'tr',   least(999,  greatest(0, coalesce((p_st ->> 'tr')::int, 0))),
    'cr',   least(999,  greatest(0, coalesce((p_st ->> 'cr')::int, 0))),
    'pf',   least(999,  greatest(0, coalesce((p_st ->> 'pf')::int, 0))),
    'wire', least(9,    greatest(0, coalesce((p_st ->> 'wire')::int, 0))),
    'sp',   least(99,   greatest(0, coalesce((p_st ->> 'sp')::int, 0))),
    'spin', least(3600, greatest(0, coalesce((p_st ->> 'spin')::int, 0))));
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat)
  values (u, 'board', p_map, p_key, 'normal', least(7, greatest(1, p_n - 1)),
          case when p_n >= 2 then p_place when pb then 1 else 2 end, p_sc, st);
  return json_build_object('ok', true, 'best', pb);
end $function$;

-- 2) 업적은 산 수로 셈 ----------------------------------------------------------------
create or replace function public.g3bd_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.mode map, y.score sc, (y.stat ->> 'n')::int n, (y.stat ->> 'pl')::int pl, (y.stat ->> 'cr')::int cr, (y.stat ->> 'pf')::int pf,
                    (y.stat ->> 'wire')::int wire, (y.stat ->> 'sp')::int sp, (y.stat ->> 'spin')::int spin
             from public.g3_practice y where y.user_id = u and y.game = 'board'),
       st as (select count(*) plays, count(distinct regexp_replace(map, '[23]$', '')) maps, count(*) filter (where n >= 2 and pl = 1) wins, coalesce(max(sc), 0) best, coalesce(sum(sc), 0) sumsc,
                     coalesce(max(pf), 0) pf1, coalesce(sum(pf), 0) pfsum, coalesce(sum(wire), 0) wire, count(*) filter (where cr = 0) clean,
                     coalesce(max(spin), 0) spin, coalesce(sum(sp), 0) sp from p),
       ok as (select a.id from public.achievements a, st where a.game = 'board' and a.kind = 'auto' and (case a.metric
           when 'g3bd_play' then st.plays when 'g3bd_maps' then st.maps when 'g3bd_win' then st.wins when 'g3bd_best' then st.best when 'g3bd_sum' then st.sumsc
           when 'g3bd_pf1' then st.pf1 when 'g3bd_pfsum' then st.pfsum when 'g3bd_wire' then st.wire when 'g3bd_clean' then st.clean
           when 'g3bd_spin' then st.spin when 'g3bd_sp' then st.sp else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

commit;

-- 확인(실행 뒤):
--   select md5(prosrc) from pg_proc where proname in ('g3bd_add','g3bd_claim');   -- 위 0) 의 값과 달라져 있어야 함
--   select prosrc ~ 'pine3' from pg_proc where proname = 'g3bd_add';                -- true
--   select has_function_privilege('anon', 'public.g3bd_add(text,text,integer,integer,integer,integer,integer,jsonb)', 'execute');   -- false (권한은 그대로)
