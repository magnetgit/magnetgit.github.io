-- g3-15: 컬링(curling) 서버 기능 · 2026-12-15 (Claude) · 실행됨 2026-12-15 10:14 UTC(사용자 승인, 지뢰찾기 g3-13 뒤)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · 사람끼리 한 판 기록(1:1, 2:2, 2:1, 로그인한 사람 2명 이상일 때만):
--     g3cu_open(자리 잡기, 4자리까지, 엔드 수 2·4·6 / 한 편 돌 4·6) / g3cu_report(각자 판 결과 알리기)
--     / g3cu_close(알린 결과가 모두 같을 때만 g3_results 에 남김, 1분 안에 끝난 판은 안 남김, 나간 사람은 진 것으로)
--     결과 한 사람 몫 = {r 편 등수(무승부면 둘 다 1), p 우리 편 점수, o 상대 편 점수, h 하우스에 넣은 돌, b 버튼(가운데) 돌,
--                       k 상대 돌을 쳐 낸 던지기, d 두 개 이상 쳐 낸 던지기, s 스틸(해머 없이 얻은 엔드), e 한 엔드 최고 점수, dr 무승부, tm 2:2 같은 편 판}
--     curling/game.js 의 stats()·resultOf() 와 같음
--   · g3cu_claim(업적), g3cu_rate_board(승률 순위, 3판 이상, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 13개(합계 315P, kind='auto', metric 'g3cu_…'), 상점 품목(custone 7 · cubroom 6 · cusheet 5), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · items_kind_check 에 'custone','cubroom','cusheet'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'curling'
--   · g3_practice_add 의 게임 목록에 'curling' + 컬링 결과 범위 확인 한 덩어리
--   · stat_bump2 의 게임 정규식에 curling
--   · wrap_g3 의 게임 배열에 'curling'
-- ★ 오목·지뢰찾기 대전·알까기도 같은 날 같은 정의를 바꾸므로, 이 파일은 정의 전체를 다시 쓰지 않고
--   "실행하는 그 순간의 운영 정의"를 읽어 curling 자리에만 값을 끼워 넣습니다. 다른 게임이 먼저 적용돼도 그 값은 그대로 남습니다.
--   끼울 자리가 정확히 한 군데가 아니거나, 이미 curling 이 있거나, g3cu_ 함수가 이미 있으면 오류를 내고 전체 취소(아무것도 안 바뀜).
--   (만든 바탕: 2026-12-15 운영 정의. 오목·알까기가 들어간 지금 운영 정의에서 끼울 자리 확인함: g3_practice_add md5 bac3f87b… / stat_bump2 01620dff… / wrap_g3 f2da7102…, 체크 끝 값 'spider'·'spface'. 값 끼워 넣는 방식이라 다른 게임이 먼저 들어가도 됨)
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 다른 새 게임 SQL 과 동시에 돌리지 말고 하나씩.
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0)~1) 안전장치 + 기존 정의에 curling 끼워 넣기 ------------------------------------------
do $$
declare
  src text; nsrc text; n int; anchor text; blk text; r record; def text; ndef text;
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3cu_') then
    raise exception 'g3cu_ 함수가 이미 있음(이미 적용됐는지 확인)';
  end if;

  -- (가) 체크 조건 4개: 끝 값 뒤에 새 값
  n := 0;
  for r in select c.conname, c.conrelid::regclass as tbl, pg_get_constraintdef(c.oid) as def from pg_constraint c
           where c.conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check')
             and c.connamespace = 'public'::regnamespace loop
    n := n + 1;
    def := r.def;
    if def ~ 'curling|custone|cubroom|cusheet' then raise exception '체크 조건에 이미 컬링 값이 있음: % %', r.conname, def; end if;
    if (length(def) - length(replace(def, $q$'::text])$q$, ''))) / length($q$'::text])$q$) <> 1 then
      raise exception '체크 조건 모양이 예상과 다름: % %', r.conname, def;
    end if;
    if r.conname = 'items_kind_check' then
      if def !~ 'spface' then raise exception 'items_kind_check 에 spface 가 없음(바탕과 다름): %', def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'custone'::text, 'cubroom'::text, 'cusheet'::text])$q$);
    else
      if def !~ 'spider' then raise exception '% 에 spider 가 없음(바탕과 다름): %', r.conname, def; end if;
      ndef := replace(def, $q$'::text])$q$, $q$'::text, 'curling'::text])$q$);
    end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, ndef);
  end loop;
  if n <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', n; end if;

  -- (나) g3_practice_add: 게임 목록에 'curling' + 컬링 범위 확인
  src := pg_get_functiondef('public.g3_practice_add(text, text, text, text, integer, integer, integer, jsonb)'::regprocedure);
  if src ~ 'curling' then raise exception 'g3_practice_add 에 이미 curling 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$p_game not in \('[^)]*'\)$q$, 'g');
  if n <> 1 then raise exception 'g3_practice_add 의 게임 목록을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  nsrc := regexp_replace(src, $q$(p_game not in \('[^)]*')\)$q$, $q$\1, 'curling')$q$);
  anchor := $q$  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key) then return json_build_object('ok', true, 'dup', true); end if;$q$;
  if (length(nsrc) - length(replace(nsrc, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 의 끼울 자리(중복 확인 줄)를 찾지 못함'; end if;
  blk := $b$  if p_game = 'curling' then
    if coalesce(p_mode, '') !~ '^[246]-[46]$' or p_bots > 3 or p_rank > 2
       or exists (select 1 from unnest(array['r', 'p', 'o', 'h', 'b', 'k', 'd', 's', 'e', 'dr', 'tm']) f where coalesce(st ->> f, '') !~ '^[0-9]{1,2}$') then raise exception 'bad result'; end if;
    if (st ->> 'r')::int <> p_rank or (st ->> 'p')::int <> p_score
       or p_score > split_part(p_mode, '-', 2)::int * (split_part(p_mode, '-', 1)::int + 1)
       or (st ->> 'o')::int > split_part(p_mode, '-', 2)::int * (split_part(p_mode, '-', 1)::int + 1)
       or (st ->> 'h')::int > split_part(p_mode, '-', 2)::int * (split_part(p_mode, '-', 1)::int + 1)
       or (st ->> 'k')::int > split_part(p_mode, '-', 2)::int * (split_part(p_mode, '-', 1)::int + 1)
       or (st ->> 'b')::int > (st ->> 'h')::int or (st ->> 'd')::int > (st ->> 'k')::int
       or (st ->> 'e')::int > split_part(p_mode, '-', 2)::int or (st ->> 's')::int > split_part(p_mode, '-', 1)::int + 1
       or (st ->> 'dr')::int > 1 or (st ->> 'tm')::int > 1 or ((st ->> 'dr') = '1' and (p_rank <> 1 or p_score <> (st ->> 'o')::int))
       or ((st ->> 'tm') = '0' and p_bots <> 1) or ((st ->> 'tm') = '1' and p_bots < 2) then raise exception 'bad result'; end if;
  end if;
$b$;
  nsrc := replace(nsrc, anchor, blk || anchor);
  execute nsrc;

  -- (다) stat_bump2: 정규식에 curling
  src := pg_get_functiondef('public.stat_bump2(text, text, text, text, text, text)'::regprocedure);
  if src ~ 'curling' then raise exception 'stat_bump2 에 이미 curling 이 있음'; end if;
  if (length(src) - length(replace(src, '|lounge|zztest)$', ''))) / length('|lounge|zztest)$') <> 1 then raise exception 'stat_bump2 의 정규식 자리를 찾지 못함'; end if;
  execute replace(src, '|lounge|zztest)$', '|curling|lounge|zztest)$');

  -- (라) wrap_g3: 게임 배열에 'curling'
  src := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  if src ~ 'curling' then raise exception 'wrap_g3 에 이미 curling 이 있음'; end if;
  select count(*) into n from regexp_matches(src, $q$unnest\(array\[[^\]]*'\]\) as game$q$, 'g');
  if n <> 1 then raise exception 'wrap_g3 의 게임 배열을 정확히 한 군데 찾지 못함(% 군데)', n; end if;
  execute regexp_replace(src, $q$(unnest\(array\[[^\]]*')\]\) as game$q$, $q$\1, 'curling']) as game$q$);
end $$;

-- 2) 사람끼리 한 판: 자리 잡기 -----------------------------------------------------------
-- p_ends 엔드 수(2·4·6), p_st 한 편이 엔드마다 던지는 돌(4·6). 한 판에 4자리까지.
create or replace function public.g3cu_open(p_key text, p_cid text, p_ends integer, p_st integer)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_ends is null or p_ends not in (2, 4, 6) or p_st is null or p_st not in (4, 6) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'curling' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'curling' and game_key = p_key) >= 4 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'curling' and game_key = p_key and ((opts ->> 'ends')::int <> p_ends or (opts ->> 'st')::int <> p_st or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'curling' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('curling', p_key, p_cid, u, jsonb_build_object('ends', p_ends, 'st', p_st), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $$;

-- 3) 결과 알리기. p_res = {자리: 결과(위 설명)} 사람 자리 모두(2~4). null 이면 스스로 나감 --------------
create or replace function public.g3cu_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare b public.g3_seats; n int; k text; v jsonb; f text; ends int; sts int; mx int;
begin
  select * into b from public.g3_seats where game = 'curling' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'curling' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 2000 or not (p_res ? p_cid) then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n not between 2 and 4 then return json_build_object('err', 'bad'); end if;
  ends := (b.opts ->> 'ends')::int; sts := (b.opts ->> 'st')::int; mx := sts * (ends + 1);
  for k, v in select * from jsonb_each(p_res) loop
    if k !~ '^[a-z0-9]{8,40}$' or jsonb_typeof(v) <> 'object' then return json_build_object('err', 'bad'); end if;
    foreach f in array array['r', 'p', 'o', 'h', 'b', 'k', 'd', 's', 'e', 'dr', 'tm'] loop
      if coalesce(v ->> f, '') !~ '^[0-9]{1,2}$' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (v ->> 'r')::int not between 1 and 2 or (v ->> 'p')::int > mx or (v ->> 'o')::int > mx or (v ->> 'h')::int > mx or (v ->> 'k')::int > mx
       or (v ->> 'b')::int > (v ->> 'h')::int or (v ->> 'd')::int > (v ->> 'k')::int or (v ->> 'e')::int > sts or (v ->> 's')::int > ends + 1
       or (v ->> 'dr')::int > 1 or (v ->> 'tm')::int > 1 or ((v ->> 'dr') = '1' and (v ->> 'r') <> '1') then return json_build_object('err', 'bad'); end if;
  end loop;
  if (select count(*) from jsonb_each(p_res) x where (x.value ->> 'r') = '1') < 1 then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'curling' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $$;

-- 4) 남기기: 알린 결과가 모두 같을 때만. 1분 안에 끝난 판은 안 남김. 판 중간에 나간 사람은 진 것(등수 2)으로 남김 ----
create or replace function public.g3cu_close(p_key text, p_cid text, p_secret uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; n_all int;
begin
  if not exists (select 1 from public.g3_seats where game = 'curling' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3cu:' || p_key));
  if exists (select 1 from public.g3_results where game = 'curling' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'curling' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'curling' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'curling' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'curling' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'curling' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if (select min(started_at) from public.g3_seats where game = 'curling' and game_key = p_key) > now() - interval '60 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  select count(*) into n_all from jsonb_object_keys(pick);
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'curling', (s.opts ->> 'ends') || '-' || (s.opts ->> 'st'), p_key, s.user_id,
         case when (s.st ->> 'quit') = 'true' then 2 else (pick -> s.cid ->> 'r')::int end,
         (pick -> s.cid ->> 'p')::int, n_all,
         (pick -> s.cid) || jsonb_build_object('quit', case when (s.st ->> 'quit') = 'true' then 1 else 0 end,
                                               'dr', case when (s.st ->> 'quit') = 'true' then 0 else (pick -> s.cid ->> 'dr')::int end)
  from public.g3_seats s where s.game = 'curling' and s.game_key = p_key and s.user_id is not null and pick ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'curling' and game_key = p_key));
end $$;

-- 5) 승률 순위 (3판 이상, 무승부는 승리로 세지 않음). best = 한 엔드 최고 점수 ----------------------
create or replace function public.g3cu_rate_board(p_period text)
returns table(user_id uuid, name text, rate integer, games integer, best integer)
language sql stable security definer set search_path = '' as $$
  with b as (select x.user_id, count(*)::int g, (count(*) filter (where x.rank = 1 and coalesce(x.stat ->> 'dr', '0') = '0'))::int w,
                    coalesce(max((x.stat ->> 'e')::int), 0) m
             from public.g3_results x where x.game = 'curling' and x.at >= public.period_start(p_period) group by 1)
  select p.id, coalesce(p.nick, p.username), round(100.0 * b.w / b.g)::int, b.g, b.m from b join public.profiles p on p.id = b.user_id
  where b.g >= 3 order by 3 desc, b.g desc limit 50
$$;

-- 6) 업적 받기 (game='curling' 기록만. 봇전은 g3_practice_add 가 범위를 확인한 기록) -----------------
create or replace function public.g3cu_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select x.rank, x.stat, (x.rank = 1 and coalesce(x.stat ->> 'dr', '0') = '0') win from public.g3_results x where x.user_id = u and x.game = 'curling'),
       p as (select y.rank, y.stat, y.level, (y.rank = 1 and coalesce(y.stat ->> 'dr', '0') = '0') win from public.g3_practice y where y.user_id = u and y.game = 'curling' and y.score <= 42),
       al as (select win, stat from r union all select win, stat from p),
       st as (select (select count(*) from r where win) wins, (select count(*) from r) games, (select count(*) from p where win and level = 'hard') hardw,
         count(*) plays, count(*) filter (where win) winall, count(*) filter (where win and coalesce(stat ->> 'tm', '0') = '1') teamw,
         coalesce(sum(least(coalesce((stat ->> 'h')::int, 0), 42)), 0) house, coalesce(sum(least(coalesce((stat ->> 'b')::int, 0), 42)), 0) btn,
         coalesce(sum(least(coalesce((stat ->> 'k')::int, 0), 42)), 0) tko, coalesce(sum(least(coalesce((stat ->> 'd')::int, 0), 42)), 0) dbl,
         coalesce(sum(least(coalesce((stat ->> 's')::int, 0), 7)), 0) steal, coalesce(max(least(coalesce((stat ->> 'e')::int, 0), 6)), 0) big from al),
       ok as (select a.id from public.achievements a, st where a.game = 'curling' and a.kind = 'auto' and (case a.metric
           when 'g3cu_play' then st.plays when 'g3cu_winall' then st.winall when 'g3cu_wins' then st.wins when 'g3cu_games' then st.games
           when 'g3cu_hardw' then st.hardw when 'g3cu_house' then st.house when 'g3cu_btn' then st.btn when 'g3cu_tko' then st.tko
           when 'g3cu_dbl' then st.dbl when 'g3cu_steal' then st.steal when 'g3cu_big' then st.big when 'g3cu_teamw' then st.teamw else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $$;

revoke all on function public.g3cu_open(text, text, integer, integer), public.g3cu_report(text, text, uuid, jsonb), public.g3cu_close(text, text, uuid),
  public.g3cu_claim(), public.g3cu_rate_board(text) from public, anon;
grant execute on function public.g3cu_open(text, text, integer, integer), public.g3cu_report(text, text, uuid, jsonb), public.g3cu_close(text, text, uuid),
  public.g3cu_claim(), public.g3cu_rate_board(text) to authenticated;
-- 기록 판은 로그인 안 한 손님도 볼 수 있게(스파이더·프리셀 기록 판과 같음)
grant execute on function public.g3cu_rate_board(text) to anon;

-- 7) 업적 13개 (합계 315P) --------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('cu_first',   'curling', '첫 스톤',          '컬링 한 판 끝까지 하기 (봇전 포함)',               'auto', 'g3cu_play',   1,  10, false, 1300),
  ('cu_win1',    'curling', '첫 컬링 승리',     '컬링에서 처음으로 이기기 (봇전 포함)',             'auto', 'g3cu_winall', 1,  15, false, 1301),
  ('cu_wins10',  'curling', '빙판 단골',        '사람끼리 한 판에서 10번 이기기',                   'auto', 'g3cu_wins',   10, 40, false, 1302),
  ('cu_games30', 'curling', '서른 판의 빙판',   '사람끼리 한 판 30번 하기',                         'auto', 'g3cu_games',  30, 20, false, 1303),
  ('cu_hard',    'curling', '봇보다 매끄럽게',  '어려움 봇을 상대로 이기기',                        'auto', 'g3cu_hardw',  1,  25, false, 1304),
  ('cu_house50', 'curling', '하우스 손님',      '하우스(과녁) 안에 돌을 모두 50번 멈추기',          'auto', 'g3cu_house',  50, 20, false, 1305),
  ('cu_button',  'curling', '한가운데',         '돌을 버튼(과녁 한가운데)에 멈추기',                'auto', 'g3cu_btn',    1,  10, false, 1306),
  ('cu_button10','curling', '버튼 장인',        '버튼에 돌을 모두 10번 멈추기',                     'auto', 'g3cu_btn',    10, 30, false, 1307),
  ('cu_take20',  'curling', '밀어내기',         '상대 돌을 쳐 낸 던지기 20번',                      'auto', 'g3cu_tko',    20, 20, false, 1308),
  ('cu_double',  'curling', '한 번에 둘',       '한 번 던져 상대 돌 두 개를 쳐 내기',               'auto', 'g3cu_dbl',    1,  25, false, 1309),
  ('cu_steal',   'curling', '스틸',             '해머(마지막 돌)가 없는 엔드에서 점수 내기',        'auto', 'g3cu_steal',  1,  20, false, 1310),
  ('cu_teamw5',  'curling', '든든한 짝',        '2:2 편 판에서 5번 이기기 (봇전 포함)',             'auto', 'g3cu_teamw',  5,  45, false, 1311),
  ('cu_three',   'curling', '한 엔드 3점',      '한 엔드에서 3점 넘게 내기',                        'auto', 'g3cu_big',    3,  35, true,  1320)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 8) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 curling/game.js 의 CAT 과 같음, 기본 'classic' 은 품목 없음) -----------
insert into public.items (id, kind, name, price, data, sort) values
  ('cus_ocean',  'custone', '바다 돌',         80,  '{"k":"ocean","tier":"rare"}', 1),
  ('cus_jade',   'custone', '옥 돌',           100, '{"k":"jade","tier":"rare"}', 2),
  ('cus_rose',   'custone', '장미 화강암',     120, '{"k":"rose","tier":"rare"}', 3),
  ('cus_night',  'custone', '밤하늘 돌',       180, '{"k":"night","tier":"epic"}', 4),
  ('cus_gold',   'custone', '황금 띠 돌',      280, '{"k":"gold","tier":"legend"}', 5),
  ('cus_aurora', 'custone', '오로라 돌',       0,   '{"k":"aurora","lv":25,"tier":"epic"}', 910),
  ('cus_ember',  'custone', '불씨 돌',         0,   '{"k":"ember","lv":999,"ach":"cu_three","tier":"legend"}', 920),
  ('cub_red',    'cubroom', '빨강 브룸',       60,  '{"k":"red","tier":"rare"}', 1),
  ('cub_sky',    'cubroom', '하늘 브룸',       80,  '{"k":"sky","tier":"rare"}', 2),
  ('cub_lime',   'cubroom', '라임 브룸',       100, '{"k":"lime","tier":"rare"}', 3),
  ('cub_violet', 'cubroom', '보라 브룸',       160, '{"k":"violet","tier":"epic"}', 4),
  ('cub_gold',   'cubroom', '황금 브룸',       260, '{"k":"gold","tier":"legend"}', 5),
  ('cub_ember',  'cubroom', '불씨 브룸',       0,   '{"k":"ember","lv":999,"ach":"cu_wins10","tier":"legend"}', 920),
  ('cuw_green',  'cusheet', '초록 고리 시트',  120, '{"k":"green","tier":"rare"}', 1),
  ('cuw_violet', 'cusheet', '보라 고리 시트',  160, '{"k":"violet","tier":"epic"}', 2),
  ('cuw_sunset', 'cusheet', '노을 시트',       200, '{"k":"sunset","tier":"epic"}', 3),
  ('cuw_night',  'cusheet', '밤 경기장 시트',  260, '{"k":"night","tier":"legend"}', 4),
  ('cuw_rink',   'cusheet', '얼음 궁전 시트',  0,   '{"k":"rink","lv":20,"tier":"epic"}', 910),
  ('t_g3_cuking','title',   '빙판의 주인',     0,   '{"t":"빙판의 주인","lv":999,"ach":"cu_wins10","tier":"legend"}', 983),
  ('t_g3_cubtn', 'title',   '버튼 장인',       0,   '{"t":"버튼 장인","lv":999,"ach":"cu_button10","tier":"gold"}', 984)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'curling';                              -- 13 · 315
-- select kind, count(*) from public.items where kind in ('custone', 'cubroom', 'cusheet') group by 1;         -- 7 · 6 · 5
-- select id from public.items where id in ('t_g3_cuking', 't_g3_cubtn');                                     -- 2줄
-- select proname from pg_proc where proname ~ '^g3cu_' order by 1;                                            -- claim, close, open, rate_board, report
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check');
--   → 앞의 값(spider·spface 와 그 전, 먼저 적용된 다른 새 게임 값)이 모두 남고 끝에 curling·custone·cubroom·cusheet
-- select prosrc ~ 'curling', prosrc ~ 'spider' from pg_proc where proname in ('g3_practice_add', 'stat_bump2', 'wrap_g3');   -- 모두 true · true
-- select has_function_privilege('anon', 'public.g3cu_rate_board(text)', 'execute');                         -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('custone', 'cubroom', 'cusheet') or id in ('t_g3_cuking', 't_g3_cubtn');
-- delete from public.achievements where game = 'curling';          -- user_achievements 는 on delete cascade
-- delete from public.g3_results where game = 'curling'; delete from public.g3_practice where game = 'curling'; delete from public.g3_seats where game = 'curling';
-- drop function public.g3cu_open(text, text, integer, integer), public.g3cu_report(text, text, uuid, jsonb), public.g3cu_close(text, text, uuid),
--   public.g3cu_claim(), public.g3cu_rate_board(text);
-- (체크 조건·g3_practice_add·stat_bump2·wrap_g3 는 curling 값이 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
