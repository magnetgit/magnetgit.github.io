-- 실행됨 2026-12-20 17:24 KST (Supabase 커넥터, 수한님 승인 카드)
-- mage-1: 견습 마법사의 할로윈 밤(mage) 계정별 성장 저장 · 2026-12-20
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦, 기존 표·함수는 건드리지 않음)
--   · public.mage_prog: 로그인한 사람마다 한 줄. 별가루(dust, 견습 등급 계산), 맵별 이긴 수(wins 4칸), 찾은 조합 도감(dex 레시피 번호), 모은 이야기 쪽지(lore 0~7),
--     가장 높은 점수(best), 판 수(runs), 마지막 판 시각(last_at)
--   · mage_prog_get(): 내 줄을 돌려줌(없으면 빈 값)
--   · mage_run_end(p_score, p_map, p_win, p_made, p_lore, p_t): 판 하나를 더함. 서버가 다시 거름:
--       점수 0~2000 만, 별가루 = 점수/5 (한 판 최대 400), 맵 0~3, 조합 번호 0~40, 버틴 시간 30초 미만이면 별가루 없음,
--       앞 판에서 30초 안에 또 부르면 무시(빠른 반복 막기)
--   손님(로그인 안 함)은 함수를 부를 수 없음(authenticated 만). 포인트·경험치·순위와는 아직 연결하지 않음(정식 공개 SQL 에서).
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). 새 함수라 "create function"(이미 있으면 오류로 전체 취소). 되돌리기·확인: 맨 아래.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

create table if not exists public.mage_prog(
  uid uuid primary key references auth.users(id) on delete cascade,
  dust int not null default 0,
  wins int[] not null default '{0,0,0,0}',
  dex int[] not null default '{}',
  lore int[] not null default '{}',
  best int not null default 0,
  runs int not null default 0,
  last_at timestamptz
);
alter table public.mage_prog enable row level security;
revoke all on public.mage_prog from public, anon, authenticated;

create function public.mage_prog_get() returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.mage_prog;
begin
  if auth.uid() is null then return null; end if;
  select * into r from public.mage_prog where uid=auth.uid();
  if not found then return jsonb_build_object('dust',0,'wins',jsonb_build_array(0,0,0,0),'dex','[]'::jsonb,'lore','[]'::jsonb,'best',0,'runs',0); end if;
  return jsonb_build_object('dust',r.dust,'wins',to_jsonb(r.wins),'dex',to_jsonb(r.dex),'lore',to_jsonb(r.lore),'best',r.best,'runs',r.runs);
end $$;

create function public.mage_run_end(p_score int, p_map int, p_win boolean, p_made int[], p_lore int[], p_t int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.mage_prog; g int; m int[]; lo int[];
begin
  if u is null then return null; end if;
  insert into public.mage_prog(uid) values(u) on conflict (uid) do nothing;
  select * into r from public.mage_prog where uid=u for update;
  if r.last_at is not null and r.last_at > now()-interval '30 seconds' then return public.mage_prog_get(); end if;
  if p_map is null or p_map<0 or p_map>3 then p_map:=0; end if;
  g:=case when coalesce(p_t,0)<30 then 0 else least(400,greatest(0,least(coalesce(p_score,0),2000))/5) end;
  select coalesce(array_agg(distinct x order by x),'{}') into m
    from unnest(coalesce(r.dex,'{}')||coalesce(p_made,'{}')) x where x between 0 and 40;
  select coalesce(array_agg(distinct x order by x),'{}') into lo
    from unnest(coalesce(r.lore,'{}')||coalesce(p_lore,'{}')) x where x between 0 and 7;
  update public.mage_prog set
    dust=dust+g, runs=runs+1, best=greatest(best,least(greatest(coalesce(p_score,0),0),2000)),
    wins=case when p_win and coalesce(p_t,0)>=240 then (select array_agg(case when i-1=p_map then w+1 else w end order by i) from unnest(wins) with ordinality t(w,i)) else wins end,
    dex=m, lore=lo, last_at=now()
  where uid=u;
  return public.mage_prog_get();
end $$;

revoke all on function public.mage_prog_get() from public, anon;
revoke all on function public.mage_run_end(int,int,boolean,int[],int[],int) from public, anon;
grant execute on function public.mage_prog_get() to authenticated;
grant execute on function public.mage_run_end(int,int,boolean,int[],int[],int) to authenticated;

commit;

-- 확인
-- select proname from pg_proc where proname like 'mage_%';
-- select * from public.mage_prog limit 5;
-- 되돌리기
-- drop function if exists public.mage_run_end(int,int,boolean,int[],int[],int); drop function if exists public.mage_prog_get(); drop table if exists public.mage_prog;
