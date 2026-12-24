-- 운영 적용: 2026-12-25 02:45 (한국 시각)
-- g3-42: 도깨비 야시장 핀볼(pinball) 서버 기록·순위·업적·상점 · 2026-12-25 만듦 (Claude) · ★ 아직 실행 안 함(운영 서버 SQL 은 사용자 승인 뒤에 실행)
-- ────────────────────────────────────────────────────────────────────────
-- 바탕: 눈썰매 배달(g3-23~25)과 같은 방식. 한 판이 끝나면 로그인한 사람마다 g3_practice 에 한 줄.
--   p_game 'pinball', p_mode 'a1'(혼자) · 's<사람 수>'(봇과) · 'r<사람 수>'(여럿이 방). 공 5개(연습) 판은 앞에 'f' 가 붙음(순위·업적·내 최고에서 뺌).
--   p_bots = 같이 친 다른 사람·봇 수(1~7, 혼자면 1), p_rank = 등수(혼자 치기는 서버가 정함: 내 최고를 넘으면 1, 아니면 2),
--   p_level = 같이 친 봇 중 가장 낮은 수준, p_score = 점수,
--   p_stat {b 초롱 맞힘, g 간판 켬, r 구름다리, j 대박, m 멀티볼, l 도깨비 길 완성, p 항아리, t 친 초, n 사람 수, pn 그 판에 열린 잔치 수}
-- 더하는 것: g3pb_best_board(순위, 손님도 봄) · g3pb_my_best() · g3pb_claim()(업적 받기) · 업적 13개(합계 335P) · 상점 품목 pbball 4 · pbflip 4 · pblant 3
-- 바꾸는 것(값만 더함, 로직은 그대로): g3_practice 의 game 체크, g3_practice_add 의 게임 목록 + 핀볼 범위 확인 한 덩어리,
--   stat_bump2 의 게임 정규식, wrap_g3 의 게임 배열, items_kind_check 에 'pbball','pbflip','pblant'
-- ★ 안전장치: 정의 전체를 다시 쓰지 않고 "실행하는 그 순간의 운영 정의"를 읽어 자리에만 값을 끼움(양궁 등 다른 새 게임 SQL 과 순서 무관, 동시에만 돌리지 않음).
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 pinball 이 있거나, g3pb_ 함수·pb 업적·품목이 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
-- 주의: drop constraint 가 있어 Supabase 가 확인 창을 띄울 수 있음. 되돌리기·확인은 맨 아래 주석.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $do$
declare
  src text; nsrc text; n int; anchor text; blk text; def text; c record; tail text := $q$'::text])$q$;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3pb_') then raise exception 'g3pb_ 함수가 이미 있음(이미 적용됐는지 확인)'; end if;
  if exists (select 1 from public.achievements where game = 'pinball' or id ~ '^pb_') then raise exception '핀볼 업적이 이미 있음'; end if;
  if exists (select 1 from public.items where id ~ '^pb[bfl]_' or kind in ('pbball', 'pbflip', 'pblant')) then raise exception '같은 이름의 품목이 이미 있음'; end if;

  -- (가) 체크 조건 둘: 끝에 값만 붙임
  for c in select * from (values ('g3_practice', 'g3_practice_game_check', $q$'::text, 'pinball'::text])$q$, 'pinball'),
      ('items', 'items_kind_check', $q$'::text, 'pbball'::text, 'pbflip'::text, 'pblant'::text])$q$, 'pbball')) v(t, k, w, has) loop
    select pg_get_constraintdef(o.oid) into def from pg_constraint o where o.conname = c.k and o.connamespace = 'public'::regnamespace;
    if def is null then raise exception '% 없음', c.k; end if;
    if position('''' || c.has || '''' in def) > 0 then raise exception '%에 이미 % 값이 있음', c.k, c.has; end if;
    n := (length(def) - length(replace(def, tail, ''))) / length(tail);
    if n <> 1 then raise exception '% 모양이 예상과 다름(자리 % 번): %', c.k, n, def; end if;
    execute format('alter table public.%I drop constraint %I', c.t, c.k);
    execute format('alter table public.%I add constraint %I ', c.t, c.k) || replace(def, tail, c.w);
  end loop;

  -- (나) g3_practice_add: 게임 목록에 'pinball' + 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''pinball''' then raise exception 'g3_practice_add 에 이미 pinball 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'pinball')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key)$q$;
  n := (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor);
  if n <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)가 % 군데', n; end if;
  -- pinball/game.js 의 srvSave() 와 같음. 점수 위쪽 한도는 pinball/engine.js 의 점수표로 넉넉히 잡음(잔치 2배 포함).
  blk := $b$  if p_game = 'pinball' then
    if coalesce(p_mode, '') !~ '^f?([sr][1-8]|a1)$'
       or exists (select 1 from unnest(array['b', 'g', 'r', 'j', 'm', 'l', 'p', 't', 'n', 'pn']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'n')::int <> right(p_mode, 1)::int or (st ->> 'n')::int > p_bots + 1 or (right(p_mode, 2) = 'a1' and p_bots <> 1)
       or (st ->> 't')::int > 3600 or p_score < 0 or p_score > 50000000
       or (st ->> 'j')::int > (st ->> 'r')::int or (st ->> 'm')::int > (st ->> 'p')::int
       or (st ->> 'b')::int > (st ->> 't')::int * 12 + 20 or (st ->> 'r')::int > (st ->> 't')::int + 2
       or p_score > 2 * ((st ->> 'b')::bigint * 300 + (st ->> 'g')::bigint * 4000 + (st ->> 'r')::bigint * 12500
            + (st ->> 'j')::bigint * (20000 + 5000 * (st ->> 'j')::bigint) + (st ->> 'm')::bigint * 5000 + (st ->> 'l')::bigint * 3300
            + (st ->> 'p')::bigint * 4500 + 45000 + (st ->> 't')::bigint * 800)
          + 6 * ((st ->> 'g')::bigint * 300 + (st ->> 'b')::bigint * 20 + (st ->> 'r')::bigint * 1000) then raise exception 'bad result'; end if;
    if right(p_mode, 2) = 'a1' then   -- 혼자 치기: 내 최고 점수(공 3개 판)를 넘으면 1(갱신), 아니면 2
      p_rank := case when p_score > coalesce((select max(y.score) from public.g3_practice y where y.user_id = u and y.game = 'pinball' and left(y.mode, 1) <> 'f'), 0) then 1 else 2 end;
    end if;
  end if;
$b$;
  execute replace(nsrc, anchor, blk || anchor);

  -- (다) stat_bump2: 정규식에 pinball
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|pinball\|' then raise exception 'stat_bump2 에 이미 pinball 이 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|pinball|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'pinball'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''pinball''' then raise exception 'wrap_g3 에 이미 pinball 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'pinball']) as game$q$);
end $do$;

-- 1) 높은 점수 순위(공 3개 판만). best = 한 판 최고 점수, jacks = 대박 합계, games = 판 수 ----------------
create function public.g3pb_best_board(p_period text)
returns table(user_id uuid, name text, best integer, jacks integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, sum(coalesce((y.stat ->> 'j')::int, 0))::int j, count(*)::int g
             from public.g3_practice y where y.game = 'pinball' and left(y.mode, 1) <> 'f' and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.j, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;
revoke all on function public.g3pb_best_board(text) from public;
grant execute on function public.g3pb_best_board(text) to anon, authenticated;

create function public.g3pb_my_best()
returns table(best integer)
language sql stable security definer set search_path = '' as $$
  select coalesce(max(y.score), 0)::int from public.g3_practice y where y.user_id = auth.uid() and y.game = 'pinball' and left(y.mode, 1) <> 'f'
$$;
revoke all on function public.g3pb_my_best() from public;
grant execute on function public.g3pb_my_best() to authenticated;

-- 2) 업적 받기(공 3개 판의 서버 기록만 봄) ---------------------------------------------------------
create function public.g3pb_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.mode, y.level, y.rank, y.score, coalesce((y.stat ->> 'r')::int, 0) r, coalesce((y.stat ->> 'j')::int, 0) j,
                    coalesce((y.stat ->> 'm')::int, 0) m, coalesce((y.stat ->> 'n')::int, 1) n, coalesce((y.stat ->> 'pn')::int, 0) pn
             from public.g3_practice y where y.user_id = u and y.game = 'pinball' and left(y.mode, 1) <> 'f'),
       st as (select count(*) plays, coalesce(max(score), 0) best, coalesce(sum(r), 0) sumr, coalesce(sum(j), 0) sumj, coalesce(sum(m), 0) summ,
         coalesce(sum(pn) filter (where left(mode, 1) = 'r' and n >= 2), 0) party,
         count(*) filter (where left(mode, 1) = 'r' and n >= 2 and rank = 1) racew,
         count(*) filter (where left(mode, 1) = 's' and level = 'hard' and rank = 1) hardw from p),
       ok as (select a.id from public.achievements a, st where a.game = 'pinball' and a.kind = 'auto' and (case a.metric
           when 'g3pb_play' then st.plays when 'g3pb_best' then st.best when 'g3pb_sumr' then st.sumr when 'g3pb_sumj' then st.sumj
           when 'g3pb_summ' then st.summ when 'g3pb_party' then st.party when 'g3pb_race' then st.racew when 'g3pb_hard' then st.hardw else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;
revoke all on function public.g3pb_claim() from public, anon;
grant execute on function public.g3pb_claim() to authenticated;

-- 3) 업적 13개 (합계 335P) -----------------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('pb_first',  'pinball', '야시장 첫 나들이', '도깨비 야시장 핀볼 한 판 끝까지 치기',            'auto', 'g3pb_play',  1,       10, false, 2700),
  ('pb_play30', 'pinball', '야시장 단골',      '모두 합쳐 30판 치기',                              'auto', 'g3pb_play',  30,      20, false, 2701),
  ('pb_100k',   'pinball', '십만 점',          '한 판에서 100,000점 넘기기',                       'auto', 'g3pb_best',  100000,  15, false, 2702),
  ('pb_300k',   'pinball', '삼십만 점',        '한 판에서 300,000점 넘기기',                       'auto', 'g3pb_best',  300000,  30, false, 2703),
  ('pb_1m',     'pinball', '백만 점',          '한 판에서 1,000,000점 넘기기',                     'auto', 'g3pb_best',  1000000, 50, false, 2704),
  ('pb_ramp50', 'pinball', '구름다리 길잡이',  '모두 합쳐 구름다리 50번 타기',                     'auto', 'g3pb_sumr',  50,      20, false, 2705),
  ('pb_mb',     'pinball', '도깨비불',         '도깨비불 멀티볼 열기',                             'auto', 'g3pb_summ',  1,       20, false, 2706),
  ('pb_mb10',   'pinball', '도깨비불 놀이꾼',  '모두 합쳐 멀티볼 10번 열기',                       'auto', 'g3pb_summ',  10,      30, false, 2707),
  ('pb_jack',   'pinball', '대박',             '멀티볼 중에 구름다리로 대박 터뜨리기',             'auto', 'g3pb_sumj',  1,       20, false, 2708),
  ('pb_party',  'pinball', '잔치꾼',           '여럿이 치는 방에서 잔치 5번 함께하기',             'auto', 'g3pb_party', 5,       25, false, 2709),
  ('pb_race1',  'pinball', '야시장 으뜸',      '사람끼리 치는 방에서 1등 하기',                    'auto', 'g3pb_race',  1,       25, false, 2710),
  ('pb_hard',   'pinball', '봇보다 한 수 위',  '어려움 봇과 쳐서 1등 하기',                        'auto', 'g3pb_hard',  1,       20, false, 2711),
  ('pb_3m',     'pinball', '도깨비도 놀란 솜씨', '한 판에서 3,000,000점 넘기기',                   'auto', 'g3pb_best',  3000000, 50, true,  2720)
on conflict (id) do nothing;

-- 4) 상점 품목 (k = pinball/view.js 의 BALLS·FLIPS·LANTS 키). 기본(classic)은 품목 없이 누구나 -------------
insert into public.items (id, kind, name, price, data, sort) values
  ('pbb_jade',   'pbball', '옥구슬',         80,  '{"k":"jade","tier":"rare"}', 1),
  ('pbb_plum',   'pbball', '자두 구슬',      100, '{"k":"plum","tier":"rare"}', 2),
  ('pbb_gold',   'pbball', '금구슬',         200, '{"k":"gold","tier":"epic"}', 3),
  ('pbb_fire',   'pbball', '도깨비불 구슬',  0,   '{"k":"fire","lv":999,"ach":"pb_1m","tier":"legend"}', 920),
  ('pbf_teal',   'pbflip', '청록 고무',      60,  '{"k":"teal","tier":"rare"}', 1),
  ('pbf_yellow', 'pbflip', '개나리 고무',    60,  '{"k":"yellow","tier":"rare"}', 2),
  ('pbf_violet', 'pbflip', '제비꽃 고무',    100, '{"k":"violet","tier":"epic"}', 3),
  ('pbf_white',  'pbflip', '백자 고무',      0,   '{"k":"white","lv":10,"tier":"epic"}', 910),
  ('pbl_blue',   'pblant', '청사초롱',       80,  '{"k":"blue","tier":"rare"}', 1),
  ('pbl_pink',   'pblant', '연꽃 초롱',      120, '{"k":"pink","tier":"epic"}', 2),
  ('pbl_green',  'pblant', '풀빛 초롱',      0,   '{"k":"green","lv":999,"ach":"pb_party","tier":"legend"}', 920)
on conflict (id) do nothing;

commit;

-- 확인 -----------------------------------------------------------------------
-- select pg_get_constraintdef(oid) ~ 'pinball' from pg_constraint where conname = 'g3_practice_game_check';        -- true
-- select proname, prosrc ~ 'pinball' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');   -- 모두 true
-- select count(*), sum(points) from public.achievements where game = 'pinball';                                    -- 13 · 335
-- select kind, count(*) from public.items where kind in ('pbball', 'pbflip', 'pblant') group by 1;                 -- 4 · 4 · 3
-- select has_function_privilege('anon', 'public.g3pb_best_board(text)', 'execute');                                -- true
-- 되돌리기 ---------------------------------------------------------------------
-- begin; delete from public.items where kind in ('pbball', 'pbflip', 'pblant'); delete from public.achievements where game = 'pinball';
-- delete from public.g3_practice where game = 'pinball';
-- drop function public.g3pb_claim(); drop function public.g3pb_my_best(); drop function public.g3pb_best_board(text); commit;
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 의 pinball 값은 남아도 다른 게임에 영향 없음)
