-- 오류 정보·의견 보내기를 모든 게임에서 받게 하기 (2026-12-15)
-- 문제: err_put·opinion_put2 가 게임 이름을 옛 목록(yacht|onecard|…|ludo|lounge|zztest)으로만 받아서
--       윷놀이·3구4구·에어하키·탁구·프리셀·스파이더·오목(그리고 앞으로 나올 게임)의
--       튕김·오류 기록은 조용히 버려지고, "의견·버그 보내기"는 "보내지 못했어요"로 실패했음.
-- 고침: 게임 이름을 목록 대신 모양(영어 소문자로 시작, 소문자·숫자 2~16자)으로 받음. 나머지 검사·횟수 제한은 그대로.
-- 안전장치: 운영 정의가 이 파일을 만들 때 본 것(md5)과 다르면 아무것도 바꾸지 않고 전체 취소.
begin;

do $$
declare h1 text; h2 text;
begin
  select md5(prosrc) into h1 from pg_proc where oid = 'public.err_put(text,text,text,text,text,text,integer,integer,text,text)'::regprocedure;
  select md5(prosrc) into h2 from pg_proc where oid = 'public.opinion_put2(text,text,text,text,integer,integer,text,text[])'::regprocedure;
  if h1 is distinct from 'c8ec668adbdaec68316062e5d03a893d' then raise exception 'err_put 운영 정의가 예상과 다름(%), 취소', h1; end if;
  if h2 is distinct from '9f1ee8c04737d420f890a31d6af5385b' then raise exception 'opinion_put2 운영 정의가 예상과 다름(%), 취소', h2; end if;
end $$;

CREATE OR REPLACE FUNCTION public.err_put(p_game text, p_screen text, p_ver text, p_msg text, p_src text, p_stack text, p_vw integer, p_vh integer, p_br text, p_dev text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin if p_game is null or p_game !~ '^[a-z][a-z0-9]{1,15}$' then return; end if; if p_screen is null or p_screen !~ '^[a-z]{2,10}$' then return; end if; if p_ver is null or p_ver !~ '^[0-9a-z-]{4,30}$' then return; end if; if p_dev is null or p_dev !~ '^[a-z0-9]{8,16}$' then return; end if; if p_msg is null or length(btrim(p_msg)) = 0 then return; end if; if (select count(*) from public.client_errors where dev = p_dev and at > now() - interval '1 hour') >= 20 then return; end if; if (select count(*) from public.client_errors where at > now() - interval '1 minute') >= 60 then return; end if; insert into public.client_errors (game, screen, ver, msg, src, stack, vw, vh, br, dev) values (p_game, p_screen, p_ver, left(p_msg, 300), left(p_src, 200), left(p_stack, 600), case when p_vw between 1 and 20000 then p_vw end, case when p_vh between 1 and 20000 then p_vh end, left(p_br, 60), p_dev); delete from public.client_errors where at < now() - interval '60 days';
end $function$;

CREATE OR REPLACE FUNCTION public.opinion_put2(p_body text, p_game text, p_screen text, p_ver text, p_vw integer, p_vh integer, p_br text, p_images text[])
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b text := btrim(coalesce(p_body, '')); imgs text[];
begin
  if length(b) < 2 then return 'short'; end if;
  if p_game is null or p_game !~ '^[a-z][a-z0-9]{1,15}$' then return 'bad'; end if;
  if p_screen is null or p_screen !~ '^[a-z]{2,10}$' or p_ver is null or p_ver !~ '^[0-9a-z-]{4,30}$' then return 'bad'; end if;
  if p_images is not null then
    if coalesce(array_length(p_images, 1), 0) > 4 then return 'bad'; end if;
    if exists (select 1 from unnest(p_images) x where x is null or x !~ '^u/[a-z0-9-]{8,40}\.jpg$') then return 'bad'; end if;
    imgs := p_images;
  end if;
  if (select count(*) from public.opinions where at > now() - interval '1 minute') >= 10 then return 'busy'; end if;
  if (select count(*) from public.opinions where at > now() - interval '1 day') >= 300 then return 'busy'; end if;
  insert into public.opinions (body, game, screen, ver, vw, vh, br, images)
  values (left(b, 500), p_game, p_screen, p_ver, case when p_vw between 1 and 20000 then p_vw end, case when p_vh between 1 and 20000 then p_vh end, left(p_br, 60), imgs);
  return 'ok';
end $function$;

-- 권한은 CREATE OR REPLACE 로 그대로 남지만, 혹시 몰라 다시 줌
grant execute on function public.err_put(text,text,text,text,text,text,integer,integer,text,text) to anon, authenticated;
grant execute on function public.opinion_put2(text,text,text,text,integer,integer,text,text[]) to anon, authenticated;

commit;
