-- g3-19: 카드 게임 꾸미기 함께 쓰기(원카드·홀덤·블랙잭·프리셀·스파이더) · 2026-12-17 · 운영 적용 2026-12-17 11:27 UTC(사용자 승인), 확인 md5 일치
-- ─────────────────────────────────────────────────────────────────────────────
-- 왜: 원카드·홀덤·블랙잭은 공용 카드 뒷면(cback)·앞면(cface)을 profiles.eq_cback/eq_cface 에 장착해 같이 씀.
--     프리셀·스파이더는 따로 만든 물건(fctable·fcface / sptable·spback·spface)을 g3_equip 의 게임별 자리에 장착해서
--     다른 카드 게임과 따로 놀았음.
-- 바꾸는 것(물건·구매 기록은 그대로, 지우는 것 없음)
--   · equip_item: 'cback' 자리에 spback 물건도, 'cface' 자리에 fcface·spface 물건도 장착할 수 있게(가진 물건만, 나머지 그대로)
--   · g3_equip_set: 새 공용 자리 'cdtable'(카드 탁자) 에 fctable·sptable 물건을 장착할 수 있게(다른 자리는 그대로 kind = 자리)
--   · 지금까지 프리셀·스파이더에서 장착해 둔 것을 공용 자리로 옮겨 적음(공용 자리가 비어 있을 때만, 옛 줄은 그대로 둠)
-- 새 화면은 기본 탁자로 돌릴 때 옛 자리(fctable·sptable)도 비우고, cdtable 이 없을 때만 옛 자리를 읽음.
-- 옛 화면(지금 공개판 프리셀·스파이더)은 g3_equip 의 옛 자리(fcface 등)를 그대로 쓰므로 이 파일을 먼저 적용해도 문제없음.
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). "0) 안전장치"가 두 함수 본문이 바탕(2026-12-17 운영)과 같은지 md5 로 대조하고, 다르면 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 -----------------------------------------------------------------
do $$
declare m_eq text; m_g3 text;
begin
  select md5(prosrc) into m_eq from pg_proc where oid = 'public.equip_item(text,text)'::regprocedure;
  select md5(prosrc) into m_g3 from pg_proc where oid = 'public.g3_equip_set(text,text)'::regprocedure;
  if m_eq <> '97e537ce57a700f62120b67c381f35f4' or m_g3 <> '85daa45f8c1e312d3b3c877c29d59776' then
    raise exception '운영 정의가 바뀜: equip_item %, g3_equip_set %. 다시 읽어 카드 묶음만 더할 것', m_eq, m_g3;
  end if;
end $$;

-- 1) equip_item: 카드 뒷면·앞면 자리에 프리셀·스파이더 물건도 --------------------
create or replace function public.equip_item(slot text, item text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'login required'; end if;
  if slot not in ('nick', 'title', 'dice', 'felt', 'cback', 'cface', 'theme', 'bgm') then raise exception 'bad slot'; end if;
  if item is not null and not exists (
       select 1 from public.owned o join public.items i on i.id = o.item_id
       where o.user_id = u and o.item_id = item
         and (i.kind = slot
              or (slot = 'cback' and i.kind = 'spback')
              or (slot = 'cface' and i.kind in ('fcface', 'spface')))) then
    raise exception 'not owned';
  end if;
  if slot = 'nick' then update public.profiles set eq_nick = item where id = u;
  elsif slot = 'title' then update public.profiles set eq_title = item where id = u;
  elsif slot = 'dice' then update public.profiles set eq_dice = item where id = u;
  elsif slot = 'felt' then update public.profiles set eq_felt = item where id = u;
  elsif slot = 'cback' then update public.profiles set eq_cback = item where id = u;
  elsif slot = 'cface' then update public.profiles set eq_cface = item where id = u;
  elsif slot = 'theme' then update public.profiles set eq_theme = item where id = u;
  else update public.profiles set eq_bgm = item where id = u; end if;
end $function$;

-- 2) g3_equip_set: 공용 카드 탁자 자리 'cdtable' --------------------------------
create or replace function public.g3_equip_set(p_slot text, p_item text)
 returns json
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid := auth.uid();
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then raise exception 'login required'; end if;
  if p_slot is null or p_slot !~ '^[a-z]{3,10}$' then raise exception 'bad slot'; end if;
  if p_item is null then delete from public.g3_equip where user_id = u and slot = p_slot; return json_build_object('ok', true); end if;
  if not exists (select 1 from public.items i join public.owned o on o.item_id = i.id and o.user_id = u
                 where i.id = p_item and (i.kind = p_slot or (p_slot = 'cdtable' and i.kind in ('fctable', 'sptable')))) then
    raise exception 'not owned';
  end if;
  insert into public.g3_equip (user_id, slot, item_id) values (u, p_slot, p_item)
  on conflict (user_id, slot) do update set item_id = excluded.item_id;
  return json_build_object('ok', true);
end $function$;

-- 3) 지금까지 장착해 둔 것을 공용 자리로(비어 있을 때만) --------------------------
update public.profiles p set eq_cback = e.item_id
  from public.g3_equip e where e.user_id = p.id and e.slot = 'spback' and p.eq_cback is null;
update public.profiles p set eq_cface = e.item_id
  from (select distinct on (user_id) user_id, item_id from public.g3_equip where slot in ('spface', 'fcface') order by user_id, slot desc) e
  where e.user_id = p.id and p.eq_cface is null;
insert into public.g3_equip (user_id, slot, item_id)
  select distinct on (user_id) user_id, 'cdtable', item_id from public.g3_equip where slot in ('sptable', 'fctable') order by user_id, slot desc
  on conflict (user_id, slot) do nothing;

commit;

-- 확인 ---------------------------------------------------------------------------
-- select md5(prosrc) from pg_proc where oid in ('public.equip_item(text,text)'::regprocedure, 'public.g3_equip_set(text,text)'::regprocedure);
--   적용 뒤 기대값: equip_item c481a439c10dbbeba0dab160b3961c37, g3_equip_set 03c37e81e98576ac6f7dc9bd57e488bc (PGlite 시험에서 확인)
-- select slot, count(*) from public.g3_equip where slot in ('cdtable','fctable','sptable','fcface','spface','spback') group by slot;
--
-- 되돌리기(옛 본문으로): equip_item 은 i.kind = slot 만, g3_equip_set 은 i.kind = p_slot 만 남기면 됨.
--   옮겨 적은 장착은 그대로 두어도 옛 화면에 영향 없음(옛 화면은 옛 자리를 읽음). 'cdtable' 줄은 delete from public.g3_equip where slot='cdtable'.
