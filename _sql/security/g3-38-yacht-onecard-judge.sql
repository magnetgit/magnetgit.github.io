-- g3-38: 요트 다이스·원카드 기록을 서버가 직접 만들기 · 2026-12-24 만듦 · 운영 적용 2026-12-24 23:41 KST(사용자 승인)
-- ─────────────────────────────────────────────────────────────────────────
-- 왜: 두 게임의 기록을 서버가 확인해서 남긴다(사용자 요청 2026-12-24).
-- 이 파일은 더하기만 한다(표 3개, 함수 7개). 예전 화면도 그대로 돌아간다. 옛 길을 막는 것은 g3-39.
--   요트: 주사위를 서버가 굴리고, 점수도 서버가 계산한다. yd_open(자리) → yd_roll(굴리기) → yd_pick(칸 고르기) → yd_end(기록)
--         대전은 그 방에서 12칸을 다 채운 점수판끼리 서버가 등수를 매긴다. 로그인한 사람이 2명 이상이어야 남는다(예전과 같음).
--   원카드: 시작할 때 자기 계정으로 자리를 잡고(oc_open), 끝나면 결과를 올린다(oc_end).
--         같은 판에 앉은 사람의 과반(최소 2명)이 같은 결과를 올려야 남고, 자리를 잡지 않은 사람의 기록은 만들 수 없다.
-- 남는 표는 예전과 같다(reports, oc_reports, practice, oc_practice, game_stats). 순위·포인트·업적 계산은 바뀌지 않는다.
-- 한계: 요트 봇의 점수와 원카드 결과는 여전히 화면이 알려 준다. 원카드는 두 계정이 짜면 속일 수 있다.
-- 한 번에 실행(한 트랜잭션). 되돌리기: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────
begin;

do $$
begin
  if to_regclass('public.yd_boards') is not null or to_regclass('public.oc_seats') is not null or to_regclass('public.ach_ok') is not null then raise exception '이미 실행한 파일'; end if;
  if md5(pg_get_functiondef('public._yj_calc(integer[],integer)'::regprocedure)) is null then raise exception '_yj_calc 없음'; end if;
end $$;

-- 1) 표: 모두 함수로만 드나든다
create table public.yd_boards (
  game_key text not null, cid text not null, user_id uuid references public.profiles(id) on delete cascade, secret uuid not null default gen_random_uuid(),
  dice int[] not null default '{1,2,3,4,5}', held boolean[] not null default '{f,f,f,f,f}', rolls int not null default 0,
  scores int[] not null default array_fill(null::int, array[12]), turns jsonb not null default '[]',
  started_at timestamptz not null default now(), updated_at timestamptz not null default now(), done_at timestamptz,
  primary key (game_key, cid));
create index yd_boards_started on public.yd_boards (started_at);
create index yd_boards_user on public.yd_boards (user_id);
create table public.oc_seats (
  game_key text not null, user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(), res jsonb, res_at timestamptz,
  primary key (game_key, user_id));
create index oc_seats_started on public.oc_seats (started_at);
create index oc_seats_user on public.oc_seats (user_id);
create table public.ach_ok (
  user_id uuid not null references public.profiles(id) on delete cascade, ach_id text not null references public.achievements(id) on delete cascade,
  at timestamptz not null default now(), primary key (user_id, ach_id));
create index ach_ok_ach on public.ach_ok (ach_id);
alter table public.yd_boards enable row level security;
alter table public.oc_seats enable row level security;
alter table public.ach_ok enable row level security;
revoke all on public.yd_boards, public.oc_seats, public.ach_ok from public, anon, authenticated;

-- 2) 요트 업적 조건: yacht/engine.js 의 feats 와 같다. 차례 하나 = [눈 5개 글자, 굴린 수, 칸, 점수]
create function public._yd_feats(t jsonb, sc int[]) returns text[] language sql immutable set search_path to ''
as $function$
  with x as (select n, e ->> 0 d, (e ->> 1)::int r, (e ->> 2)::int c, (e ->> 3)::int p, (e ->> 0) = repeat(left(e ->> 0, 1), 5) y
             from jsonb_array_elements(t) with ordinality q(e, n)),
       s as (select public._yj_total(sc) total, (select sum(sc[k]) from generate_series(1, 6) k) up,
                    (select count(*) from x where y) ys)
  select array_remove(array[
    case when s.ys >= 1 then 'yacht' end, case when s.ys >= 2 then 'yacht_twice' end, case when s.ys >= 3 then 'yacht_three' end,
    case when exists (select 1 from x where y and r = 1) then 'yacht_first' end,
    case when exists (select 1 from x where y and left(d, 1) = '6') then 'six_yacht' end,
    case when exists (select 1 from x where y and left(d, 1) = '1') then 'one_yacht' end,
    case when s.up >= 63 then 'bonus' end, case when sc[11] = 30 then 'l_straight' end,
    case when not exists (select 1 from unnest(sc) v where v is null or v = 0) then 'no_zero' end,
    case when s.total < 100 then 'low_score' end,
    case when not exists (select 1 from generate_series(1, 6) k where sc[k] < 4 * k) then 'upper_master' end,
    case when exists (select 1 from x where c = 10 and p = 30 and r = 1) then 'first_lstraight' end,
    case when exists (select 1 from x where n = 12 and c = 11 and p = 50) then 'last_yacht' end,
    case when s.total >= 150 and not exists (select 1 from x where r <> 1) then 'gut_feeling' end], null)
  from s
$function$;

-- 3) 요트: 자리 잡기. 같은 계정이 다시 부르면(새로고침) 이어서 준다
create function public.yd_open(p_key text, p_cid text) returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.yd_boards;
begin
  if p_key is null or p_key !~ '^[A-Z0-9]{4,8}:[0-9]{1,12}$' or p_cid is null or p_cid !~ '^[A-Za-z0-9_]{4,40}$' then return json_build_object('err', 'bad'); end if;
  if u is not null and not exists (select 1 from public.profiles where id = u) then u := null; end if;
  if u is null and p_key like 'SOLO:%' then return json_build_object('err', 'login'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('yd:' || p_key));
  select * into b from public.yd_boards where game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is null or b.user_id is distinct from u then return json_build_object('err', 'taken'); end if;
  else
    if (select count(*) from public.yd_boards where game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
    if u is not null and exists (select 1 from public.yd_boards where game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
    if (select count(*) from public.yd_boards where started_at > now() - interval '1 minute') >= 240 then return json_build_object('err', 'busy'); end if;
    delete from public.yd_boards where started_at < now() - interval '3 days';
    insert into public.yd_boards (game_key, cid, user_id) values (p_key, p_cid, u) returning * into b;
  end if;
  return json_build_object('secret', b.secret, 'dice', b.dice, 'rolls', b.rolls, 'k', jsonb_array_length(b.turns));
end $function$;

-- 4) 요트: 굴리기. p_k = 채운 칸 수, p_r = 이번 차례에 이미 굴린 수. 답을 못 받아 다시 부르면 같은 눈을 돌려준다
create function public.yd_roll(p_key text, p_cid text, p_secret uuid, p_k int, p_r int, p_held boolean[]) returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.yd_boards; h boolean[] := p_held; d int[]; i int;
begin
  select * into b from public.yd_boards where game_key = p_key and cid = p_cid for update;
  if not found or b.secret is distinct from p_secret then return json_build_object('err', 'seat'); end if;
  if b.done_at is not null or p_k is distinct from jsonb_array_length(b.turns) then return json_build_object('err', 'turn'); end if;
  if b.rolls = p_r + 1 then return json_build_object('dice', b.dice, 'held', b.held, 'rolls', b.rolls); end if;
  if p_r is distinct from b.rolls or b.rolls >= 3 then return json_build_object('err', 'turn'); end if;
  if b.rolls = 0 then h := '{f,f,f,f,f}'; end if;
  if array_length(h, 1) is distinct from 5 or array_position(h, null) is not null or not (false = any(h)) then return json_build_object('err', 'bad'); end if;
  d := b.dice;
  for i in 1..5 loop if not h[i] then d[i] := 1 + floor(random() * 6)::int; end if; end loop;
  update public.yd_boards set dice = d, held = h, rolls = b.rolls + 1, updated_at = clock_timestamp() where game_key = p_key and cid = p_cid;
  return json_build_object('dice', d, 'held', h, 'rolls', b.rolls + 1);
end $function$;

-- 5) 요트: 칸 고르기. 점수는 서버의 눈으로 서버가 계산
create function public.yd_pick(p_key text, p_cid text, p_secret uuid, p_k int, p_cat int) returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.yd_boards; pts int; sc int[]; t jsonb;
begin
  select * into b from public.yd_boards where game_key = p_key and cid = p_cid for update;
  if not found or b.secret is distinct from p_secret then return json_build_object('err', 'seat'); end if;
  if p_cat is null or p_cat not between 0 and 11 then return json_build_object('err', 'bad'); end if;
  if jsonb_array_length(b.turns) = p_k + 1 and (b.turns -> p_k ->> 2)::int = p_cat then return json_build_object('ok', true, 'pts', b.scores[p_cat + 1]); end if;
  if p_k is distinct from jsonb_array_length(b.turns) or b.rolls < 1 or b.scores[p_cat + 1] is not null then return json_build_object('err', 'turn'); end if;
  pts := public._yj_calc(b.dice, p_cat); sc := b.scores; sc[p_cat + 1] := pts;
  t := b.turns || jsonb_build_array(jsonb_build_array(array_to_string(b.dice, ''), b.rolls, p_cat, pts));
  update public.yd_boards set scores = sc, turns = t, rolls = 0, held = '{f,f,f,f,f}', updated_at = clock_timestamp(),
         done_at = case when jsonb_array_length(t) = 12 then clock_timestamp() end where game_key = p_key and cid = p_cid;
  return json_build_object('ok', true, 'pts', pts);
end $function$;

-- 6) 요트: 기록. p_hum = 판에 있던 사람 수, 혼자면 봇 정보(없으면 p_bots 0)
create function public.yd_end(p_key text, p_cid text, p_secret uuid, p_hum int, p_bots int, p_level text, p_bot int) returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.yd_boards; tot int; ys int; code text := split_part(p_key, ':', 1); gid text := split_part(p_key, ':', 2);
        solo boolean := p_key like 'SOLO:%'; n_done int; n_users int; md text; gk text;
begin
  perform pg_advisory_xact_lock(hashtext('yd:' || p_key));
  select * into b from public.yd_boards where game_key = p_key and cid = p_cid;
  if not found or b.secret is distinct from p_secret then return json_build_object('err', 'seat'); end if;
  if u is null or b.user_id is distinct from u then return json_build_object('err', 'login'); end if;
  if public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  if b.done_at is null then return json_build_object('err', 'turn'); end if;
  if b.done_at - b.started_at < interval '40 seconds' then return json_build_object('err', 'fast'); end if;
  tot := public._yj_total(b.scores);
  select count(*) into ys from jsonb_array_elements(b.turns) e where (e ->> 0) = repeat(left(e ->> 0, 1), 5);
  md := case when coalesce(p_hum, 1) > 1 and not solo then 'online' when coalesce(p_bots, 0) > 0 then 'bot' else 'solo' end;
  insert into public.game_stats (user_id, game_key, mode, score, yachts, bonus)
    values (u, case when solo then 'ai:' || gid else p_key end, md, tot, ys, 'bonus' = any(public._yd_feats(b.turns, b.scores))) on conflict do nothing;
  insert into public.ach_ok (user_id, ach_id)
    select u, a.id from public.achievements a where a.game = 'yacht' and a.kind = 'feat' and a.id = any(public._yd_feats(b.turns, b.scores)) on conflict do nothing;

  if md <> 'online' then
    if (select count(*) from public.yd_boards x where x.game_key = p_key and x.user_id is not null) > 1 then return json_build_object('err', 'bad'); end if;
    gk := case when md = 'solo' then 'solo:' || case when solo then 'ai' else code end || ':' || gid when solo then 'ai:' || gid else 'bots:' || p_key end;
    if exists (select 1 from public.practice where user_id = u and game_key = gk) then return json_build_object('ok', true); end if;
    if md = 'bot' and (coalesce(p_level, '') not in ('easy', 'normal', 'hard') or p_bot is null or p_bot not between 0 and 330) then return json_build_object('err', 'bad'); end if;
    if exists (select 1 from public.practice where user_id = u and created_at > now() - interval '40 seconds') then return json_build_object('err', 'fast'); end if;
    insert into public.practice (user_id, game_key, kind, level, score, bot_score, result)
      values (u, gk, md, case when md = 'bot' then p_level end, tot, case when md = 'bot' then p_bot end,
              case when md = 'bot' then case when tot > p_bot then 'win' when tot < p_bot then 'lose' else 'draw' end end);
    return json_build_object('ok', true);
  end if;

  if exists (select 1 from public.reports where game_id = p_key) then return json_build_object('ok', true); end if;
  /* 아직 두는 사람이 있으면 기다림. 100초 동안 아무것도 안 한 점수판은 나간 것으로 봄 */
  if exists (select 1 from public.yd_boards x where x.game_key = p_key and x.done_at is null and x.updated_at > now() - interval '100 seconds') then return json_build_object('wait', true); end if;
  select count(*), count(distinct x.user_id) into n_done, n_users from public.yd_boards x
    where x.game_key = p_key and x.done_at - x.started_at >= interval '40 seconds';
  if n_users < 2 then return json_build_object('ok', false, 'why', 'few'); end if;
  insert into public.reports (game_id, subject, reporter, rank, score, players)
  select p_key, s.user_id, r.user_id, s.rk, s.total, n_done
  from (select x.user_id, public._yj_total(x.scores) total, rank() over (order by public._yj_total(x.scores) desc) rk
        from public.yd_boards x where x.game_key = p_key and x.done_at - x.started_at >= interval '40 seconds') s
  cross join (select x.user_id from public.yd_boards x where x.game_key = p_key and x.user_id is not null and x.done_at - x.started_at >= interval '40 seconds') r
  where s.user_id is not null
  on conflict do nothing;
  return json_build_object('ok', true);
end $function$;

-- 7) 원카드: 자리 잡기
create function public.oc_open(p_key text) returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid();
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then return json_build_object('err', 'login'); end if;
  if p_key is null or p_key !~ '^g3-[A-Za-z0-9]{1,8}-[0-9]{6,14}$' then return json_build_object('err', 'bad'); end if;
  if public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('oc:' || p_key));
  if exists (select 1 from public.oc_seats where game_key = p_key and user_id = u) then return json_build_object('ok', true); end if;
  if exists (select 1 from public.oc_seats where game_key = p_key and res is not null) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.oc_seats where game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  if (select count(*) from public.oc_seats where user_id = u and started_at > now() - interval '1 minute') >= 12 then return json_build_object('err', 'busy'); end if;
  delete from public.oc_seats where started_at < now() - interval '14 days';
  insert into public.oc_seats (game_key, user_id) values (p_key, u);
  return json_build_object('ok', true);
end $function$;

-- 8) 원카드: 결과 올리기. p_res = {n: 사람 수, bots, lv, p: {계정: {r 등수, c 남은 카드, b 파산 0/1, f 업적 조건들}}}
create function public.oc_end(p_key text, p_res jsonb) returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); s public.oc_seats; k text; v jsonb; n int; me jsonb; pick jsonb; votes int; reps int; gk text;
begin
  if u is null then return json_build_object('err', 'login'); end if;
  if public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('oc:' || p_key));
  select * into s from public.oc_seats where game_key = p_key and user_id = u;
  if not found then return json_build_object('err', 'seat'); end if;
  if s.res is null then
    if s.started_at > now() - interval '20 seconds' then return json_build_object('err', 'fast'); end if;
    if p_res is null or jsonb_typeof(p_res) <> 'object' or pg_column_size(p_res) > 6000 or coalesce(p_res ->> 'n', '') !~ '^[1-8]$'
       or jsonb_typeof(p_res -> 'p') is distinct from 'object' or not (p_res -> 'p' ? u::text) then return json_build_object('err', 'bad'); end if;
    n := (p_res ->> 'n')::int;
    for k, v in select * from jsonb_each(p_res -> 'p') loop
      if k !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or jsonb_typeof(v) <> 'object' or coalesce(v ->> 'r', '') !~ '^[1-8]$'
         or coalesce(v ->> 'c', '') !~ '^[0-9]{1,2}$' or (v ->> 'c')::int > 60 or coalesce(v ->> 'b', '') !~ '^[01]$'
         or jsonb_typeof(v -> 'f') is distinct from 'array' then return json_build_object('err', 'bad'); end if;
    end loop;
    if (select count(*) from jsonb_object_keys(p_res -> 'p')) > n then return json_build_object('err', 'bad'); end if;
    if n > 1 and exists (select 1 from jsonb_each(p_res -> 'p') e group by e.value ->> 'r' having count(*) > 1) then return json_build_object('err', 'bad'); end if;
    if n > 1 and exists (select 1 from jsonb_each(p_res -> 'p') e where (e.value ->> 'r')::int > n) then return json_build_object('err', 'bad'); end if;
    me := p_res -> 'p' -> u::text;
    if n = 1 then
      if coalesce(p_res ->> 'bots', '') !~ '^[1-3]$' or coalesce(p_res ->> 'lv', '') not in ('easy', 'normal', 'hard') or (me ->> 'r')::int > (p_res ->> 'bots')::int + 1 then return json_build_object('err', 'bad'); end if;
      if (select count(*) from public.oc_seats where game_key = p_key) > 1 then return json_build_object('err', 'bad'); end if;
      gk := 'g3:' || split_part(p_key, '-', 3);
      if not exists (select 1 from public.oc_practice where user_id = u and game_key = gk) then
        if exists (select 1 from public.oc_practice where user_id = u and created_at > now() - interval '30 seconds') then return json_build_object('err', 'fast'); end if;
        insert into public.oc_practice (user_id, game_key, level, bots, rank, cards)
          values (u, gk, p_res ->> 'lv', (p_res ->> 'bots')::int, (me ->> 'r')::int, (me ->> 'c')::int);
      end if;
    end if;
    update public.oc_seats set res = p_res, res_at = clock_timestamp() where game_key = p_key and user_id = u;
    insert into public.ach_ok (user_id, ach_id)
      select u, a.id from public.achievements a where a.game = 'onecard' and a.kind = 'feat' and (me -> 'f') ? a.id on conflict do nothing;
    if n = 1 then return json_build_object('ok', true); end if;
  elsif s.res ->> 'n' = '1' then return json_build_object('ok', true);
  end if;

  if exists (select 1 from public.oc_reports where game_id = p_key) then return json_build_object('ok', true); end if;
  if (select count(*) from public.oc_seats where game_key = p_key) < 2 then return json_build_object('ok', false, 'why', 'few'); end if;
  if exists (select 1 from public.oc_seats where game_key = p_key and res is null)
     and (select max(res_at) from public.oc_seats where game_key = p_key) > now() - interval '25 seconds' then return json_build_object('wait', true); end if;
  select count(*) into reps from public.oc_seats where game_key = p_key and res is not null;
  select x.res, count(*) into pick, votes from public.oc_seats x where x.game_key = p_key and x.res is not null group by x.res order by 2 desc limit 1;
  if reps < 2 then return json_build_object('ok', false, 'why', 'few'); end if;
  if votes < 2 or votes * 2 <= reps then return json_build_object('ok', false, 'why', 'mismatch'); end if;
  insert into public.oc_reports (game_id, subject, reporter, rank, players, cards, bankrupt)
  select p_key, a.user_id, r.user_id, (e.value ->> 'r')::int, (pick ->> 'n')::int, (e.value ->> 'c')::int, e.value ->> 'b' = '1'
  from jsonb_each(pick -> 'p') e
  join public.oc_seats a on a.game_key = p_key and a.user_id::text = e.key
  join public.oc_seats r on r.game_key = p_key and r.res = pick
  on conflict do nothing;
  return json_build_object('ok', true);
end $function$;

revoke all on function public._yd_feats(jsonb, int[]), public.yd_open(text, text), public.yd_roll(text, text, uuid, int, int, boolean[]), public.yd_pick(text, text, uuid, int, int),
  public.yd_end(text, text, uuid, int, int, text, int), public.oc_open(text), public.oc_end(text, jsonb) from public, anon, authenticated;
grant execute on function public.yd_open(text, text), public.yd_roll(text, text, uuid, int, int, boolean[]), public.yd_pick(text, text, uuid, int, int) to anon, authenticated;
grant execute on function public.yd_end(text, text, uuid, int, int, text, int), public.oc_open(text), public.oc_end(text, jsonb) to authenticated;

commit;
notify pgrst, 'reload schema';

-- 되돌리기(g3-39 를 실행하지 않았을 때만):
--   drop function public.oc_end(text, jsonb), public.oc_open(text), public.yd_end(text, text, uuid, int, int, text, int), public.yd_pick(text, text, uuid, int, int),
--     public.yd_roll(text, text, uuid, int, int, boolean[]), public.yd_open(text, text), public._yd_feats(jsonb, int[]);
--   drop table public.ach_ok, public.oc_seats, public.yd_boards;
