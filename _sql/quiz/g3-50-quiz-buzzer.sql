-- 실행됨 2026-12-29 18:00 KST (사용자 승인)
-- g3-50: 퀴즈쇼 버저 모드 기록(순위·업적·포인트) · 2026-12-29
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것
--   · 버저 모드 판을 기존 퀴즈쇼 기록 표에 남김. 모드 글자 'b10-15' 꼴(b + 문제 수 10·20·30, 다 읽은 뒤 초 10·15·20)
--     score = 맞힌 수(다른 모드와 같음), stat.p = 점수(맞힌 문제마다 20~100점, 20점 단위)
--   · g3q_buzz_board(기간): 버저 모드 한 판 최고 점수 순(사람끼리 판 + 봇전)
--   · 업적 7개(합계 180P)
-- 바꾸는 것(버저 모드 자리만 끼워 넣음, 기존 두 모드의 규칙은 그대로)
--   · g3q_open(모드 b10·b20·b30 받기) / g3q_report(버저 결과 범위 확인) / g3_practice_add(봇전 범위 확인)
--   · g3q_claim(버저 업적 조건. 한 판 20·25·30문제 업적은 기존 두 모드만 셈)
--   · g3q_best_board(많이 맞힌 순에서 버저 모드 판을 뺌)
-- 포인트·경험치는 등수로 주는 공통 함수(_points, _xp)가 그대로 셈: 사람끼리 1등 18P·2등 10P(3명부터)·3등 6P(4명부터)·그 밖 3P,
--   봇전 1등 쉬움 3·보통 5·어려움 8P(퀴즈쇼 하루 40P까지, 기존 두 모드와 합쳐서). 함수를 바꾸지 않음.
-- 이미 끝난 버저 모드 판은 서버에 없으므로 소급하지 않음. 지우는 자료 없음.
-- 순서: 한 번에 실행(한 트랜잭션). "0) 안전장치"가 운영 정의 md5 를 대조하고 다르면 전체 취소.
-- 되돌리기·확인: 맨 아래.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 바탕으로 한 운영 정의(2026-12-29 17:37 KST 에 읽음)와 같은지 ------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('public.g3_practice_add', '786d4bd0ce7e83e660665dd023def609'),
      ('public.g3q_open',        '99a50ac8d52542492fe6ed074276214a'),
      ('public.g3q_report',      '037bc140c9faebe7c6ac12c9f47ff630'),
      ('public.g3q_claim',       '77adce181fceb468278af0dfc6bc26c4'),
      ('public.g3q_best_board',  'dff1b6a26df34e0c03739df1892e86f1')) v(f, m) loop
    if md5(pg_get_functiondef(r.f::regproc)) <> r.m then raise exception '운영 정의가 바뀜: %. 다시 읽어 버저 모드만 더할 것', r.f; end if;
  end loop;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('g3q_buzz_board', '_g3q_bz_bad')) then raise exception '버저 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where id in ('qz_bz1', 'qz_bzwin', 'qz_bzwins10', 'qz_bzhard', 'qz_bzc100', 'qz_bz1000', 'qz_bzpure')) then raise exception '버저 업적이 이미 있음'; end if;
end $$;

-- 1) 버저 결과가 말이 안 되면 true. md 'b10'·'b20'·'b30', c 맞힌 수, p 점수, o 는 늘 0 --------------
create function public._g3q_bz_bad(md text, v jsonb) returns boolean language sql immutable set search_path = '' as $f$
  select case when md is null or md not in ('b10', 'b20', 'b30') or coalesce(v ->> 'c', '') !~ '^[0-9]{1,2}$' or coalesce(v ->> 'p', '') !~ '^[0-9]{1,4}$' then true
    else (v ->> 'c')::int > substr(md, 2)::int or coalesce(v ->> 'o', '') <> '0'
      or (v ->> 'p')::int % 20 <> 0 or (v ->> 'p')::int not between (v ->> 'c')::int * 20 and (v ->> 'c')::int * 100 end
$f$;
revoke all on function public._g3q_bz_bad(text, jsonb) from public, anon, authenticated;

-- 2) 기존 정의에 버저 자리만 끼워 넣기(찾는 글이 정확히 한 군데가 아니면 취소) ----------------------
do $$
declare r record; src text; n int;
begin
  for r in select * from (values
    ('public.g3q_open', $a$p_md not in ('f', 's')$a$, $b$p_md not in ('f', 's', 'b10', 'b20', 'b30')$b$),
    ('public.g3q_report', $a$    c := (v ->> 'c')::int; o := (v ->> 'o')::int;$a$,
$b$    if left(md, 1) = 'b' then
      if public._g3q_bz_bad(md, v) or (v ->> 'r')::int not between 1 and np then return json_build_object('err', 'bad'); end if;
      continue;
    end if;
    c := (v ->> 'c')::int; o := (v ->> 'o')::int;$b$),
    ('public.g3_practice_add', $a$  if p_game = 'quiz' then$a$,
$b$  if p_game = 'quiz' and left(p_mode, 1) = 'b' then
    if p_mode !~ '^b(10|20|30)-(10|15|20)$' or public._g3q_bz_bad(split_part(p_mode, '-', 1), st) or (st ->> 'c')::int <> p_score
       or coalesce(st ->> 't', '') !~ '^[0-9]{1,4}$' then raise exception 'bad result'; end if;
  elsif p_game = 'quiz' then$b$),
    ('public.g3q_best_board', $a$where x.game = 'quiz' and$a$, $b$where x.game = 'quiz' and left(x.mode, 1) <> 'b' and$b$),
    ('public.g3q_best_board', $a$where y.game = 'quiz' and$a$, $b$where y.game = 'quiz' and left(y.mode, 1) <> 'b' and$b$),
    ('public.g3q_claim', $a$select x.rank, x.score, x.mode, x.players from$a$, $b$select x.rank, x.score, x.mode, x.players, x.stat from$b$),
    ('public.g3q_claim', $a$select y.rank, y.score, y.mode, y.level from$a$, $b$select y.rank, y.score, y.mode, y.level, y.stat from$b$),
    ('public.g3q_claim', $a$al as (select rank, score, mode from r union all select rank, score, mode from p)$a$,
      $b$al as (select rank, score, mode, stat from r union all select rank, score, mode, stat from p)$b$),
    ('public.g3q_claim', $a$coalesce(max(score), 0) best,$a$,
$b$coalesce(max(score) filter (where left(mode, 1) <> 'b'), 0) best,
         count(*) filter (where left(mode, 1) = 'b') bz, count(*) filter (where left(mode, 1) = 'b' and rank = 1) bzwin,
         (select count(*) from r where rank = 1 and left(mode, 1) = 'b') bzwins,
         (select count(*) from p where rank = 1 and level = 'hard' and left(mode, 1) = 'b') bzhard,
         coalesce(sum(score) filter (where left(mode, 1) = 'b'), 0) bzc,
         coalesce(max((stat ->> 'p')::int) filter (where left(mode, 1) = 'b'), 0) bzpt,
         coalesce(max(score) filter (where left(mode, 1) = 'b' and (stat ->> 'p')::int = score * 100), 0) bzpure,$b$),
    ('public.g3q_claim', $a$when 'g3qz_big' then st.bigwin else 0 end$a$,
$b$when 'g3qz_big' then st.bigwin
           when 'g3qz_bz' then st.bz when 'g3qz_bzwin' then st.bzwin when 'g3qz_bzwins' then st.bzwins when 'g3qz_bzhard' then st.bzhard
           when 'g3qz_bzc' then st.bzc when 'g3qz_bzpt' then st.bzpt when 'g3qz_bzpure' then st.bzpure else 0 end$b$)
  ) v(f, a, b) loop
    src := pg_get_functiondef(r.f::regproc);
    n := (length(src) - length(replace(src, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception '% 의 끼울 자리가 %군데', r.f, n; end if;
    execute replace(src, r.a, r.b);
  end loop;
end $$;

-- 3) 버저 점수 순: best 한 판 최고 점수, avg 평균 점수 ---------------------------------------------
create function public.g3q_buzz_board(p_period text)
returns table(user_id uuid, name text, best integer, avg numeric, games integer)
language sql stable security definer set search_path = '' as $f$
  with a as (select x.user_id, (x.stat ->> 'p')::int p from public.g3_results x where x.game = 'quiz' and left(x.mode, 1) = 'b' and x.at >= public.period_start(p_period)
             union all
             select y.user_id, (y.stat ->> 'p')::int from public.g3_practice y where y.game = 'quiz' and left(y.mode, 1) = 'b' and y.created_at >= public.period_start(p_period)),
       b as (select a.user_id, max(a.p)::int m, round(avg(a.p), 0) v, count(*)::int g from a group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.v, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$f$;
revoke all on function public.g3q_buzz_board(text) from public;
grant execute on function public.g3q_buzz_board(text) to anon, authenticated;

-- 4) 업적 7개(합계 180P) -----------------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('qz_bz1',      'quiz', '첫 버저',            '버저 모드 한 판 끝까지 하기 (봇전 포함)',               'auto', 'g3qz_bz',     1,    10, false, 1712),
  ('qz_bzwin',    'quiz', '버저 첫 우승',       '버저 모드에서 처음으로 1등 하기 (봇전 포함)',           'auto', 'g3qz_bzwin',  1,    15, false, 1713),
  ('qz_bzwins10', 'quiz', '버저의 달인',        '사람끼리 버저 모드에서 1등 10번 하기',                  'auto', 'g3qz_bzwins', 10,   40, false, 1714),
  ('qz_bzhard',   'quiz', '봇보다 먼저 정답',   '버저 모드에서 어려움 봇을 이기고 1등 하기',             'auto', 'g3qz_bzhard', 1,    25, false, 1715),
  ('qz_bzc100',   'quiz', '버저 정답 백 개',    '버저 모드에서 모두 합쳐 100문제 맞히기 (봇전 포함)',    'auto', 'g3qz_bzc',    100,  30, false, 1716),
  ('qz_bz1000',   'quiz', '천 점 돌파',         '버저 모드 한 판에서 1000점 이상 얻기',                       'auto', 'g3qz_bzpt',   1000, 25, false, 1717),
  ('qz_bzpure',   'quiz', '힌트는 필요 없어',   '버저 모드 한 판에서 10문제 이상을 모두 힌트 없이 맞히기', 'auto', 'g3qz_bzpure', 10,   35, true,  1721);

commit;

-- 확인(읽기만):
--   select count(*), sum(points) from public.achievements where id like 'qz\_bz%';                                   -- 7 · 180
--   select proname, prosrc ~ 'b10|_g3q_bz_bad|bzpt|<> ''b''' from pg_proc where pronamespace = 'public'::regnamespace and proname in ('g3q_open','g3q_report','g3_practice_add','g3q_claim','g3q_best_board');  -- 모두 true
--   select has_function_privilege('anon', 'public.g3q_buzz_board(text)', 'execute'), has_function_privilege('anon', 'public._g3q_bz_bad(text,jsonb)', 'execute');  -- true, false
-- 실행 뒤 md5(pg_get_functiondef): g3_practice_add 41e5c41cd8525d7e49cbdcfcff81a310 · g3q_open 2f50fc27d88eddba291f45a246cb80b6 · g3q_report 215d8b1591a50a49b6097ce078131f04 · g3q_claim dbf5b40ec64e7ee682fae377f27f4375 · g3q_best_board 99abbb7de993784b85a6686652fe7f7f
-- 되돌리기: g3q_open·g3q_report·g3q_claim·g3q_best_board 는 g3-17-quiz.sql 의 정의로 다시 만들고, g3_practice_add 는 위 replace 를 거꾸로.
--   drop function public.g3q_buzz_board(text); drop function public._g3q_bz_bad(text, jsonb); delete from public.achievements where id like 'qz\_bz%';
--   버저 기록만 지우려면: delete from public.g3_results where game = 'quiz' and mode like 'b%'; (g3_practice 도 같음)
