-- 운영 적용: 2026-12-25 03:24 (한국 시각)
-- g3-44: 핀볼 업적 정렬 번호를 2700번대 → 2800번대로. 양궁(g3-41)이 2700번대를 써서 업적 목록에서 두 게임이 섞여 보이던 것.
-- sort 만 바꿈. 업적 id·점수·조건, 이미 받은 업적(user_achievements)과 포인트는 그대로.
begin;
do $do$
declare n int;
begin
  if exists (select 1 from public.achievements where sort between 2800 and 2899) then raise exception '2800번대를 이미 쓰는 업적이 있음'; end if;
  select count(*) into n from public.achievements where game = 'pinball' and sort between 2700 and 2720;
  if n <> 13 then raise exception '핀볼 업적이 2700번대에 % 개(13개여야 함)', n; end if;
  update public.achievements set sort = sort + 100 where game = 'pinball';
end $do$;
commit;
