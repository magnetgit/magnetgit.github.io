-- g3-31: 털뭉치 보더즈(board) 순위·전적·업적·상점 · 2026-12-23 (Claude) · 운영 적용 2026-12-23 12:57 KST(사용자 승인, 이 스레드 결정 카드 "실행하기")
-- ─────────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-23): "sql이랑 필요한것들도 서버에 연결해"
-- 더하는 것(새로 만듦)
--   · g3bd_add(p_key, p_map, p_md, p_n, p_place, p_sc, p_ms, p_st): 끝까지 내려간 한 판을 g3_practice 에 한 줄(로그인한 사람마다 자기 줄).
--     산, 대결 방식, 함께 달린 수(봇 포함), 도착 순서, 기술 점수, 걸린 시간(1/1000초), 판 통계(기술 수·넘어짐·완벽 착지·와이어·특기·회전).
--     둘 이상이 달렸으면 등수 = 도착 순서, 혼자 달렸으면 내 기록(점수나 시간)을 깼을 때만 1등 → 이미 있는 봇전 계산(_xp·_points·game_record, 하루 상한 포함)을 그대로 탐.
--     범위 확인: 산 5곳, 점수 0~200,000, 시간 40초~15분, 앞 기록과 30초 이상 간격.
--   · g3bd_best_board(p_period, p_map): 산별 순위(기술 점수 높은 순, 같으면 빠른 순). 손님도 볼 수 있게 anon 실행 권한
--   · g3bd_my_best(): 산별 내 최고 점수·가장 빠른 도착·판 수
--   · g3bd_claim(): 업적 받기
--   · 업적 15개(합계 335P, kind 'auto'), 상점 물건 17개(의상 6 · 모자 5 · 보드 6). 모두 겉모습만 바뀜. 캐릭터 6종은 누구나.
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_practice 의 game 체크에 'board', items_kind_check 에 'bdsuit','bdhat','bddeck'
--   · stat_bump2 의 게임 정규식에 board, wrap_g3 의 게임 배열에 'board'
--   g3_practice_add 는 건드리지 않음(board 는 g3bd_add 로만 들어감).
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
-- 주의: drop constraint 가 있어 Supabase 가 확인 창을 띄움(60초 안에 눌러야 함).
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의(2026-12-23 12:55 KST 에 읽음)와 같은지 ---------------
do $$
declare m_sb text; m_wr text;
begin
  select md5(prosrc) into m_sb from pg_proc where oid = 'public.stat_bump2'::regproc;
  select md5(prosrc) into m_wr from pg_proc where oid = 'public.wrap_g3'::regproc;
  if m_sb is distinct from '64eec55d7bfd989ddb641939325b8448' or m_wr is distinct from '5d679808ab62d5c2c53cf07b0639a44f' then
    raise exception '운영 정의가 바뀜: stat_bump2 %, wrap_g3 %. 다시 읽어 board 만 더할 것', m_sb, m_wr;
  end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_practice_game_check') is distinct from '88d07f0b238a1204d55a441610284478'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') is distinct from 'b23707fcc5d388641c882c3e9c7cd355' then
    raise exception '체크 조건이 바탕과 다름(다시 읽어 board 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3bd_') then raise exception 'g3bd_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'board' or id ~ '^bd_') then raise exception '털뭉치 보더즈 업적이 이미 있음'; end if;
  if exists (select 1 from public.items where id ~ '^bd[shd]_' or kind in ('bdsuit', 'bdhat', 'bddeck')) then raise exception '같은 이름의 물건이 이미 있음'; end if;
end $$;

-- 1) 체크 조건과 공용 함수 둘에 값만 더함(지금 운영 정의를 읽어 끝에 끼움) ---------------------
do $do$
declare d text; n int; tail text := $q$'::text])$q$;
  sb_old text := $q$|crossword|plane|lounge|zztest)$$q$;
  sb_new text := $q$|crossword|plane|board|lounge|zztest)$$q$;
  wr_old text := $q$'crossword', 'plane']) as game)$q$;
  wr_new text := $q$'crossword', 'plane', 'board']) as game)$q$;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'g3_practice_game_check';
  n := (length(d) - length(replace(d, tail, ''))) / length(tail);
  if n <> 1 then raise exception 'g3_practice_game_check 자리 % 번', n; end if;
  alter table public.g3_practice drop constraint g3_practice_game_check;
  execute 'alter table public.g3_practice add constraint g3_practice_game_check ' || replace(d, tail, $q$'::text, 'board'::text])$q$);

  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'items_kind_check';
  n := (length(d) - length(replace(d, tail, ''))) / length(tail);
  if n <> 1 then raise exception 'items_kind_check 자리 % 번', n; end if;
  alter table public.items drop constraint items_kind_check;
  execute 'alter table public.items add constraint items_kind_check ' || replace(d, tail, $q$'::text, 'bdsuit'::text, 'bdhat'::text, 'bddeck'::text])$q$);

  d := pg_get_functiondef('public.stat_bump2'::regproc);
  n := (length(d) - length(replace(d, sb_old, ''))) / length(sb_old);
  if n <> 1 then raise exception 'stat_bump2 자리 % 번', n; end if;
  execute replace(d, sb_old, sb_new);

  d := pg_get_functiondef('public.wrap_g3'::regproc);
  n := (length(d) - length(replace(d, wr_old, ''))) / length(wr_old);
  if n <> 1 then raise exception 'wrap_g3 자리 % 번', n; end if;
  execute replace(d, wr_old, wr_new);
end $do$;

-- 2) 한 판 기록 남기기 ----------------------------------------------------------------
create function public.g3bd_add(p_key text, p_map text, p_md integer, p_n integer, p_place integer, p_sc integer, p_ms integer, p_st jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); bs int; bm int; pb boolean; st jsonb;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if public.is_banned_now() then raise exception 'banned'; end if;
  if p_key is null or p_key !~ '^bd-[a-z0-9-]{6,40}$' or p_map is null or p_map not in ('pine', 'glacier', 'town', 'storm', 'onsen')
     or p_md is null or p_md not in (0, 1, 2) or p_n is null or p_n < 1 or p_n > 8 or p_place is null or p_place < 1 or p_place > p_n
     or p_sc is null or p_sc < 0 or p_sc > 200000 or p_ms is null or p_ms < 40000 or p_ms > 900000 then raise exception 'bad result'; end if;
  perform pg_advisory_xact_lock(hashtext('g3bd:' || u::text));
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = 'board' and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;
  if exists (select 1 from public.g3_practice r where r.user_id = u and r.created_at > now() - interval '30 seconds') then raise exception 'too fast'; end if;
  select max(y.score), min((y.stat ->> 'ms')::int) into bs, bm from public.g3_practice y where y.user_id = u and y.game = 'board' and y.mode = p_map;
  pb := p_sc > coalesce(bs, -1) or p_ms < coalesce(bm, 2000000000);
  st := jsonb_build_object('ms', p_ms, 'md', p_md, 'n', p_n, 'pl', p_place, 'pb', case when pb then 1 else 0 end,
    'tr',   least(999,  greatest(0, coalesce((p_st ->> 'tr')::int, 0))),
    'cr',   least(999,  greatest(0, coalesce((p_st ->> 'cr')::int, 0))),
    'pf',   least(999,  greatest(0, coalesce((p_st ->> 'pf')::int, 0))),
    'wire', least(9,    greatest(0, coalesce((p_st ->> 'wire')::int, 0))),
    'sp',   least(99,   greatest(0, coalesce((p_st ->> 'sp')::int, 0))),
    'spin', least(3600, greatest(0, coalesce((p_st ->> 'spin')::int, 0))));
  insert into public.g3_practice (user_id, game, mode, game_key, level, bots, rank, score, stat)
  values (u, 'board', p_map, p_key, 'normal', least(7, greatest(1, p_n - 1)),
          case when p_n >= 2 then p_place when pb then 1 else 2 end, p_sc, st);
  return json_build_object('ok', true, 'best', pb);
end $function$;

-- 3) 순위와 내 최고 --------------------------------------------------------------------
create function public.g3bd_best_board(p_period text, p_map text)
 returns table(user_id uuid, name text, best integer, best_ms integer, games integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, x.score, (x.stat ->> 'ms')::int ms, x.created_at from public.g3_practice x
             where x.game = 'board' and x.mode = p_map and x.created_at >= public.period_start(p_period)),
       b as (select c.user_id, max(c.score) sc, min(c.ms) ms, count(*) n, min(c.created_at) at from c group by c.user_id)
  select p.id, coalesce(p.nick, p.username), b.sc, b.ms, b.n::int from b join public.profiles p on p.id = b.user_id
  order by b.sc desc, b.ms asc, b.at asc limit 50
$function$;

create function public.g3bd_my_best()
 returns table(map text, best integer, best_ms integer, games integer)
 language sql stable security definer set search_path to ''
as $function$
  select y.mode, max(y.score)::int, min((y.stat ->> 'ms')::int), count(*)::int
  from public.g3_practice y where y.user_id = auth.uid() and y.game = 'board' group by y.mode
$function$;

-- 4) 업적 받기 (서버에 남은 기록만 봄) ------------------------------------------------------
create function public.g3bd_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.mode map, y.score sc, (y.stat ->> 'n')::int n, (y.stat ->> 'pl')::int pl, (y.stat ->> 'cr')::int cr, (y.stat ->> 'pf')::int pf,
                    (y.stat ->> 'wire')::int wire, (y.stat ->> 'sp')::int sp, (y.stat ->> 'spin')::int spin
             from public.g3_practice y where y.user_id = u and y.game = 'board'),
       st as (select count(*) plays, count(distinct map) maps, count(*) filter (where n >= 2 and pl = 1) wins, coalesce(max(sc), 0) best, coalesce(sum(sc), 0) sumsc,
                     coalesce(max(pf), 0) pf1, coalesce(sum(pf), 0) pfsum, coalesce(sum(wire), 0) wire, count(*) filter (where cr = 0) clean,
                     coalesce(max(spin), 0) spin, coalesce(sum(sp), 0) sp from p),
       ok as (select a.id from public.achievements a, st where a.game = 'board' and a.kind = 'auto' and (case a.metric
           when 'g3bd_play' then st.plays when 'g3bd_maps' then st.maps when 'g3bd_win' then st.wins when 'g3bd_best' then st.best when 'g3bd_sum' then st.sumsc
           when 'g3bd_pf1' then st.pf1 when 'g3bd_pfsum' then st.pfsum when 'g3bd_wire' then st.wire when 'g3bd_clean' then st.clean
           when 'g3bd_spin' then st.spin when 'g3bd_sp' then st.sp else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3bd_add(text, text, integer, integer, integer, integer, integer, jsonb), public.g3bd_best_board(text, text), public.g3bd_my_best(), public.g3bd_claim() from public, anon;
grant execute on function public.g3bd_add(text, text, integer, integer, integer, integer, integer, jsonb), public.g3bd_best_board(text, text), public.g3bd_my_best(), public.g3bd_claim() to authenticated;
grant execute on function public.g3bd_best_board(text, text) to anon;   -- 순위는 손님도 볼 수 있게

-- 5) 업적 15개 (합계 335P) ---------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('bd_first',   'board', '첫 활강',          '산 하나를 끝까지 내려가기',                       'auto', 'g3bd_play',  1,      10, false, 2500),
  ('bd_play10',  'board', '눈밭 단골',        '모두 10번 끝까지 내려가기',                       'auto', 'g3bd_play',  10,     10, false, 2501),
  ('bd_play50',  'board', '털뭉치 보더',      '모두 50번 끝까지 내려가기',                       'auto', 'g3bd_play',  50,     30, false, 2502),
  ('bd_maps',    'board', '다섯 산 정복',     '다섯 산을 모두 끝까지 내려가기',                  'auto', 'g3bd_maps',  5,      30, false, 2503),
  ('bd_win',     'board', '먼저 도착',        '둘 이상이 달린 판에서 가장 먼저 도착하기',        'auto', 'g3bd_win',   1,      15, false, 2504),
  ('bd_win10',   'board', '결승선 단골',      '가장 먼저 도착하기를 모두 10번',                  'auto', 'g3bd_win',   10,     30, false, 2505),
  ('bd_10k',     'board', '기술 좀 부리네',   '한 판에 기술 점수 10,000점',                      'auto', 'g3bd_best',  10000,  15, false, 2506),
  ('bd_30k',     'board', '눈 위의 곡예사',   '한 판에 기술 점수 30,000점',                      'auto', 'g3bd_best',  30000,  30, false, 2507),
  ('bd_sum',     'board', '점수 눈사태',      '기술 점수를 모두 합쳐 500,000점',                 'auto', 'g3bd_sum',   500000, 40, false, 2508),
  ('bd_pf5',     'board', '사뿐사뿐',         '한 판에 완벽한 착지 5번',                         'auto', 'g3bd_pf1',   5,      20, false, 2509),
  ('bd_pf100',   'board', '착지의 달인',      '완벽한 착지를 모두 100번',                        'auto', 'g3bd_pfsum', 100,    30, false, 2510),
  ('bd_wire',    'board', '줄타기 지름길',    '와이어 지름길을 끝까지 타기',                     'auto', 'g3bd_wire',  1,      20, false, 2511),
  ('bd_clean',   'board', '한 번도 안 넘어짐', '한 번도 넘어지지 않고 끝까지 내려가기',          'auto', 'g3bd_clean', 1,      25, false, 2512),
  ('bd_spin',    'board', '빙글빙글',         '한 번의 점프에서 두 바퀴(720도) 돌기',            'auto', 'g3bd_spin',  720,    10, false, 2513),
  ('bd_sp10',    'board', '특기 자랑',        '특기를 모두 10번 쓰기',                           'auto', 'g3bd_sp',    10,     20, false, 2514);

-- 6) 상점 물건 17개 (k = board/rider.js 의 SUIT·HAT·DECK 키). 기본(빨강·박하 파카, 고글·비니·없음, 붉은 산봉우리·푸른 물결)은 누구나 --------
insert into public.items (id, kind, name, price, data, sort) values
  ('bds_plaid',  'bdsuit', '나무꾼 체크',     60,  '{"k":"plaid","tier":"rare"}', 1),
  ('bds_berry',  'bdsuit', '산딸기 줄무늬',   80,  '{"k":"berry","tier":"rare"}', 2),
  ('bds_snow',   'bdsuit', '눈송이 스웨터',   120, '{"k":"snow","tier":"epic"}', 3),
  ('bds_dawn',   'bdsuit', '새벽 물들임',     180, '{"k":"dawn","tier":"epic"}', 4),
  ('bds_moss',   'bdsuit', '이끼 얼룩',       0,   '{"k":"moss","lv":10,"tier":"epic"}', 910),
  ('bds_star',   'bdsuit', '별밤 우주복',     0,   '{"k":"star","lv":999,"ach":"bd_maps","tier":"legend"}', 920),
  ('bdh_muff',   'bdhat',  '귀마개',          60,  '{"k":"muff","tier":"rare"}', 1),
  ('bdh_cap',    'bdhat',  '귀달이 모자',     80,  '{"k":"cap","tier":"rare"}', 2),
  ('bdh_helmet', 'bdhat',  '둥근 헬멧',       120, '{"k":"helmet","tier":"epic"}', 3),
  ('bdh_flower', 'bdhat',  '눈꽃 화관',       200, '{"k":"flower","tier":"legend"}', 4),
  ('bdh_crown',  'bdhat',  '얼음 왕관',       0,   '{"k":"crown","lv":999,"ach":"bd_win10","tier":"legend"}', 920),
  ('bdd_check',  'bddeck', '장기판',          60,  '{"k":"check","tier":"rare"}', 1),
  ('bdd_leafy',  'bddeck', '단풍잎',          80,  '{"k":"leafy","tier":"rare"}', 2),
  ('bdd_aurora', 'bddeck', '오로라',          140, '{"k":"aurora","tier":"epic"}', 3),
  ('bdd_moon',   'bddeck', '달토끼',          200, '{"k":"moon","tier":"legend"}', 4),
  ('bdd_fire',   'bddeck', '불꽃 꼬리',       0,   '{"k":"fire","lv":15,"tier":"epic"}', 910),
  ('bdd_ice',    'bddeck', '얼음 결정',       0,   '{"k":"ice","lv":999,"ach":"bd_pf100","tier":"legend"}', 920);

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'board';                      -- 15 · 335
-- select kind, count(*) from public.items where kind in ('bdsuit', 'bdhat', 'bddeck') group by 1;   -- 6 · 5 · 6
-- select proname, prosrc ~ 'board', prosrc ~ 'plane' from pg_proc where proname in ('stat_bump2', 'wrap_g3');  -- 모두 true · true
-- select has_function_privilege('anon', 'public.g3bd_best_board(text, text)', 'execute'), has_function_privilege('anon', 'public.g3bd_claim()', 'execute');  -- true · false

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('bdsuit', 'bdhat', 'bddeck');
-- delete from public.achievements where game = 'board'; delete from public.g3_practice where game = 'board';
-- drop function public.g3bd_add(text, text, integer, integer, integer, integer, integer, jsonb), public.g3bd_best_board(text, text), public.g3bd_my_best(), public.g3bd_claim();
-- (체크 조건·stat_bump2·wrap_g3 는 board 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
