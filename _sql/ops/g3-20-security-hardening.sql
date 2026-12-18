-- g3-20: DB 보안 다듬기(권한 정리) · 2026-12-18 · 운영 적용 2026-12-18 01:08 UTC(사용자 승인), 적용 후 확인 통과
-- ─────────────────────────────────────────────────────────────────────────────
-- 점검 결과(2026-12-18 운영 DB 직접 확인)
--   · public 의 모든 테이블(44개)은 이미 행 단위 보안(RLS)이 켜져 있음. 뷰 5개도 security_invoker 라 RLS 를 그대로 따름.
--   · 손님(anon)·로그인(authenticated)은 테이블에 직접 쓰지 못하고, 쓰기는 거의 다 검사·횟수 제한이 든 RPC 함수로만 감.
--     SECURITY DEFINER 함수 163개는 모두 search_path 를 '' 로 고정, 관리자 함수 12개는 모두 is_admin() 검사, 손님 실행 불가.
--   · 저장소 SQL 파일 대부분에 RLS 문구가 없는 것은, 그 파일들이 함수만 고치는 파일이고 테이블 대부분은 저장소 밖에서 만들어졌기 때문.
--     RLS 를 적은 파일은 테이블을 새로 만드는 2개뿐이고, 운영 DB 에서는 모든 테이블이 켜져 있음.
-- 이 파일이 막는 빈 곳(게임 동작에는 영향 없음: 클라이언트가 쓰지 않는 권한만 거둠)
--   1) 테이블·뷰 12개에 손님·로그인 역할의 TRUNCATE(RLS 를 무시하고 통째로 비우는 권한)·TRIGGER·REFERENCES·MAINTAIN 이 남아 있었음.
--      REST API 로는 부를 수 없지만, 다른 길이 생기면 RLS 를 건너뛰는 권한이라 거둠.
--   2) 앞으로 새로 만드는 테이블에도 같은 권한이 자동으로 붙는 기본 권한 설정 → 거둠.
--   3) 트리거 전용 함수 9개가 누구나 실행 가능으로 열려 있었음(/rest/v1/rpc/… 로 보임). 트리거로만 쓰므로 실행 권한을 거둠.
--      트리거는 실행 권한과 상관없이 그대로 작동함(PostgreSQL 은 트리거를 만들 때만 실행 권한을 봄).
--   4) valid_post_images(posts 사진 주소 검사)만 search_path 가 고정되지 않았음 → '' 로 고정(본문은 그대로, pg_catalog 함수만 씀).
-- 손대지 않는 것: 테이블의 SELECT·INSERT·UPDATE·DELETE 권한과 RLS 정책, 모든 RPC 함수의 본문과 실행 권한, valid_post_images 실행 권한(CHECK 제약에서 씀).
-- 순서: 위에서부터 한 번에 실행(한 트랜잭션). "0) 안전장치"가 운영 상태가 이 파일을 만들 때 본 것과 다르면 전체 취소.
-- 되돌리기·확인: 맨 아래 주석.
-- ─────────────────────────────────────────────────────────────────────────────
begin;

-- 0) 안전장치 -----------------------------------------------------------------
do $$
declare n_norls int; h text; cfg text[]; n_trg int; n_trg_acl int;
begin
  -- RLS 가 꺼진 public 테이블이 없어야 함(있으면 먼저 따로 봐야 함)
  select count(*) into n_norls from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and not c.relrowsecurity;
  if n_norls <> 0 then raise exception 'RLS 꺼진 테이블 %개 발견, 취소', n_norls; end if;

  -- valid_post_images 본문이 2026-12-18 운영과 같고 search_path 설정이 없어야 함
  select md5(prosrc), proconfig into h, cfg from pg_proc where oid = 'public.valid_post_images(text[])'::regprocedure;
  if h is distinct from 'f0a2c963fab6f40414bda0458287c845' or cfg is not null then
    raise exception 'valid_post_images 운영 정의가 예상과 다름(% / %), 취소', h, cfg;
  end if;

  -- 트리거 함수 9개가 모두 있고 트리거 반환형이며, 아직 기본 권한(누구나 실행)이어야 함
  select count(*), count(*) filter (where p.proacl is null) into n_trg, n_trg_acl from pg_proc p
   where p.oid in ('public.block_banned()'::regprocedure, 'public.handle_new_user()'::regprocedure,
                   'public.lobby_chat_check()'::regprocedure, 'public.posts_fill()'::regprocedure,
                   'public.posts_spam_check()'::regprocedure, 'public.profiles_nick_check()'::regprocedure,
                   'public.practice_pace()'::regprocedure, 'public.oc_practice_pace()'::regprocedure,
                   'public.tg_practice_pace()'::regprocedure)
     and p.prorettype = 'trigger'::regtype;
  if n_trg <> 9 or n_trg_acl <> 9 then raise exception '트리거 함수 상태가 예상과 다름(% / %), 취소', n_trg, n_trg_acl; end if;
end $$;

-- 1) 테이블·뷰: 손님·로그인 역할의 TRUNCATE·TRIGGER·REFERENCES·MAINTAIN 거두기 -----------
revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated;

-- 2) 앞으로 postgres 가 public 에 만드는 테이블에도 위 권한이 붙지 않게 ------------------
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;

-- 3) 트리거 전용 함수: 직접 실행 권한 거두기(트리거는 그대로 작동) ----------------------
revoke execute on function
  public.block_banned(), public.handle_new_user(), public.lobby_chat_check(),
  public.posts_fill(), public.posts_spam_check(), public.profiles_nick_check(),
  public.practice_pace(), public.oc_practice_pace(), public.tg_practice_pace()
  from public, anon, authenticated;

-- 4) valid_post_images: search_path 고정 ---------------------------------------
alter function public.valid_post_images(text[]) set search_path = '';

-- 5) 확인: 남은 권한이 없어야 함 --------------------------------------------------
do $$
declare n int;
begin
  select count(*) into n from pg_class c cross join (values ('anon'), ('authenticated')) r(ro)
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v','m','p')
     and (has_table_privilege(r.ro, c.oid, 'TRUNCATE') or has_table_privilege(r.ro, c.oid, 'TRIGGER')
          or has_table_privilege(r.ro, c.oid, 'MAINTAIN'));
  if n <> 0 then raise exception '권한이 남음(%), 취소', n; end if;
  select count(*) into n from pg_proc p cross join (values ('anon'), ('authenticated')) r(ro)
   where p.pronamespace = 'public'::regnamespace and p.prorettype = 'trigger'::regtype
     and has_function_privilege(r.ro, p.oid, 'EXECUTE');
  if n <> 0 then raise exception '트리거 함수 실행 권한이 남음(%), 취소', n; end if;
end $$;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 되돌리기(필요할 때만, 한 번에 실행)
--   begin;
--   grant truncate, references, trigger, maintain on
--     public.reports, public.results, public.profiles, public.admins, public.posts, public.post_list, public.votes,
--     public.news_votes, public.news_vote_counts, public.oc_results, public.oc_reports, public.tg_results
--     to anon, authenticated;
--   grant references, trigger, maintain on public.attendance to anon, authenticated;
--   alter default privileges for role postgres in schema public grant truncate, references, trigger, maintain on tables to anon, authenticated;
--   grant execute on function public.block_banned(), public.handle_new_user(), public.lobby_chat_check(),
--     public.posts_fill(), public.posts_spam_check(), public.profiles_nick_check(),
--     public.practice_pace(), public.oc_practice_pace(), public.tg_practice_pace() to public;
--   alter function public.valid_post_images(text[]) reset search_path;
--   commit;
-- 확인: Supabase 보안 점검(advisors)에서 function_search_path_mutable 0건, 트리거 함수 9개가 rpc 목록에서 빠짐.
