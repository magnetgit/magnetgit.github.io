-- 골프 겨울 코스 기준 타수. course.js 의 COURSES.winter(30,31,32 또는 33,34,35) 와 같아야 합니다 → 3,4,5
-- 사막·호수(g3g-courses-desert-lake.sql)는 2026-12-14 운영 서버에 적용됨. 이 파일은 그 위에 winter 를 더합니다.
-- 9홀('all')은 자리마다 같은 파의 홀만 섞이므로(단풍 자리 ↔ 겨울) 기준 타수가 그대로입니다.
create or replace function public._g3g_pars(p_course text)
 returns integer[]
 language sql
 immutable
 set search_path to ''
as $function$
  select case p_course when 'meadow' then array[4,3,5] when 'coast' then array[4,3,4] when 'autumn' then array[3,4,5]
    when 'desert' then array[4,3,5] when 'lake' then array[4,3,4] when 'winter' then array[3,4,5]
    when 'all' then array[4,3,5,4,3,4,3,4,5] end
$function$;
