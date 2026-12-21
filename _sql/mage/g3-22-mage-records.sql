-- g3-22: 견습 마법사의 할로윈 밤(mage) 기록·업적·상점 · 2026-12-21 (Claude) · 실행됨 2026-12-21 17:01 KST(수한님 카드 승인, Supabase 커넥터)
-- ────────────────────────────────────────────────────────────────────────
-- 바탕: 이 게임은 사람끼리 겨루는 게임이 아니라 다 같이 새벽까지 버티는 게임이라, 한 판을 "밤과 겨룬 한 판"으로 봅니다.
--   한 판이 끝나면 로그인한 사람마다 g3_practice 에 한 줄(봇전 칸과 같은 자리):
--     p_game 'mage', p_mode '<맵 0~3>-<난이도 1~3>-<5|10분>', p_bots 1(= 밤), p_rank 1(새벽까지 버팀)·2(쓰러짐),
--     p_level easy·normal·hard(난이도), p_score 내 점수, p_stat {w 버팀 0·1, t 버틴 초, k 처치, n 같이 한 자리 수 1~4, tp 만든 마법 최고 등급 0~9, mk 만든 조합 수}
--   그래서 경험치·포인트·마이페이지 전적은 이미 있는 봇전 계산(_xp·_points·game_record)을 그대로 탑니다(하루 상한 300 경험치도 같음). 새 계산 없음.
-- 더하는 것(새로 만듦)
--   · g3mg_claim(업적 받기), g3mg_best_board(높은 점수 기록 판, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 14개(합계 395P, kind='auto', metric 'g3mg_…'), 상점 품목(mgrobe 망토·모자 8 · mgtrail 발자국 빛 8), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_practice 의 game 체크에 'mage', items_kind_check 에 'mgrobe','mgtrail'
--   · g3_practice_add 의 게임 목록에 'mage' + 마법사 결과 범위 확인 한 덩어리
--   · stat_bump2 의 게임 정규식에 mage, wrap_g3 의 게임 배열에 'mage'
--   · mage_run_end(이 게임 전용, g3 mage-1): 가장 높은 점수 상한 2000 → 60000 (별가루 계산은 그대로: 점수/5, 한 판 최대 400)
-- ★ 안전장치: 정의 전체를 다시 쓰지 않고 "실행하는 그 순간의 운영 정의"를 읽어 자리에만 값을 끼웁니다.
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 mage 가 있거나, g3mg_ 함수가 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
--   (만든 바탕: 2026-12-21 운영 정의. 체크 끝 값 'quiz'·'qzplate'. 값 끼워 넣는 방식이라 다른 게임이 먼저 들어가도 됨)
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 다른 새 게임 SQL 과 동시에 돌리지 말고 하나씩.
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $$
declare
  src text; nsrc text; n int; anchor text; blk text; r record; def text; ndef text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3mg_') then
    raise exception 'g3mg_ 함수가 이미 있음(이미 적용됐는지 확인)';
  end if;

  -- (가) 체크 조건 2개
  n := 0;
  for r in select c.conname, c.conrelid::regclass as tbl, pg_get_constraintdef(c.oid) as def from pg_constraint c
           where c.conname in ('g3_practice_game_check', 'items_kind_check') and c.connamespace = 'public'::regnamespace loop
    n := n + 1; def := r.def;
    if def ~ '''(mage|mgrobe|mgtrail)''' then raise exception '체크 조건에 이미 마법사 값이 있음: % %', r.conname, def; end if;
    if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then raise exception '체크 조건 모양이 예상과 다름: % %', r.conname, def; end if;
    if r.conname = 'items_kind_check' then
      if def !~ 'qzplate' then raise exception 'items_kind_check 에 qzplate 가 없음(바탕과 다름): %', def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'mgrobe'::text, 'mgtrail'::text])$q$);
    else
      if def !~ 'quiz' then raise exception '% 에 quiz 가 없음(바탕과 다름): %', r.conname, def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'mage'::text])$q$);
    end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, ndef);
  end loop;
  if n <> 2 then raise exception '체크 조건 2개 중 % 개만 있음', n; end if;

  -- (나) g3_practice_add: 게임 목록에 'mage' + 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''mage''' then raise exception 'g3_practice_add 에 이미 mage 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'mage')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;$q$;
  if (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)를 찾지 못함'; end if;
  -- mage/game.js 의 srvRun() 과 같음. 버틴 판(w=1)은 끝까지(분×60초) 버텨야 하고 rank 1, 쓰러진 판은 rank 2
  blk := $b$  if p_game = 'mage' then
    if coalesce(p_mode, '') !~ '^[0-3]-[123]-(5|10)$' or p_bots <> 1 or p_rank > 2 or p_score > 60000
       or p_level <> (case split_part(p_mode, '-', 2) when '1' then 'easy' when '2' then 'normal' else 'hard' end)
       or exists (select 1 from unnest(array['w', 't', 'k', 'n', 'tp', 'mk']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,5}$') then raise exception 'bad result'; end if;
    if (st ->> 'w')::int > 1 or ((st ->> 'w') = '1') <> (p_rank = 1)
       or (st ->> 't')::int > split_part(p_mode, '-', 3)::int * 60 + 5
       or ((st ->> 'w') = '1' and (st ->> 't')::int < split_part(p_mode, '-', 3)::int * 60 - 3)
       or (st ->> 'k')::int > 40000 or (st ->> 'n')::int not between 1 and 4 or (st ->> 'tp')::int > 9 or (st ->> 'mk')::int > 99 then raise exception 'bad result'; end if;
  end if;
$b$;
  nsrc := replace(nsrc, anchor, blk || anchor);
  execute nsrc;

  -- (다) stat_bump2: 정규식에 mage
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|mage\|' then raise exception 'stat_bump2 에 이미 mage 가 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|mage|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'mage'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''mage''' then raise exception 'wrap_g3 에 이미 mage 가 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'mage']) as game$q$);

  -- (마) mage_run_end: 가장 높은 점수 상한 2000 → 60000 (자리 한 군데만)
  src := pg_get_functiondef('public.mage_run_end(integer, integer, boolean, integer[], integer[], integer)'::regprocedure);
  anchor := 'best=greatest(best,least(greatest(coalesce(p_score,0),0),2000))';
  if (length(src) - length(replace(src, anchor, ''))) / length(anchor) <> 1 then raise exception 'mage_run_end 의 점수 상한 자리를 찾지 못함'; end if;
  execute replace(src, anchor, 'best=greatest(best,least(greatest(coalesce(p_score,0),0),60000))');
end $$;

-- 1) 높은 점수 기록 판. best = 한 판 최고 점수, dawns = 새벽까지 버틴 판 수 --------------------------------------
create or replace function public.g3mg_best_board(p_period text)
returns table(user_id uuid, name text, best integer, dawns integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, count(*) filter (where y.rank = 1)::int w, count(*)::int g
             from public.g3_practice y where y.game = 'mage' and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.w, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;

-- 2) 업적 받기 (g3_practice 의 mage 기록 + 이 게임 진행 기록 mage_prog 의 도감·이야기 쪽지) ----------------------------
create or replace function public.g3mg_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.rank, y.score, y.mode, y.level, y.stat from public.g3_practice y where y.user_id = u and y.game = 'mage' and y.score <= 60000),
       g as (select coalesce(array_length(m.dex, 1), 0) dex, coalesce(array_length(m.lore, 1), 0) lore from public.mage_prog m where m.uid = u
             union all select 0, 0 limit 1),
       st as (select count(*) plays, count(*) filter (where rank = 1) dawns,
         count(*) filter (where rank = 1 and level = 'hard') hardw,
         count(*) filter (where rank = 1 and split_part(mode, '-', 3) = '10') longw,
         count(distinct split_part(mode, '-', 1)) filter (where rank = 1) mapw,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'n')::int, 1) >= 3) teamw,
         coalesce(sum((stat ->> 'k')::int), 0) ksum, coalesce(max((stat ->> 'k')::int), 0) kbest,
         coalesce(max(score), 0) best, coalesce(max((stat ->> 'tp')::int), 0) tp from p),
       ok as (select a.id from public.achievements a, st, (select max(dex) dex, max(lore) lore from g) gg where a.game = 'mage' and a.kind = 'auto' and (case a.metric
           when 'g3mg_play' then st.plays when 'g3mg_dawns' then st.dawns when 'g3mg_hardw' then st.hardw when 'g3mg_longw' then st.longw
           when 'g3mg_mapw' then st.mapw when 'g3mg_teamw' then st.teamw when 'g3mg_ksum' then st.ksum when 'g3mg_kbest' then st.kbest
           when 'g3mg_best' then st.best when 'g3mg_tp' then st.tp when 'g3mg_dex' then gg.dex when 'g3mg_lore' then gg.lore else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;

revoke all on function public.g3mg_claim(), public.g3mg_best_board(text) from public, anon;
grant execute on function public.g3mg_claim(), public.g3mg_best_board(text) to authenticated;
grant execute on function public.g3mg_best_board(text) to anon;

-- 3) 업적 14개 (합계 395P) --------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('mg_first',  'mage', '첫 할로윈 밤',     '견습 마법사로 한 판 끝까지 하기',                       'auto', 'g3mg_play',  1,     10, false, 1800),
  ('mg_dawn1',  'mage', '첫 새벽',          '처음으로 새벽까지 버티기',                              'auto', 'g3mg_dawns', 1,     15, false, 1801),
  ('mg_dawn10', 'mage', '새벽 단골',        '새벽까지 10번 버티기',                                  'auto', 'g3mg_dawns', 10,    30, false, 1802),
  ('mg_hard',   'mage', '무서운 밤',        '어려움 난이도에서 새벽까지 버티기',                     'auto', 'g3mg_hardw', 1,     30, false, 1803),
  ('mg_long',   'mage', '기나긴 밤',        '10분 판에서 새벽까지 버티기',                           'auto', 'g3mg_longw', 1,     25, false, 1804),
  ('mg_maps',   'mage', '네 곳의 새벽',     '맵 네 곳에서 모두 새벽까지 버티기',                     'auto', 'g3mg_mapw',  4,     40, false, 1805),
  ('mg_team',   'mage', '다 함께 새벽',     '셋 넘게 같이 한 판에서 새벽까지 버티기',                'auto', 'g3mg_teamw', 1,     20, false, 1806),
  ('mg_k20k',   'mage', '사탕 도둑 퇴치반', '모두 합쳐 몹 2만 마리 물리치기',                        'auto', 'g3mg_ksum',  20000, 30, false, 1807),
  ('mg_k3000',  'mage', '한밤의 폭풍',      '한 판에서 몹 3000마리 물리치기',                        'auto', 'g3mg_kbest', 3000,  25, false, 1808),
  ('mg_5000',   'mage', '오천 점 마법사',   '한 판에서 5000점 넘기',                                 'auto', 'g3mg_best',  5000,  25, false, 1809),
  ('mg_dex10',  'mage', '조합 공부',        '도감에 조합 10가지 남기기',                             'auto', 'g3mg_dex',   10,    25, false, 1810),
  ('mg_dex30',  'mage', '조합 박사',        '도감에 조합 30가지 남기기',                             'auto', 'g3mg_dex',   30,    40, false, 1811),
  ('mg_lore',   'mage', '밤의 이야기꾼',    '이야기 쪽지 8장 모두 모으기',                           'auto', 'g3mg_lore',  8,     35, false, 1812),
  ('mg_trans',  'mage', '초월한 견습생',    '초월 등급 마법 만들기',                                 'auto', 'g3mg_tp',    9,     45, true,  1820)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 4) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 mage/game.js 의 CAT 과 같음, 기본 'classic' 은 품목 없음) ---------------
insert into public.items (id, kind, name, price, data, sort) values
  ('mgr_night',   'mgrobe',  '한밤 남색 망토',   80,  '{"k":"night","tier":"rare"}', 1),
  ('mgr_pumpkin', 'mgrobe',  '호박 주황 망토',   100, '{"k":"pumpkin","tier":"rare"}', 2),
  ('mgr_ghost',   'mgrobe',  '유령 하양 망토',   120, '{"k":"ghost","tier":"rare"}', 3),
  ('mgr_candy',   'mgrobe',  '사탕 분홍 망토',   160, '{"k":"candy","tier":"epic"}', 4),
  ('mgr_forest',  'mgrobe',  '숲 초록 망토',     160, '{"k":"forest","tier":"epic"}', 5),
  ('mgr_star',    'mgrobe',  '별빛 보라 망토',   260, '{"k":"star","tier":"legend"}', 6),
  ('mgr_moon',    'mgrobe',  '달빛 은색 망토',   0,   '{"k":"moon","lv":20,"tier":"epic"}', 910),
  ('mgr_witch',   'mgrobe',  '대마녀의 망토',    0,   '{"k":"witch","lv":999,"ach":"mg_dawn10","tier":"legend"}', 920),
  ('mgt_ember',   'mgtrail', '불씨 발자국',      60,  '{"k":"ember","tier":"rare"}', 1),
  ('mgt_frost',   'mgtrail', '서리 발자국',      80,  '{"k":"frost","tier":"rare"}', 2),
  ('mgt_petal',   'mgtrail', '꽃잎 발자국',      100, '{"k":"petal","tier":"rare"}', 3),
  ('mgt_candy',   'mgtrail', '사탕 발자국',      140, '{"k":"candy","tier":"epic"}', 4),
  ('mgt_star',    'mgtrail', '별가루 발자국',    200, '{"k":"star","tier":"epic"}', 5),
  ('mgt_bat',     'mgtrail', '박쥐 그림자',      260, '{"k":"bat","tier":"legend"}', 6),
  ('mgt_moon',    'mgtrail', '달빛 발자국',      0,   '{"k":"moon","lv":15,"tier":"epic"}', 910),
  ('mgt_dawn',    'mgtrail', '새벽빛 발자국',    0,   '{"k":"dawn","lv":999,"ach":"mg_maps","tier":"legend"}', 920),
  ('t_g3_mgdawn', 'title',   '새벽을 부르는 고양이', 0, '{"t":"새벽을 부르는 고양이","lv":999,"ach":"mg_maps","tier":"legend"}', 987),
  ('t_g3_mgtrans','title',   '초월 견습생',      0,   '{"t":"초월 견습생","lv":999,"ach":"mg_trans","tier":"gold"}', 988)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'mage';                                 -- 14 · 395
-- select kind, count(*) from public.items where kind in ('mgrobe', 'mgtrail') group by 1;                      -- 8 · 8
-- select id from public.items where id in ('t_g3_mgdawn', 't_g3_mgtrans');                                    -- 2줄
-- select proname from pg_proc where proname ~ '^g3mg_' order by 1;                                             -- best_board, claim
-- select conname, pg_get_constraintdef(oid) ~ 'mage|mgrobe' from pg_constraint where conname in ('items_kind_check', 'g3_practice_game_check');  -- true · true
-- select proname, prosrc ~ 'mage', prosrc ~ 'quiz' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');  -- 모두 true · true
-- select prosrc ~ '60000' from pg_proc where proname = 'mage_run_end';                                       -- true
-- select has_function_privilege('anon', 'public.g3mg_best_board(text)', 'execute');                          -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('mgrobe', 'mgtrail') or id in ('t_g3_mgdawn', 't_g3_mgtrans');
-- delete from public.achievements where game = 'mage';          -- user_achievements 는 on delete cascade
-- delete from public.g3_practice where game = 'mage';
-- drop function public.g3mg_claim(), public.g3mg_best_board(text);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3·mage_run_end 는 mage 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
