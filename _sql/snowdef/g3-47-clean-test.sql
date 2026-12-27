-- 실행됨 2026-12-27 22:05 KST (사용자 승인. 지운 기록 1줄, 남은 기록 0)
-- 눈고개 수비대 공개 전에 시험 계정(zz…)이 순위에 남긴 기록 1줄만 지움. 시험 계정 자체와 그 업적·물건, 다른 게임 기록, 다른 사람 기록은 그대로 둠.
-- 안전장치: 지운 수가 1이 아니면 전체 취소.
begin;
do $do$
declare a int;
begin
  delete from public.g3_practice where game = 'snowdef' and user_id in (select id from public.profiles where username like 'zz%');
  get diagnostics a = row_count;
  if a <> 1 then raise exception '예상과 다름: 기록 %', a; end if;
end $do$;
commit;
-- 확인(0): select count(*) from public.g3_practice where game = 'snowdef';
