-- g3-31: 연말 결산 "인기 게임 순위" · 2026-12-22 (Claude) · 운영 적용 2026-12-22 20:01 KST(사용자 승인, 이 스레드 결정 카드 "적용하고 정식 공개")
-- ─────────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-22): "결산 내용도 새로 나온 게임들도 반영된거지? 인기있는 게임들도 보여줘 (게임 순위)"
-- 더하는 것: 읽기만 하는 새 함수 wrap_top(yr) 하나. 기존 표·함수·기록은 바꾸지 않음.
--   한 해 동안 게임마다 끝까지 한 판 수 n 과 함께한 회원 수 people 을 많은 순으로 돌려줌.
--   n = 둘 중 큰 값
--     · 기록 표: 로그인한 사람의 판(한 해 전체, 시험 계정 zz… 빠짐. 여러 명이 한 판은 한 번만 셈)
--     · 이용 통계 finish: 손님까지 모두(2026-12-03 부터 쌓임, 누가 했는지는 없음)
--   요트 로그라이크 = 혼자(rogue) + 주사위 원정대(raid). 닫아 둔 블랙잭·홀덤은 넣지 않음.
-- 새 게임: 기록이나 통계가 쌓이면 저절로 들어감(게임 목록을 여기서 고칠 필요 없음).
-- 되돌리기: drop function public.wrap_top(int);
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치
do $$ begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'wrap_top') then raise exception 'wrap_top 이 이미 있음'; end if;
end $$;

create function public.wrap_top(yr int) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  t0 timestamptz; t1 timestamptz; res json;
begin
  if yr is null or yr < 2026 or yr > 2100 then return null; end if;
  t0 := make_timestamptz(yr, 1, 1, 0, 0, 0, 'Asia/Seoul');
  t1 := make_timestamptz(yr + 1, 1, 1, 0, 0, 0, 'Asia/Seoul');
  with raw as (
         select 'yacht'::text as part, 'o' || game_id as k, user_id from public.results where played_at >= t0 and played_at < t1
         union all select 'yacht', 'p' || id, user_id from public.practice where created_at >= t0 and created_at < t1
         union all select 'onecard', 'o' || game_id, user_id from public.oc_results where played_at >= t0 and played_at < t1
         union all select 'onecard', 'p' || id, user_id from public.oc_practice where created_at >= t0 and created_at < t1
         union all select 'rogue', 'p' || id, user_id from public.rogue_runs where created_at >= t0 and created_at < t1
         union all select 'raid', 'o' || run_key, user_id from public.raid_runs where created_at >= t0 and created_at < t1
         union all select game, 'o' || game_key, user_id from public.g3_results where at >= t0 and at < t1
         union all select game, 'p' || id, user_id from public.g3_practice where created_at >= t0 and created_at < t1),
       rec as (select r.part, r.k, r.user_id from raw r join public.profiles p on p.id = r.user_id where p.username !~ '^zz'),
       a as (select part, count(distinct k)::int as n from rec group by 1),
       f as (select case when game = 'yacht' and mode = 'rogue' then 'rogue' else game end as part, sum(n)::int as n
             from public.usage_detail where kind = 'finish' and day >= make_date(yr, 1, 1) and day < make_date(yr + 1, 1, 1) group by 1),
       m as (select part, greatest(coalesce(a.n, 0), coalesce(f.n, 0)) as n from a full join f using (part)),
       g as (select case when part = 'raid' then 'rogue' else part end as game, sum(n)::int as n from m
             where part not in ('lounge', 'zztest', 'blackjack', 'holdem') group by 1),
       h as (select case when part = 'raid' then 'rogue' else part end as game, count(distinct user_id)::int as people from rec group by 1)
  select json_build_object('year', yr, 'games', coalesce((
      select json_agg(json_build_object('game', g.game, 'n', g.n, 'people', coalesce(h.people, 0)) order by g.n desc, coalesce(h.people, 0) desc, g.game)
      from g left join h using (game) where g.n > 0), '[]'::json)) into res;
  return res;
end $$;
revoke all on function public.wrap_top(int) from public;
grant execute on function public.wrap_top(int) to anon, authenticated;

commit;

-- 확인: select public.wrap_top(2026);  /  select has_function_privilege('anon', 'public.wrap_top(int)', 'execute');  -- true
