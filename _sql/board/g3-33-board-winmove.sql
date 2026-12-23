-- g3-33: 털뭉치 보더즈(board) 승리 모션 상품 · 2026-12-23 (Claude) · 운영 적용 2026-12-23 14:06 KST (사용자 승인 카드 "실행하기")
-- ─────────────────────────────────────────────────────────────────────────────
-- 사용자 요청(12-23): "승리 모션 같은걸 상점 상품으로 만들어도 좋겠다" (시상식 단상에서 하는 몸짓)
-- 바꾸는 것(값만 더함): items_kind_check 에 'bdwin'
-- 더하는 것: 상점 물건 4개(kind 'bdwin'). 겉모습(몸짓)만 바뀜. 기본 둘(만세·주먹 불끈)은 누구나 써서 물건이 없음.
--   장착은 이미 있는 g3_equip_set(자리 이름 = 물건 종류)을 그대로 씀. 함수는 건드리지 않음.
-- 순서: 한 번에 실행(한 트랜잭션). "0) 안전장치"가 운영 체크 조건 md5(2026-12-23 13:55 KST 에 읽음)를 대조하고 다르면 전체 취소.
-- 주의: drop constraint 가 있어 Supabase 가 확인 창을 띄움.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 ----------------------------------------------------------------------
do $$
begin
  if (select md5(pg_get_constraintdef(oid)) from pg_constraint where conname = 'items_kind_check') is distinct from 'c79aa123f74e520f2d1c97a0f3e01cbe' then
    raise exception '체크 조건이 바탕과 다름(다시 읽어 bdwin 만 더할 것)';
  end if;
  if exists (select 1 from public.items where id ~ '^bdw_' or kind = 'bdwin') then raise exception '같은 이름의 물건이 이미 있음'; end if;
end $$;

-- 1) 물건 종류에 'bdwin' (지금 운영 정의를 읽어 끝에 끼움) -----------------------------------
do $do$
declare d text; n int; tail text := $q$'::text])$q$;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'items_kind_check';
  n := (length(d) - length(replace(d, tail, ''))) / length(tail);
  if n <> 1 then raise exception 'items_kind_check 자리 % 번', n; end if;
  alter table public.items drop constraint items_kind_check;
  execute 'alter table public.items add constraint items_kind_check ' || replace(d, tail, $q$'::text, 'bdwin'::text])$q$);
end $do$;

-- 2) 승리 모션 4개 (k = board/rider.js 의 WIN 키) -------------------------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('bdw_bow',   'bdwin', '멋진 인사',      60,  '{"k":"bow","tier":"rare"}', 1),
  ('bdw_dance', 'bdwin', '어깨춤',         90,  '{"k":"dance","tier":"rare"}', 2),
  ('bdw_spin',  'bdwin', '빙글 점프',      140, '{"k":"spin","tier":"epic"}', 3),
  ('bdw_flip',  'bdwin', '뒤로 공중제비',  220, '{"k":"flip","tier":"legend"}', 4);

commit;

-- 확인(실행 뒤):
--   select id, name, price from public.items where kind = 'bdwin' order by sort;   -- 4줄
--   select pg_get_constraintdef(oid) ~ 'bdwin' from pg_constraint where conname = 'items_kind_check';   -- true
-- 되돌리기(산 사람이 없을 때만):
--   delete from public.items where kind = 'bdwin';   -- 체크 조건의 'bdwin' 은 남겨 둬도 해가 없음
