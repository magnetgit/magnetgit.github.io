-- g3-25: 눈썰매 배달(hills) 업적·상점 품목 · 2026-12-21 (Claude) · 실행됨 2026-12-21 11:26 KST (Claude, 사용자 요청·승인: 이 스레드 "업적과 상점 구매용 sql 작업하고")
-- ────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-21 이 스레드): "업적과 상점 구매용 sql 작업하고, 눈썰매 배달만 정식공개 먼저해"
-- 더하는 것(새로 만듦)
--   · g3hl_claim(): 업적 받기. hills 기록(g3_practice, g3-23·g3-24 가 범위를 확인한 것)만 봄.
--   · 업적 13개(합계 345P, kind 'auto', metric 'g3hl_…'), 상점 품목 hlhat 4 · hlbag 5 · hlfield 5 (k 는 hills/view.js 의 HATS·BAGS·FIELDS 키)
--     캐릭터(순록·펭귄)는 둘 다 처음부터 고를 수 있음(품목 없음). 기본(classic)·모자 없음(none)도 품목 없음.
-- 바꾸는 것(값만 더함): items_kind_check 에 'hlhat','hlbag','hlfield'
-- ★ 안전장치: 체크 조건을 "실행하는 그 순간의 운영 정의"에서 읽어 끝에 값만 붙임. 이미 hl 값이 있거나 qzplate 가 없거나
--   g3hl_claim 이 이미 있으면 전체 취소. 공용 함수(buy_item·g3_equip_set·g3_looks·g3_claim_items·claim_level_rewards)는 그대로 씀.
--   견습 마법사(g3-22)는 items_kind_check 에 qzplate 가 있는지만 보므로 이 파일 앞뒤 어느 쪽에 돌려도 됨. 동시에는 돌리지 않음.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare def text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'g3hl_claim') then
    raise exception 'g3hl_claim 이 이미 있음(이미 적용됐는지 확인)';
  end if;
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conname = 'items_kind_check' and c.connamespace = 'public'::regnamespace;
  if def is null then raise exception 'items_kind_check 없음'; end if;
  if def ~ '''(hlhat|hlbag|hlfield)''' then raise exception 'items_kind_check 에 이미 눈썰매 값이 있음: %', def; end if;
  if def !~ '''qzplate''' then raise exception 'items_kind_check 에 qzplate 가 없음(바탕과 다름): %', def; end if;
  if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then raise exception '체크 조건 모양이 예상과 다름: %', def; end if;
  alter table public.items drop constraint items_kind_check;
  execute 'alter table public.items add constraint items_kind_check ' || replace(def, $q$'::text])$q$, $q$'::text, 'hlhat'::text, 'hlbag'::text, 'hlfield'::text])$q$);
end $$;

-- 업적 받기 ------------------------------------------------------------------
create function public.g3hl_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.mode, y.level, y.rank, y.score, coalesce((y.stat ->> 'd')::int, 0) d, coalesce((y.stat ->> 's')::int, 0) s,
                    coalesce((y.stat ->> 'n')::int, 1) n
             from public.g3_practice y where y.user_id = u and y.game = 'hills'),
       st as (select count(*) plays, coalesce(max(d), 0) bestd, coalesce(max(score), 0) best, coalesce(sum(d), 0) sumd, coalesce(sum(s), 0) sums,
         count(*) filter (where mode = 'a1' and rank = 1) pb,
         count(*) filter (where left(mode, 1) = 'r' and n >= 2 and rank = 1) racew,
         count(*) filter (where left(mode, 1) <> 'a' and level = 'hard' and rank = 1) hardw from p),
       ok as (select a.id from public.achievements a, st where a.game = 'hills' and a.kind = 'auto' and (case a.metric
           when 'g3hl_play' then st.plays when 'g3hl_dist' then st.bestd when 'g3hl_best' then st.best when 'g3hl_sumd' then st.sumd
           when 'g3hl_sums' then st.sums when 'g3hl_pb' then st.pb when 'g3hl_race' then st.racew when 'g3hl_hard' then st.hardw else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;
revoke all on function public.g3hl_claim() from public, anon;
grant execute on function public.g3hl_claim() to authenticated;

-- 업적 13개 (합계 345P) -------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('hl_first',   'hills', '첫 배달',           '눈썰매 배달 한 판 끝까지 달리기',                   'auto', 'g3hl_play', 1,     10, false, 2300),
  ('hl_play30',  'hills', '단골 배달부',       '모두 합쳐 30판 달리기',                             'auto', 'g3hl_play', 30,    20, false, 2301),
  ('hl_1k',      'hills', '1km 배달',          '한 판에서 1,000m 넘게 가기',                        'auto', 'g3hl_dist', 1000,  10, false, 2302),
  ('hl_3k',      'hills', '3km 배달',          '한 판에서 3,000m 넘게 가기',                        'auto', 'g3hl_dist', 3000,  25, false, 2303),
  ('hl_5k',      'hills', '5km 배달',          '한 판에서 5,000m 넘게 가기',                        'auto', 'g3hl_dist', 5000,  40, false, 2304),
  ('hl_score10k','hills', '만 점 배달',        '한 판에서 10,000점 넘게 얻기',                      'auto', 'g3hl_best', 10000, 30, false, 2305),
  ('hl_sum50k',  'hills', '눈길 50km',         '모두 합쳐 50km 달리기',                             'auto', 'g3hl_sumd', 50000, 30, false, 2306),
  ('hl_star500', 'hills', '별사탕 한 자루',    '모두 합쳐 별사탕 500개 줍기',                       'auto', 'g3hl_sums', 500,   20, false, 2307),
  ('hl_star3k',  'hills', '별사탕 창고',       '모두 합쳐 별사탕 3,000개 줍기',                     'auto', 'g3hl_sums', 3000,  40, false, 2308),
  ('hl_pb5',     'hills', '어제의 나를 넘어',  '혼자 달리기에서 내 최고 기록 5번 갈아치우기',       'auto', 'g3hl_pb',   5,     20, false, 2309),
  ('hl_race1',   'hills', '경주 우승',         '사람끼리 달린 경주방에서 1등 하기',                 'auto', 'g3hl_race', 1,     25, false, 2310),
  ('hl_hard',    'hills', '봇보다 빠르게',     '어려움 봇과 달려서 1등 하기',                       'auto', 'g3hl_hard', 1,     25, false, 2311),
  ('hl_8k',      'hills', '끝없는 눈길',       '한 판에서 8,000m 넘게 가기',                        'auto', 'g3hl_dist', 8000,  50, true,  2320)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 상점 품목 (k = hills/view.js 키) --------------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('hlh_blue',   'hlhat',   '파란 모자',    60,  '{"k":"blue","tier":"rare"}', 1),
  ('hlh_beanie', 'hlhat',   '털모자',       80,  '{"k":"beanie","tier":"rare"}', 2),
  ('hlh_straw',  'hlhat',   '밀짚모자',     120, '{"k":"straw","tier":"epic"}', 3),
  ('hlh_crown',  'hlhat',   '작은 왕관',    0,   '{"k":"crown","lv":999,"ach":"hl_5k","tier":"legend"}', 920),
  ('hlb_red',    'hlbag',   '빨간 가방',    60,  '{"k":"red","tier":"rare"}', 1),
  ('hlb_mint',   'hlbag',   '민트 가방',    80,  '{"k":"mint","tier":"rare"}', 2),
  ('hlb_star',   'hlbag',   '별 상자',      140, '{"k":"star","tier":"epic"}', 3),
  ('hlb_gift',   'hlbag',   '선물 상자',    0,   '{"k":"gift","lv":10,"tier":"epic"}', 910),
  ('hlb_gold',   'hlbag',   '금 상자',      260, '{"k":"gold","tier":"legend"}', 4),
  ('hlf_dawn',   'hlfield', '새벽 노을',    100, '{"k":"dawn","tier":"rare"}', 1),
  ('hlf_glacier','hlfield', '푸른 빙하',    120, '{"k":"glacier","tier":"rare"}', 2),
  ('hlf_mint',   'hlfield', '박하 사탕길',  140, '{"k":"mint","tier":"epic"}', 3),
  ('hlf_night',  'hlfield', '별밤 설원',    180, '{"k":"night","tier":"epic"}', 4),
  ('hlf_gold',   'hlfield', '금빛 해질녘',  0,   '{"k":"gold","lv":999,"ach":"hl_race1","tier":"legend"}', 920)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'hills';                       -- 13 · 345
-- select kind, count(*) from public.items where kind in ('hlhat', 'hlbag', 'hlfield') group by 1;   -- 4 · 5 · 5
-- select pg_get_constraintdef(oid) ~ 'hlfield' and pg_get_constraintdef(oid) ~ 'qzplate' from pg_constraint where conname = 'items_kind_check';  -- true
-- 되돌리기 ---------------------------------------------------------------------
-- begin; delete from public.items where kind in ('hlhat', 'hlbag', 'hlfield'); delete from public.achievements where game = 'hills';
-- drop function public.g3hl_claim(); commit;   (체크 조건의 hl 값은 남아도 다른 게임에 영향 없음)
