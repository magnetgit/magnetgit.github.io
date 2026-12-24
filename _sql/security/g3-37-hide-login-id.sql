-- g3-37: 로그인 아이디(profiles.username) 숨기기 · 2026-12-24 만듦 · 운영 적용 2026-12-24 22:37 KST(사용자 승인)
-- ─────────────────────────────────────────────────────────────────────────
-- 왜: 로그인 아이디는 본인과 관리자만 보게 한다(사용자 요청 2026-12-24).
-- 바꾸는 것
--   · profiles: username 열만 읽기 권한을 뺀다. 나머지 열(별명·장착한 꾸미기·가입일)은 지금처럼 읽힌다.
--   · leaderboard, period_records, oc_leaderboard, profile_of: username 을 안에서 쓰므로 함수 주인 권한으로 실행(내용은 그대로).
--   · profile_of 의 username 은 본인에게만 주고, 남에게는 빈 글자를 준다.
--   · 별명이 비면 아이디가 대신 보이던 것: 별명을 '플레이어1234' 꼴로 채운다(지금 비어 있는 1명 포함).
--   · 새로 가입하거나 별명을 바꿀 때 별명을 자기 아이디와 똑같이 정하지 못한다(이미 그런 사람은 그대로 둔다).
-- 관리 창의 아이디 표시(admin_*)와 본인 화면은 그대로다.
-- 한 번에 실행(한 트랜잭션). 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치: 이 파일이 바탕으로 한 운영 정의(2026-12-24 에 읽음)와 같은지
do $$
declare r record;
begin
  for r in select * from (values
      ('public.leaderboard(text)', 'b240f05ce6776d10d8791e449905b203'),
      ('public.period_records(text)', '8c43dd1daf08e9ba4585256867054131'),
      ('public.oc_leaderboard(text)', 'bee1d1dbb0e4671e2d3a1a211c3e35e8'),
      ('public.profile_of(uuid)', 'dae2f19f4667523840ccd3c1909f4cd7'),
      ('public.handle_new_user()', 'ae93b6b6d3eb7f76cc4d01679aa5076f'),
      ('public.profiles_nick_check()', '5f203c187a69def28d3ceca8a74308c5')) v(f, m) loop
    if md5(pg_get_functiondef(r.f::regprocedure)) is distinct from r.m then raise exception '운영 정의가 바뀜: %', r.f; end if;
  end loop;
end $$;

-- 1) 비어 있는 별명 채우기
create function public._free_nick() returns text language plpgsql volatile set search_path to ''
as $function$
declare n text;
begin
  for i in 1..50 loop
    n := '플레이어' || lpad((floor(random() * 10000))::int::text, 4, '0');
    if not exists (select 1 from public.profiles p where lower(p.nick) = n) then return n; end if;
  end loop;
  return '플레이어' || left(replace(gen_random_uuid()::text, '-', ''), 8);
end $function$;
revoke all on function public._free_nick() from public, anon, authenticated;

create or replace function public.handle_new_user()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare nk text := nullif(trim(left(new.raw_user_meta_data->>'nick', 12)), ''); un text := lower(new.raw_user_meta_data->>'username');
begin
  if new.is_anonymous then return new; end if;
  if nk is not null and (lower(nk) = un or exists (select 1 from public.profiles p where lower(p.nick) = lower(nk) or lower(p.username) = lower(nk))) then
    nk := null;
  end if;
  insert into public.profiles (id, username, nick) values (new.id, un, coalesce(nk, public._free_nick()));
  return new;
end $function$;

create or replace function public.profiles_nick_check()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
begin
  if new.nick is null or trim(new.nick) = '' then new.nick := coalesce(old.nick, public._free_nick()); end if;
  if new.nick is distinct from old.nick and lower(trim(new.nick)) = lower(new.username) then
    raise exception 'nick same as id';
  end if;
  if exists (
       select 1 from public.profiles p
       where p.id <> new.id and (lower(p.nick) = lower(new.nick) or lower(p.username) = lower(new.nick))) then
    raise exception 'nick taken';
  end if;
  return new;
end $function$;

update public.profiles set nick = public._free_nick() where nick is null or trim(nick) = '';
alter table public.profiles alter column nick set not null;

-- 2) 순위·프로필 함수
alter function public.leaderboard(text) security definer;
alter function public.period_records(text) security definer;
alter function public.oc_leaderboard(text) security definer;
do $$
declare d text := pg_get_functiondef('public.profile_of(uuid)'::regprocedure); n text;
begin
  n := replace(d, $q$'username', p.username,$q$, $q$'username', case when p.id = auth.uid() then p.username else '' end,$q$);
  if n = d then raise exception 'profile_of 에서 바꿀 곳을 못 찾음'; end if;
  execute n;
end $$;
alter function public.profile_of(uuid) security definer;

-- 3) 표: username 만 빼고 읽기
revoke select on public.profiles from anon, authenticated;
do $$
begin
  execute (select 'grant select (' || string_agg(quote_ident(attname), ', ' order by attnum) || ') on public.profiles to anon, authenticated'
           from pg_attribute where attrelid = 'public.profiles'::regclass and attnum > 0 and not attisdropped and attname <> 'username');
end $$;

-- 4) 끝 확인: 아니면 전체 취소
do $$
begin
  if has_column_privilege('anon', 'public.profiles', 'username', 'select') or has_column_privilege('authenticated', 'public.profiles', 'username', 'select') then
    raise exception 'username 이 아직 읽힘';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'nick', 'select') or not has_column_privilege('authenticated', 'public.profiles', 'nick', 'update') then
    raise exception '별명 읽기·바꾸기 권한이 빠짐';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- 되돌리기(필요할 때만):
--   grant select on public.profiles to anon, authenticated;
--   alter function public.leaderboard(text) security invoker;  (period_records, oc_leaderboard, profile_of 도 같음)
-- 주의: 나중에 profiles 에 열을 더하면 grant select (새열) on public.profiles to anon, authenticated; 를 따로 해야 읽힌다.
