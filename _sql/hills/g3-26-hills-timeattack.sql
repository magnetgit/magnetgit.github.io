-- g3-26: 눈썰매 배달(hills) 타임어택 모드 기록 · 2026-12-21 (Claude) · 실행됨 2026-12-21 17:10 KST (Claude, 사용자 승인: 이 스레드 결정 카드 "적용하기")
-- ────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-21): 타임어택 모드(별사탕으로만 시간이 늘어남, 장애물 없음). 기록·순위를 원래 모드와 따로.
-- 바꾸는 것
--   · g3_practice_add 안의 hills 확인 덩어리(g3-24 가 넣은 것)만 바꿔 끼움: 모드 앞에 't' 가 붙으면 타임어택
--     ('ts3','tr2','ta1' 꼴). 혼자 달리기(a1/ta1) 등수는 같은 모드끼리의 내 최고 점수와 견줌.
--   · g3hl_best_board(p_period)·g3hl_my_best() 는 원래 모드만 보게 고침, 타임어택은 g3hl_best_board(p_period, p_ta)·g3hl_my_best(p_ta) 새로 만듦(지우는 함수 없음)
--   업적(g3hl_claim)은 그대로: 타임어택 판도 판 수·거리·별사탕 업적에 들어감, '내 최고 기록 갈아치우기'는 원래 모드만.
-- ★ 안전장치: g3-24 덩어리가 글자 그대로 한 번 있어야 바꿈. 아니면 전체 취소.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare src text; oldb text; newb text;
begin
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  oldb := $b$  if p_game = 'hills' then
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
  newb := $b$  if p_game = 'hills' then
    if coalesce(p_mode, '') !~ '^t?([sr][1-8]|a1)$'
       or exists (select 1 from unnest(array['d', 's', 't', 'n']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'n')::int <> substr(ltrim(p_mode, 't'), 2, 1)::int or (st ->> 'n')::int > p_bots + 1
       or (st ->> 't')::int > 605 or (st ->> 'd')::int > (st ->> 't')::int * 60 + 5 or (st ->> 'd')::int > 30000
       or (st ->> 's')::int * 3 > (st ->> 'd')::int * 2 + 60
       or p_score < (st ->> 'd')::int + (st ->> 's')::int * 10 or p_score > (st ->> 'd')::int + (st ->> 's')::int * 25
       or (ltrim(p_mode, 't') = 'a1' and p_bots <> 1) then raise exception 'bad result'; end if;
    if ltrim(p_mode, 't') = 'a1' then   -- 혼자 달리기: 같은 모드(원래/타임어택)의 내 최고 점수를 넘으면 1(갱신), 아니면 2
      p_rank := case when p_score > coalesce((select max(y.score) from public.g3_practice y where y.user_id = u and y.game = 'hills'
                                              and (left(y.mode, 1) = 't') = (left(p_mode, 1) = 't')), 0) then 1 else 2 end;
    end if;
  end if;
$b$;
  if (length(src) - length(replace(src, oldb, ''))) / length(oldb) <> 1 then raise exception 'g3_practice_add 의 hills 덩어리가 g3-24 와 다름(바뀌었거나 이미 적용됨)'; end if;
  execute replace(src, oldb, newb);
end $$;

-- 순위·내 최고: 지금 함수(인자 그대로)는 원래 모드만 보게 고치고, 타임어택용은 인자 하나 더 붙은 함수로 새로 만듦(지우는 것 없음)
create function public.g3hl_best_board(p_period text, p_ta boolean)
returns table(user_id uuid, name text, best integer, dist integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, max(coalesce((y.stat ->> 'd')::int, 0))::int d, count(*)::int g
             from public.g3_practice y where y.game = 'hills' and (left(y.mode, 1) = 't') = coalesce(p_ta, false)
               and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.d, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;
revoke all on function public.g3hl_best_board(text, boolean) from public;
grant execute on function public.g3hl_best_board(text, boolean) to anon, authenticated;
create or replace function public.g3hl_best_board(p_period text)
returns table(user_id uuid, name text, best integer, dist integer, games integer)
language sql stable security definer set search_path = '' as $$
  select * from public.g3hl_best_board(p_period, false)
$$;

create function public.g3hl_my_best(p_ta boolean)
returns table(best integer, dist integer)
language sql stable security definer set search_path = '' as $$
  select coalesce(max(y.score), 0)::int, coalesce(max((y.stat ->> 'd')::int), 0)::int
  from public.g3_practice y where y.user_id = auth.uid() and y.game = 'hills' and (left(y.mode, 1) = 't') = coalesce(p_ta, false)
$$;
create or replace function public.g3hl_my_best()
returns table(best integer, dist integer)
language sql stable security definer set search_path = '' as $$
  select * from public.g3hl_my_best(false)
$$;
revoke all on function public.g3hl_my_best(boolean) from public;
grant execute on function public.g3hl_my_best(boolean) to authenticated;

commit;

-- 확인: select prosrc ~ 't\?\(' from pg_proc where proname = 'g3_practice_add';
--       select pg_get_function_identity_arguments(oid) from pg_proc where proname in ('g3hl_best_board', 'g3hl_my_best');
-- 되돌리기: g3_practice_add 의 newb 를 oldb 로 다시 끼우고, 두 함수를 g3-23·g3-24 의 모양으로 다시 만듦.
