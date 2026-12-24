-- g3-36: 다트 크리켓 판을 순위·전적·봇전 기록에 남기기 · 2026-12-24 만듦 · 실행됨 2026-12-24 20:55 KST (사용자 "응 진행". 먼저 되돌림 시험으로 계산 확인)
-- ─────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · _g3d_hit(x, y): 맞은 칸 숫자(n, 가운데는 25)와 배수(m). 과녁 치수는 _g3d_score 와 같음.
-- 바꾸는 것(지금 운영 정의를 읽어 그 자리에 끼움, 다른 줄은 그대로)
--   · g3d_open: 게임 종류에 'cr'(크리켓, 최대 15번의 차례)
--   · g3d_throw: 크리켓이면 20·19·18·17·16·15·불(25)에 채운 칸을 세고(칸마다 최대 3, 3배 = 3, 2배·불 50 = 2), 21칸이 되면 끝냄
--   · g3d_close: 크리켓 순위 = 다 채운 사람(다트 적게 쓴 순) → 채운 칸 많은 순. score 에는 채운 칸 수(0~21)를 남김
--   · g3_practice_add: 다트 봇전 종류에 'cr'(score 는 채운 칸 수, 21 이하)
-- 규칙은 darts/engine.js 의 크리켓과 같다. 카운트업·301·501 의 계산은 바뀌지 않는다.
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의(2026-12-24 에 읽음)와 같은지 ---------------
do $$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.g3d_open'::regproc) is distinct from 'bd4d8aa4c3d54342465a17c2e1aa1f44'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3d_throw'::regproc) is distinct from '98a03729fd14f587bab3cc0279741610'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3d_close'::regproc) is distinct from 'a1747092c400bfb9dc253c53f0029d9f'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3_practice_add'::regproc) is distinct from '9834f68a99dbb679f928f7ff26a6e45b' then
    raise exception '운영 정의가 바뀜(g3d_open, g3d_throw, g3d_close, g3_practice_add). 다시 읽어 크리켓만 더할 것';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = '_g3d_hit') then raise exception '_g3d_hit 가 이미 있음'; end if;
end $$;

-- 1) 맞은 칸과 배수 ---------------------------------------------------------------------
create function public._g3d_hit(x double precision, y double precision, out n integer, out m integer)
 returns record language plpgsql immutable set search_path to ''
as $function$
declare seg int[] := array[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]; r float8; a float8;
begin
  n := 0; m := 0;
  if x is null or y is null then return; end if;
  r := sqrt(x * x + y * y);
  if r <= 6.35 then n := 25; m := 2; return; end if;
  if r <= 15.9 then n := 25; m := 1; return; end if;
  if r > 170 then return; end if;
  a := atan2(x, y) * 180 / pi(); if a < 0 then a := a + 360; end if;
  a := a + 9; if a >= 360 then a := a - 360; end if;
  n := seg[1 + floor(a / 18)::int];
  m := case when r >= 99 and r <= 107 then 3 when r >= 162 then 2 else 1 end;
end $function$;
revoke all on function public._g3d_hit(double precision, double precision) from public, anon, authenticated;

-- 2) 네 함수에 크리켓을 끼움(바꿀 자리가 정확히 한 곳씩 있어야 함) -----------------------------
do $do$
declare r record; d text; d2 text;
begin
  for r in select * from (values
    ('g3d_open',  $q$p_mode not in ('cu', '301', '501')$q$, $q$p_mode not in ('cu', '301', '501', 'cr')$q$),
    ('g3d_open',  $q$when '501' then 15 else 8 end$q$, $q$when '501' then 15 when 'cr' then 15 else 8 end$q$),
    ('g3d_throw', $q$declare b public.g3_seats; s jsonb; x float8;$q$, $q$declare b public.g3_seats; s jsonb; cr boolean; mk jsonb; mks int := 0; hn int; hm int; x float8;$q$),
    ('g3d_throw', $q$fin := (s ->> 'fin')::int;$q$, $q$fin := (s ->> 'fin')::int;
  cr := (b.opts ->> 'mode') = 'cr'; mk := coalesce(s -> 'mk', '{}'::jsonb);$q$),
    ('g3d_throw', $q$  if dn >= 3 then endr := true; end if;$q$, $q$  if cr then   -- 크리켓: 15~20 과 불(25)을 세 번씩. 다 채우면(21칸) 끝냄
    select q.n, q.m into hn, hm from public._g3d_hit(x, y) q;
    if hn in (15, 16, 17, 18, 19, 20, 25) then
      mk := jsonb_set(mk, array[hn::text], to_jsonb(least(3, coalesce((mk ->> hn::text)::int, 0) + hm)));
    end if;
    select coalesce(sum(e.v::int), 0) into mks from jsonb_each_text(mk) e(k, v);
    if mks >= 21 then isfin := true; fin := used; endr := true; end if;
  end if;
  if dn >= 3 then endr := true; end if;$q$),
    ('g3d_throw', $q$'b3', b3, 'fin', fin);$q$, $q$'b3', b3, 'fin', fin);
  if cr then s := s || jsonb_build_object('mk', mk, 'mks', mks); end if;$q$),
    ('g3d_close', $q$case when k.start = 0 then k.tot else k.start - k.tot end sc$q$, $q$case when k.cr then k.mks when k.start = 0 then k.tot else k.start - k.tot end sc$q$),
    ('g3d_close', $q$lateral (select q.start, q.tot,$q$, $q$lateral (select q.start, q.tot, (b.opts ->> 'mode') = 'cr' cr, coalesce((b.st ->> 'mks')::int, 0) mks,$q$),
    ('g3d_close', $q$case when q.start = 0 then -q.tot$q$, $q$case when (b.opts ->> 'mode') = 'cr' then (case when (b.st ->> 'fin') is not null then -100000 + (b.st ->> 'fin')::int else -coalesce((b.st ->> 'mks')::int, 0) end)
                              when q.start = 0 then -q.tot$q$),
    ('g3_practice_add', $q$p_mode not in ('cu', '301', '501', '301d', '501d') or p_score > 1440$q$, $q$p_mode not in ('cu', '301', '501', '301d', '501d', 'cr') or p_score > 1440 or (p_mode = 'cr' and p_score > 21)$q$)
  ) t(fn, old, new) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.old, ''))) <> length(r.old) then raise exception '바꿀 자리가 한 곳이 아님: % / %', r.fn, r.old; end if;
    d2 := replace(d, r.old, r.new);
    execute d2;
  end loop;
end $do$;

commit;

-- 실행 뒤 md5(prosrc): g3d_open 9007b09282864f040fe24af879ccb55b · g3d_throw 7a72490e880f05523a16957c1fadc0be · g3d_close 6783b391d0426dfe3e4821f731e387c3 · g3_practice_add d94ffac2af9e392462b2fb5bfd0dc243 · _g3d_hit 5e3f1ef6ee5270651fafe3860859c677
-- 확인(읽기만):
--   select proname, md5(prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('g3d_open','g3d_throw','g3d_close','g3_practice_add','_g3d_hit');
--   select * from public._g3d_hit(0, 103);   -- 20, 3
-- 되돌리기: 네 함수를 이 파일을 실행하기 전 정의로 다시 만들고(위 replace 를 거꾸로), drop function public._g3d_hit(double precision, double precision);
--   크리켓 기록만 지우려면: delete from public.g3_results where game = 'darts' and mode = 'cr'; delete from public.g3_practice where game = 'darts' and mode = 'cr';
