-- 실행됨 2026-12-15 (운영 적용·확인 완료)
-- g3-13: 지뢰찾기 대전(mines) 서버 기능 · 2026-12-15 · 아직 운영에 적용 안 함(사용자 승인 뒤 적용)
-- ─────────────────────────────────────────────────────────────────────────────
-- 더하는 것(새로 만듦)
--   · g3m_mines / g3m_replay / g3m_treplay: mines/engine.js 와 같은 규칙으로 판을 만들고 기록을 처음부터 다시 둬 봄
--       같이 풀기(단계 1·2·3): 내 기록(연 칸 번호 두 글자씩) → 연 칸·밟은 수·다 맞춤
--       차례 모드(단계 11·12·13): 모두의 기록 하나 + 인원 → 누가 몇 번째에 탈락했는지, 판 수(최대 5판), 끝났는지
--   · 사람끼리 한 판 기록: g3m_open(자리 잡기, 8자리까지) / g3m_report(결과 알리기, 서버가 다시 둬 봄) / g3m_close(순위 매겨 g3_results 에)
--       같이 풀기 순위: 다 맞춘 사람 먼저(걸린 시간 + 밟은 수×10초 짧은 순, 같으면 덜 밟은 순) → 못 맞춘 사람은 연 칸 많은 순, 같으면 덜 밟은 순
--         점수 = 연 칸 비율×400 + (다 맞추면 200 + 남긴 초) − 밟은 수×10   (engine.js cmp·points 와 같음)
--       차례 모드 순위: 살아남은 사람 1등, 탈락한 사람은 늦게 탈락할수록 높음. 로그인한 2명 이상이 같은 기록을 알려야 남김
--         점수 = (인원 − 등수)×60 (+1등 100)   (engine.js tranks·tpoints 와 같음)
--   · g3m_claim(업적), g3m_best_board(단계별 가장 빠른 다 찾기, 손님도 볼 수 있게 anon 실행 권한)
--   · 업적 14개(합계 350P, kind='auto'), 상점 품목(mntable 6·mncover 6·mnflag 6), 업적 보상 칭호 2
-- 바꾸는 것(값만 더함, 로직은 그대로)
--   · items_kind_check 에 'mntable','mncover','mnflag'
--   · g3_seats / g3_results / g3_practice 의 game 체크에 'mines'
--   · g3_practice_add 의 게임 목록에 'mines' (+ 지뢰찾기 결과 범위 확인 몇 줄)
--   · stat_bump2 의 게임 정규식에 mines
--   · wrap_g3 의 게임 배열에 'mines'
-- ★ 안전장치(0번): 위 다섯 가지는 "지금 운영에 있는 정의"를 실행할 때 읽어서 그 자리에 값만 끼워 넣습니다.
--   끼워 넣을 자리(글귀)가 정확히 한 번씩 있는지, 이미 'mines' 가 있는지, 기존 게임('spider' 등)이 그대로 남는지,
--   바꾼 정의에서 끼워 넣은 것만 빼면 원래 정의와 글자 하나까지 같은지 대조하고, 하나라도 어긋나면 오류로 전체 취소됩니다.
--   그래서 오목·컬링·알까기 SQL 이 먼저 적용돼도(그쪽이 같은 자리에 자기 값을 더해도) 이 파일은 그 위에 mines 만 더합니다.
--   (2026-12-15 오후 운영에는 오목·알까기까지 적용돼 있음: 게임 목록 끝 'omok','alkkagi', 종류 끝 'akstone'. 이 파일은 md5 가 아니라 위 대조로 확인하므로 그 위에 mines 만 더함)
-- 순서: 이 파일을 위에서부터 한 번에 실행(한 트랜잭션). 되돌리기: 맨 아래 주석. 확인: 맨 아래 select.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0)~4) 안전장치 + 종류·게임 목록에 값 더하기 -------------------------------------------
do $$
declare
  d text; n text; blk text; a text; r record; base text[] := array['spider', 'freecell', 'darts'];
  cnt int; g text;
begin
  -- 아직 지뢰찾기가 없는지
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^g3m_') then raise exception 'g3m_ 함수가 이미 있음'; end if;
  if exists (select 1 from public.achievements where game = 'mines') or exists (select 1 from public.items where kind in ('mntable', 'mncover', 'mnflag')) then
    raise exception '지뢰찾기 업적·품목이 이미 있음'; end if;

  -- (가) g3_practice_add: 게임 목록에 'mines', 지뢰찾기 범위 확인 덩어리를 중복 확인 줄 바로 앞에
  d := pg_get_functiondef('public.g3_practice_add(text,text,text,text,integer,integer,integer,jsonb)'::regprocedure);
  a := '  if exists (select 1 from public.g3_practice r where r.user_id = u and r.game = p_game and r.game_key = p_key)';
  cnt := (length(d) - length(replace(d, a, ''))) / length(a);
  if cnt <> 1 then raise exception 'g3_practice_add: 끼울 자리(중복 확인 줄)가 % 번', cnt; end if;
  cnt := (length(d) - length(replace(d, 'p_game not in (', ''))) / length('p_game not in (');
  if cnt <> 1 then raise exception 'g3_practice_add: 게임 목록 자리가 % 번', cnt; end if;
  if d ~ '''mines''' then raise exception 'g3_practice_add 에 mines 가 이미 있음'; end if;
  foreach g in array base loop
    if d !~ ('p_game not in \([^)]*''' || g || '''') then raise exception 'g3_practice_add 게임 목록에 % 이 없음(바탕이 다름)', g; end if;
  end loop;
  blk := $b$  if p_game = 'mines' then
    if coalesce(p_mode, '') ~ '^t[123]$' then
      if p_score > 520 or coalesce(st ->> 'md', '') <> 't' or coalesce(st ->> 'lv', '') <> substr(p_mode, 2, 1)
         or coalesce(st ->> 'n', '') !~ '^[2-8]$' or (st ->> 'n')::int <> p_bots + 1
         or coalesce(st ->> 'alive', '') not in ('0', '1') or ((st ->> 'alive') = '1') <> (p_rank = 1)
         or coalesce(st ->> 'rd', '') !~ '^[0-4]$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
         or p_score <> greatest(0, ((st ->> 'n')::int - p_rank) * 60) + (case when p_rank = 1 then 100 else 0 end) then raise exception 'bad result'; end if;
    elsif coalesce(p_mode, '') ~ '^[123]-(5|10|15)$' then
      if p_score > 1500 or coalesce(st ->> 'lv', '') <> split_part(p_mode, '-', 1)
         or coalesce(st ->> 'op', '') !~ '^[0-9]{1,3}$' or (st ->> 'op')::int > 381 or coalesce(st ->> 'bm', '') !~ '^[0-9]{1,2}$'
         or coalesce(st ->> 'clr', '') not in ('0', '1') or coalesce(st ->> 'ms', '') !~ '^[0-9]{1,7}$' or coalesce(st ->> 'mv', '') !~ '^[0-9]{1,4}$'
         or ((st ->> 'clr') = '1') <> ((st ->> 'op')::int = case split_part(p_mode, '-', 1) when '1' then 71 when '2' then 216 else 381 end)
         or ((st ->> 'clr') = '1' and (st ->> 'ms')::int not between 3000 and split_part(p_mode, '-', 2)::int * 60000) then raise exception 'bad result'; end if;
    else raise exception 'bad result';
    end if;
  end if;
$b$;
  n := replace(d, a, blk || a);
  n := regexp_replace(n, '(p_game not in \([^)]*)\)', '\1, ''mines'')');
  if replace(replace(n, blk, ''), ', ''mines'')', ')') <> d then raise exception 'g3_practice_add: 끼워 넣은 것 말고 다른 곳이 바뀜'; end if;
  execute n;

  -- (나) stat_bump2: 게임 정규식의 lounge 앞에 mines
  d := pg_get_functiondef('public.stat_bump2(text,text,text,text,text,text)'::regprocedure);
  a := '|spider|lounge|';
  if d ~ 'mines' then raise exception 'stat_bump2 에 mines 가 이미 있음'; end if;
  cnt := (length(d) - length(replace(d, '|lounge|', ''))) / length('|lounge|');
  if cnt <> 1 or position('|freecell|' in d) = 0 or position('|spider|' in d) = 0 then raise exception 'stat_bump2: 게임 정규식이 바탕과 다름(lounge 자리 % 번)', cnt; end if;
  n := replace(d, '|lounge|', '|mines|lounge|');
  if replace(n, '|mines|', '|') <> d then raise exception 'stat_bump2: 다른 곳이 바뀜'; end if;
  execute n;

  -- (다) wrap_g3: 연말 결산 게임 배열 끝에 'mines'
  d := pg_get_functiondef('public.wrap_g3(integer)'::regprocedure);
  a := 'gl as (select unnest(array[';
  cnt := (length(d) - length(replace(d, a, ''))) / length(a);
  if cnt <> 1 then raise exception 'wrap_g3: 게임 배열 자리가 % 번', cnt; end if;
  if d ~ '''mines''' or d !~ 'gl as \(select unnest\(array\[[^]]*''spider''' then raise exception 'wrap_g3: 게임 배열이 바탕과 다름'; end if;
  n := regexp_replace(d, '(gl as \(select unnest\(array\[[^]]*)\]', '\1, ''mines'']');
  if replace(n, ', ''mines'']', ']') <> d then raise exception 'wrap_g3: 다른 곳이 바뀜'; end if;
  execute n;

  -- (라) 체크 조건 4개: 배열 끝에 새 값
  cnt := 0;
  for r in select c.conname, c.conrelid::regclass::text tb, pg_get_constraintdef(c.oid) df from pg_constraint c
           where c.conname in ('g3_seats_game_check', 'g3_results_game_check', 'g3_practice_game_check', 'items_kind_check')
             and c.connamespace = 'public'::regnamespace loop
    cnt := cnt + 1;
    if r.df !~ '^CHECK \(\((game|kind) = ANY \(ARRAY\[[^]]*\]\)\)\)$' or r.df ~ '''(mines|mntable|mncover|mnflag)''' then
      raise exception '체크 조건 모양이 바탕과 다름: % %', r.conname, r.df; end if;
    if r.conname = 'items_kind_check' then
      if r.df !~ '''spface''::text' or r.df !~ '''title''::text' then raise exception 'items_kind_check 가 바탕과 다름'; end if;
      n := regexp_replace(r.df, '\]\)\)\)$', ', ''mntable''::text, ''mncover''::text, ''mnflag''::text])))');
    else
      if r.df !~ '''spider''::text' or r.df !~ '''darts''::text' then raise exception '% 가 바탕과 다름', r.conname; end if;
      n := regexp_replace(r.df, '\]\)\)\)$', ', ''mines''::text])))');
    end if;
    execute format('alter table %s drop constraint %I', r.tb, r.conname);
    execute format('alter table %s add constraint %I %s', r.tb, r.conname, n);
  end loop;
  if cnt <> 4 then raise exception '체크 조건 4개 중 % 개만 있음', cnt; end if;
end $$;

-- 5) 지뢰찾기: 판 만들기 · 다시 둬 보기 -----------------------------------------------
-- 단계: 1 = 9×9 지뢰 10, 2 = 16×16 지뢰 40, 3 = 30×16 지뢰 99 / 차례 모드 11 = 9×9 지뢰 18, 12 = 12×12 지뢰 34, 13 = 16×16 지뢰 60.
-- 칸 번호 i(0부터) = 줄×가로 + 칸. 배열은 1부터라 i+1 자리에 둠. 가운데 칸과 그 둘레 3×3 에는 지뢰가 없고 가운데 칸은 처음부터 열림.
-- 지뢰 자리: 3×3 을 뺀 칸을 번호 순으로 늘어놓고 st = (st×214013 + 2531011) mod 2^31, j = i + ((st >> 16) mod (n − i)) 로 앞 m 칸을 섞음.
create or replace function public.g3m_mines(p_seed integer, p_lv integer)
 returns integer[] language plpgsql immutable set search_path to ''
as $function$
declare w int; h int; m int; nn int; sc int; sx int; sy int; a int[] := '{}'; mine int[]; i int; j int; t int; st bigint; k int;
begin
  w := case p_lv when 1 then 9 when 2 then 16 when 3 then 30 when 11 then 9 when 12 then 12 when 13 then 16 end;
  h := case p_lv when 1 then 9 when 2 then 16 when 3 then 16 when 11 then 9 when 12 then 12 when 13 then 16 end;
  m := case p_lv when 1 then 10 when 2 then 40 when 3 then 99 when 11 then 18 when 12 then 34 when 13 then 60 end;
  if w is null or p_seed is null or p_seed < 1 then return null; end if;
  nn := w * h; sc := (h / 2) * w + (w / 2); sx := sc % w; sy := sc / w;
  mine := array_fill(0, array[nn]);
  for i in 0 .. nn - 1 loop
    if abs(i % w - sx) <= 1 and abs(i / w - sy) <= 1 then continue; end if;
    a := a || i;
  end loop;
  k := array_length(a, 1); st := p_seed;
  for i in 0 .. m - 1 loop
    st := (st * 214013 + 2531011) % 2147483648;
    j := i + ((st >> 16) % (k - i))::int;
    t := a[i + 1]; a[i + 1] := a[j + 1]; a[j + 1] := t; mine[a[i + 1] + 1] := 1;
  end loop;
  return mine;
end $function$;

-- 같이 풀기: 한 사람의 기록을 다시 둬 봄. 돌려주는 값 {op 연 칸, bm 밟은 수, clr 다 맞춤, mv 이동 수}, 틀린 기록이면 null
-- (범위 밖·이미 열린 칸·다 맞춘 뒤의 이동은 틀림. 지뢰를 열면 밟은 수만 늘고 판은 계속)
create or replace function public.g3m_replay(p_seed integer, p_lv integer, p_log text)
 returns jsonb language plpgsql immutable set search_path to ''
as $function$
declare w int; h int; m int; nn int; mine int[]; num int[]; o int[]; op int := 0; bm int := 0; safe int; i int; c int; q int; x int; y int; dx int; dy int;
        stk int[]; k int; dg text := '0123456789abcdefghijklmnopqrstuvwxyz';
begin
  if p_lv not in (1, 2, 3) or p_log is null or length(p_log) % 2 <> 0 or p_log !~ '^([0-9a-z]{2})*$' then return null; end if;
  w := case p_lv when 1 then 9 when 2 then 16 else 30 end; h := case p_lv when 1 then 9 else 16 end; m := case p_lv when 1 then 10 when 2 then 40 else 99 end;
  nn := w * h; safe := nn - m;
  if length(p_log) > 2 * nn then return null; end if;
  mine := public.g3m_mines(p_seed, p_lv); if mine is null then return null; end if;
  num := array_fill(0, array[nn]); o := array_fill(0, array[nn]);
  for i in 0 .. nn - 1 loop
    if mine[i + 1] = 1 then continue; end if;
    c := 0;
    for dy in -1 .. 1 loop for dx in -1 .. 1 loop
      x := i % w + dx; y := i / w + dy;
      if (dx <> 0 or dy <> 0) and x >= 0 and y >= 0 and x < w and y < h then c := c + mine[y * w + x + 1]; end if;
    end loop; end loop;
    num[i + 1] := c;
  end loop;
  for k in 0 .. length(p_log) / 2 loop
    if k = 0 then i := (h / 2) * w + (w / 2); else
      if op = safe then return null; end if;
      i := (position(substr(p_log, 2 * k - 1, 1) in dg) - 1) * 36 + (position(substr(p_log, 2 * k, 1) in dg) - 1);
    end if;
    if i < 0 or i >= nn or o[i + 1] <> 0 then return null; end if;
    if mine[i + 1] = 1 then o[i + 1] := 2; bm := bm + 1; continue; end if;
    o[i + 1] := 1; stk := array[i];
    while array_length(stk, 1) > 0 loop
      c := stk[array_length(stk, 1)]; stk := stk[1:array_length(stk, 1) - 1]; op := op + 1;
      if num[c + 1] = 0 then
        for dy in -1 .. 1 loop for dx in -1 .. 1 loop
          x := c % w + dx; y := c / w + dy;
          if (dx <> 0 or dy <> 0) and x >= 0 and y >= 0 and x < w and y < h then
            q := y * w + x;
            if o[q + 1] = 0 and mine[q + 1] = 0 then o[q + 1] := 1; stk := stk || q; end if;
          end if;
        end loop; end loop;
      end if;
    end loop;
  end loop;
  return jsonb_build_object('op', op, 'bm', bm, 'clr', op = safe, 'mv', length(p_log) / 2);
end $function$;

-- 차례 모드: 모두의 기록 하나를 다시 둬 봄. 자리 0부터 차례로 한 칸씩, 탈락한 사람은 건너뜀.
-- 지뢰 아닌 칸을 다 열었는데 2명 넘게 살아 있으면 새 판(번호 = (처음 번호×7 + 판 수×7919) mod 32000 + 1), 5판째까지.
-- 돌려주는 값 {dead [자리마다 탈락한 이동 번호, 살아 있으면 -1], alive, rd 판 수(0부터), mv, over 끝났는지}, 틀린 기록이면 null
create or replace function public.g3m_treplay(p_seed integer, p_lv integer, p_n integer, p_log text)
 returns jsonb language plpgsql immutable set search_path to ''
as $function$
declare w int; h int; m int; nn int; mine int[]; num int[]; o int[]; op int := 0; safe int; i int; c int; q int; x int; y int; dx int; dy int;
        stk int[]; k int := 0; dg text := '0123456789abcdefghijklmnopqrstuvwxyz'; rd int := 0; dead int[]; alive int; cur int := 0; sd int; s int; mv int;
        nb boolean := true; st boolean;
begin
  if p_lv not in (11, 12, 13) or p_n is null or p_n < 2 or p_n > 8 or p_log is null or length(p_log) % 2 <> 0 or p_log !~ '^([0-9a-z]{2})*$' then return null; end if;
  w := case p_lv when 11 then 9 when 12 then 12 else 16 end; h := w; m := case p_lv when 11 then 18 when 12 then 34 else 60 end;
  nn := w * h; safe := nn - m; mv := length(p_log) / 2;
  if length(p_log) > 2 * nn * 5 then return null; end if;
  dead := array_fill(-1, array[p_n]); alive := p_n; sd := p_seed;
  loop
    st := nb;   -- st: 새 판의 가운데 칸 열기(이동 아님)
    if nb then
      mine := public.g3m_mines(sd, p_lv); if mine is null then return null; end if;
      num := array_fill(0, array[nn]); o := array_fill(0, array[nn]); op := 0;
      for i in 0 .. nn - 1 loop
        if mine[i + 1] = 1 then continue; end if;
        c := 0;
        for dy in -1 .. 1 loop for dx in -1 .. 1 loop
          x := i % w + dx; y := i / w + dy;
          if (dx <> 0 or dy <> 0) and x >= 0 and y >= 0 and x < w and y < h then c := c + mine[y * w + x + 1]; end if;
        end loop; end loop;
        num[i + 1] := c;
      end loop;
      i := (h / 2) * w + (w / 2); nb := false;
    else
      exit when k >= mv;
      if alive <= 1 or (op = safe and rd >= 4) then return null; end if;   -- 끝난 뒤의 이동
      i := (position(substr(p_log, 2 * k + 1, 1) in dg) - 1) * 36 + (position(substr(p_log, 2 * k + 2, 1) in dg) - 1);
      if i < 0 or i >= nn or o[i + 1] <> 0 then return null; end if;
      if mine[i + 1] = 1 then o[i + 1] := 2; dead[cur + 1] := k; alive := alive - 1; i := -1; end if;
    end if;
    if i >= 0 then
      o[i + 1] := 1; stk := array[i];
      while array_length(stk, 1) > 0 loop
        c := stk[array_length(stk, 1)]; stk := stk[1:array_length(stk, 1) - 1]; op := op + 1;
        if num[c + 1] = 0 then
          for dy in -1 .. 1 loop for dx in -1 .. 1 loop
            x := c % w + dx; y := c / w + dy;
            if (dx <> 0 or dy <> 0) and x >= 0 and y >= 0 and x < w and y < h then
              q := y * w + x;
              if o[q + 1] = 0 and mine[q + 1] = 0 then o[q + 1] := 1; stk := stk || q; end if;
            end if;
          end loop; end loop;
        end if;
      end loop;
    end if;
    if not st then
      for s in 1 .. p_n loop
        q := (cur + s) % p_n;
        if dead[q + 1] < 0 then cur := q; exit; end if;
      end loop;
      if op = safe and alive > 1 and rd < 4 then rd := rd + 1; sd := ((p_seed * 7 + rd * 7919) % 32000) + 1; nb := true; end if;
      k := k + 1;
    end if;
  end loop;
  return jsonb_build_object('dead', to_jsonb(dead), 'alive', alive, 'rd', rd, 'mv', mv, 'over', alive <= 1 or (op = safe and rd >= 4));
end $function$;

-- 6) 지뢰찾기: 자리 잡기 · 결과 알리기 · 기록 -----------------------------------------
-- 자리: 같은 판(배분 번호·단계·판 시간·인원)이 아니면 'late', 8자리 넘으면 'full'.
--   같이 풀기(단계 1~3, 판 시간 5·10·15분, p_n 0): 첫 자리부터 판 시간이 1분 넘게 남았을 때만 새 자리(중간 참가).
--   차례 모드(단계 11~13, 판 시간 0, p_n 2~8): 중간 참가가 없으니 첫 자리 뒤 2분 안에만 새 자리.
create or replace function public.g3m_open(p_key text, p_cid text, p_seed integer, p_lv integer, p_lim integer, p_n integer default 0)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); b public.g3_seats; t0 timestamptz; tm boolean := p_lv in (11, 12, 13);
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{4,12}:[0-9]{1,13}$' or p_cid is null or p_cid !~ '^[a-z0-9]{8,40}$'
     or p_seed is null or p_seed < 1 or p_seed > 32000 or p_lv is null or p_lv not in (1, 2, 3, 11, 12, 13) or p_lim is null or p_n is null
     or (not tm and (p_lim not in (5, 10, 15) or p_n <> 0)) or (tm and (p_lim <> 0 or p_n not between 2 and 8)) then return json_build_object('err', 'bad'); end if;
  if u is not null and public.is_banned_now() then return json_build_object('err', 'banned'); end if;
  perform pg_advisory_xact_lock(hashtext('g3m:' || p_key));
  select * into b from public.g3_seats where game = 'mines' and game_key = p_key and cid = p_cid;
  if found then
    if b.user_id is not null and b.user_id = u then return json_build_object('secret', b.secret); end if;
    return json_build_object('err', 'taken');
  end if;
  if exists (select 1 from public.g3_seats where game = 'mines' and game_key = p_key
             and ((opts ->> 'seed')::int <> p_seed or (opts ->> 'lv')::int <> p_lv or (opts ->> 'lim')::int <> p_lim or (opts ->> 'n')::int <> p_n)) then return json_build_object('err', 'late'); end if;
  if (select count(*) from public.g3_seats where game = 'mines' and game_key = p_key) >= 8 then return json_build_object('err', 'full'); end if;
  select min(started_at) into t0 from public.g3_seats where game = 'mines' and game_key = p_key;
  if t0 is not null and not tm and t0 + make_interval(mins => p_lim) < now() + interval '60 seconds' then return json_build_object('err', 'late'); end if;
  if t0 is not null and tm and t0 < now() - interval '2 minutes' then return json_build_object('err', 'late'); end if;
  if u is not null and exists (select 1 from public.g3_seats where game = 'mines' and game_key = p_key and user_id = u) then return json_build_object('err', 'twice'); end if;
  if (select count(*) from public.g3_seats where started_at > now() - interval '1 minute') >= 160 then return json_build_object('err', 'busy'); end if;
  insert into public.g3_seats (game, game_key, cid, user_id, opts, st) values ('mines', p_key, p_cid, u, jsonb_build_object('seed', p_seed, 'lv', p_lv, 'lim', p_lim, 'n', p_n), '{}'::jsonb) returning * into b;
  return json_build_object('secret', b.secret);
end $function$;

-- 결과 알리기. 한 자리에 한 번.
--   같이 풀기: 내 기록을 서버가 다시 둬 봄. 다 맞춘 시간은 내 자리를 잡은 뒤 흐른 시간(+15초 여유)·판 시간 안으로, 3초 아래로는 안 됨. 판이 끝난 뒤 3분까지.
--   차례 모드: 모두의 기록과 내 자리 번호(차례 순서, 0부터). 끝난 판이어야 하고, 한 자리 번호는 한 사람만. 첫 자리 뒤 2시간까지.
create or replace function public.g3m_report(p_key text, p_cid text, p_secret uuid, p_log text, p_ms integer, p_gave boolean, p_seat integer default -1)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare b public.g3_seats; t0 timestamptz; lim int; lv int; v jsonb; clr boolean; ms int; el bigint;
begin
  select * into b from public.g3_seats where game = 'mines' and game_key = p_key and cid = p_cid for update;
  if not found or b.secret <> p_secret then return json_build_object('err', 'seat'); end if;
  if b.done then return json_build_object('ok', true, 'dup', true); end if;
  lim := (b.opts ->> 'lim')::int; lv := (b.opts ->> 'lv')::int;
  select min(started_at) into t0 from public.g3_seats where game = 'mines' and game_key = p_key;
  if lv in (11, 12, 13) then
    if now() > t0 + interval '2 hours' then return json_build_object('err', 'late'); end if;
    if p_seat is null or p_seat < 0 or p_seat >= (b.opts ->> 'n')::int then return json_build_object('err', 'bad'); end if;
    perform pg_advisory_xact_lock(hashtext('g3m:' || p_key));
    if exists (select 1 from public.g3_seats where game = 'mines' and game_key = p_key and done and (st ->> 'seat')::int = p_seat) then return json_build_object('err', 'seat'); end if;
    v := public.g3m_treplay((b.opts ->> 'seed')::int, lv, (b.opts ->> 'n')::int, coalesce(p_log, ''));
    if v is null or not (v ->> 'over')::boolean then return json_build_object('err', 'bad'); end if;
    update public.g3_seats set st = jsonb_build_object('seat', p_seat, 'h', md5(p_log), 'dead', v -> 'dead', 'rd', (v ->> 'rd')::int, 'mv', (v ->> 'mv')::int),
           done = true, updated_at = clock_timestamp() where game = 'mines' and game_key = p_key and cid = p_cid;
    return json_build_object('ok', true, 'alive', ((v -> 'dead' ->> p_seat)::int < 0));
  end if;
  if now() > t0 + make_interval(mins => lim) + interval '3 minutes' then return json_build_object('err', 'late'); end if;
  v := public.g3m_replay((b.opts ->> 'seed')::int, lv, coalesce(p_log, ''));
  if v is null then return json_build_object('err', 'bad'); end if;
  clr := (v ->> 'clr')::boolean;
  el := (extract(epoch from (clock_timestamp() - b.started_at)) * 1000)::bigint + 15000;
  ms := case when clr then least(greatest(coalesce(p_ms, 0), 3000)::bigint, el, lim * 60000)::int else 0 end;
  update public.g3_seats set st = jsonb_build_object('op', (v ->> 'op')::int, 'bm', (v ->> 'bm')::int, 'clr', clr, 'ms', ms, 'mv', (v ->> 'mv')::int, 'gave', coalesce(p_gave, false) and not clr),
         done = true, updated_at = clock_timestamp() where game = 'mines' and game_key = p_key and cid = p_cid;
  return json_build_object('ok', true, 'op', (v ->> 'op')::int, 'bm', (v ->> 'bm')::int, 'clr', clr, 'ms', ms);
end $function$;

-- 기록: 로그인한 사람(알린 사람)끼리만. 아직 안 알린 사람이 있으면 마지막 알림 뒤 40초까지 기다림('wait').
--   같이 풀기: 알린 로그인 사람끼리 순위, 인원 = 알린 로그인 사람 수, mode = '단계-분'(예 '2-10'), late = 첫 자리보다 30초 넘게 늦게 들어온 사람
--   차례 모드: 로그인한 2명 이상이 같은 기록(md5)을 알렸을 때만. 그 기록의 탈락 순서로 모두(봇 포함) 중 등수, 인원 = 판 인원, mode = 't단계'(예 't2')
create or replace function public.g3m_close(p_key text, p_cid text, p_secret uuid)
 returns json language plpgsql security definer set search_path to ''
as $function$
declare n_users int; n_wait int; n_rep int; lim int; lv int; nn int; t0 timestamptz; safe int; hh text; hc int; dd jsonb; rdv int; mvv int;
begin
  if not exists (select 1 from public.g3_seats where game = 'mines' and game_key = p_key and cid = p_cid and secret = p_secret) then return json_build_object('err', 'seat'); end if;
  perform pg_advisory_xact_lock(hashtext('g3m:' || p_key));
  if exists (select 1 from public.g3_results where game = 'mines' and game_key = p_key) then
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'mines' and game_key = p_key)); end if;
  select count(distinct user_id), count(*) filter (where user_id is not null and not done), count(distinct user_id) filter (where done and st <> '{}'::jsonb), min(started_at),
         max((opts ->> 'lim')::int), max((opts ->> 'lv')::int), max((opts ->> 'n')::int)
    into n_users, n_wait, n_rep, t0, lim, lv, nn from public.g3_seats where game = 'mines' and game_key = p_key;
  if n_users < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if n_wait > 0 and now() < t0 + (case when lv > 10 then interval '2 hours' else make_interval(mins => lim) + interval '3 minutes' end)
     and (select max(updated_at) from public.g3_seats where game = 'mines' and game_key = p_key and done) > now() - interval '40 seconds' then return json_build_object('wait', true); end if;
  if n_rep < 2 then return json_build_object('saved', 0, 'why', 'few'); end if;
  if lv > 10 then
    if t0 > now() - interval '20 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
    select st ->> 'h', count(distinct user_id) into hh, hc from public.g3_seats where game = 'mines' and game_key = p_key and user_id is not null and done and st ? 'h'
      group by 1 order by 2 desc limit 1;
    if hc is null or hc < 2 then return json_build_object('saved', 0, 'why', 'differ'); end if;
    select st -> 'dead', (st ->> 'rd')::int, (st ->> 'mv')::int into dd, rdv, mvv from public.g3_seats where game = 'mines' and game_key = p_key and st ->> 'h' = hh limit 1;
    with s as (select x.user_id, (x.st ->> 'seat')::int seat, (dd ->> (x.st ->> 'seat')::int)::int dv
               from public.g3_seats x where x.game = 'mines' and x.game_key = p_key and x.user_id is not null and x.done and x.st ? 'seat'),
         rk as (select s.*, 1 + (select count(*) from jsonb_array_elements_text(dd) e(v) where s.dv >= 0 and (e.v::int < 0 or e.v::int > s.dv))::int r from s)
    insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
    select 'mines', 't' || (lv - 10), p_key, rk.user_id, rk.r, greatest(0, (nn - rk.r) * 60) + case when rk.r = 1 then 100 else 0 end, nn,
           jsonb_build_object('md', 't', 'lv', lv - 10, 'n', nn, 'alive', case when rk.dv < 0 then 1 else 0 end, 'rd', rdv, 'mv', mvv, 'seat', rk.seat)
    from rk
    on conflict (game, game_key, user_id) do nothing;
    return json_build_object('saved', (select count(*) from public.g3_results where game = 'mines' and game_key = p_key));
  end if;
  if t0 > now() - interval '20 seconds' then return json_build_object('saved', 0, 'why', 'fast'); end if;
  safe := case lv when 1 then 71 when 2 then 216 else 381 end;
  with s as (select x.user_id, (x.st ->> 'op')::int op, (x.st ->> 'bm')::int bm, (x.st ->> 'clr')::boolean clr, (x.st ->> 'ms')::int ms, (x.st ->> 'mv')::int mv,
                    (x.st ->> 'ms')::int + (x.st ->> 'bm')::int * 10000 tt, (x.started_at > t0 + interval '30 seconds') late
             from public.g3_seats x where x.game = 'mines' and x.game_key = p_key and x.user_id is not null and x.done and x.st ? 'op'),
       rk as (select a.*, 1 + (select count(*) from s b where (b.clr and not a.clr) or (b.clr and a.clr and (b.tt < a.tt or (b.tt = a.tt and b.bm < a.bm)))
                                                          or (not b.clr and not a.clr and (b.op > a.op or (b.op = a.op and b.bm < a.bm))))::int r from s a)
  insert into public.g3_results (game, mode, game_key, user_id, rank, score, players, stat)
  select 'mines', lv || '-' || lim, p_key, rk.user_id, rk.r,
         greatest(0, (rk.op * 400) / safe + case when rk.clr then 200 + greatest(0, (lim * 60000 - rk.tt) / 1000) else 0 end - rk.bm * 10), n_rep,
         jsonb_build_object('lv', lv, 'op', rk.op, 'bm', rk.bm, 'clr', case when rk.clr then 1 else 0 end, 'ms', rk.ms, 'mv', rk.mv, 'late', case when rk.late then 1 else 0 end)
  from rk
  on conflict (game, game_key, user_id) do nothing;
  return json_build_object('saved', (select count(*) from public.g3_results where game = 'mines' and game_key = p_key));
end $function$;

-- 7) 지뢰찾기: 업적 · 빠른 다 찾기 순위 -------------------------------------------------
create or replace function public.g3m_claim()
 returns json language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); res json;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) or public.is_banned_now() then return '[]'::json; end if;
  with r as (select * from public.g3_results where user_id = u and game = 'mines'),
       p as (select * from public.g3_practice where user_id = u and game = 'mines' and score <= 1500),
       al as (select rank, stat from r union all select rank, stat from p),
       st as (select (select count(*) from r where rank = 1) wins, (select count(*) from r) games,
         (select count(*) from p where rank = 1 and level = 'hard') hardw,
         (select count(*) from r where rank = 1 and players >= 4) bigw,
         count(*) filter (where coalesce(stat ->> 'md', '') = 't' and rank = 1) twins,
         count(*) filter (where coalesce(stat ->> 'clr', '') = '1') clears,
         count(*) filter (where coalesce(stat ->> 'clr', '') = '1' and stat ->> 'lv' = '2') clr2,
         count(*) filter (where coalesce(stat ->> 'clr', '') = '1' and stat ->> 'lv' = '3') clr3,
         count(*) filter (where coalesce(stat ->> 'clr', '') = '1' and stat ->> 'lv' in ('2', '3') and coalesce(stat ->> 'bm', '') = '0') noboom,
         count(*) filter (where coalesce(stat ->> 'clr', '') = '1' and stat ->> 'lv' = '1'
                          and coalesce((stat ->> 'ms')::int, 0) + coalesce((stat ->> 'bm')::int, 0) * 10000 between 3000 and 60000) fastb from al),
       ok as (select a.id from public.achievements a, st where a.game = 'mines' and a.kind = 'auto' and (case a.metric
           when 'g3mn_wins' then st.wins when 'g3mn_games' then st.games when 'g3mn_hardw' then st.hardw when 'g3mn_bigw' then st.bigw
           when 'g3mn_twins' then st.twins when 'g3mn_clears' then st.clears when 'g3mn_clr2' then st.clr2 when 'g3mn_clr3' then st.clr3
           when 'g3mn_noboom' then st.noboom when 'g3mn_fastb' then st.fastb else 0 end) >= a.threshold),
       ins as (insert into public.user_achievements (user_id, ach_id) select u, id from ok on conflict do nothing returning ach_id)
  select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'points', a.points, 'hidden', a.hidden) order by a.sort), '[]'::json)
    into res from ins join public.achievements a on a.id = ins.ach_id;
  return res;
end $function$;

-- 가장 빠른 다 찾기(같이 풀기의 사람끼리 한 판 기록만, 단계별): 사람마다 가장 빠른 시간(밟은 벌칙 10초씩 포함)·그때 밟은 수·다 찾은 판 수
create or replace function public.g3m_best_board(p_period text, p_lv integer)
 returns table(user_id uuid, name text, best_ms integer, booms integer, clears integer)
 language sql stable security definer set search_path to ''
as $function$
  with c as (select x.user_id, (x.stat ->> 'ms')::int + (x.stat ->> 'bm')::int * 10000 tt, (x.stat ->> 'bm')::int bm from public.g3_results x
             where x.game = 'mines' and coalesce(x.stat ->> 'md', '') <> 't' and (x.stat ->> 'clr') = '1' and (x.stat ->> 'lv') = p_lv::text and x.at >= public.period_start(p_period)),
       b as (select distinct on (c.user_id) c.user_id, c.tt, c.bm, count(*) over (partition by c.user_id) n from c order by c.user_id, c.tt, c.bm)
  select p.id, coalesce(p.nick, p.username), b.tt, b.bm, b.n::int from b join public.profiles p on p.id = b.user_id
  order by 3 asc, 4 asc, 5 desc limit 50
$function$;

revoke all on function public.g3m_mines(integer, integer), public.g3m_replay(integer, integer, text), public.g3m_treplay(integer, integer, integer, text),
  public.g3m_open(text, text, integer, integer, integer, integer), public.g3m_report(text, text, uuid, text, integer, boolean, integer),
  public.g3m_close(text, text, uuid), public.g3m_claim(), public.g3m_best_board(text, integer) from public, anon;
grant execute on function public.g3m_open(text, text, integer, integer, integer, integer), public.g3m_report(text, text, uuid, text, integer, boolean, integer),
  public.g3m_close(text, text, uuid), public.g3m_claim(), public.g3m_best_board(text, integer) to authenticated;
-- 기록 판은 로그인 안 한 손님도 볼 수 있게(다른 게임의 기록 판과 같음)
grant execute on function public.g3m_best_board(text, integer) to anon;

-- 8) 업적 14개 (합계 350P) ------------------------------------------------------------
insert into public.achievements (id, game, name, descr, kind, metric, threshold, points, hidden, sort) values
  ('mn_first_clear', 'mines', '첫 지뢰밭 정리', '같이 풀기에서 판을 처음으로 다 찾기', 'auto', 'g3mn_clears', 1, 10, false, 1240),
  ('mn_clear_10', 'mines', '열 판 정리', '판을 다 찾은 것이 10번', 'auto', 'g3mn_clears', 10, 20, false, 1241),
  ('mn_clear_50', 'mines', '쉰 판 정리', '판을 다 찾은 것이 50번', 'auto', 'g3mn_clears', 50, 40, false, 1242),
  ('mn_clr2', 'mines', '중급 정리', '중급 16×16 판을 다 찾기', 'auto', 'g3mn_clr2', 1, 20, false, 1243),
  ('mn_clr3', 'mines', '고급 정복', '고급 30×16 판을 다 찾기', 'auto', 'g3mn_clr3', 1, 40, false, 1244),
  ('mn_noboom', 'mines', '깨끗한 발걸음', '지뢰를 한 번도 밟지 않고 중급 이상 판을 다 찾기', 'auto', 'g3mn_noboom', 1, 30, false, 1245),
  ('mn_fast_b', 'mines', '일 분 정리', '초급 판을 1분 안에(벌칙 포함) 다 찾기', 'auto', 'g3mn_fastb', 1, 20, false, 1246),
  ('mn_first_win', 'mines', '첫 지뢰찾기 1등', '사람끼리 한 판에서 처음으로 1등 하기', 'auto', 'g3mn_wins', 1, 10, false, 1247),
  ('mn_wins_10', 'mines', '지뢰밭의 주인', '사람끼리 한 판에서 10번 1등 하기', 'auto', 'g3mn_wins', 10, 40, false, 1248),
  ('mn_games_30', 'mines', '서른 판의 탐색', '사람끼리 한 판 30번 하기', 'auto', 'g3mn_games', 30, 20, false, 1249),
  ('mn_hardbot', 'mines', '봇보다 빠른 눈', '어려움 봇이 있는 혼자 하기에서 1등 하기', 'auto', 'g3mn_hardw', 1, 20, false, 1250),
  ('mn_t_first', 'mines', '마지막 생존자', '차례 모드에서 처음으로 끝까지 살아남기', 'auto', 'g3mn_twins', 1, 20, false, 1251),
  ('mn_t_wins5', 'mines', '겁 없는 한 칸', '차례 모드에서 5번 끝까지 살아남기', 'auto', 'g3mn_twins', 5, 30, false, 1252),
  ('mn_big_win', 'mines', '넓은 지뢰밭의 1등', '사람 4명 이상이 함께한 판에서 1등 하기', 'auto', 'g3mn_bigw', 1, 30, true, 1260)
on conflict (id) do update set game = excluded.game, name = excluded.name, descr = excluded.descr, kind = excluded.kind, metric = excluded.metric,
  threshold = excluded.threshold, points = excluded.points, hidden = excluded.hidden, sort = excluded.sort;

-- 9) 상점 품목 · 레벨 보상 · 업적 보상 (k 는 mines/game.js 의 CAT 과 같음, 기본 classic 은 팔지 않음) -----------------------
insert into public.items (id, kind, name, price, data, sort) values
  ('mt_sand', 'mntable', '모래 언덕', 60, '{"k":"sand","tier":"rare"}', 1),
  ('mt_snow', 'mntable', '눈밭', 80, '{"k":"snow","tier":"rare"}', 2),
  ('mt_sea', 'mntable', '바닷가', 100, '{"k":"sea","tier":"rare"}', 3),
  ('mt_autumn', 'mntable', '가을 숲', 150, '{"k":"autumn","tier":"epic"}', 4),
  ('mt_night', 'mntable', '별밤', 0, '{"k":"night","lv":30,"tier":"legend"}', 910),
  ('mt_gold', 'mntable', '금빛 들판', 0, '{"k":"gold","lv":999,"ach":"mn_wins_10","tier":"legend"}', 920),
  ('mc_mint', 'mncover', '박하 칸', 60, '{"k":"mint","tier":"rare"}', 1),
  ('mc_brick', 'mncover', '벽돌 칸', 80, '{"k":"brick","tier":"rare"}', 2),
  ('mc_wood', 'mncover', '나무 칸', 100, '{"k":"wood","tier":"rare"}', 3),
  ('mc_candy', 'mncover', '사탕 칸', 150, '{"k":"candy","tier":"epic"}', 4),
  ('mc_stone', 'mncover', '돌판 칸', 0, '{"k":"stone","lv":20,"tier":"epic"}', 910),
  ('mc_jewel', 'mncover', '보석 칸', 0, '{"k":"jewel","lv":999,"ach":"mn_clear_50","tier":"legend"}', 920),
  ('mf_blue', 'mnflag', '파란 깃발', 60, '{"k":"blue","tier":"rare"}', 1),
  ('mf_star', 'mnflag', '별 깃발', 80, '{"k":"star","tier":"rare"}', 2),
  ('mf_leaf', 'mnflag', '나뭇잎 깃발', 100, '{"k":"leaf","tier":"rare"}', 3),
  ('mf_heart', 'mnflag', '하트 깃발', 150, '{"k":"heart","tier":"epic"}', 4),
  ('mf_crown', 'mnflag', '왕관 깃발', 0, '{"k":"crown","lv":999,"ach":"mn_clr3","tier":"epic"}', 920),
  ('mf_gold', 'mnflag', '금 깃발', 0, '{"k":"gold","lv":999,"ach":"mn_noboom","tier":"legend"}', 921),
  ('t_g3_mnking', 'title', '지뢰밭의 주인', 0, '{"t":"지뢰밭의 주인","lv":999,"ach":"mn_wins_10","tier":"legend"}', 983),
  ('t_g3_mnsafe', 'title', '깨끗한 발걸음', 0, '{"t":"깨끗한 발걸음","lv":999,"ach":"mn_noboom","tier":"gold"}', 984)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, data = excluded.data, sort = excluded.sort;

commit;

-- 확인 -----------------------------------------------------------------------
-- select count(*), sum(points) from public.achievements where game = 'mines';                               -- 14 · 350
-- select kind, count(*) from public.items where kind in ('mntable', 'mncover', 'mnflag') group by 1;        -- 6 · 6 · 6
-- select id from public.items where id in ('t_g3_mnking', 't_g3_mnsafe');                                    -- 2줄
-- select proname from pg_proc where proname ~ '^g3m_' order by 1;                                            -- 8개
-- select public.g3m_replay(1, 1, '');                                                                        -- {"op": 46, "bm": 0, "clr": false, "mv": 0}
-- select public.g3m_replay(1, 1, '0000');                                                                    -- null (같은 칸 두 번)
-- select public.g3m_treplay(7, 11, 4, '');                                                                   -- dead [-1,-1,-1,-1], over false
-- select has_function_privilege('anon', 'public.g3m_best_board(text, integer)', 'execute');                  -- true
-- select pg_get_constraintdef(oid) from pg_constraint where conname in ('items_kind_check', 'g3_seats_game_check');   -- 끝에 mines 들
-- select position('''mines''' in pg_get_functiondef('public.g3_practice_add(text,text,text,text,integer,integer,integer,jsonb)'::regprocedure)) > 0;  -- true

-- 되돌리기 ---------------------------------------------------------------------
-- begin;
-- delete from public.items where kind in ('mntable', 'mncover', 'mnflag') or id in ('t_g3_mnking', 't_g3_mnsafe');
-- delete from public.achievements where game = 'mines';
-- drop function public.g3m_mines(integer, integer), public.g3m_replay(integer, integer, text), public.g3m_treplay(integer, integer, integer, text),
--   public.g3m_open(text, text, integer, integer, integer, integer), public.g3m_report(text, text, uuid, text, integer, boolean, integer),
--   public.g3m_close(text, text, uuid), public.g3m_claim(), public.g3m_best_board(text, integer);
-- (기존 함수·체크는 'mines' 가 더 있어도 다른 게임에 영향이 없으므로 그대로 둬도 됨)
-- commit;
