-- 포인트 더 쉽게 모으기 + 테마 상품 (요트 다이스·원카드 공통, Supabase SQL Editor에서 한 번 실행)
-- 포인트는 저장하지 않고 기록에서 매번 계산하므로, 바꾸면 지금까지의 판에도 그대로 적용된다.
--   온라인 판(요트·원카드 각각): 참가 3P + 1등 15P / 2등 7P(3명 이상) / 3등 3P(4명 이상)
--   매일 첫 온라인 판: 하루에 한 번 10P (요트·원카드 합쳐서)
--   봇전 승리: 쉬움 2P · 보통 3P · 어려움 5P, 게임마다 하루 최대 20P
create or replace function public._points(uid uuid) returns json
language sql stable security definer set search_path = '' as $$
  with yr as (select rank, players, played_at from public.results where user_id = uid),
       orr as (select rank, players, played_at from public.oc_results where user_id = uid),
       y as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from yr),
       o as (select count(*)::int g, count(*) filter (where rank = 1)::int w,
                    coalesce(sum(3 + case rank when 1 then 15 when 2 then (case when players >= 3 then 7 else 0 end)
                                     when 3 then (case when players >= 4 then 3 else 0 end) else 0 end), 0)::int p from orr),
       d as (select count(distinct (played_at at time zone 'Asia/Seoul')::date)::int n from (select played_at from yr union all select played_at from orr) x),
       b as (select coalesce(sum(least(20, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 2 when 'normal' then 3 else 5 end) p
               from public.practice where user_id = uid and kind = 'bot' and result = 'win' group by 1) x),
       ob as (select coalesce(sum(least(20, p)), 0)::int n from (
               select date_trunc('day', created_at at time zone 'Asia/Seoul') d,
                      sum(case level when 'easy' then 2 when 'normal' then 3 else 5 end) p
               from public.oc_practice where user_id = uid and rank = 1 group by 1) x),
       a as (select coalesce(sum(ac.points), 0)::int n from public.user_achievements ua join public.achievements ac on ac.id = ua.ach_id where ua.user_id = uid),
       s as (select coalesce(sum(i.price), 0)::int n from public.owned o join public.items i on i.id = o.item_id where o.user_id = uid)
  select json_build_object(
    'wins', y.w, 'games', y.g, 'win_pts', y.p, 'bot_pts', b.n,
    'oc_wins', o.w, 'oc_games', o.g, 'oc_win_pts', o.p, 'oc_bot_pts', ob.n,
    'daily_pts', d.n * 10, 'ach_pts', a.n, 'spent', s.n,
    'balance', y.p + o.p + d.n * 10 + b.n + ob.n + a.n - s.n)
  from y, o, d, b, ob, a, s
$$;
revoke all on function public._points(uuid) from public, anon, authenticated;

-- 테마 상품: 벚꽃 · 바다 · 할로윈 · 크리스마스 · 사이버 네온 · 보석
insert into public.items (id, kind, name, price, data, sort) values
  -- 닉네임
  ('n_lavender', 'nick', '라벤더',          20, '{"c":"#8e6cc9"}', 14),
  ('n_coral',    'nick', '코랄',            20, '{"c":"#e8604f"}', 15),
  ('n_sakura',   'nick', '벚꽃 물결',       90, '{"fx":"sakura"}', 24),
  ('n_ocean',    'nick', '깊은 바다',       90, '{"fx":"ocean"}', 25),
  ('n_pumpkin',  'nick', '호박 랜턴',      110, '{"fx":"pumpkin"}', 26),
  ('n_xmas',     'nick', '크리스마스 리본', 110, '{"fx":"xmas"}', 27),
  ('n_cyber',    'nick', '사이버 글리치',   200, '{"fx":"cyber"}', 28),
  ('n_fire',     'nick', '타오르는 불꽃',   240, '{"fx":"fire"}', 29),
  -- 칭호
  ('t_dawn',     'title', '새벽반',          10, '{"t":"새벽반","tier":"plain"}', 12),
  ('t_sakura',   'title', '벚꽃 엔딩',       30, '{"t":"벚꽃 엔딩","tier":"silver"}', 13),
  ('t_lastcard', 'title', '라스트 카드 장인', 70, '{"t":"라스트 카드 장인","tier":"silver"}', 21),
  ('t_hunter',   'title', '봇 사냥꾼',       70, '{"t":"봇 사냥꾼","tier":"silver"}', 22),
  ('t_comeback', 'title', '역전의 명수',     140, '{"t":"역전의 명수","tier":"gold"}', 31),
  ('t_jewel',    'title', '보석 수집가',     140, '{"t":"보석 수집가","tier":"gold"}', 32),
  ('t_cardking', 'title', '카드의 제왕',     260, '{"t":"카드의 제왕","tier":"legend"}', 42),
  ('t_cyber',    'title', '사이버 펑크',     450, '{"t":"사이버 펑크","tier":"god"}', 43),
  -- 주사위
  ('d_sakura',   'dice', '벚꽃 주사위',      60, '{"bg":["#ffe3ec","#ffc2d6"],"pip":"#7a2848","red":"#e0457b"}', 13),
  ('d_ocean',    'dice', '바다 주사위',      60, '{"bg":["#7fd0ff","#2a7fc4"],"pip":"#ffffff","red":"#ffe06a"}', 14),
  ('d_pumpkin',  'dice', '호박 주사위',      60, '{"bg":["#ffa53d","#e06b10"],"pip":"#2a1405","red":"#3b0d55"}', 15),
  ('d_xmas',     'dice', '크리스마스 주사위', 90, '{"bg":["#ffffff","#f2f2f2"],"pip":"#1f7a3f","red":"#d42a2a","fx":"sheen"}', 16),
  ('d_cyber',    'dice', '사이버 주사위',   150, '{"bg":["#14102a","#0a0718"],"pip":"#39f3ff","red":"#ff2bd6","fx":"sheen"}', 22),
  ('d_emerald',  'dice', '에메랄드 주사위', 180, '{"bg":["#5fe0a8","#13915a","#0b5c38"],"pip":"#ffffff","red":"#ffe08a","fx":"pearl"}', 23),
  ('d_sapphire', 'dice', '사파이어 주사위', 180, '{"bg":["#7fb2ff","#1f4fc4","#0c2a78"],"pip":"#ffffff","red":"#ffd36a","fx":"pearl"}', 24),
  -- 펠트
  ('f_sakura',   'felt', '벚꽃 펠트',        40, '{"a":"#c96a8c","b":"#7d2e4d"}', 13),
  ('f_ocean',    'felt', '바다 펠트',        40, '{"a":"#1f6f9a","b":"#0b3a58"}', 14),
  ('f_pumpkin',  'felt', '할로윈 펠트',      40, '{"a":"#4b2a6b","b":"#1c0d2b"}', 15),
  ('f_xmas',     'felt', '크리스마스 펠트',  60, '{"a":"#1f6b3a","b":"#0b3a1d"}', 16),
  ('f_cyber',    'felt', '사이버 그리드',   180, '{"a":"#1a1240","b":"#06031a","fx":"stars"}', 35),
  ('f_jewel',    'felt', '보석 벨벳',       220, '{"a":"#0e5a4a","b":"#042a22","fx":"velvet"}', 36),
  -- 카드 뒷면
  ('cb_sakura',  'cback', '벚꽃 도트',       40, '{"a":"#f7a8c2","b":"#d65b86","line":"#fff0f5","pat":"dots"}', 104),
  ('cb_ocean',   'cback', '파도 무늬',       40, '{"a":"#2f86c4","b":"#123f6b","line":"#d6f0ff","pat":"diamond"}', 105),
  ('cb_pumpkin', 'cback', '할로윈 체크',     60, '{"a":"#ff8a1f","b":"#3b1452","line":"#ffe6c4","pat":"check"}', 106),
  ('cb_xmas',    'cback', '크리스마스 체크', 60, '{"a":"#c62828","b":"#1f6b3a","line":"#fff7e0","pat":"check"}', 107),
  ('cb_cyber',   'cback', '사이버 네온',    180, '{"a":"#140f2e","b":"#05030f","line":"#39f3ff","pat":"deco","fx":"sheen"}', 122),
  ('cb_jewel',   'cback', '보석 문장',      220, '{"a":"#0c4a6e","b":"#04223a","line":"#9be7ff","pat":"crest","fx":"stars"}', 123),
  -- 카드 앞면
  ('cf_sakura',  'cface', '벚꽃 페이퍼',     30, '{"bg":"#fff0f5","ink":"#4a2232","red":"#d6336c"}', 132),
  ('cf_kraft',   'cface', '크래프트지',      30, '{"bg":"#ead7b4","ink":"#3b2a14","red":"#a3341f"}', 133),
  ('cf_ocean',   'cface', '바다 엽서',       60, '{"bg":"#e6f6ff","ink":"#0d3a5c","red":"#e0464a"}', 134),
  ('cf_cyber',   'cface', '사이버 네온',    200, '{"bg":"#0d0b1f","ink":"#39f3ff","red":"#ff2bd6","fx":"holo"}', 152)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;
