-- g3-39: 점수를 직접 넣던 옛 길 막기 · 2026-12-24 만듦 · 운영 적용 2026-12-25 00:18 KST(사용자 승인)
-- ─────────────────────────────────────────────────────────────────────────
-- 반드시 g3-38 을 실행하고, 새 화면(요트·원카드)이 정식에 올라간 뒤에 실행한다.
--   · reports, oc_reports, tg_reports, practice, oc_practice, tg_practice, game_stats: 화면이 직접 줄을 넣지 못한다. 읽기와 지금까지의 기록은 그대로다.
--   · claim_achievements: 화면이 보낸 업적 조건을 믿지 않고, 서버가 확인해 둔 것(ach_ok)만 인정한다.
-- 영향: 새로고침하지 않은 옛 화면으로 둔 판은 기록이 남지 않는다.
--   블랙잭·홀덤(지금 닫혀 있음)은 기록이 남지 않는다. 다시 열 때 원카드처럼 자리·결과 함수를 만들어야 한다.
-- ─────────────────────────────────────────────────────────────────────────
begin;

do $$
declare d text := pg_get_functiondef('public.claim_achievements(text[])'::regprocedure); n text;
begin
  if to_regprocedure('public.yd_end(text,text,uuid,integer,integer,text,integer)') is null or to_regprocedure('public.oc_end(text,jsonb)') is null then raise exception 'g3-38 을 먼저 실행할 것'; end if;
  if md5(d) is distinct from '667b91db668c5a54f32dad84152a6eb4' then raise exception '운영 정의가 바뀜: claim_achievements'; end if;
  n := replace(d, $q$a.id = any(coalesce(feats, '{}'))$q$, $q$a.id in (select k.ach_id from public.ach_ok k where k.user_id = u)$q$);
  if n = d then raise exception 'claim_achievements 에서 바꿀 곳을 못 찾음'; end if;
  execute n;
end $$;

revoke insert, update, delete on public.reports, public.oc_reports, public.tg_reports, public.practice, public.oc_practice, public.tg_practice, public.game_stats from anon, authenticated;
drop policy "report as yourself" on public.reports;
drop policy "oc report as yourself" on public.oc_reports;
drop policy "tg report as yourself" on public.tg_reports;
drop policy "own practice write" on public.practice;
drop policy "own oc practice write" on public.oc_practice;
drop policy "own tg practice write" on public.tg_practice;
drop policy "own stats write" on public.game_stats;

do $$
declare t text;
begin
  foreach t in array array['reports', 'oc_reports', 'tg_reports', 'practice', 'oc_practice', 'tg_practice', 'game_stats'] loop
    if has_any_column_privilege('authenticated', 'public.' || t, 'insert') or has_any_column_privilege('anon', 'public.' || t, 'insert') then raise exception '% 에 아직 넣을 수 있음', t; end if;
    if not has_table_privilege('authenticated', 'public.' || t, 'select') then raise exception '% 를 읽을 수 없게 됨', t; end if;
  end loop;
end $$;

commit;

-- 되돌리기(필요할 때만): 열 단위 넣기 권한과 정책을 다시 만든다.
--   grant insert (game_id, subject, rank, score, players) on public.reports to authenticated;
--   create policy "report as yourself" on public.reports for insert to authenticated with check (reporter = (select auth.uid()));
--   grant insert (game_id, subject, rank, players, cards, bankrupt) on public.oc_reports to authenticated;
--   create policy "oc report as yourself" on public.oc_reports for insert to authenticated with check (reporter = (select auth.uid()));
--   grant insert (game, game_id, subject, rank, players, chips) on public.tg_reports to authenticated;
--   create policy "tg report as yourself" on public.tg_reports for insert to authenticated with check (reporter = (select auth.uid()));
--   grant insert (game_key, kind, level, score, bot_score, result) on public.practice to authenticated;
--   create policy "own practice write" on public.practice for insert to authenticated with check (user_id = (select auth.uid()));
--   grant insert (game_key, level, bots, rank, cards) on public.oc_practice to authenticated;
--   create policy "own oc practice write" on public.oc_practice for insert to authenticated with check (user_id = (select auth.uid()));
--   grant insert (game, game_key, level, bots, rank, chips) on public.tg_practice to authenticated;
--   create policy "own tg practice write" on public.tg_practice for insert to authenticated with check (user_id = (select auth.uid()));
--   grant insert (game_key, mode, score, yachts, bonus) on public.game_stats to authenticated;
--   create policy "own stats write" on public.game_stats for insert to authenticated with check (user_id = (select auth.uid()));
--   claim_achievements: a.id in (select k.ach_id from public.ach_ok k where k.user_id = u) 를 a.id = any(coalesce(feats, '{}')) 로.
