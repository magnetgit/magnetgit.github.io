-- 골프 새 코스(사막·호수) 기준 타수. course.js 의 COURSES 와 같아야 합니다.
-- 대전 기록(g3g_open / g3g_hole / g3g_close)이 코스 이름으로 홀 수·기준 타수를 확인하므로, 새 코스를 쓰기 전에 적용합니다.
-- 사막 3홀 = 18,19,20 (또는 24,25,26) → 4,3,5 · 호수 3홀 = 21,22,23 (또는 27,28,29) → 4,3,4
create or replace function public._g3g_pars(p_course text)
 returns integer[]
 language sql
 immutable
 set search_path to ''
as $function$
  select case p_course when 'meadow' then array[4,3,5] when 'coast' then array[4,3,4] when 'autumn' then array[3,4,5]
    when 'desert' then array[4,3,5] when 'lake' then array[4,3,4]
    when 'all' then array[4,3,5,4,3,4,3,4,5] end
$function$;
