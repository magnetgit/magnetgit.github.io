-- 실행됨 2026-12-25 21:47 KST (사용자가 21:46 카드로 승인). 다시 실행하면 안전장치가 막음
-- g3-45: 눈고개 수비대(snowdef) 서버 기록·순위·업적·상점 · 2026-12-25 만듦 (Claude)
-- ────────────────────────────────────────────────────────────────────────
-- 바탕: 도깨비 야시장 핀볼(g3-42)과 같은 방식. 한 웨이브 넘게 막은 판이 끝나면 로그인한 사람의 g3_practice 에 한 줄.
--   p_game 'snowdef', p_mode 'a1'(혼자 하는 게임), p_level 'normal', p_bots 1, p_rank 는 서버가 정함(내 최고를 넘으면 1, 아니면 2), p_score = 돌파한 웨이브,
--   p_stat {k 방어에서 잡은 몹, b 세운 타워, bo 잡은 설인 대장, bl 부순 적 건물, cl 성문이 멀쩡한 채 이긴 방어, t 게임 안 시간(초), v 갈래를 고른 타워 종류}
-- 더하는 것: g3sd_best_board(순위, 손님도 봄) · g3sd_my_best() · g3sd_claim()(업적 받기) · 업적 13개(합계 360P) · 상점 품목 sdlamp 4 · sdpad 4 · sdtrail 4
-- 바꾸는 것(값만 더함, 로직은 그대로): g3_practice 의 game 체크, g3_practice_add 의 게임 목록 + 눈고개 수비대 범위 확인 한 덩어리,
--   stat_bump2 의 게임 정규식, wrap_g3 의 게임 배열, items_kind_check 에 'sdlamp','sdpad','sdtrail'
-- ★ 안전장치: 실행하는 그 순간의 운영 정의를 읽어 자리에만 값을 끼움. 끼울 자리가 정확히 한 군데가 아니거나 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
-- 주의: drop constraint 가 있어 Supabase 가 확인 창을 띄울 수 있음. 되돌리기·확인은 맨 아래 주석.
-- ────────────────────────────────────────────────────────────────────────
begin;

do $do$
declare
  src text; nsrc text; n int; anchor text; blk text; def text; c record; tail text := $q$'::text])$q$;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3sd_') then raise exception 'g3sd_ 함수가 이미 있음(이미 적용됐는지 확인)'; end if;
  if exists (select 1 from public.achievements where game = 'snowdef' or id ~ '^sd_') then raise exception '눈고개 수비대 업적이 이미 있음'; end if;
  if exists (select 1 from public.items where id ~ '^sd[lpt]_' or kind in ('sdlamp', 'sdpad', 'sdtrail')) then raise exception '같은 이름의 품목이 이미 있음'; end if;

  -- (가) 체크 조건 둘: 끝에 값만 붙임
  for c in select * from (values ('g3_practice', 'g3_practice_game_check', $q$'::text, 'snowdef'::text])$q$, 'snowdef'),
      ('items', 'items_kind_check', $q$'::text, 'sdlamp'::text, 'sdpad'::text, 'sdtrail'::text])$q$, 'sdlamp')) v(t, k, w, has) loop
    select pg_get_constraintdef(o.oid) into def from pg_constraint o where o.conname = c.k and o.connamespace = 'public'::regnamespace;
    if def is null then raise exception '% 없음', c.k; end if;
    if position('''' || c.has || '''' in def) > 0 then raise exception '%에 이미 % 값이 있음', c.k, c.has; end if;
    n := (length(def) - length(replace(def, tail, ''))) / length(tail);
    if n <> 1 then raise exception '% 모양이 예상과 다름(자리 % 번): %', c.k, n, def; end if;
    execute format('alter table public.%I drop constraint %I', c.t, c.k);
    execute format('alter table public.%I add constraint %I ', c.t, c.k) || replace(def, tail, c.w);
  end loop;

  -- (나) g3_practice_add: 게임 목록에 'snowdef' + 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ '''snowdef''' then raise exception 'g3_practice_add 에 이미 snowdef 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'snowdef')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key)$q$;
  n := (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor);
  if n <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)가 % 군데', n; end if;
  -- snowdef/game.js 의 srvSave() 와 같음. 웨이브 하나에 방어와 공격을 합쳐 실제로 100초 넘게 걸리므로 45초를 아래쪽 한도로 둠(게임 안 시간, 배속이어도 같음).
  blk := $b$  if p_game = 'snowdef' then
    if coalesce(p_mode, '') <> 'a1' or p_bots <> 1 or p_level <> 'normal' or p_score > 200
       or exists (select 1 from unnest(array['k', 'b', 'bo', 'bl', 'cl', 't', 'v']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,6}$') then raise exception 'bad result'; end if;
    if p_score < 1 or (st ->> 't')::int < p_score * 45 or (st ->> 'k')::int > (p_score + 1) * 400 or (st ->> 'k')::int < p_score * 3
       or (st ->> 'bl')::int < p_score * 2 or (st ->> 'bl')::int > (p_score + 1) * 30 or (st ->> 'cl')::int > p_score + 1
       or (st ->> 'bo')::int > p_score or ((st ->> 'bo')::int > 0 and p_score < 7) or (st ->> 'v')::int > 8
       or (st ->> 'b')::int < p_score or (st ->> 'b')::int > (p_score + 1) * 35 then raise exception 'bad result'; end if;
    -- 내 최고 웨이브를 넘으면 1(갱신), 아니면 2
    p_rank := case when p_score > coalesce((select max(y.score) from public.g3_practice y where y.user_id = u and y.game = 'snowdef'), 0) then 1 else 2 end;
  end if;
$b$;
  execute replace(nsrc, anchor, blk || anchor);

  -- (다) stat_bump2: 정규식에 snowdef
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ '\|snowdef\|' then raise exception 'stat_bump2 에 이미 snowdef 이 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|snowdef|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'snowdef'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ '''snowdef''' then raise exception 'wrap_g3 에 이미 snowdef 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'snowdef']) as game$q$);
end $do$;

-- 1) 멀리 간 순위. best = 가장 멀리 막아 낸 웨이브, kills = 잡은 몹 합계, games = 판 수 ----------------
create function public.g3sd_best_board(p_period text)
returns table(user_id uuid, name text, best integer, kills integer, games integer)
language sql stable security definer set search_path = '' as $$
  with b as (select y.user_id, max(y.score)::int m, sum(coalesce((y.stat ->> 'k')::int, 0))::int k, count(*)::int g
             from public.g3_practice y where y.game = 'snowdef' and y.created_at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), b.m, b.k, b.g from b join public.profiles p on p.id = b.user_id
  order by 3 desc, 4 desc, 5 desc limit 50
$$;
revoke all on function public.g3sd_best_board(text) from public;
grant execute on function public.g3sd_best_board(text) to anon, authenticated;

create function public.g3sd_my_best()
returns table(best integer)
language sql stable security definer set search_path = '' as $$
  select coalesce(max(y.score), 0)::int from public.g3_practice y where y.user_id = auth.uid() and y.game = 'snowdef'
$$;
revoke all on function public.g3sd_my_best() from public;
grant execute on function public.g3sd_my_best() to authenticated;

-- 2) 업적 받기(서버 기록만 봄) ---------------------------------------------------------------------
create function public.g3sd_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with p as (select y.score, coalesce((y.stat ->> 'k')::int, 0) k, coalesce((y.stat ->> 'bo')::int, 0) bo, coalesce((y.stat ->> 'bl')::int, 0) bl,
                    coalesce((y.stat ->> 'cl')::int, 0) cl, coalesce((y.stat ->> 'v')::int, 0) v
             from public.g3_practice y where y.user_id = u and y.game = 'snowdef'),
       st as (select count(*) plays, coalesce(max(score), 0) best, coalesce(sum(k), 0) sumk, coalesce(sum(bo), 0) sumbo,
                     coalesce(sum(bl), 0) sumbl, coalesce(max(cl), 0) maxcl, coalesce(max(v), 0) maxv from p),
       ok as (select a.id from public.achievements a, st where a.game = 'snowdef' and a.kind = 'auto' and (case a.metric
           when 'g3sd_play' then st.plays when 'g3sd_best' then st.best when 'g3sd_sumk' then st.sumk when 'g3sd_boss' then st.sumbo
           when 'g3sd_bld' then st.sumbl when 'g3sd_gate' then st.maxcl when 'g3sd_var' then st.maxv else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;
revoke all on function public.g3sd_claim() from public, anon;
grant execute on function public.g3sd_claim() to authenticated;

-- 3) 업적 13개 (합계 360P) -----------------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('sd_first',  'snowdef', '첫 눈고개',         '첫 웨이브를 돌파하고 판 마치기',                     'auto', 'g3sd_play', 1,    10, false, 2900),
  ('sd_play20', 'snowdef', '산장 지킴이',       '첫 웨이브를 돌파한 판 20번 마치기',                  'auto', 'g3sd_play', 20,   20, false, 2901),
  ('sd_w5',     'snowdef', '다섯 고비',         '한 판에서 5웨이브 돌파하기',                         'auto', 'g3sd_best', 5,    15, false, 2902),
  ('sd_w10',    'snowdef', '열 고비',           '한 판에서 10웨이브 돌파하기',                        'auto', 'g3sd_best', 10,   30, false, 2903),
  ('sd_w15',    'snowdef', '눈보라를 뚫고',     '한 판에서 15웨이브 돌파하기',                        'auto', 'g3sd_best', 15,   40, false, 2904),
  ('sd_w20',    'snowdef', '고갯길의 전설',     '한 판에서 20웨이브 돌파하기',                        'auto', 'g3sd_best', 20,   50, false, 2905),
  ('sd_kill',   'snowdef', '천 마리째',         '방어에서 몹을 모두 합쳐 1,000마리 잡기',             'auto', 'g3sd_sumk', 1000, 20, false, 2906),
  ('sd_boss1',  'snowdef', '설인 대장과 맞서다', '방어에서 설인 대장 잡기',                           'auto', 'g3sd_boss', 1,    20, false, 2907),
  ('sd_boss10', 'snowdef', '설인 사냥꾼',       '설인 대장을 모두 합쳐 10번 잡기',                    'auto', 'g3sd_boss', 10,   30, false, 2908),
  ('sd_bld',    'snowdef', '얼음을 부수는 자',  '적 건물을 모두 합쳐 100채 부수기',                   'auto', 'g3sd_bld',  100,  20, false, 2909),
  ('sd_gate',   'snowdef', '흠집 없는 성문',    '한 판에서 성문이 멀쩡한 채로 방어 10번 이기기',      'auto', 'g3sd_gate', 10,   30, false, 2910),
  ('sd_var',    'snowdef', '갈래의 달인',       '한 판에서 타워 다섯 종류의 갈래 고르기',             'auto', 'g3sd_var',  5,    25, false, 2911),
  ('sd_w30',    'snowdef', '겨울이 물러가다',   '한 판에서 30웨이브 돌파하기',                        'auto', 'g3sd_best', 30,   50, true,  2920)
on conflict (id) do nothing;

-- 4) 상점 품목 (k = snowdef/view.js 의 LAMPS·PADS·TRAILS 키). 기본(classic)은 품목 없이 누구나, 겉모습만 바뀜 -------
insert into public.items (id, kind, name, price, data, sort) values
  ('sdl_sky',    'sdlamp',  '하늘빛 등불',   80,  '{"k":"sky","tier":"rare"}', 1),
  ('sdl_moss',   'sdlamp',  '숲빛 등불',     80,  '{"k":"moss","tier":"rare"}', 2),
  ('sdl_pink',   'sdlamp',  '벚꽃빛 등불',   140, '{"k":"pink","tier":"epic"}', 3),
  ('sdl_violet', 'sdlamp',  '오로라 등불',   0,   '{"k":"violet","lv":999,"ach":"sd_w15","tier":"legend"}', 920),
  ('sdp_birch',  'sdpad',   '자작나무 받침', 60,  '{"k":"birch","tier":"rare"}', 1),
  ('sdp_stone',  'sdpad',   '돌 받침',       100, '{"k":"stone","tier":"rare"}', 2),
  ('sdp_walnut', 'sdpad',   '금테 호두 받침', 180, '{"k":"walnut","tier":"epic"}', 3),
  ('sdp_night',  'sdpad',   '별밤 받침',     0,   '{"k":"night","lv":10,"tier":"epic"}', 910),
  ('sdt_petal',  'sdtrail', '벚꽃 발자취',   80,  '{"k":"petal","tier":"rare"}', 1),
  ('sdt_leaf',   'sdtrail', '단풍 발자취',   80,  '{"k":"leaf","tier":"rare"}', 2),
  ('sdt_star',   'sdtrail', '별가루 발자취', 180, '{"k":"star","tier":"epic"}', 3),
  ('sdt_glow',   'sdtrail', '반딧불 발자취', 0,   '{"k":"glow","lv":999,"ach":"sd_gate","tier":"legend"}', 920)
on conflict (id) do nothing;

commit;

-- 확인 -----------------------------------------------------------------------
-- select pg_get_constraintdef(oid) ~ 'snowdef' from pg_constraint where conname = 'g3_practice_game_check';        -- true
-- select proname, prosrc ~ 'snowdef' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');   -- 모두 true
-- select count(*), sum(points) from public.achievements where game = 'snowdef';                                    -- 13 · 360
-- select kind, count(*) from public.items where kind in ('sdlamp', 'sdpad', 'sdtrail') group by 1;                 -- 4 · 4 · 4
-- 되돌리기 ---------------------------------------------------------------------
-- begin; delete from public.items where kind in ('sdlamp', 'sdpad', 'sdtrail'); delete from public.achievements where game = 'snowdef';
-- delete from public.g3_practice where game = 'snowdef';
-- drop function public.g3sd_claim(); drop function public.g3sd_my_best(); drop function public.g3sd_best_board(text); commit;
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 의 snowdef 값은 남아도 다른 게임에 영향 없음)
