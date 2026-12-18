-- 실행됨 2026-12-15 (운영 적용·확인: 업적 13·330P, 품목 oboard 6·ostone 6, g3o_ 함수 5, 공용 체크·함수에 omok 추가, spider 값 유지)
-- g3-13: 오목(omok) 서버 기능 · 2026-12-15 · 운영 적용함
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3o_replay: 둔 수 기록(한 수 두 글자 a~o, 흑부터 번갈아)을 처음부터 다시 놓아 보고, 마지막 수로 다섯이 되었으면 그 돌 색(0 흑, 1 백),
--     다섯이 없으면 -1, 기록이 틀렸으면(같은 칸, 판 밖, 끝나기 전에 이미 다섯) -2 를 돌려줌.
--     omok/engine.js 와 같은 다섯 규칙: 일반룰(std) 흑·백 모두 딱 다섯, 렌주룰(renju) 흑만 딱 다섯(백은 다섯 이상), 자유룰(free) 다섯 이상.
--     ★ 금지된 자리(삼삼·사사·장목에 두는 것)는 서버가 다시 보지 않음. 화면(engine.js)에서만 막음.
--   · 사람끼리 한 판 기록: g3o_open(자리 잡기, 2자리) / g3o_report(둘이 각자 결과 알리기, null 이면 기권) / g3o_close(두 알림이 같고
--     로그인한 사람 2명일 때만 g3_results 에 남김. 기권한 사람은 이길 수 없음. 너무 빠른 판(시작 20초 안), 10수도 안 두고 끝낸 기권·시간패는 안 남김)
--     결과: {mv 둔 수, end five|resign|time, s:{cid:{c 돌 색 0/1, r 등수 1/2}}}. 무승부(판이 다 참)는 화면에서 알리지 않음.
--     g3_results.score = 내가 둔 돌 수, stat = {c 돌 색, n 판 전체 수, s 내 돌 수, f 다섯으로 이김 0/1}
--   · g3o_claim(업적, g3_results + g3_practice 로만 계산)
--   · 업적 13개(합계 330P, kind='auto'), 상점 품목(oboard 6 · ostone 6, 그중 레벨 보상 1 · 업적 보상 2). 칭호·닉네임 효과는 없음(deco.css 안 바꿈)
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · items_kind_check 에 'oboard','ostone'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'omok'
--   · g3_practice_add 의 게임 목록에 'omok' (+ 오목 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 omok
--   · wrap_g3 의 게임 배열에 'omok'
--   ★ 컬링·지뢰찾기 대전·알까기 SQL 도 같은 곳을 바꾸므로, 이 파일은 운영 정의를 "실행할 때 읽어서" 그 자리에 값만 끼워 넣음
--     (예전 파일처럼 통째로 다시 쓰지 않음 → 먼저 적용된 다른 게임 값이 지워지지 않음).
--     끼워 넣을 자리가 정확히 한 곳이 아니거나 'omok' 이 이미 있으면 오류로 전체 취소(아무것도 안 바뀜).
--     2026-12-15 운영 정의(spider 적용 뒤, g3_practice_add 본문 md5 d46f0f3a…, stat_bump2 db29d416…, wrap_g3 0ce8f637…)로 자리를 확인함.
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 다른 새 게임 SQL 과는 하나씩 차례로(동시에 실행하지 말 것).
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3o_') then raise exception 'g3o_ 함수가 이미 있음(다른 게임이 같은 접두어를 쓰는지 확인)'; end if;
  if exists (select 1 from public.items where kind in ('oboard', 'ostone') and id !~ '^o[bs]_') then raise exception 'oboard·ostone 종류를 다른 품목이 쓰고 있음'; end if;
  if exists (select 1 from public.achievements where id ~ '^om_' and game <> 'omok') then raise exception 'om_ 업적 id 를 다른 게임이 쓰고 있음'; end if;
end $$;

-- 1) 종류·게임 체크에 값 끼워 넣기 (지금 운영 값을 읽어 끝에 더함) ---------------------------
do $$
declare r record; def text; add text; nd text; n int;
begin
  n := 0;
  for r in select conname, conrelid::regclass::text tbl, pg_get_constraintdef(oid) c from pg_constraint
           where conname in ('items_kind_check', 'g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check') loop
    n := n + 1;
    def := r.c;
    add := case when r.conname = 'items_kind_check' then ', ''oboard''::text, ''ostone''::text' else ', ''omok''::text' end;
    if def like '%''omok''%' or def like '%''oboard''%' or def like '%''ostone''%' then raise exception '이미 들어 있음: % %', r.conname, def; end if;
    if (length(def) - length(replace(def, '::text])', ''))) / length('::text])') <> 1 then raise exception '끼워 넣을 자리가 한 곳이 아님: % %', r.conname, def; end if;
    nd := replace(def, '::text])', '::text' || add || '])');
    execute format('alter table %s drop constraint %I, add constraint %I %s', r.tbl, r.conname, r.conname, nd);
  end loop;
  if n <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', n; end if;
end $$;

-- 2) g3_practice_add / stat_bump2 / wrap_g3 에 값 끼워 넣기 ------------------------------
do $$
declare def text; anchor text; blk text; n int;
begin
  -- g3_practice_add: 게임 목록 + 오목 범위 확인
  def := pg_get_functiondef('public.g3_practice_add'::regproc);
  if def like '%''omok''%' then raise exception 'g3_practice_add 에 omok 이 이미 있음'; end if;
  select count(*) into n from regexp_matches(def, 'p_game not in \(([^)]*)\) then raise exception', 'g');
  if n <> 1 then raise exception 'g3_practice_add 게임 목록 자리가 % 곳', n; end if;
  def := regexp_replace(def, '(p_game not in \([^)]*)\) then raise exception', '\1, ''omok'') then raise exception');
  anchor := '  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key)';
  if (length(def) - length(replace(def, anchor, ''))) / length(anchor) <> 1 then raise exception 'g3_practice_add 끼워 넣을 자리가 한 곳이 아님'; end if;
  blk := '  if p_game = ''omok'' then' || chr(10) ||
         '    if p_mode not in (''free'', ''std'', ''renju'') or p_bots <> 1 or p_score > 113' || chr(10) ||
         '       or coalesce(st ->> ''c'', '''') not in (''0'', ''1'') or coalesce(st ->> ''n'', '''') !~ ''^[0-9]{1,3}$'' or (st ->> ''n'')::int not between 1 and 225' || chr(10) ||
         '       or coalesce(st ->> ''s'', '''') <> p_score::text or p_score <> (case when (st ->> ''c'') = ''0'' then ((st ->> ''n'')::int + 1) / 2 else (st ->> ''n'')::int / 2 end)' || chr(10) ||
         '       or coalesce(st ->> ''f'', '''') not in (''0'', ''1'') or ((st ->> ''f'') = ''1'' and (p_rank <> 1 or p_score < 5)) then raise exception ''bad result''; end if;' || chr(10) ||
         '  end if;' || chr(10);
  def := replace(def, anchor, blk || anchor);
  execute def;

  -- stat_bump2: 게임 정규식
  def := pg_get_functiondef('public.stat_bump2'::regproc);
  if def like '%|omok|%' then raise exception 'stat_bump2 에 omok 이 이미 있음'; end if;
  if (length(def) - length(replace(def, '|lounge|', ''))) / length('|lounge|') <> 1 then raise exception 'stat_bump2 끼워 넣을 자리가 한 곳이 아님'; end if;
  execute replace(def, '|lounge|', '|omok|lounge|');

  -- wrap_g3: 연말 결산 게임 배열
  def := pg_get_functiondef('public.wrap_g3'::regproc);
  if def like '%''omok''%' then raise exception 'wrap_g3 에 omok 이 이미 있음'; end if;
  select count(*) into n from regexp_matches(def, 'unnest\(array\[[^\]]*\]\) as game\)', 'g');
  if n <> 1 then raise exception 'wrap_g3 게임 배열 자리가 % 곳', n; end if;
  execute regexp_replace(def, '(unnest\(array\[[^\]]*)\]\) as game\)', '\1, ''omok'']) as game)');
end $$;

-- 3) 둔 수 다시 놓아 보기 ---------------------------------------------------------------
create or replace function public.g3o_replay(p_mv text, p_rule text)
 returns integer language plpgsql immutable security definer set search_path to ''
as $function$
declare b int[] := array_fill(0, array[225]); n int; k int; i int; x int; y int; c int; d int; dx int; dy int; run int; j int; xx int; yy int;
        dirs int[] := array[1, 0, 0, 1, 1, 1, 1, -1]; win boolean;
begin
  if p_mv is null or p_mv !~ '^([a-o][a-o]){1,225}$' or p_rule not in ('free', 'std', 'renju') then return -2; end if;
  n := length(p_mv) / 2;
  for k in 0 .. n - 1 loop
    x := ascii(substr(p_mv, k * 2 + 1, 1)) - 97; y := ascii(substr(p_mv, k * 2 + 2, 1)) - 97;
    i := y * 15 + x + 1;
    if b[i] <> 0 then return -2; end if;
    c := k % 2;
    b[i] := c + 1;
    win := false;
    for d in 0 .. 3 loop
      dx := dirs[d * 2 + 1]; dy := dirs[d * 2 + 2]; run := 1;
      for j in 1 .. 14 loop
        xx := x + dx * j; yy := y + dy * j;
        exit when xx < 0 or xx > 14 or yy < 0 or yy > 14 or b[yy * 15 + xx + 1] <> c + 1;
        run := run + 1;
      end loop;
      for j in 1 .. 14 loop
        xx := x - dx * j; yy := y - dy * j;
        exit when xx < 0 or xx > 14 or yy < 0 or yy > 14 or b[yy * 15 + xx + 1] <> c + 1;
        run := run + 1;
      end loop;
      if run = 5 or (run > 5 and not (p_rule = 'std' or (p_rule = 'renju' and c = 0))) then win := true; end if;
    end loop;
    if win then
      if k < n - 1 then return -2; end if;
      return c;
    end if;
  end loop;
  return -1;
end $function$;

-- 4) 자리 잡기 · 결과 알리기 · 기록 · 업적 ---------------------------------------------
create or replace function public.g3o_open(p_key text, p_cid text, p_mode text)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$' or p_mode is null or p_mode not in ('free', 'std', 'renju') then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  select * into b from public.g3_seats where game = 'omok' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if (select count(*) from public.g3_seats where game = 'omok' and game_key = p_key) >= 2 then return json_build_object('err', 'full'); end if;
  if exists (select 1 from public.g3_seats where game = 'omok' and game_key = p_key and (opts ->> 'mode' <> p_mode or done)) then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'omok' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('omok', p_key, p_cid, u, jsonb_build_object('mode', p_mode), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

create or replace function public.g3o_report(p_key text, p_cid text, p_secret uuid, p_res jsonb)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; n int; k text; v jsonb; w int; wc int; mv text;
begin
  select * into b from public.g3_seats where game = 'omok' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  if p_res is null or jsonb_typeof(p_res) = 'null' then
    update public.g3_seats set st = '{"quit":true}'::jsonb, done = true, updated_at = clock_timestamp() where game = 'omok' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true);
  end if;
  if jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 1400 or jsonb_typeof(p_res -> 's') <> 'object' or not ((p_res -> 's') ? p_cid)
     or coalesce(p_res ->> 'end', '') not in ('five', 'resign', 'time') then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res);
  if n <> 3 then return json_build_object('err', 'bad'); end if;
  select count(*) into n from jsonb_object_keys(p_res -> 's');
  if n <> 2 then return json_build_object('err', 'bad'); end if;
  for k, v in select * from jsonb_each(p_res -> 's') loop
    if k !~ '^[a-z0-9]{8,40}$' or jsonb_typeof(v) <> 'object' or coalesce(v ->> 'c', '') not in ('0', '1') or coalesce(v ->> 'r', '') not in ('1', '2') then return json_build_object('err', 'bad'); end if;
  end loop;
  if (select count(distinct x.value ->> 'c') from jsonb_each(p_res -> 's') x) <> 2 or (select count(*) from jsonb_each(p_res -> 's') x where (x.value ->> 'r') = '1') <> 1 then return json_build_object('err', 'bad'); end if;
  mv := coalesce(p_res ->> 'mv', '');
  w := public.g3o_replay(mv, b.opts ->> 'mode');
  select (x.value ->> 'c')::int into wc from jsonb_each(p_res -> 's') x where (x.value ->> 'r') = '1';
  if w = -2 or ((p_res ->> 'end') = 'five') <> (w >= 0) or (w >= 0 and w <> wc) then return json_build_object('err', 'bad'); end if;
  update public.g3_seats set st = jsonb_build_object('res', p_res), done = true, updated_at = clock_timestamp() where game = 'omok' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true);
end $function$;

create or replace function public.g3o_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; pick jsonb; votes int; reps int; quits int; nm int; t0 timestamptz;
begin
  if not exists (select 1 from public.g3_seats where game = 'omok' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3o:' || p_key));
  if exists (select 1 from public.g3_results where game = 'omok' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'omok' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done) into n_users, n_wait from public.g3_seats where game = 'omok' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and (select max(updated_at) from public.g3_seats where game = 'omok' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  select count(*) filter (where st ? 'res'), count(*) filter (where (st ->> 'quit') = 'true') into reps, quits from public.g3_seats where game = 'omok' and game_key = p_key and user_id is not null;
  select st -> 'res', count(*) into pick, votes from public.g3_seats where game = 'omok' and game_key = p_key and user_id is not null and st ? 'res' group by 1 order by 2 desc limit 1;
  if pick is null or votes <> reps or votes + quits < 2 then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  if exists (select 1 from public.g3_seats s where s.game = 'omok' and s.game_key = p_key and (s.st ->> 'quit') = 'true' and (pick -> 's' -> s.cid ->> 'r') = '1') then return json_build_object('saved', 0, 'why', 'mismatch'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'omok' and game_key = p_key;
  nm := length(pick ->> 'mv') / 2;
  if t0 > now() - interval '20 seconds' or ((pick ->> 'end') <> 'five' and (nm < 10 or t0 > now() - interval '30 seconds')) then return json_build_object('saved', 0, 'why', 'fast'); end if;
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'omok', s.opts ->> 'mode', p_key, s.user_id, (pick -> 's' -> s.cid ->> 'r')::int, q.sc, 2,
         jsonb_build_object('c', q.c, 'n', nm, 's', q.sc, 'f', case when (pick ->> 'end') = 'five' and (pick -> 's' -> s.cid ->> 'r') = '1' then 1 else 0 end)
  from public.g3_seats s
  cross join lateral (select (pick -> 's' -> s.cid ->> 'c')::int c, case when (pick -> 's' -> s.cid ->> 'c') = '0' then (nm + 1) / 2 else nm / 2 end sc) q
  where s.game = 'omok' and s.game_key = p_key and s.user_id is not null and (pick -> 's') ? s.cid
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'omok' and game_key = p_key));
end $function$;

create or replace function public.g3o_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'omok'),
       p as (select * from public.g3_practice where user_id = u and game = 'omok' and score <= 113),
       al as (select mode, rank, least(greatest(score, 0), 113) score, stat from r union all select mode, rank, score, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games,
         (select count(*) from p where rank = 1 and level in ('normal', 'hard')) normw, (select count(*) from p where rank = 1 and level = 'hard') hardw,
         count(*) filter (where rank = 1 and coalesce(stat ->> 'c', '') = '1') white,
         count(*) filter (where rank = 1 and mode = 'renju') renju,
         count(*) filter (where rank = 1 and coalesce(stat ->> 'f', '') = '1' and score between 5 and 9) quick,
         count(*) filter (where rank = 1 and coalesce((stat ->> 'n')::int, 0) >= 100) longw,
         coalesce(sum(score), 0) stones from al),
       ok as (select a.id from public.achievements a, st where a.game = 'omok' and a.kind = 'auto' and (case a.metric
           when 'g3om_wins' then st.wins when 'g3om_games' then st.games when 'g3om_normw' then st.normw when 'g3om_hardw' then st.hardw
           when 'g3om_white' then st.white when 'g3om_renju' then st.renju when 'g3om_quick' then st.quick when 'g3om_long' then st.longw
           when 'g3om_stones' then st.stones else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

revoke all on function public.g3o_replay(text, text), public.g3o_open(text, text, text), public.g3o_report(text, text, uuid, jsonb),
  public.g3o_close(text, text, uuid), public.g3o_claim() from public, anon;
grant execute on function public.g3o_open(text, text, text), public.g3o_report(text, text, uuid, jsonb),
  public.g3o_close(text, text, uuid), public.g3o_claim() to authenticated;

-- 5) 업적 (합계 330P) -------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('om_first_win', 'omok', '첫 오목 승리', '오목 온라인 대전에서 처음으로 이기기', 'auto', 'g3om_wins', 1, 10, false, 1310),
  ('om_wins_10', 'omok', '열 판의 승자', '오목 온라인 대전에서 10번 이기기', 'auto', 'g3om_wins', 10, 40, false, 1311),
  ('om_wins_30', 'omok', '판 위의 고수', '오목 온라인 대전에서 30번 이기기', 'auto', 'g3om_wins', 30, 50, false, 1312),
  ('om_games_30', 'omok', '서른 판의 수읽기', '오목 온라인 대전 30판 하기', 'auto', 'g3om_games', 30, 20, false, 1313),
  ('om_bot_normal', 'omok', '봇과 한 수', '보통 이상 봇을 이기기', 'auto', 'g3om_normw', 1, 10, false, 1314),
  ('om_hardbot', 'omok', '어려운 상대', '어려움 봇을 이기기', 'auto', 'g3om_hardw', 1, 25, false, 1315),
  ('om_hard5', 'omok', '돌담 넘기', '어려움 봇을 5번 이기기', 'auto', 'g3om_hardw', 5, 35, false, 1316),
  ('om_white', 'omok', '뒤에서 두는 사람', '백을 잡고 이기기', 'auto', 'g3om_white', 1, 15, false, 1320),
  ('om_renju', 'omok', '렌주의 맛', '렌주룰 판에서 이기기', 'auto', 'g3om_renju', 1, 20, false, 1321),
  ('om_quick', 'omok', '아홉 수 안에', '내 돌 9개 이하로 다섯 줄을 만들어 이기기', 'auto', 'g3om_quick', 1, 25, false, 1322),
  ('om_stones500', 'omok', '돌 오백 개', '돌을 모두 500개 두기', 'auto', 'g3om_stones', 500, 20, false, 1323),
  ('om_stones2000', 'omok', '돌 이천 개', '돌을 모두 2000개 두기', 'auto', 'g3om_stones', 2000, 30, false, 1324),
  ('om_long', 'omok', '긴 수읽기', '100수 넘게 이어진 판에서 이기기', 'auto', 'g3om_long', 1, 30, true, 1330)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 6) 상점 품목 · 레벨 보상 · 업적 보상 (보이기만, 승패와 상관없음) ----------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('ob_maple', 'oboard', '단풍 판', 60, '{"k":"maple","tier":"rare"}', 1),
  ('ob_paper', 'oboard', '한지 판', 80, '{"k":"paper","tier":"rare"}', 2),
  ('ob_jade', 'oboard', '옥빛 판', 100, '{"k":"jade","tier":"rare"}', 3),
  ('ob_ebony', 'oboard', '먹빛 판', 150, '{"k":"ebony","tier":"epic"}', 4),
  ('ob_night', 'oboard', '밤하늘 판', 0, '{"k":"night","lv":30,"tier":"legend"}', 910),
  ('ob_gold', 'oboard', '금박 판', 0, '{"k":"gold","lv":999,"ach":"om_wins_30","tier":"legend"}', 920),
  ('os_shell', 'ostone', '조개 돌', 60, '{"k":"shell","tier":"rare"}', 1),
  ('os_wood', 'ostone', '나무 돌', 80, '{"k":"wood","tier":"rare"}', 2),
  ('os_glass', 'ostone', '유리 돌', 100, '{"k":"glass","tier":"rare"}', 3),
  ('os_candy', 'ostone', '사탕 돌', 150, '{"k":"candy","tier":"epic"}', 4),
  ('os_star', 'ostone', '별빛 돌', 200, '{"k":"star","tier":"epic"}', 5),
  ('os_gold', 'ostone', '금테 돌', 0, '{"k":"gold","lv":999,"ach":"om_hard5","tier":"legend"}', 920)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'omok';                                   -- 13 · 330
-- select kind, count(*) from public.items where kind in ('oboard', 'ostone') group by 1;                         -- 6 · 6
-- select proname from pg_proc where proname ~ '^g3o_' order by 1;                                                 -- claim, close, open, replay, report
-- select public.g3o_replay('hhaaihabjhackhadlh', 'std');                                                          -- 흑 다섯 → 0
-- select public.g3o_replay('hhhh', 'std');                                                                        -- 같은 칸 → -2
-- select prosrc ~ '''omok''' from pg_proc where oid = 'public.g3_practice_add'::regproc;                          -- true
-- select prosrc ~ '\|omok\|' from pg_proc where oid = 'public.stat_bump2'::regproc;                               -- true
-- select prosrc ~ '''omok''\]' from pg_proc where oid = 'public.wrap_g3'::regproc;                                -- true
-- select conname, pg_get_constraintdef(oid) ~ 'omok|oboard' from pg_constraint
--   where conname in ('items_kind_check', 'g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check'); -- 모두 true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where id in ('ob_maple','ob_paper','ob_jade','ob_ebony','ob_night','ob_gold','os_shell','os_wood','os_glass','os_candy','os_star','os_gold');
-- delete from public.achievements where game = 'omok';
-- drop function public.g3o_replay(text, text), public.g3o_open(text, text, text), public.g3o_report(text, text, uuid, jsonb), public.g3o_close(text, text, uuid), public.g3o_claim();
-- (체크·g3_practice_add·stat_bump2·wrap_g3 에 남은 'omok' 값은 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
