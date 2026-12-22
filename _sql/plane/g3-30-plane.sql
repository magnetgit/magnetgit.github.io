-- g3-30: 다락방 비행기(plane) 순위·업적·상점 · 2026-12-22 (Claude) · 운영 적용 2026-12-22 16:48 KST(사용자 승인, 이 스레드 결정 카드)
-- ─────────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-22): "순위 업적 상점 구매 만들어줘"
-- 더하는 것(새로 만듦)
--   · g3pn_add(p_key, p_d, p_ms, p_dm): 완성 비행기(동체·미익·프로펠러·주익)로 난 한 번의 비행을 g3_practice 에 한 줄.
--     거리 m, 걸린 시간(1/1000초), 받은 피해 합계. 앞의 세 비행(부품이 모자란 비행)은 화면이 보내지 않음.
--     완주(1,860m)했거나 내 기록을 깼으면 등수 1, 아니면 2 → 이미 있는 봇전 계산(_xp·_points·game_record, 하루 상한 포함)을 그대로 탐.
--     범위 확인: 거리 0~1,860, 평균 속도 초당 40m 이하(화면에서 낼 수 있는 최고는 약 32), 10분 이하, 앞 기록과 15초 이상 간격.
--   · g3pn_best_board(p_period): 멀리 간 순, 완주한 사람끼리는 빠른 순. 손님도 볼 수 있게 anon 실행 권한
--   · g3pn_my_best(): 내 최고(거리, 가장 빠른 완주, 완주 수, 비행 수)
--   · g3pn_claim(): 업적 받기
--   · 업적 13개(합계 370P, kind 'auto'), 상점 물건 16개(비행기 색 10 · 바람 줄기 6), 업적 보상 칭호 1개. 모두 겉모습만 바뀜
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_practice 의 game 체크에 'plane', items_kind_check 에 'pnpaint','pntrail'
--   · stat_bump2 의 게임 정규식에 plane, wrap_g3 의 게임 배열에 'plane'
--   g3_practice_add 는 건드리지 않음(plane 은 g3pn_add 로만 들어감).
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의와 같은지 ------------------------------
do $$
declare m_sb text; m_wr text;
begin
  select md5(prosrc) into m_sb from pg_proc where oid = 'public.stat_bump2'::regproc;
  select md5(prosrc) into m_wr from pg_proc where oid = 'public.wrap_g3'::regproc;
  if m_sb is distinct from 'cff255344265366dd958967dc91bbfdf' or m_wr is distinct from '7c24cf37e0d953869bc02bfab8f062f9' then
    raise exception '운영 정의가 바뀜: stat_bump2 %, wrap_g3 %. 다시 읽어 plane 만 더할 것', m_sb, m_wr;
  end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_practice_game_check') is distinct from 'aa69816b21668f87a2ae8619b0da0b5a'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') is distinct from '8e9ef7fec8e3a04e72ee07265498a93d' then
    raise exception '체크 조건이 바탕과 다름(다시 읽어 plane 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3pn_') then raise exception 'g3pn_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'plane' or id ~ '^pn_') then raise exception '다락방 비행기 업적이 이미 있음'; end if;
  if exists (select 1 from public.items where id ~ '^pn[pt]_' or id = 't_g3_pnpilot') then raise exception '같은 이름의 물건이 이미 있음'; end if;
end $$;

-- 1) 체크 조건과 공용 함수 둘에 값만 더함(지금 운영 정의를 읽어 끝에 끼움) ---------------------
do $do$
declare d text; n int; tail text := $q$'::text])$q$;
  sb_old text := $q$|klondike|crossword|lounge|zztest)$$q$;
  sb_new text := $q$|klondike|crossword|plane|lounge|zztest)$$q$;
  wr_old text := $q$'klondike', 'crossword']) as game)$q$;
  wr_new text := $q$'klondike', 'crossword', 'plane']) as game)$q$;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'g3_practice_game_check';
  n := (length(d) - length(replace(d, tail, ''))) / length(tail);
  if n <> 1 then raise exception 'g3_practice_game_check 자리 % 번', n; end if;
  alter table public.g3_practice drop constraint g3_practice_game_check;
  execute 'alter table public.g3_practice add constraint g3_practice_game_check ' || replace(d, tail, $q$'::text, 'plane'::text])$q$);

  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'items_kind_check';
  n := (length(d) - length(replace(d, tail, ''))) / length(tail);
  if n <> 1 then raise exception 'items_kind_check 자리 % 번', n; end if;
  alter table public.items drop constraint items_kind_check;
  execute 'alter table public.items add constraint items_kind_check ' || replace(d, tail, $q$'::text, 'pnpaint'::text, 'pntrail'::text])$q$);

  d := pg_get_functiondef('public.stat_bump2'::regproc);
  n := (length(d) - length(replace(d, sb_old, ''))) / length(sb_old);
  if n <> 1 then raise exception 'stat_bump2 자리 % 번', n; end if;
  execute replace(d, sb_old, sb_new);

  d := pg_get_functiondef('public.wrap_g3'::regproc);
  n := (length(d) - length(replace(d, wr_old, ''))) / length(wr_old);
  if n <> 1 then raise exception 'wrap_g3 자리 % 번', n; end if;
  execute replace(d, wr_old, wr_new);
end $do$;

-- 2) 비행 기록 남기기 ----------------------------------------------------------------
create function public.g3pn_add(p_key text, p_d integer, p_ms integer, p_dm integer)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); bd int; bm int; fin boolean; pb boolean;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_key is null or p_key !~ '^pn-[a-z0-9-]{6,40}$' or p_d is null or p_d < 0 or p_d > 1860 or p_ms is null or p_ms < 500 or p_ms > 600000
     or p_d > p_ms / 1000.0 * 40 + 20 or p_dm is null or p_dm < 0 or p_dm > 2000 or (p_d < 1860 and p_dm < 99) then raise exception 'bad result'; end if;
  perform pg_advisory_xact_lock(hashtext('g3pn:' || u::text));
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = 'plane' and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '15 seconds') then raise exception 'too fast'; end if;
  fin := p_d = 1860;
  select max(y.score), min((y.stat ->> 'ms')::int) filter (where y.score = 1860) into bd, bm from public.g3_practice y where y.user_id = u and y.game = 'plane';
  pb := p_d > coalesce(bd, 0) or (fin and p_ms < coalesce(bm, 2000000000));
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat)
  values (u, 'plane', 'full', p_key, 'normal', 1, case when fin or pb then 1 else 2 end, p_d,
          jsonb_build_object('d', p_d, 'ms', p_ms, 'dm', p_dm, 'c', case when fin then 1 else 0 end, 'pb', case when pb then 1 else 0 end));
  return json_build_object('ok', true, 'best', pb);
end $function$;

-- 3) 순위와 내 최고 --------------------------------------------------------------------
create function public.g3pn_best_board(p_period text)
 returns table(user_id uuid, name text, best integer, best_ms integer, clears integer, games integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, x.score, (x.stat ->> 'ms')::int ms, x.created_at from public.g3_practice x
             where x.game = 'plane' and x.created_at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.score, case when c.score = 1860 then c.ms end ms, c.created_at,
                    count(*) filter (where c.score = 1860) over (partition by c.user_id) k, count(*) over (partition by c.user_id) n
             from c order by c.user_id, c.score desc, (case when c.score = 1860 then c.ms end) asc nulls last, c.created_at)
  select p.id, coalesce(p.nick, p.username), b.score, b.ms, b.k::int, b.n::int from b join public.profiles p on p.id = b.user_id
  order by b.score desc, b.ms asc nulls last, b.created_at asc limit 50
$function$;

create function public.g3pn_my_best()
 returns table(best integer, best_ms integer, clears integer, games integer)
 language sql stable security definer set search_path to ''
as $function$
  select coalesce(max(y.score), 0)::int, min((y.stat ->> 'ms')::int) filter (where y.score = 1860), (count(*) filter (where y.score = 1860))::int, count(*)::int
  from public.g3_practice y where y.user_id = auth.uid() and y.game = 'plane'
$function$;

-- 4) 업적 받기 (서버에 남은 기록만 봄) ------------------------------------------------------
create function public.g3pn_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.score d, (y.stat ->> 'ms')::int ms, (y.stat ->> 'dm')::int dm, y.score = 1860 c from public.g3_practice y where y.user_id = u and y.game = 'plane'),
       st as (select count(*) plays, coalesce(max(d), 0) dist, coalesce(sum(d), 0) sumd, count(*) filter (where c) clears,
                     count(*) filter (where c and ms <= 80000) fast, count(*) filter (where c and dm <= 20) safe, count(*) filter (where c and dm = 0) perf from p),
       ok as (select a.id from public.achievements a, st where a.game = 'plane' and a.kind = 'auto' and (case a.metric
           when 'g3pn_play' then st.plays when 'g3pn_dist' then st.dist when 'g3pn_sumd' then st.sumd when 'g3pn_clear' then st.clears
           when 'g3pn_fast' then st.fast when 'g3pn_safe' then st.safe when 'g3pn_perf' then st.perf else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3pn_add(text, integer, integer, integer), public.g3pn_best_board(text), public.g3pn_my_best(), public.g3pn_claim() from public, anon;
grant execute on function public.g3pn_add(text, integer, integer, integer), public.g3pn_best_board(text), public.g3pn_my_best(), public.g3pn_claim() to authenticated;
grant execute on function public.g3pn_best_board(text) to anon;   -- 순위는 손님도 볼 수 있게

-- 5) 업적 13개 (합계 370P) ---------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('pn_first',   'plane', '비행기 완성',        '주익까지 단 비행기로 처음 날기',              'auto', 'g3pn_play',  1,      10, false, 2400),
  ('pn_play30',  'plane', '단골 조종사',        '완성 비행기로 모두 30번 날기',                'auto', 'g3pn_play',  30,     20, false, 2401),
  ('pn_600',     'plane', '주방 상공',          '완성 비행기로 600m 넘게 가기',                'auto', 'g3pn_dist',  600,    15, false, 2402),
  ('pn_door',    'plane', '현관문 밖으로',      '현관문을 지나 집 밖으로 나가기',              'auto', 'g3pn_dist',  900,    20, false, 2403),
  ('pn_1540',    'plane', '골목을 지나',        '마당과 골목을 지나 놀이터에 들어서기',        'auto', 'g3pn_dist',  1540,   30, false, 2404),
  ('pn_clear',   'plane', '놀이터 도착',        '1,860m를 끝까지 날아 완주하기',               'auto', 'g3pn_clear', 1,      40, false, 2405),
  ('pn_clear5',  'plane', '익숙한 항로',        '모두 5번 완주하기',                           'auto', 'g3pn_clear', 5,      25, false, 2406),
  ('pn_clear20', 'plane', '다락방 비행사',      '모두 20번 완주하기',                          'auto', 'g3pn_clear', 20,     40, false, 2407),
  ('pn_fast80',  'plane', '바람을 타고',        '80초 안에 완주하기',                          'auto', 'g3pn_fast',  1,      30, false, 2408),
  ('pn_safe',    'plane', '살살 날기',          '출발부터 받은 피해를 모두 더해 20 이하로 완주하기', 'auto', 'g3pn_safe', 1, 30, false, 2409),
  ('pn_sum20k',  'plane', '집 안 20km',         '완성 비행기로 모두 합쳐 20km 날기',           'auto', 'g3pn_sumd',  20000,  20, false, 2410),
  ('pn_sum100k', 'plane', '동네 한 바퀴 100km', '완성 비행기로 모두 합쳐 100km 날기',          'auto', 'g3pn_sumd',  100000, 40, false, 2411),
  ('pn_perfect', 'plane', '흠집 하나 없이',     '한 번도 다치지 않고 완주하기',                'auto', 'g3pn_perf',  1,      50, true,  2412);

-- 6) 상점 물건 16개 + 업적 보상 칭호 1개 (k = plane/view.js 의 PAINT·TRAIL 키) --------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('pnp_sky',    'pnpaint', '하늘 비행기',   60,  '{"k":"sky","tier":"rare"}', 1),
  ('pnp_mint',   'pnpaint', '박하 비행기',   60,  '{"k":"mint","tier":"rare"}', 2),
  ('pnp_plum',   'pnpaint', '자두 비행기',   80,  '{"k":"plum","tier":"rare"}', 3),
  ('pnp_lemon',  'pnpaint', '레몬 비행기',   80,  '{"k":"lemon","tier":"rare"}', 4),
  ('pnp_wood',   'pnpaint', '나무 비행기',   120, '{"k":"wood","tier":"epic"}', 5),
  ('pnp_peach',  'pnpaint', '복숭아 비행기', 120, '{"k":"peach","tier":"epic"}', 6),
  ('pnp_forest', 'pnpaint', '숲빛 비행기',   160, '{"k":"forest","tier":"epic"}', 7),
  ('pnp_night',  'pnpaint', '밤하늘 비행기', 220, '{"k":"night","tier":"legend"}', 8),
  ('pnp_cloud',  'pnpaint', '구름 비행기',   0,   '{"k":"cloud","lv":10,"tier":"epic"}', 910),
  ('pnp_gold',   'pnpaint', '황동 비행기',   0,   '{"k":"gold","lv":999,"ach":"pn_clear5","tier":"legend"}', 920),
  ('pnt_sky',    'pntrail', '하늘색 바람',   60,  '{"k":"sky","tier":"rare"}', 1),
  ('pnt_mint',   'pntrail', '박하 바람',     60,  '{"k":"mint","tier":"rare"}', 2),
  ('pnt_pink',   'pntrail', '벚꽃 바람',     100, '{"k":"pink","tier":"epic"}', 3),
  ('pnt_sunset', 'pntrail', '노을 바람',     140, '{"k":"sunset","tier":"epic"}', 4),
  ('pnt_violet', 'pntrail', '보랏빛 바람',   0,   '{"k":"violet","lv":15,"tier":"epic"}', 910),
  ('pnt_gold',   'pntrail', '금빛 바람',     0,   '{"k":"gold","lv":999,"ach":"pn_fast80","tier":"legend"}', 920),
  ('t_g3_pnpilot', 'title', '다락방 비행사', 0,   '{"t":"다락방 비행사","lv":999,"ach":"pn_clear20","tier":"legend"}', 991);

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'plane';                      -- 13 · 370
-- select kind, count(*) from public.items where kind in ('pnpaint', 'pntrail') group by 1;          -- 10 · 6
-- select proname, prosrc ~ 'plane', prosrc ~ 'crossword' from pg_proc where proname in ('stat_bump2', 'wrap_g3');  -- 모두 true · true
-- select has_function_privilege('anon', 'public.g3pn_best_board(text)', 'execute'), has_function_privilege('anon', 'public.g3pn_add(text, integer, integer, integer)', 'execute');  -- true · false

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('pnpaint', 'pntrail') or id = 't_g3_pnpilot';
-- delete from public.achievements where game = 'plane'; delete from public.g3_practice where game = 'plane';
-- drop function public.g3pn_add(text, integer, integer, integer), public.g3pn_best_board(text), public.g3pn_my_best(), public.g3pn_claim();
-- (체크 조건·stat_bump2·wrap_g3 는 plane 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
