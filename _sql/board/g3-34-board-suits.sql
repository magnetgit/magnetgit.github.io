-- g3-34: 털뭉치 보더즈(board) 새 옷 10벌 + 머리 아이템 3종 상품 · 2026-12-24 (Claude) · 운영 적용 2026-12-24 10:08 KST (사용자 승인 카드 "이 가격으로 서버에 넣기")
-- ──────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-24): "윤곽이 달라지는 새 옷 종류를 다양화 … 디자인이 다른 의상들은 더 비싼 포인트로 살 수 있는 의상으로 만들자"
-- 더하는 것만: 상점 물건 13개(이미 있는 종류 'bdsuit' 10개, 'bdhat' 3개). 겉모습만 바뀜, 속도·점수는 그대로.
--   k = board/rider.js 의 SUIT3·HAT3 키. 장착은 이미 있는 g3_equip_set 을 그대로 씀.
-- 바꾸는 것 없음: 체크 조건, 함수, 기존 물건(값·등급)은 건드리지 않음.
-- 순서: 한 번에 실행(한 트랜잭션). "0) 안전장치"가 같은 이름의 물건이 이미 있으면 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ──────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 ----------------------------------------------------------------------
do $$
begin
  if not (select pg_get_constraintdef(oid) ~ 'bdsuit' and pg_get_constraintdef(oid) ~ 'bdhat' from pg_constraint where conname = 'items_kind_check') then
    raise exception 'items_kind_check 에 bdsuit·bdhat 가 없음(g3-31 먼저)';
  end if;
  if exists (select 1 from public.items where id in ('bds_vest','bds_anorak','bds_knit','bds_bib','bds_bomber','bds_shearling','bds_jump','bds_parka','bds_poncho','bds_durumagi','bdh_neck','bdh_ballcap','bdh_bucket')) then
    raise exception '같은 이름의 물건이 이미 있음';
  end if;
end $$;

-- 1) 상점 물건 13개 ------------------------------------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('bds_vest',      'bdsuit', '숏 패딩 조끼',     160, '{"k":"vest","tier":"epic"}', 11),
  ('bds_anorak',    'bdsuit', '아노락',           160, '{"k":"anorak","tier":"epic"}', 12),
  ('bds_knit',      'bdsuit', '니트와 롱 머플러', 180, '{"k":"knit","tier":"epic"}', 13),
  ('bds_bib',       'bdsuit', '멜빵 빕',          180, '{"k":"bib","tier":"epic"}', 14),
  ('bds_bomber',    'bdsuit', '크롭 봄버',        200, '{"k":"bomber","tier":"epic"}', 15),
  ('bds_shearling', 'bdsuit', '무스탕',           220, '{"k":"shearling","tier":"epic"}', 16),
  ('bds_jump',      'bdsuit', '점프슈트',         260, '{"k":"jump","tier":"legend"}', 17),
  ('bds_parka',     'bdsuit', '롱 파카',          260, '{"k":"parka","tier":"legend"}', 18),
  ('bds_poncho',    'bdsuit', '비대칭 판초',      280, '{"k":"poncho","tier":"legend"}', 19),
  ('bds_durumagi',  'bdsuit', '누빔 두루마기',    300, '{"k":"durumagi","tier":"legend"}', 20),
  ('bdh_neck',      'bdhat',  '넥워머',           100, '{"k":"neck","tier":"rare"}', 11),
  ('bdh_ballcap',   'bdhat',  '볼캡',             140, '{"k":"ballcap","tier":"epic"}', 12),
  ('bdh_bucket',    'bdhat',  '버킷햇',           160, '{"k":"bucket","tier":"epic"}', 13);

commit;

-- 확인:
--   select id, name, price, data->>'tier' from public.items where id ~ '^bd[sh]_' order by kind, sort;   -- 옷 16줄, 머리 8줄
-- 되돌리기(산 사람이 없을 때만):
--   delete from public.items where id in ('bds_vest','bds_anorak','bds_knit','bds_bib','bds_bomber','bds_shearling','bds_jump','bds_parka','bds_poncho','bds_durumagi','bdh_neck','bdh_ballcap','bdh_bucket');
