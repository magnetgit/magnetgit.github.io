-- g3-9b: 에어하키 퍽 속도 조정에 맞춘 업적 기준 고침 · 2026-12-14 · 적용 완료(2026-12-14)
-- 왜: 퍽 최고 속도를 낮춰 화면의 가장 빠른 슛이 시속 약 45km 가 됨(전에는 56km). '시속 50km 넘는 슛'(hk_fast50)은 이제 받을 수 없음.
-- 무엇을: hk_fast50 의 기준을 45 로, 설명을 '최고 속도(시속 45km) 슛 치기'로. id·점수·다른 업적은 그대로. 이미 받은 사람은 그대로 둠.
-- 되돌리기: update public.achievements set threshold = 50, descr = '시속 50km 넘는 슛 치기' where id = 'hk_fast50';
update public.achievements set threshold = 45, descr = '최고 속도(시속 45km) 슛 치기' where id = 'hk_fast50' and game = 'hockey';
-- 확인: select id, threshold, descr from public.achievements where id in ('hk_fast40', 'hk_fast50');
