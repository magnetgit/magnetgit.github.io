-- g3-40: 바람 양궁(archery) 서버 기록·순위 · 2026-12-25 (Claude) · 실행됨 2026-12-25 02:45 KST (Claude, 사용자 승인: 이 스레드 "승인할게")
-- ────────────────────────────────────────────────────────────────────────
-- 바탕: 한 판이 끝나면 로그인한 사람마다 g3_practice 에 한 줄(봇전 칸과 같은 자리). 눈썰매 배달(g3-23)과 같은 방식.
--   p_game 'archery', p_mode '<s|r><화살 수 6·12·18>w<바람 1~3>'(s = 혼자 하기 방, r = 함께 하는 방),
--   p_bots = 같이 쏜 다른 사람·봇 수(1~7), p_rank = 그중 내 등수, p_level = 같이 쏜 봇 중 가장 낮은 수준(봇 없으면 normal),
--   p_score = 점수(화살마다 0~10), p_stat {a 화살 수, w 바람, t 10점 수(X 포함), x X 수, m 0점 수, n 사람 수}
--   봇 없이 혼자 연습한 판은 보내지 않음(이 기기 최고 기록만).
--   경험치·포인트·마이페이지 전적은 이미 있는 봇전 계산(_xp·_points·game_record)을 그대로 탐(하루 상한도 같음).
-- 더하는 것: g3ar_best_board(화살 수별 높은 점수 순위, 손님도 볼 수 있게 anon 실행 권한)
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_practice 의 game 체크에 'archery'
--   · g3_practice_add 의 게임 목록에 'archery' + 양궁 결과 범위 확인 한 덩어리
--   · stat_bump2 의 게임 정규식에 archery, wrap_g3 의 게임 배열에 'archery'
-- ★ 안전장치: 정의 전체를 다시 쓰지 않고 "실행하는 그 순간의 운영 정의"를 읽어 자리에만 값을 끼움.
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 archery 가 있거나, g3ar_ 함수가 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
--   값 끼워 넣는 방식이라 같은 때 만든 다른 새 게임(핀볼 등)의 SQL 보다 먼저든 나중이든 돌려도 됨. 다만 동시에 돌리지 말고 하나씩.
-- 되돌리기·확인: 맨 아래 주석.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare
  src text; nsrc text; n int; anchor text; blk text; def text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3ar_') then
    raise exception 'g3ar_ 함수가 이미 있음(이미 적용됐는지 확인)';
  end if;

  -- (가) g3_practice 의 game 체크
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conname = 'g3_practice_game_check' and c.connamespace = 'public'::regnamespace;
  if def is null then raise exception 'g3_practice_game_check 없음'; end if;
  if def ~ '''archery''' then raise exception '체크 조건에 이미 archery 가 있음: %', def; end if;
  if def !~ '''hills''' then raise exception '체크 조건에 hills 가 없음(바탕과 다름): %', def; end if;
  if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then raise exception '체크 조건 모양이 예상과 다름: %', def; end if;
  alter table public.g3_practice drop constraint g3_practice_game_check;
  execute 'alter table public.g3_practice add constraint g3_practice_game_check ' || replace(def, $q$'::text])$q$, $q$'::text, 'archery'::text])$q$);

  -- (나) g3_practice_add: 게임 목록에 'archery' + 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''archery''' then raise exception 'g3_practice_add 에 이미 archery 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'archery')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;$q$;
  if (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)를 찾지 못함'; end if;
  -- archery/game.js 의 srvSave() 와 같음. 화살 하나는 0~10점. 10점이 t 개, 0점이 m 개면 나머지는 1~9점.
  blk := $b$  if p_game = 'archery' then
    if coalesce(p_mode, '') !~ '^[sr](6|12|18)w[1-3]$'
       or exists (select 1 from unnest(array['a', 'w', 't', 'x', 'm', 'n']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,3}$') then raise exception 'bad result'; end if;
    if (st ->> 'a')::int <> substring(p_mode from '^[sr]([0-9]+)w')::int or (st ->> 'w')::int <> right(p_mode, 1)::int
       or (st ->> 'n')::int < 1 or (st ->> 'n')::int > p_bots + 1
       or (st ->> 'x')::int > (st ->> 't')::int or (st ->> 't')::int + (st ->> 'm')::int > (st ->> 'a')::int
       or p_score < (st ->> 't')::int * 10 + ((st ->> 'a')::int - (st ->> 't')::int - (st ->> 'm')::int)
       or p_score > (st ->> 't')::int * 10 + ((st ->> 'a')::int - (st ->> 't')::int - (st ->> 'm')::int) * 9 then raise exception 'bad result'; end if;
  end if;
$b$;
  nsrc := replace(nsrc, anchor, blk || anchor);
  execute nsrc;

  -- (다) stat_bump2: 정규식에 archery
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|archery\|' then raise exception 'stat_bump2 에 이미 archery 가 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|archery|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'archery'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''archery''' then raise exception 'wrap_g3 에 이미 archery 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'archery']) as game$q$);
end $$;

-- 1) 높은 점수 순위(화살 수별). best = 한 판 최고 점수, tens = 한 판 10점 수 최고, games = 판 수 ---------------------
create or replace function public.g3ar_best_board(p_period text, p_tot integer)
returns table(user_id uuid, name text, best integer, tens integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, max(coalesce((y.stat ->> 't')::int, 0))::int t, count(*)::int g
             from public.g3_practice y where y.game = 'archery' and coalesce((y.stat ->> 'a')::int, 0) = p_tot
               and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.t, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;
revoke all on function public.g3ar_best_board(text, integer) from public;
grant execute on function public.g3ar_best_board(text, integer) to anon, authenticated;

commit;

-- 확인 -----------------------------------------------------------------------
-- select pg_get_constraintdef(oid) ~ 'archery' from pg_constraint where conname = 'g3_practice_game_check';       -- true
-- select proname, prosrc ~ 'archery' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');  -- 모두 true
-- select has_function_privilege('anon', 'public.g3ar_best_board(text, integer)', 'execute');                      -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.g3_practice where game = 'archery';
-- drop function public.g3ar_best_board(text, integer);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 는 archery 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
