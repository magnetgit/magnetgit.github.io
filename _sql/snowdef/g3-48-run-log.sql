-- 실행됨 2026-12-27 22:05 KST (사용자 승인)
-- g3-48: 눈고개 수비대 판 기록(이름 없음) · 2026-12-27
-- 까닭: 웨이브마다 어느 길이 뚫리는지 모아, 나중에 약한 길을 노리는 몹 지휘관을 만들 때 씀. 판이 끝나면 한 줄.
-- 더하는 것만 있음: 표 g3sd_runs, 함수 g3sd_log(jsonb). 기존 표와 함수는 건드리지 않음.
-- 담는 것: 날짜, 막아 낸 웨이브, 끝난 까닭(방어/공격), 판 시간, 웨이브별 [성문%, 산장%, 길별 도착 수, 몹 종류별 도착 수], 끝날 때 세운 타워 종류와 칸.
-- 담지 않는 것: 사용자 번호, 별명, 시각, 기기 정보. 정해진 모양이 아닌 글은 받지 않음.
-- 넘침 막기: 하루 3,000줄, 모두 30,000줄까지. 넘으면 조용히 버림. 한 줄은 많아야 약 8KB.
-- 읽기: 표는 관리자(SQL)만. 켜기: 실행한 뒤 snowdef/game.js 의 LOGON 을 1 로.
-- 되돌리기: 맨 아래
begin;
create table public.g3sd_runs (
  id bigint generated always as identity primary key,
  day date not null default ((now() at time zone 'Asia/Seoul')::date),
  w int not null,
  d jsonb not null
);
create index g3sd_runs_day on public.g3sd_runs (day);
alter table public.g3sd_runs enable row level security;   -- 정책 없음: 아래 함수로만 넣음
revoke all on table public.g3sd_runs from public, anon, authenticated;

create function public.g3sd_log(p jsonb) returns void language plpgsql security definer set search_path = '' as $f$
begin
  if p is null or octet_length(p::text) > 8000 or jsonb_typeof(p) <> 'object' then return; end if;
  if coalesce(p ->> 'v', '') <> '1' or coalesce(p ->> 'n', '') !~ '^[0-9]{1,3}$' or coalesce(p ->> 'w', '') !~ '^[0-9]{1,3}$'
     or coalesce(p ->> 's', '') !~ '^[0-9]{1,6}$' or coalesce(p ->> 'y', '') not in ('def', 'off')
     or coalesce(jsonb_typeof(p -> 'l'), '') <> 'array' or coalesce(jsonb_typeof(p -> 't'), '') <> 'array' then return; end if;
  if jsonb_array_length(p -> 'l') > 120 or jsonb_array_length(p -> 't') > 60 then return; end if;
  if exists (select 1 from jsonb_array_elements_text(p -> 'l') e where e is null or e !~ '^[0-9]{1,3}\|[0-9]{1,3}\|[0-9]{1,3}\|([0-9]{1,2}:[0-9]{1,4},?){1,12}\|([a-z0-9_]{2,8}:[0-9]{1,4},?){1,30}$')
     or exists (select 1 from jsonb_array_elements_text(p -> 't') e where e is null or e !~ '^[A-Za-z0-9_]{2,14}@-?[0-9]{1,3},-?[0-9]{1,3}$') then return; end if;
  if (select count(*) from public.g3sd_runs where day = (now() at time zone 'Asia/Seoul')::date) >= 3000
     or (select count(*) from public.g3sd_runs) >= 30000 then return; end if;
  insert into public.g3sd_runs (w, d) values ((p ->> 'w')::int,
    jsonb_build_object('n', (p ->> 'n')::int, 'y', p ->> 'y', 's', (p ->> 's')::int, 'l', p -> 'l', 't', p -> 't'));
end $f$;
revoke all on function public.g3sd_log(jsonb) from public;
grant execute on function public.g3sd_log(jsonb) to anon, authenticated;
commit;
-- 확인: select count(*), max(w) from public.g3sd_runs;
-- 길별로 뚫린 수: select split_part(r, ':', 1) as road, sum(split_part(r, ':', 2)::int) from public.g3sd_runs, jsonb_array_elements_text(d -> 'l') e, unnest(string_to_array(split_part(e, '|', 4), ',')) r group by 1 order by 2 desc;
-- 되돌리기: drop function public.g3sd_log(jsonb); drop table public.g3sd_runs;
