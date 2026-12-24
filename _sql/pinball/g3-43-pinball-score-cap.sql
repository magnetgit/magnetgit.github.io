-- 운영 적용: 2026-12-25 02:54 (한국 시각)
-- g3-43: g3_practice_add 의 공통 점수 한도(100000)가 핀볼 점수를 막던 것을 고침.
-- g3-42 를 실행한 뒤 시험 계정으로 저장 경로를 밟아 보니(끝에 되돌림) 100,000점이 넘는 핀볼 판이 'bad result' 로 거절됨.
-- 핀볼은 한 판에 수십만~수백만 점이 나오므로, 핀볼만 자기 한도(5천만)를 쓰게 함. 실제 범위는 바로 아래 핀볼 블록의 범위식이 다시 좁힘.
-- 다른 게임의 한도(100000)는 그대로. 실행하는 순간의 운영 정의에서 이 한 군데만 바꾸고, 자리가 정확히 한 군데가 아니면 전체 취소.
begin;
do $do$
declare src text; a text := 'p_score > 100000 or'; n int;
begin
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src !~ '''pinball''' then raise exception 'g3_practice_add 에 pinball 이 없음(g3-42 먼저)'; end if;
  n := (length(src) - length(replace(src, a, ''))) / length(a);
  if n <> 1 then raise exception '공통 점수 한도 자리가 % 군데', n; end if;
  execute replace(src, a, $q$p_score > (case when p_game = 'pinball' then 50000000 else 100000 end) or$q$);
end $do$;
commit;
