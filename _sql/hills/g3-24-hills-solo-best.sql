-- g3-24: 눈썰매 배달(hills) 혼자 달리기 = 내 최고 기록 갱신 · 2026-12-21 (Claude) · 실행됨 2026-12-21 11:15 KST (Claude, 사용자 승인: 이 스레드 결정 카드 "적용하고 미리보기에 올리기")
-- ────────────────────────────────────────────────────────────────────────
-- 사용자 결정(12-21): 혼자 달린 판에 "2km = 1등" 같은 고정 목표를 두지 않는다. 끝없이 달리며 내 최고 기록을 넘으면 그게 새 최고점.
-- 바꾸는 것: g3_practice_add 안의 hills 확인 덩어리(g3-23 이 넣은 것)만 바꿔 끼움. 다른 게임 줄은 그대로.
--   · 혼자 달리기(봇 없이 혼자) 는 p_mode 'a1', p_bots 1.
--   · 등수는 서버가 정함: 이 판 점수가 내 hills 최고 점수(경주방 포함)보다 높으면 1(최고 갱신), 아니면 2. 첫 판은 1.
--     → 경험치·포인트는 이미 있는 봇전 계산 그대로(1등 = 갱신한 판, 2등 = 갱신 못 한 판).
--   · g3-23 의 "혼자 2km 넘으면 1등" 줄은 뺌.
-- 더하는 것: g3hl_my_best() — 로그인한 내 hills 최고 점수·가장 먼 거리(게임 화면의 "내 최고"를 계정 기준으로).
-- ★ 안전장치: g3-23 이 넣은 덩어리가 글자 그대로 정확히 한 번 있어야 바꿈. 아니면 전체 취소. g3hl_my_best 가 이미 있어도 취소.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare src text; oldb text; newb text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'g3hl_my_best') then
    raise exception 'g3hl_my_best 가 이미 있음(이미 적용됐는지 확인)';
  end if;
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  oldb := $b$  if p_game = 'hills' then
    if coalesce(p_mode, '') !~ '^[sr][1-8]$'
       or exists (select 1 from unnest(array['d', 's', 't', 'n']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'n')::int <> substr(p_mode, 2, 1)::int or (st ->> 'n')::int > p_bots + 1
       or (st ->> 't')::int > 605 or (st ->> 'd')::int > (st ->> 't')::int * 60 + 5 or (st ->> 'd')::int > 30000
       or (st ->> 's')::int * 3 > (st ->> 'd')::int * 2 + 60
       or p_score < (st ->> 'd')::int + (st ->> 's')::int * 10 or p_score > (st ->> 'd')::int + (st ->> 's')::int * 25
       or (p_bots = 1 and (st ->> 'n')::int = 1 and p_rank <> (case when (st ->> 'd')::int >= 2000 then 1 else 2 end)) then raise exception 'bad result'; end if;
  end if;
$b$;
  newb := $b$  if p_game = 'hills' then
    if coalesce(p_mode, '') !~ '^([sr][1-8]|a1)$'
       or exists (select 1 from unnest(array['d', 's', 't', 'n']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'n')::int <> substr(p_mode, 2, 1)::int or (st ->> 'n')::int > p_bots + 1
       or (st ->> 't')::int > 605 or (st ->> 'd')::int > (st ->> 't')::int * 60 + 5 or (st ->> 'd')::int > 30000
       or (st ->> 's')::int * 3 > (st ->> 'd')::int * 2 + 60
       or p_score < (st ->> 'd')::int + (st ->> 's')::int * 10 or p_score > (st ->> 'd')::int + (st ->> 's')::int * 25
       or (p_mode = 'a1' and p_bots <> 1) then raise exception 'bad result'; end if;
    if p_mode = 'a1' then   -- 혼자 달리기: 내 최고 점수를 넘으면 1(갱신), 아니면 2
      p_rank := case when p_score > coalesce((select max(y.score) from public.g3_practice y where y.user_id = u and y.game = 'hills'), 0) then 1 else 2 end;
    end if;
  end if;
$b$;
  if (length(src) - length(replace(src, oldb, ''))) / length(oldb) <> 1 then raise exception 'g3_practice_add 의 hills 덩어리가 g3-23 과 다름(바뀌었거나 이미 적용됨)'; end if;
  execute replace(src, oldb, newb);
end $$;

create function public.g3hl_my_best()
returns table(best integer, dist integer)
language sql stable security definer set search_path = '' as $$
  select coalesce(max(y.score), 0)::int, coalesce(max((y.stat ->> 'd')::int), 0)::int
  from public.g3_practice y where y.user_id = auth.uid() and y.game = 'hills'
$$;
revoke all on function public.g3hl_my_best() from public;
grant execute on function public.g3hl_my_best() to authenticated;

commit;

-- 확인: select prosrc ~ 'a1' from pg_proc where proname = 'g3_practice_add';  select * from public.g3hl_my_best();
-- 되돌리기: g3_practice_add 안의 위 newb 덩어리를 oldb 로 다시 바꿔 끼우고, drop function public.g3hl_my_best();
