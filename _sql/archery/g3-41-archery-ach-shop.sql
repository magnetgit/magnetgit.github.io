-- g3-41: 바람 양궁(archery) 업적·상점 품목 · 2026-12-25 (Claude) · 실행됨 2026-12-25 02:45 KST (Claude, 사용자 승인: 이 스레드 "승인할게")
-- ────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3ar_claim(): 업적 받기. archery 기록(g3_practice, g3-40 이 범위를 확인한 것)만 봄.
--   · 업적 12개(합계 300P, kind 'auto', metric 'g3ar_…'), 상점 품목 arbow 5 · ararrow 5 · arface 5 (k 는 archery/view.js 의 BOWS·ARROWS·FACES 키)
--     기본(classic)은 품목 없음. 모두 겉모습만 바꿈(점수·바람·조준에는 영향 없음).
-- 바꾸는 것(값만 더함): items_kind_check 에 'arbow','ararrow','arface'
-- ★ 안전장치: 체크 조건을 "실행하는 그 순간의 운영 정의"에서 읽어 끝에 값만 붙임. 이미 ar 값이 있거나 hlfield 가 없거나
--   g3ar_claim 이 이미 있으면 전체 취소. 공용 함수(buy_item·g3_equip_set·g3_looks·g3_claim_items·claim_level_rewards)는 그대로 씀.
--   다른 새 게임의 SQL 과 앞뒤 어느 쪽에 돌려도 됨. 동시에는 돌리지 않음.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare def text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'g3ar_claim') then
    raise exception 'g3ar_claim 이 이미 있음(이미 적용됐는지 확인)';
  end if;
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conname = 'items_kind_check' and c.connamespace = 'public'::regnamespace;
  if def is null then raise exception 'items_kind_check 없음'; end if;
  if def ~ '''(arbow|ararrow|arface)''' then raise exception 'items_kind_check 에 이미 양궁 값이 있음: %', def; end if;
  if def !~ '''hlfield''' then raise exception 'items_kind_check 에 hlfield 가 없음(바탕과 다름): %', def; end if;
  if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then raise exception '체크 조건 모양이 예상과 다름: %', def; end if;
  alter table public.items drop constraint items_kind_check;
  execute 'alter table public.items add constraint items_kind_check ' || replace(def, $q$'::text])$q$, $q$'::text, 'arbow'::text, 'ararrow'::text, 'arface'::text])$q$);
end $$;

-- 업적 받기 ------------------------------------------------------------------
create function public.g3ar_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.mode, y.level, y.rank, y.score, coalesce((y.stat ->> 'a')::int, 0) a, coalesce((y.stat ->> 'w')::int, 0) w,
                    coalesce((y.stat ->> 't')::int, 0) t, coalesce((y.stat ->> 'x')::int, 0) x, coalesce((y.stat ->> 'm')::int, 0) m,
                    coalesce((y.stat ->> 'n')::int, 1) n
             from public.g3_practice y where y.user_id = u and y.game = 'archery'),
       st as (select count(*) plays, coalesce(sum(x), 0) sumx, coalesce(sum(t), 0) sumt,
         coalesce(max(score * 12 / nullif(a, 0)) filter (where a >= 12), 0) best12,          -- 12발로 고친 점수(18발 판은 12발 치로 환산)
         count(*) filter (where rank = 1) wins,
         count(*) filter (where left(mode, 1) = 'r' and n >= 2 and rank = 1) racew,
         count(*) filter (where level = 'hard' and rank = 1) hardw,
         count(*) filter (where w = 3 and a >= 12 and score * 12 / a >= 100) gust,
         count(*) filter (where a >= 12 and m = 0 and score >= a * 8) clean from p),
       ok as (select a.id from public.achievements a, st where a.game = 'archery' and a.kind = 'auto' and (case a.metric
           when 'g3ar_play' then st.plays when 'g3ar_sumx' then st.sumx when 'g3ar_sumt' then st.sumt when 'g3ar_best12' then st.best12
           when 'g3ar_wins' then st.wins when 'g3ar_race' then st.racew when 'g3ar_hard' then st.hardw when 'g3ar_gust' then st.gust
           when 'g3ar_clean' then st.clean else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;
revoke all on function public.g3ar_claim() from public, anon;
grant execute on function public.g3ar_claim() to authenticated;

-- 업적 12개 (합계 300P) -------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('ar_first',   'archery', '첫 화살',          '바람 양궁 한 판 끝까지 쏘기(봇이나 다른 사람과)',     'auto', 'g3ar_play',   1,   10, false,  2700),
  ('ar_play30',  'archery', '단골 궁수',        '모두 합쳐 30판 쏘기',                                 'auto', 'g3ar_play',   30,  20, false,  2701),
  ('ar_x1',      'archery', '한가운데',         'X(한가운데) 한 번 맞히기',                            'auto', 'g3ar_sumx',   1,   10, false,  2702),
  ('ar_x10',     'archery', '한가운데 열 번',   '모두 합쳐 X 10번 맞히기',                             'auto', 'g3ar_sumx',   10,  25, false,  2703),
  ('ar_ten100',  'archery', '10점 백 발',       '모두 합쳐 10점 100번 맞히기',                         'auto', 'g3ar_sumt',   100, 30, false,  2704),
  ('ar_90',      'archery', '명중 90',          '12발 넘는 판에서 12발 치 90점 넘기기',                'auto', 'g3ar_best12', 90,  15, false,  2705),
  ('ar_105',     'archery', '명중 105',         '12발 넘는 판에서 12발 치 105점 넘기기',               'auto', 'g3ar_best12', 105, 30, false,  2706),
  ('ar_clean',   'archery', '빗나감 없이',      '12발 넘는 판에서 0점 없이 평균 8점 넘기기',           'auto', 'g3ar_clean',  1,   20, false,  2707),
  ('ar_race1',   'archery', '함께 쏴서 1등',    '사람끼리 쏜 방에서 1등 하기',                         'auto', 'g3ar_race',   1,   25, false,  2708),
  ('ar_hard',    'archery', '봇보다 정확하게',  '어려움 봇과 쏴서 1등 하기',                           'auto', 'g3ar_hard',   1,   25, false,  2709),
  ('ar_wins_10', 'archery', '양궁장의 별',      '모두 합쳐 10번 1등 하기',                             'auto', 'g3ar_wins',   10,  40, false,  2710),
  ('ar_gust',    'archery', '바람을 읽는 눈',   '돌풍 속 12발 넘는 판에서 12발 치 100점 넘기기',       'auto', 'g3ar_gust',   1,   50, true,  2720)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 상점 품목 (k = archery/view.js 키) ------------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('arb_forest', 'arbow',   '숲속 활',      60,  '{"k":"forest","tier":"rare"}', 1),
  ('arb_sea',    'arbow',   '바닷가 활',    80,  '{"k":"sea","tier":"rare"}', 2),
  ('arb_sunset', 'arbow',   '노을 활',      120, '{"k":"sunset","tier":"epic"}', 3),
  ('arb_night',  'arbow',   '밤하늘 활',    160, '{"k":"night","tier":"epic"}', 4),
  ('arb_gold',   'arbow',   '황금 활',      0,   '{"k":"gold","lv":999,"ach":"ar_wins_10","tier":"legend"}', 920),
  ('ara_mint',   'ararrow', '박하 화살',    60,  '{"k":"mint","tier":"rare"}', 1),
  ('ara_rose',   'ararrow', '장미 화살',    80,  '{"k":"rose","tier":"rare"}', 2),
  ('ara_sky',    'ararrow', '하늘 화살',    100, '{"k":"sky","tier":"rare"}', 3),
  ('ara_flame',  'ararrow', '불꽃 화살',    140, '{"k":"flame","tier":"epic"}', 4),
  ('ara_gold',   'ararrow', '황금 화살',    0,   '{"k":"gold","lv":999,"ach":"ar_x10","tier":"legend"}', 920),
  ('arf_pastel', 'arface',  '파스텔 과녁',  80,  '{"k":"pastel","tier":"rare"}', 1),
  ('arf_forest', 'arface',  '숲속 과녁',    100, '{"k":"forest","tier":"rare"}', 2),
  ('arf_sea',    'arface',  '바닷가 과녁',  120, '{"k":"sea","tier":"epic"}', 3),
  ('arf_night',  'arface',  '밤하늘 과녁',  160, '{"k":"night","tier":"epic"}', 4),
  ('arf_gold',   'arface',  '황금 과녁',    0,   '{"k":"gold","lv":10,"tier":"epic"}', 910)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'archery';                       -- 12 · 300
-- select kind, count(*) from public.items where kind in ('arbow', 'ararrow', 'arface') group by 1;    -- 5 · 5 · 5
-- select pg_get_constraintdef(oid) ~ 'arface' and pg_get_constraintdef(oid) ~ 'hlfield' from pg_constraint where conname = 'items_kind_check';  -- true
-- 되돌리기 ---------------------------------------------------------------------
-- begin; delete from public.items where kind in ('arbow', 'ararrow', 'arface'); delete from public.achievements where game = 'archery';
-- drop function public.g3ar_claim(); commit;   (체크 조건의 ar 값은 남아도 다른 게임에 영향 없음)
