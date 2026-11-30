-- 상점 상품마다 이름에 맞는 효과 (요트 다이스·원카드 공통, Supabase SQL Editor에서 한 번 실행)
-- 효과 이름(fx/pat)만 바꾼다. 새 효과를 모르는 옛 화면에서는 기본 모양으로 보인다.
-- 주사위: 던질 때 궤적 효과, 멈출 때 효과, 고급은 멈춰 있을 때도 효과
update public.items set data = data::jsonb || '{"fx":"ink"}'::jsonb      where id = 'd_ink';
update public.items set data = data::jsonb || '{"fx":"ruby"}'::jsonb     where id = 'd_ruby';
update public.items set data = data::jsonb || '{"fx":"mint"}'::jsonb     where id = 'd_mint';
update public.items set data = data::jsonb || '{"fx":"sakura"}'::jsonb   where id = 'd_sakura';
update public.items set data = data::jsonb || '{"fx":"ocean"}'::jsonb    where id = 'd_ocean';
update public.items set data = data::jsonb || '{"fx":"pumpkin"}'::jsonb  where id = 'd_pumpkin';
update public.items set data = data::jsonb || '{"fx":"xmas"}'::jsonb     where id = 'd_xmas';
update public.items set data = data::jsonb || '{"fx":"cyber"}'::jsonb    where id = 'd_cyber';
update public.items set data = data::jsonb || '{"fx":"emerald"}'::jsonb  where id = 'd_emerald';
update public.items set data = data::jsonb || '{"fx":"sapphire"}'::jsonb where id = 'd_sapphire';
-- 새 상품: 불꽃 주사위 (용암 무늬, 던지면 불길, 멈춰 있어도 불타오름)
insert into public.items (id, kind, name, price, data, sort) values
  ('d_fire', 'dice', '불꽃 주사위', 280, '{"bg":["#3a0d05","#160402"],"pip":"#ffcf5a","red":"#ff5a1f","fx":"fire"}', 35)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;
-- 펠트: 테마마다 움직이는 무늬
update public.items set data = data::jsonb || '{"fx":"sakura"}'::jsonb    where id = 'f_sakura';
update public.items set data = data::jsonb || '{"fx":"ocean"}'::jsonb     where id = 'f_ocean';
update public.items set data = data::jsonb || '{"fx":"halloween"}'::jsonb where id = 'f_pumpkin';
update public.items set data = data::jsonb || '{"fx":"xmas"}'::jsonb      where id = 'f_xmas';
update public.items set data = data::jsonb || '{"fx":"cyber"}'::jsonb     where id = 'f_cyber';
update public.items set data = data::jsonb || '{"fx":"royal"}'::jsonb     where id = 'f_royal';
update public.items set data = data::jsonb || '{"fx":"jewel"}'::jsonb     where id = 'f_jewel';
-- 카드 뒷면
update public.items set data = data::jsonb || '{"pat":"petal"}'::jsonb                 where id = 'cb_sakura';
update public.items set data = data::jsonb || '{"pat":"wave"}'::jsonb                  where id = 'cb_ocean';
update public.items set data = data::jsonb || '{"pat":"pumpkin"}'::jsonb               where id = 'cb_pumpkin';
update public.items set data = data::jsonb || '{"pat":"snow"}'::jsonb                  where id = 'cb_xmas';
update public.items set data = data::jsonb || '{"pat":"circuit","fx":"glitch"}'::jsonb where id = 'cb_cyber';
update public.items set data = data::jsonb || '{"pat":"gem","fx":"sparkle"}'::jsonb    where id = 'cb_jewel';
-- 카드 앞면
update public.items set data = data::jsonb || '{"fx":"sakura"}'::jsonb where id = 'cf_sakura';
update public.items set data = data::jsonb || '{"fx":"wave"}'::jsonb   where id = 'cf_ocean';
update public.items set data = data::jsonb || '{"fx":"cyber"}'::jsonb  where id = 'cf_cyber';
update public.items set data = data::jsonb || '{"fx":"kraft"}'::jsonb  where id = 'cf_kraft';
update public.items set data = data::jsonb || '{"fx":"night"}'::jsonb  where id = 'cf_night';
select id, data from public.items where id in ('d_fire','f_royal','cb_cyber','cf_cyber') order by id;
-- 무늬가 바뀐 카드 뒷면은 이름도 맞춘다
update public.items set name = '벚꽃 꽃잎'       where id = 'cb_sakura';
update public.items set name = '잭오랜턴'        where id = 'cb_pumpkin';
update public.items set name = '크리스마스 눈꽃' where id = 'cb_xmas';
