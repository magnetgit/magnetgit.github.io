-- g3-23: 눈썰매 배달(hills) 서버 기록·순위 · 2026-12-21 (Claude) · 실행됨 2026-12-21 10:49 KST (Claude, 사용자 승인: 이 스레드 "서버 순위 기록 sql 진행")
-- ────────────────────────────────────────────────────────────────────────
-- 바탕: 한 판이 끝나면 로그인한 사람마다 g3_practice 에 한 줄(봇전 칸과 같은 자리). 견습 마법사(g3-22)와 같은 방식.
--   p_game 'hills', p_mode 's<사람 수>'(혼자 하기 방) 또는 'r<사람 수>'(경주방), p_bots = 같이 달린 다른 썰매 수(1~7, 혼자면 1),
--   p_rank = 같이 달린 썰매 중 내 등수(혼자 달리면 2km 넘게 배달하면 1, 아니면 2),
--   p_level = 같이 달린 봇 중 가장 낮은 수준(easy·normal·hard, 봇 없으면 normal), p_score = 게임 점수(거리 + 별사탕×10~25),
--   p_stat {d 간 거리 m, s 별사탕, t 달린 초, n 사람 수}
--   경험치·포인트·마이페이지 전적은 이미 있는 봇전 계산(_xp·_points·game_record)을 그대로 탐(하루 상한 300 경험치도 같음).
-- 더하는 것: g3hl_best_board(높은 점수 순위, 손님도 볼 수 있게 anon 실행 권한)
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_practice 의 game 체크에 'hills'
--   · g3_practice_add 의 게임 목록에 'hills' + 눈썰매 결과 범위 확인 한 덩어리
--   · stat_bump2 의 게임 정규식에 hills, wrap_g3 의 게임 배열에 'hills'
-- ★ 안전장치: 정의 전체를 다시 쓰지 않고 "실행하는 그 순간의 운영 정의"를 읽어 자리에만 값을 끼움.
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 hills 가 있거나, g3hl_ 함수가 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
--   값 끼워 넣는 방식이라 견습 마법사(g3-22)보다 먼저든 나중이든 돌려도 됨. 다만 동시에 돌리지 말고 하나씩.
-- 되돌리기·확인: 맨 아래 주석.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare
  src text; nsrc text; n int; anchor text; blk text; r record; def text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3hl_') then
    raise exception 'g3hl_ 함수가 이미 있음(이미 적용됐는지 확인)';
  end if;

  -- (가) g3_practice 의 game 체크
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conname = 'g3_practice_game_check' and c.connamespace = 'public'::regnamespace;
  if def is null then raise exception 'g3_practice_game_check 없음'; end if;
  if def ~ '''hills''' then raise exception '체크 조건에 이미 hills 가 있음: %', def; end if;
  if def !~ '''quiz''' then raise exception '체크 조건에 quiz 가 없음(바탕과 다름): %', def; end if;
  if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then raise exception '체크 조건 모양이 예상과 다름: %', def; end if;
  alter table public.g3_practice drop constraint g3_practice_game_check;
  execute 'alter table public.g3_practice add constraint g3_practice_game_check ' || replace(def, $q$'::text])$q$, $q$'::text, 'hills'::text])$q$);

  -- (나) g3_practice_add: 게임 목록에 'hills' + 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''hills''' then raise exception 'g3_practice_add 에 이미 hills 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'hills')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;$q$;
  if (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)를 찾지 못함'; end if;
  -- hills/game.js 의 srvSave() 와 같음. 점수 = 거리 + 별사탕×10×(1+0.5×욕심 단계, 최대 3) → 거리+별×10 ~ 거리+별×25
  blk := $b$  if p_game = 'hills' then
    if coalesce(p_mode, '') !~ '^[sr][1-8]$'
       or exists (select 1 from unnest(array['d', 's', 't', 'n']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'n')::int <> substr(p_mode, 2, 1)::int or (st ->> 'n')::int > p_bots + 1
       or (st ->> 't')::int > 605 or (st ->> 'd')::int > (st ->> 't')::int * 60 + 5 or (st ->> 'd')::int > 30000
       or (st ->> 's')::int * 3 > (st ->> 'd')::int * 2 + 60
       or p_score < (st ->> 'd')::int + (st ->> 's')::int * 10 or p_score > (st ->> 'd')::int + (st ->> 's')::int * 25
       or (p_bots = 1 and (st ->> 'n')::int = 1 and p_rank <> (case when (st ->> 'd')::int >= 2000 then 1 else 2 end)) then raise exception 'bad result'; end if;
  end if;
$b$;
  nsrc := replace(nsrc, anchor, blk || anchor);
  execute nsrc;

  -- (다) stat_bump2: 정규식에 hills
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|hills\|' then raise exception 'stat_bump2 에 이미 hills 가 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|hills|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'hills'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''hills''' then raise exception 'wrap_g3 에 이미 hills 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'hills']) as game$q$);
end $$;

-- 1) 높은 점수 순위. best = 한 판 최고 점수, dist = 가장 멀리 간 거리, games = 판 수 --------------------------------
create or replace function public.g3hl_best_board(p_period text)
returns table(user_id uuid, name text, best integer, dist integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, max(coalesce((y.stat ->> 'd')::int, 0))::int d, count(*)::int g
             from public.g3_practice y where y.game = 'hills' and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.d, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;
revoke all on function public.g3hl_best_board(text) from public;
grant execute on function public.g3hl_best_board(text) to anon, authenticated;

commit;

-- 확인 -----------------------------------------------------------------------
-- select pg_get_constraintdef(oid) ~ 'hills' from pg_constraint where conname = 'g3_practice_game_check';      -- true
-- select proname, prosrc ~ 'hills' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');  -- 모두 true
-- select has_function_privilege('anon', 'public.g3hl_best_board(text)', 'execute');                             -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.g3_practice where game = 'hills';
-- drop function public.g3hl_best_board(text);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 는 hills 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
