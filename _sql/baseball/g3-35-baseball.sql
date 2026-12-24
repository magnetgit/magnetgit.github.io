-- g3-35: 한방 야구(baseball) 순위·전적·업적·상점 · 2026-12-23 만듦, 12-24 삼진 한도만 넓힘(낫아웃 때문) · 실행됨 2026-12-24 12:10 KST (사용자가 카드로 승인)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 한 판 기록: g3bb_open / g3bb_report / g3bb_close. 탁구(g3t_*)와 같은 방식: 둘이 각자 알린 결과가 같을 때만 g3_results 에 남김.
--   · g3bb_bad(결과): 값 범위 확인(봇전과 대전이 같이 씀), g3bb_claim(): 업적 받기(서버에 남은 기록만 봄)
--   · 업적 14개(합계 310P, kind 'auto'), 상점 물건 15개(유니폼 6 · 배트 6 · 구장 하늘 3). 모두 겉모습만 바뀜.
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'baseball', items_kind_check 에 'bbuni','bbbat','bbfield'
--   · g3_practice_add 의 게임 목록에 'baseball' + 야구 범위 확인 몇 줄, stat_bump2 의 게임 정규식, wrap_g3 의 게임 배열
-- 결과 값: r 등수(무승부는 둘 다 1), p 점수, o 준 점수, h 안타, w 홈런, k 잡은 삼진, d 가장 먼 홈런(m), e 가장 빠른 타구(km/h), b 병살, c 끝내기 승리(0/1)
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). 맨 앞 "0) 안전장치"가 운영 정의 md5 를 대조하고, 다르면 오류로 전체 취소.
-- 주의: drop constraint 가 있어 Supabase 가 확인 창을 띄움(60초 안에 눌러야 함).
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의(2026-12-23 에 읽음)와 같은지 ---------------
do $$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.stat_bump2'::regproc) is distinct from '5e4af1ccf1b5963347b9e637d94ce625'
     or (select md5(prosrc) from pg_proc where oid = 'public.wrap_g3'::regproc) is distinct from '2209bb6efb5a4fd0aa093b62f1fd89a3'
     or (select md5(prosrc) from pg_proc where oid = 'public.g3_practice_add'::regproc) is distinct from 'ec661235c2de369b09c71203ab9571d7' then
    raise exception '운영 정의가 바뀜(stat_bump2, wrap_g3, g3_practice_add). 다시 읽어 baseball 만 더할 것';
  end if;
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_seats_game_check') is distinct from '6ceff1798ada4f24fb2075238d3db198'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_results_game_check') is distinct from '6ceff1798ada4f24fb2075238d3db198'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'g3_practice_game_check') is distinct from '008e5416fb997fd7311a9d12e60660ee'
     or (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') is distinct from 'ca3cb56eef971ea59beed5f631a6d9ba' then
    raise exception '체크 조건이 바탕과 다름(다시 읽어 baseball 만 더할 것)';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3bb_') then raise exception 'g3bb_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'baseball' or id ~ '^bb_') then raise exception '야구 업적이 이미 있음'; end if;
  if exists (select 1 from public.items where id ~ '^bb[ubf]_' or kind in ('bbuni', 'bbbat', 'bbfield')) then raise exception '같은 이름의 물건이 이미 있음'; end if;
end $$;

-- 1) 체크 조건과 공용 함수 셋에 값만 더함(지금 운영 정의를 읽어 끼움) ---------------------
do $do$
declare d text; n int; c record; tail text := $q$'::text])$q$;
  sb_old text := $q$|board|lounge|zztest)$$q$;
  sb_new text := $q$|board|baseball|lounge|zztest)$$q$;
  wr_old text := $q$'plane', 'board']) as game)$q$;
  wr_new text := $q$'plane', 'board', 'baseball']) as game)$q$;
  pa_old text := $q$'klondike', 'crossword') then raise exception 'bad result'; end if;$q$;
  pa_new text := $q$'klondike', 'crossword', 'baseball') then raise exception 'bad result'; end if;$q$;
  pb_old text := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key)$q$;
  pb_new text := $q$  if p_game = 'baseball' then
    if p_mode not in ('i1', 'i3', 'i5') or p_bots <> 1 or p_rank > 2 or public.g3bb_bad(st) or (st ->> 'p')::int <> p_score
       or (p_rank = 1) <> (p_score >= (st ->> 'o')::int) then raise exception 'bad result'; end if;
  end if;
$q$;
begin
  for c in select * from (values ('g3_seats', 'g3_seats_game_check', $q$'::text, 'baseball'::text])$q$), ('g3_results', 'g3_results_game_check', $q$'::text, 'baseball'::text])$q$),
      ('g3_practice', 'g3_practice_game_check', $q$'::text, 'baseball'::text])$q$), ('items', 'items_kind_check', $q$'::text, 'bbuni'::text, 'bbbat'::text, 'bbfield'::text])$q$)) v(t, k, w) loop
    select pg_get_constraintdef(oid) into d from pg_constraint where conname = c.k;
    n := (length(d) - length(replace(d, tail, ''))) / length(tail);
    if n <> 1 then raise exception '% 자리 % 번', c.k, n; end if;
    execute format('alter table public.%I drop constraint %I', c.t, c.k);
    execute format('alter table public.%I add constraint %I ', c.t, c.k) || replace(d, tail, c.w);
  end loop;

  d := pg_get_functiondef('public.stat_bump2'::regproc);
  n := (length(d) - length(replace(d, sb_old, ''))) / length(sb_old);
  if n <> 1 then raise exception 'stat_bump2 자리 % 번', n; end if;
  execute replace(d, sb_old, sb_new);

  d := pg_get_functiondef('public.wrap_g3'::regproc);
  n := (length(d) - length(replace(d, wr_old, ''))) / length(wr_old);
  if n <> 1 then raise exception 'wrap_g3 자리 % 번', n; end if;
  execute replace(d, wr_old, wr_new);

  d := pg_get_functiondef('public.g3_practice_add'::regproc);
  n := (length(d) - length(replace(d, pa_old, ''))) / length(pa_old);
  if n <> 1 then raise exception 'g3_practice_add 목록 자리 % 번', n; end if;
  n := (length(d) - length(replace(d, pb_old, ''))) / length(pb_old);
  if n <> 1 then raise exception 'g3_practice_add 확인 자리 % 번', n; end if;
  execute replace(replace(d, pa_old, pa_new), pb_old, pb_new || pb_old);
end $do$;

-- 2) 사람끼리 한 판 기록 ----------------------------------------------------------------
-- 값이 이상하면 true. 점수는 안타·볼넷·보크·땅볼 등으로 나므로 홈런 <= 안타, 홈런 <= 점수, 끝내기는 1점 이상 이겼을 때만
create function public.g3bb_bad(v jsonb)
 returns boolean language sql immutable set search_path to ''
as $function$
  select case when exists (select 1 from unnest(array['p', 'o', 'h', 'w', 'k', 'd', 'e', 'b', 'c']) f where coalesce(v ->> f, '') !~ '^[0-9]{1,3}$') then true
    else (v ->> 'p')::int > 99 or (v ->> 'o')::int > 99 or (v ->> 'h')::int > 99 or (v ->> 'w')::int > least((v ->> 'h')::int, (v ->> 'p')::int)
      or (v ->> 'k')::int > 60 or (v ->> 'd')::int > 250 or ((v ->> 'w') = '0') <> ((v ->> 'd') = '0') or (v ->> 'e')::int > 250
      or (v ->> 'b')::int > 20 or (v ->> 'c')::int > 1 or ((v ->> 'c') = '1' and (v ->> 'p')::int <= (v ->> 'o')::int) end
$function$;

create function public.g3bb_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode not in ('i1', 'i3', 'i5') then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'baseball' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'baseball' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'baseball' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'baseball' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('baseball', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

create function public.g3bb_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; f text; sp int := 0; so int := 0;
begin
  select * into b from public.g3_seats where game = 'baseball' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'baseball' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 800 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  for k, v in select * from jsonb_each(p_res) loop
    if jsonb_typeof(v) <> 'object' or (select count(*) from jsonb_object_keys(v)) <> 10 then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'p', 'o', 'h', 'w', 'k', 'd', 'e', 'b', 'c'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,3}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if public.g3bb_bad(v) or ((v ->> 'r')::int = 1) <> ((v ->> 'p')::int >= (v ->> 'o')::int) or (v ->> 'r')::int not between 1 and 2 then return json_build_object('err', 'bad'); end if;
    sp := sp + (v ->> 'p')::int; so := so + (v ->> 'o')::int;
    if k <> p_cid and ((v ->> 'p') <> (p_res -> p_cid ->> 'o') or (v ->> 'o') <> (p_res -> p_cid ->> 'p')) then return json_build_object('err', 'bad'); end if;
  end loop;
  if sp <> so then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'baseball' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create function public.g3bb_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'baseball' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3bb:' || p_key));
  if exists (select 1 from public.g3_results where game = 'baseball' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'baseball' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'baseball' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'baseball' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'baseball' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'baseball' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'baseball' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'baseball' and game_key = p_key) > now() - interval '45 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'baseball', s.opts ->> 'mode', p_key, s.user_id, (pick -> s.cid ->> 'r')::int, (pick -> s.cid ->> 'p')::int, n_all,
         (pick -> s.cid) - 'r'
  from public.g3_seats s where s.game = 'baseball' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'baseball' and game_key = p_key));
end $function$;

-- 3) 업적 받기 ----------------------------------------------------------------------
create function public.g3bb_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select mode, stat, true hum, '' lv from public.g3_results where user_id = u and game = 'baseball'
             union all select mode, stat, false, level from public.g3_practice where user_id = u and game = 'baseball'),
       t as (select mode, hum, lv, (stat ->> 'p')::int p, (stat ->> 'o')::int o, (stat ->> 'h')::int h, (stat ->> 'w')::int w, (stat ->> 'k')::int k,
                    (stat ->> 'd')::int d, (stat ->> 'e')::int e, (stat ->> 'b')::int b, (stat ->> 'c')::int c from r),
       st as (select count(*) plays, count(*) filter (where hum and p > o) wins, count(*) filter (where not hum and lv = 'hard' and p > o) hardw,
                     coalesce(sum(h), 0) hits, coalesce(sum(w), 0) hrs, coalesce(sum(k), 0) ks, coalesce(max(k), 0) k1, coalesce(max(d), 0) far, coalesce(max(e), 0) ev,
                     count(*) filter (where p > o and o = 0 and mode <> 'i1') shut, coalesce(sum(c), 0) walk, coalesce(sum(b), 0) dps from t),
       ok as (select a.id from public.achievements a, st where a.game = 'baseball' and a.kind = 'auto' and (case a.metric
           when 'g3bb_plays' then st.plays when 'g3bb_wins' then st.wins when 'g3bb_hardw' then st.hardw when 'g3bb_hits' then st.hits when 'g3bb_hrs' then st.hrs
           when 'g3bb_ks' then st.ks when 'g3bb_k1' then st.k1 when 'g3bb_far' then st.far when 'g3bb_ev' then st.ev when 'g3bb_shut' then st.shut
           when 'g3bb_walk' then st.walk when 'g3bb_dps' then st.dps else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3bb_bad(jsonb), public.g3bb_open(text, text, text), public.g3bb_report(text, text, uuid, jsonb), public.g3bb_close(text, text, uuid), public.g3bb_claim() from public, anon, authenticated;
grant execute on function public.g3bb_open(text, text, text), public.g3bb_report(text, text, uuid, jsonb), public.g3bb_close(text, text, uuid), public.g3bb_claim() to authenticated;
-- 손님(로그인 안 함)도 자리는 잡음(탁구와 같음). 기록은 로그인한 두 사람일 때만 남음
grant execute on function public.g3bb_open(text, text, text), public.g3bb_report(text, text, uuid, jsonb), public.g3bb_close(text, text, uuid) to anon;

-- 4) 업적 14개 (합계 310P) ---------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('bb_first',  'baseball', '첫 경기',            '한 경기를 끝까지 하기',                      'auto', 'g3bb_plays', 1,   10, false, 2600),
  ('bb_win1',   'baseball', '첫 승',              '다른 사람과의 경기에서 이기기',              'auto', 'g3bb_wins',  1,   15, false, 2601),
  ('bb_wins10', 'baseball', '홈구장의 주인',      '다른 사람과의 경기에서 10번 이기기',         'auto', 'g3bb_wins',  10,  40, false, 2602),
  ('bb_hard3',  'baseball', '강속구도 문제없어',  '어려움 봇을 3번 이기기',                     'auto', 'g3bb_hardw', 3,   30, false, 2603),
  ('bb_hit50',  'baseball', '안타 제조기',        '안타를 모두 50개 치기',                      'auto', 'g3bb_hits',  50,  15, false, 2604),
  ('bb_hr1',    'baseball', '넘어갔다!',          '첫 홈런 치기',                               'auto', 'g3bb_hrs',   1,   10, false, 2605),
  ('bb_hr30',   'baseball', '담장 밖 단골',       '홈런을 모두 30개 치기',                      'auto', 'g3bb_hrs',   30,  40, false, 2606),
  ('bb_far',    'baseball', '구름까지',           '140m 이상 날아가는 홈런 치기',               'auto', 'g3bb_far',   140, 20, false, 2607),
  ('bb_ev',     'baseball', '총알 타구',          '시속 175km 이상 타구 치기',                  'auto', 'g3bb_ev',    175, 15, false, 2608),
  ('bb_k5',     'baseball', '손도 못 대네',       '한 경기에서 삼진 5개 잡기',                  'auto', 'g3bb_k1',    5,   15, false, 2609),
  ('bb_k50',    'baseball', '삼진 수집가',        '삼진을 모두 50개 잡기',                      'auto', 'g3bb_ks',    50,  30, false, 2610),
  ('bb_shut',   'baseball', '한 점도 안 줘요',    '3이닝 이상 경기를 무실점으로 이기기',      'auto', 'g3bb_shut',  1,   30, false, 2611),
  ('bb_walk',   'baseball', '끝내기의 주인공',    '끝내기로 이기기',                            'auto', 'g3bb_walk',  1,   25, false, 2612),
  ('bb_dp',     'baseball', '병살 콤비',         '병살을 모두 3번 잡기',                       'auto', 'g3bb_dps',   3,   15, false, 2613);

-- 5) 상점 물건 15개 (k = baseball/view.js 의 UNI·BATS·SKY 키). 기본 유니폼·나무 배트·맑은 낮은 누구나 --------
insert into public.items (id, kind, name, price, data, sort) values
  ('bbu_red',    'bbuni',   '빨강 유니폼',     60,  '{"k":"red","tier":"rare"}', 1),
  ('bbu_green',  'bbuni',   '숲 유니폼',       60,  '{"k":"green","tier":"rare"}', 2),
  ('bbu_sakura', 'bbuni',   '벚꽃 유니폼',     120, '{"k":"sakura","tier":"epic"}', 3),
  ('bbu_night',  'bbuni',   '밤하늘 유니폼',   140, '{"k":"night","tier":"epic"}', 4),
  ('bbu_tang',   'bbuni',   '귤 유니폼',       200, '{"k":"tang","tier":"legend"}', 5),
  ('bbu_gold',   'bbuni',   '황금 유니폼',     0,   '{"k":"gold","lv":999,"ach":"bb_wins10","tier":"legend"}', 920),
  ('bbb_black',  'bbbat',   '검정 배트',       60,  '{"k":"black","tier":"rare"}', 1),
  ('bbb_metal',  'bbbat',   '은빛 배트',       100, '{"k":"metal","tier":"epic"}', 2),
  ('bbb_leek',   'bbbat',   '대파',            120, '{"k":"leek","tier":"epic"}', 3),
  ('bbb_candy',  'bbbat',   '지팡이 사탕',     140, '{"k":"candy","tier":"epic"}', 4),
  ('bbb_fish',   'bbbat',   '고등어',          200, '{"k":"fish","tier":"legend"}', 5),
  ('bbb_gold',   'bbbat',   '황금 배트',       0,   '{"k":"gold","lv":999,"ach":"bb_hr30","tier":"legend"}', 920),
  ('bbf_dusk',   'bbfield', '노을 구장',       80,  '{"k":"dusk","tier":"rare"}', 1),
  ('bbf_night',  'bbfield', '야간 경기',       120, '{"k":"night","tier":"epic"}', 2),
  ('bbf_snow',   'bbfield', '첫눈 구장',       0,   '{"k":"snow","lv":10,"tier":"epic"}', 910);

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'baseball';                      -- 14 · 310
-- select kind, count(*) from public.items where kind in ('bbuni', 'bbbat', 'bbfield') group by 1;      -- 6 · 6 · 3
-- select proname, prosrc ~ 'baseball', prosrc ~ 'board' from pg_proc where proname in ('stat_bump2', 'wrap_g3', 'g3_practice_add');
-- select has_function_privilege('anon', 'public.g3bb_claim()', 'execute');                             -- false

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('bbuni', 'bbbat', 'bbfield');
-- delete from public.achievements where game = 'baseball'; delete from public.g3_practice where game = 'baseball'; delete from public.g3_results where game = 'baseball'; delete from public.g3_seats where game = 'baseball';
-- (g3_practice_add 에서 'baseball' 확인 줄을 먼저 뺀 뒤) drop function public.g3bb_open(text, text, text), public.g3bb_report(text, text, uuid, jsonb), public.g3bb_close(text, text, uuid), public.g3bb_claim(), public.g3bb_bad(jsonb);
-- commit;
