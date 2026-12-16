-- 실행됨 2026-12-16 (운영 적용·확인 완료: 운영 정의로 먼저 시험 실행 후 적용, 같은 기록에서 JS 와 운영 결과 같음)
-- g3-16: 지뢰찾기 대전 차례 모드 점수 바꾸기 · 2026-12-16 (사용자 결정: "등수에다가 연칸 만큼 점수를 더해주자", 칸마다 10점)
-- ─────────────────────────────────────────────────────────────────────────────
-- 바꾸는 것: 차례 모드 점수 = 등수 점수 (인원 − 등수)×60 (+1등 100) + 내 차례에 연 안전한 칸 수×10
--   · 연 칸: 내 차례에 연 칸 + 그 칸이 0이라 둘레가 저절로 열린 칸. 판마다 처음부터 열려 있는 가운데 칸(과 그 둘레)은 누구 몫도 아님.
--     지뢰를 연 차례는 0칸. 새 판(다음 판)으로 이어지면 판마다 더함.   (mines/engine.js tplay 의 oc · tpoints 와 같음)
--   · 같이 풀기 점수·순위, 차례 모드 순위, 업적(점수를 쓰지 않음)은 그대로. 이미 남은 기록의 점수도 그대로.
-- 고치는 함수(모두 "지금 운영에 있는 정의"를 읽어 아래 글귀 자리만 바꿈. 자리가 정확히 한 번 없거나 이미 바뀌었으면 오류로 전체 취소)
--   · g3m_treplay: 돌려주는 값에 oc(자리마다 연 칸 수) 더함
--   · g3m_report: 차례 모드 자리 기록(st)에 oc 도 남김
--   · g3m_close: 차례 모드 점수에 연 칸×10 더함(oc 가 없는 옛 자리 기록이면 0), 기록 stat 에 oc
--   · g3_practice_add(공용, 지뢰찾기 차례 모드 줄만): 점수 상한 520 → 10320, 점수 = 등수 점수 + oc×10 (oc 가 없으면 0 = 옛 화면도 그대로 통과)
--     oc 는 0~999, 판 크기 안(안전한 칸 63·110·196 × 판 수)이어야 함
--   · g3m_claim: 봇 판 거르기 score ≤ 1500 에 차례 모드는 ≤ 10320 까지
-- 순서: 이 파일을 먼저 적용하고 그 다음에 화면(engine.js·game.js) 바꾼 것을 합침(옛 화면 점수도 받으므로 그 사이 문제 없음).
-- 되돌리기: g3-13 의 g3m_treplay·g3m_report·g3m_close·g3m_claim 정의를 다시 실행하고, g3_practice_add 는 아래 바꾼 두 자리를 원래 글귀로.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

do $$
declare d text; n text; i int; cnt int; f text; pr regprocedure; pairs text[][];
begin
  foreach f in array array['g3m_treplay(integer,integer,integer,text)', 'g3m_report(text,text,uuid,text,integer,boolean,integer)', 'g3m_close(text,text,uuid)', 'g3m_claim()',
                           'g3_practice_add(text,text,text,text,integer,integer,integer,jsonb)'] loop
    pr := ('public.' || f)::regprocedure;
    d := pg_get_functiondef(pr);
    if f like 'g3m_treplay%' then
      if d ~ '''oc''' then raise exception 'g3m_treplay 에 oc 가 이미 있음'; end if;
      pairs := array[
        array['nb boolean := true; st boolean;', 'nb boolean := true; st boolean; oc int[]; o0 int;'],
        array['dead := array_fill(-1, array[p_n]); alive := p_n; sd := p_seed;', 'dead := array_fill(-1, array[p_n]); alive := p_n; sd := p_seed; oc := array_fill(0, array[p_n]);'],
        array[E'    if i >= 0 then\n      o[i + 1] := 1; stk := array[i];', E'    o0 := op;\n    if i >= 0 then\n      o[i + 1] := 1; stk := array[i];'],
        array[E'    if not st then\n      for s in 1 .. p_n loop', E'    if not st then\n      oc[cur + 1] := oc[cur + 1] + (op - o0);\n      for s in 1 .. p_n loop'],
        array['jsonb_build_object(''dead'', to_jsonb(dead), ', 'jsonb_build_object(''dead'', to_jsonb(dead), ''oc'', to_jsonb(oc), ']];
    elsif f like 'g3m_report%' then
      if d ~ '''oc''' then raise exception 'g3m_report 에 oc 가 이미 있음'; end if;
      pairs := array[array['''dead'', v -> ''dead'', ''rd''', '''dead'', v -> ''dead'', ''oc'', v -> ''oc'', ''rd''']];
    elsif f like 'g3m_close%' then
      if d ~ '''oc''' then raise exception 'g3m_close 에 oc 가 이미 있음'; end if;
      pairs := array[
        array['hh text; hc int; dd jsonb;', 'hh text; hc int; dd jsonb; oo jsonb;'],
        array['select st -> ''dead'', (st ->> ''rd'')::int, (st ->> ''mv'')::int into dd, rdv, mvv from public.g3_seats where game = ''mines'' and game_key = p_key and st ->> ''h'' = hh limit 1;',
              'select st -> ''dead'', coalesce(st -> ''oc'', ''[]''::jsonb), (st ->> ''rd'')::int, (st ->> ''mv'')::int into dd, oo, rdv, mvv from public.g3_seats where game = ''mines'' and game_key = p_key and st ->> ''h'' = hh order by (st ? ''oc'') desc limit 1;'],
        array['greatest(0, (nn - rk.r) * 60) + case when rk.r = 1 then 100 else 0 end, nn,', 'greatest(0, (nn - rk.r) * 60) + case when rk.r = 1 then 100 else 0 end + 10 * coalesce((oo ->> rk.seat)::int, 0), nn,'],
        array['''mv'', mvv, ''seat'', rk.seat)', '''mv'', mvv, ''seat'', rk.seat, ''oc'', coalesce((oo ->> rk.seat)::int, 0))']];
    elsif f like 'g3m_claim%' then
      pairs := array[array['and game = ''mines'' and score <= 1500)', 'and game = ''mines'' and (score <= 1500 or (coalesce(stat ->> ''md'', '''') = ''t'' and score <= 10320)))']];
    else
      if d ~ '10320' then raise exception 'g3_practice_add 는 이미 바뀌어 있음'; end if;
      pairs := array[
        array['      if p_score > 520 or coalesce(st ->> ''md'', '''') <> ''t''', '      if p_score > 10320 or coalesce(st ->> ''md'', '''') <> ''t'''],
        array['         or p_score <> greatest(0, ((st ->> ''n'')::int - p_rank) * 60) + (case when p_rank = 1 then 100 else 0 end) then raise exception ''bad result''; end if;',
              E'         or coalesce(st ->> ''oc'', ''0'') !~ ''^[0-9]{1,3}$''\n'
              || E'         or coalesce(st ->> ''oc'', ''0'')::int > (case substr(p_mode, 2, 1) when ''1'' then 63 when ''2'' then 110 else 196 end) * ((st ->> ''rd'')::int + 1)\n'
              || E'         or p_score <> greatest(0, ((st ->> ''n'')::int - p_rank) * 60) + (case when p_rank = 1 then 100 else 0 end) + 10 * coalesce(st ->> ''oc'', ''0'')::int then raise exception ''bad result''; end if;']];
    end if;
    n := d;
    for i in 1 .. array_length(pairs, 1) loop
      cnt := (length(n) - length(replace(n, pairs[i][1], ''))) / length(pairs[i][1]);
      if cnt <> 1 then raise exception '%: 바꿀 자리 % 번째가 % 번 있음(1번이어야 함)', f, i, cnt; end if;
      n := replace(n, pairs[i][1], pairs[i][2]);
    end loop;
    -- 바꾼 자리만 원래대로 돌리면 지금 정의와 글자 하나까지 같아야 함
    d := n;
    for i in 1 .. array_length(pairs, 1) loop d := replace(d, pairs[i][2], pairs[i][1]); end loop;
    if d <> pg_get_functiondef(pr) then raise exception '%: 대조 실패', f; end if;
    execute n;
  end loop;
end $$;

commit;

-- 확인(모두 같은 답이어야 함)
-- select public.g3m_treplay(7, 11, 4, '') ->> 'oc';                                   -- [0, 0, 0, 0]
-- select pg_get_functiondef('public.g3m_close(text,text,uuid)'::regprocedure) ~ 'oo ->> rk.seat';  -- true
-- select pg_get_functiondef('public.g3_practice_add(text,text,text,text,integer,integer,integer,jsonb)'::regprocedure) ~ '10320';  -- true
