-- 실행됨 2026-12-26 22:20 KST (사용자 승인: 제작 대화의 카드, 정의 md5 786d4bd0ce7e83e660665dd023def609). 눈고개 수비대: 기록 받는 조건을 지금 규칙에 맞춤
-- 까닭: 공격이 5웨이브마다로 바뀌어(미리보기 70) 부순 건물 수와 대장 수의 아래 한도가 옛 규칙에 맞춰져 있음.
--       5~9웨이브에서 끝난 판과 그 뒤 일부 판이 'bad result' 로 거절되어 순위에 안 남음.
-- 바꾸는 것: g3_practice_add 안의 snowdef 조건 두 곳만. 표, 다른 게임, 점수 계산, 지난 기록은 그대로.
--   부순 건물 >= 점수 x 2                →  >= (점수를 5로 나눈 몫) x 5
--   대장을 잡았는데 점수 7 미만이면 거절  →  4 미만이면 거절 (첫 보스가 5웨이브)
-- 되돌리기: 아래 두 replace 의 앞뒤를 바꿔 실행
do $do$
declare src text; f regprocedure := 'public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure;
  a1 text := $q$(st ->> 'bl')::int < p_score * 2 or (st ->> 'bl')::int > (p_score + 1) * 30 or (st ->> 'cl')::int > p_score + 1$q$;
  b1 text := $q$(st ->> 'bl')::int < (p_score / 5) * 5 or (st ->> 'bl')::int > (p_score + 1) * 30 or (st ->> 'cl')::int > p_score + 1$q$;
  a2 text := $q$((st ->> 'bo')::int > 0 and p_score < 7) or (st ->> 'v')::int > 8$q$;
  b2 text := $q$((st ->> 'bo')::int > 0 and p_score < 4) or (st ->> 'v')::int > 8$q$;
begin
  -- 0) 안전장치: 2026-12-26 에 읽은 운영 정의와 다르면 아무것도 바꾸지 않음
  src := pg_get_functiondef(f);
  if md5(src) <> '263dca16242296591e8050b4c51e0fd6' then raise exception 'g3_practice_add 정의가 달라졌음: %', md5(src); end if;
  if (length(src) - length(replace(src, a1, ''))) / length(a1) <> 1 or (length(src) - length(replace(src, a2, ''))) / length(a2) <> 1 then raise exception '고칠 자리를 정확히 한 군데씩 찾지 못함'; end if;
  execute replace(replace(src, a1, b1), a2, b2);
end $do$;
-- 확인
select position($q$(p_score / 5) * 5$q$ in d) > 0 as bl_ok, position($q$> 0 and p_score < 4)$q$ in d) > 0 as bo_ok, md5(d) from (select pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure) d) x;
