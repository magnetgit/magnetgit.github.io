-- g3-10b: 로그인 안 한 손님도 기록 판(빠른 기록·승률)을 볼 수 있게 · 2026-12-15 · 적용 완료(2026-12-14 23:07 UTC, 손님 실행 권한 확인)
-- 왜: 노트북 시험에서 로그인 안 한 손님이 프리셀 "빠른 기록" 탭을 열면 오류(권한 없음, 401)가 남.
--     g3f_best_board 가 로그인한 사람(authenticated)에게만 열려 있어서. 3구·4구 "승률" 탭(g3c_rate_board)도 같은 상태.
--     다른 게임의 기록 판(g3_rank_board, g3_best_board, g3b_best_board, g3g_best_board, g3p_rate_board, rank_board)은
--     이미 손님(anon)에게도 열려 있음.
-- 무엇을: 두 함수에 손님 실행 권한만 더함. 함수 내용·표·다른 권한은 그대로.
--     두 함수 모두 읽기 전용(stable) 순위 목록이고, 돌려주는 것(별명, 기록 숫자, user_id)은 이미 손님에게 열린 다른 순위 판과 같음.
-- 순서: 아래를 통째로 한 번 실행. 함수가 없거나 모양이 다르면 아무것도 바꾸지 않고 멈춤.
begin;

do $$
begin
  if to_regprocedure('public.g3f_best_board(text)') is null then raise exception 'g3f_best_board(text) 가 없습니다. 멈춥니다.'; end if;
  if to_regprocedure('public.g3c_rate_board(text)') is null then raise exception 'g3c_rate_board(text) 가 없습니다. 멈춥니다.'; end if;
  if exists (select 1 from pg_proc where oid in ('public.g3f_best_board(text)'::regprocedure, 'public.g3c_rate_board(text)'::regprocedure)
             and (provolatile <> 's' or not prosecdef)) then
    raise exception '두 함수 중 읽기 전용(stable)·security definer 가 아닌 것이 있습니다. 멈춥니다.';
  end if;
end $$;

grant execute on function public.g3f_best_board(text) to anon;
grant execute on function public.g3c_rate_board(text) to anon;

commit;

-- 확인(둘 다 true 여야 함):
-- select has_function_privilege('anon', 'public.g3f_best_board(text)', 'execute') fc,
--        has_function_privilege('anon', 'public.g3c_rate_board(text)', 'execute') carom;
-- 되돌리기:
-- revoke execute on function public.g3f_best_board(text) from anon;
-- revoke execute on function public.g3c_rate_board(text) from anon;
