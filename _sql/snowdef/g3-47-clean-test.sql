-- 초안. 실행하지 않음. 사용자 승인 뒤에만 실행
-- 눈고개 수비대 공개 전에 시험 계정(zz…)이 남긴 기록만 지움. 시험 계정 자체와 다른 게임 기록은 그대로 둠.
-- 안전장치: 2026-12-27 에 확인한 수(기록 1, 업적 5, 물건 2, 장착 1)와 다르면 전체 취소.
begin;
do $do$
declare t uuid[]; a int; b int; c int; d int;
begin
  select array_agg(id) into t from public.profiles where username like 'zz%';
  delete from public.g3_practice where game = 'snowdef' and user_id = any(t); get diagnostics a = row_count;
  delete from public.user_achievements where ach_id like 'sd\_%' and user_id = any(t); get diagnostics b = row_count;
  delete from public.owned where item_id ~ '^sd[lpt]_' and user_id = any(t); get diagnostics c = row_count;
  delete from public.g3_equip where item_id ~ '^sd[lpt]_' and user_id = any(t); get diagnostics d = row_count;
  if a <> 1 or b <> 5 or c <> 2 or d <> 1 then raise exception '예상과 다름: 기록 %, 업적 %, 물건 %, 장착 %', a, b, c, d; end if;
end $do$;
commit;
-- 확인(모두 0): select count(*) from public.g3_practice where game = 'snowdef';
