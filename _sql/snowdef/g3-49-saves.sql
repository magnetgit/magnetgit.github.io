-- 실행됨 2026-12-28 22:08 KST (사용자 승인)
-- g3-49: 하던 판을 계정에 저장(다른 기기에서 이어 하기) · 2026-12-28
-- 더하는 것만 있음: 표 g3_saves, 함수 g3_save_get(text,jsonb), g3_save_put(...). 기존 표와 함수는 건드리지 않음.
-- 담는 것: 계정마다 판 세 칸(보통 run, 인페르노 h, 도전 ch)까지 한 줄씩. 본인만 읽고 씀. 계정을 지우면 함께 지워짐.
-- 겹쳐 쓰기 막기: 줄마다 번호(rev)가 있고, 내가 마지막으로 본 번호와 같을 때만 저장됨. 다르면 저장하지 않고 ok:false 를 돌려줌.
-- 끝난 판은 줄을 남기고 내용만 비움(다른 기기가 "끝난 판"인 것을 알게).
-- 크기: 한 판 20~55KB, 많아야 400KB.
-- 되돌리기: 맨 아래
begin;
create table public.g3_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  slot text not null,
  rev int not null default 1,
  d text,
  w int not null default 0,
  dev text not null default '',
  kind text not null default '',
  at timestamptz not null default now(),
  primary key (user_id, game, slot)
);
alter table public.g3_saves enable row level security;   -- 정책 없음: 아래 함수로만 읽고 씀
revoke all on table public.g3_saves from public, anon, authenticated;

-- p_have: {"run":3} 처럼 내가 가진 번호. 번호가 같은 칸은 내용(d)을 빼고 돌려줌
create function public.g3_save_get(p_game text, p_have jsonb default '{}'::jsonb)
returns table (slot text, rev int, same boolean, d text, w int, dev text, kind text, at timestamptz)
language sql stable security definer set search_path = '' as $f$
  select s.slot, s.rev, q.same, case when q.same then null else s.d end, s.w, s.dev, s.kind, s.at
  from public.g3_saves s cross join lateral (select coalesce(p_have ->> s.slot, '') = s.rev::text as same) q
  where s.user_id = (select auth.uid()) and s.game = p_game
$f$;

create function public.g3_save_put(p_game text, p_slot text, p_rev int, p_d text, p_w int, p_dev text, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare u uuid := (select auth.uid()); r int;
begin
  if u is null then raise exception 'login'; end if;
  if p_game is distinct from 'snowdef' or p_slot is null or p_slot not in ('run', 'h', 'ch') then raise exception 'bad slot'; end if;
  if p_d is not null and (octet_length(p_d) > 400000 or left(p_d, 1) <> '{') then raise exception 'bad save'; end if;
  if p_rev = 0 then
    insert into public.g3_saves as s (user_id, game, slot, d, w, dev, kind)
    values (u, p_game, p_slot, p_d, greatest(0, least(999, coalesce(p_w, 0))), left(coalesce(p_dev, ''), 40), left(coalesce(p_kind, ''), 10))
    on conflict do nothing returning s.rev into r;
  else
    update public.g3_saves s set rev = s.rev + 1, d = p_d, w = greatest(0, least(999, coalesce(p_w, 0))),
      dev = left(coalesce(p_dev, ''), 40), kind = left(coalesce(p_kind, ''), 10), at = now()
    where s.user_id = u and s.game = p_game and s.slot = p_slot and s.rev = p_rev returning s.rev into r;
  end if;
  return jsonb_build_object('ok', r is not null, 'rev', r);
end $f$;
revoke all on function public.g3_save_get(text, jsonb) from public, anon;
revoke all on function public.g3_save_put(text, text, int, text, int, text, text) from public, anon;
grant execute on function public.g3_save_get(text, jsonb) to authenticated;
grant execute on function public.g3_save_put(text, text, int, text, int, text, text) to authenticated;
commit;
-- 확인: select game, slot, rev, w, kind, length(d), at from public.g3_saves order by at desc limit 20;
-- 되돌리기: drop function public.g3_save_get(text, jsonb); drop function public.g3_save_put(text, text, int, text, int, text, text); drop table public.g3_saves;
