-- g3-18: 퀴즈쇼 "이미 본 문제 덜 내기" 계정 기록 · 2026-12-17 (Claude) · 아직 실행 안 함(수한님 승인 뒤 실행)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦, 기존 표·함수는 손대지 않음)
--   · 표 g3q_seen(user_id 기본키, ids 본 문제 번호 목록, updated_at)
--       ids = 문제마다 바뀌지 않는 6글자 번호(소문자·숫자)를 쉼표로 이은 글, 최근 1500개까지만 남김
--       RLS 켜고 정책 없음 → 표를 직접 읽거나 쓸 수 없고 아래 두 함수로만 자기 줄을 다룸
--   · g3q_seen_get()        내 목록 받기(없으면 빈 글)
--   · g3q_seen_add(p_ids)   본 번호 1~60개를 내 목록 끝에 더하기(중복은 앞의 것을 지우고 뒤로), 1500개 넘으면 오래된 것부터 버림
--   두 함수 모두 로그인한 사람(authenticated)만 실행, security definer, search_path=''
-- 바꾸는 것: 없음
-- 로그인 안 한 사람은 기기(localStorage qz-seen2)에만 남깁니다. 이 SQL 을 실행하기 전에도 게임은 기기 기록으로 그대로 돌아갑니다.
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 이미 있으면 오류를 내고 전체 취소.
-- 되돌리기: 맨 아래 "되돌리기" 주석. 확인: 맨 아래 "확인" select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

do $$
begin
  if to_regclass('public.g3q_seen') is not null
     or exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('g3q_seen_get', 'g3q_seen_add')) then
    raise exception 'g3q_seen 이 이미 있음(이미 적용됐는지 확인)';
  end if;
end $$;

create table public.g3q_seen (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ids text not null default '' check (ids ~ '^([0-9a-z]{6}(,[0-9a-z]{6})*)?$' and length(ids) <= 1500 * 7),
  updated_at timestamptz not null default now()
);
alter table public.g3q_seen enable row level security;
revoke all on table public.g3q_seen from public, anon, authenticated;

create function public.g3q_seen_get()
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select s.ids from public.g3q_seen s where s.user_id = auth.uid()), '')
$$;

create function public.g3q_seen_add(p_ids text)
returns integer language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); cur text; merged text; n int;
begin
  if u is null then return 0; end if;
  if p_ids is null or p_ids !~ '^[0-9a-z]{6}(,[0-9a-z]{6}){0,59}$' then raise exception 'bad ids'; end if;
  select s.ids into cur from public.g3q_seen s where s.user_id = u for update;
  -- 예전 목록 + 새 번호, 같은 번호는 마지막 자리 하나만 남기고 순서를 지킨 뒤 뒤에서 1500개
  with a as (
    select x, ord from unnest(string_to_array(concat_ws(',', nullif(cur, ''), p_ids), ','))
      with ordinality as t(x, ord) where x <> ''
  ), b as (select x, max(ord) ord from a group by x),
     c as (select x, ord from b order by ord desc limit 1500)
  select string_agg(x, ',' order by ord), count(*)::int into merged, n from c;
  insert into public.g3q_seen as s (user_id, ids, updated_at) values (u, merged, now())
    on conflict (user_id) do update set ids = excluded.ids, updated_at = now();
  return n;
end $$;

revoke execute on function public.g3q_seen_get(), public.g3q_seen_add(text) from public, anon;
grant execute on function public.g3q_seen_get(), public.g3q_seen_add(text) to authenticated;

commit;

-- 확인 ─────────────────────────────────────────────────────────────────────────
-- select relrowsecurity from pg_class where oid = 'public.g3q_seen'::regclass;                    -- true
-- select proname, prosecdef, proconfig from pg_proc where proname in ('g3q_seen_get','g3q_seen_add'); -- t, {search_path=""}
-- select has_function_privilege('anon', 'public.g3q_seen_add(text)', 'execute');                  -- false
-- select has_function_privilege('authenticated', 'public.g3q_seen_add(text)', 'execute');         -- true

-- 되돌리기 ───────────────────────────────────────────────────────────────────────
-- begin; drop function public.g3q_seen_add(text); drop function public.g3q_seen_get(); drop table public.g3q_seen; commit;
