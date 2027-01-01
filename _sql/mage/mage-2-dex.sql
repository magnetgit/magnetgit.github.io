-- 적용: 2027-01-01 10:5x KST (Supabase 커넥터, 사용자 카드 승인). 적용 뒤 정의 md5 290b12feb4dce6eba433bdb7984d6d9c
-- 견습 냥법사: 도감에 41번부터의 조합이 저장되지 않던 버그 고침.
-- mage_run_end 가 조합 번호를 0~40 만 받아서, 2026-12-21 에 더한 상위 조합 22개와 2027-01-01 태초 지름길 2개가 판이 끝나면 버려졌음.
-- 바꾸는 것은 번호 상한 40 → 64 하나뿐(조합은 모두 65개, 0~64). 다른 계산과 이미 저장된 값은 그대로.
-- 되돌리기: 아래에서 두 글을 서로 바꾸고 md5 를 새 정의의 값으로 고쳐 실행.
do $do$
declare f regprocedure:='public.mage_run_end(int,int,boolean,int[],int[],int)'::regprocedure; d text;
begin
  d:=pg_get_functiondef(f);
  -- 0) 안전장치: 운영 정의가 확인한 것과 다르면 전체 취소
  if md5(d)<>'f04c9a3ace5a1a78fb3c8e13b976cba0' then raise exception '운영 정의가 달라요: %', md5(d); end if;
  if (length(d)-length(replace(d,'x between 0 and 40','')))<>length('x between 0 and 40') then raise exception '바꿀 곳이 한 군데가 아니에요'; end if;
  execute replace(d,'x between 0 and 40','x between 0 and 64');
end $do$;
-- 확인: 둘 다 true
-- select pg_get_functiondef(p) like '%x between 0 and 64%', pg_get_functiondef(p) not like '%0 and 40%' from (select 'public.mage_run_end(int,int,boolean,int[],int[],int)'::regprocedure p) t;
