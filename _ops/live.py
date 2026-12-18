#!/usr/bin/env python3
"""main 에 합쳐진 뒤 실사이트(magnetgit.github.io)에 바뀐 파일이 실제로 올라갔는지 확인 (경고만).

  python3 _ops/live.py --before <커밋> --after <커밋>

- 바뀐 공개 파일(밑줄·점으로 시작하는 폴더, .md 제외)을 실제 주소에서 받아 저장소 내용과 바이트로 비교한다.
- 배포(Pages)가 끝나기를 기다리며 1분마다 다시 본다(최대 --wait 분).
- 다 맞으면 알림, 끝까지 안 맞거나 못 받으면 경고. 늘 0 으로 끝난다.
"""
import argparse, os, subprocess, sys, time, urllib.request, urllib.error, urllib.parse

SITE = "https://magnetgit.github.io/"
GH = os.environ.get("GITHUB_ACTIONS") == "true"
PRI = (".html", ".js", ".css", ".json")


def git(*a):
    return subprocess.run(["git", "-c", "core.quotePath=false", *a], capture_output=True).stdout


def public(p):
    parts = p.split("/")
    if any(x.startswith(("_", ".")) for x in parts):
        return False
    if p.endswith(".md") or parts[0] in ("README.md", "CLAUDE.md"):
        return False
    return True


def fetch(path, ck):
    url = SITE + urllib.parse.quote(path) + f"?ck={ck}"
    req = urllib.request.Request(url, headers={"User-Agent": "lounge-live-check", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, None
    except Exception:
        return 0, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--before", required=True)
    ap.add_argument("--after", default="HEAD")
    ap.add_argument("--wait", type=int, default=20)
    ap.add_argument("--max", type=int, default=60)
    a = ap.parse_args()
    if set(a.before) == {"0"}:
        a.before = a.after + "^1"
    names = [p for p in git("diff", "--name-only", "--diff-filter=ACMR", a.before, a.after).decode().splitlines() if p and public(p)]
    names.sort(key=lambda p: (not p.endswith(PRI), p))
    skipped = max(0, len(names) - a.max)
    names = names[: a.max]
    if not names:
        print("실사이트에 올라가는 파일이 바뀌지 않았어요.")
        return 0
    want = {p: git("show", f"{a.after}:{p}") for p in names}
    pending, status = set(names), {}
    t0 = time.time()
    time.sleep(60)
    first = True
    while pending and (first or time.time() - t0 < a.wait * 60):
        first = False
        for p in sorted(pending):
            st, body = fetch(p, a.after[:10] + str(int(time.time())))
            status[p] = st
            if st == 200 and body == want[p]:
                pending.discard(p)
        if pending:
            time.sleep(60)
    mins = (time.time() - t0) / 60
    lines = ["## 실사이트 반영 확인 (경고만)", "", f"- 바뀐 공개 파일 {len(names)}개 확인{f', {skipped}개는 건너뜀' if skipped else ''}, {mins:.0f}분 걸림"]
    if pending:
        for p in sorted(pending):
            why = "아직 옛 내용" if status.get(p) == 200 else f"받기 실패(HTTP {status.get(p)})"
            msg = f"실사이트에서 {p} 가 저장소와 달라요: {why}. Pages 배포가 실패했는지, 캐시가 남았는지 확인하세요"
            print(f"::warning file={p}::{msg}" if GH else f"[경고] {msg}")
            lines.append(f"- ⚠️ `{p}` {why}")
    else:
        msg = f"바뀐 파일 {len(names)}개가 모두 실사이트에 올라갔어요({mins:.0f}분)"
        print(f"::notice::{msg}" if GH else msg)
        lines.append(f"- ✅ {msg}")
    if GH and os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as fh:
            fh.write("\n".join(lines) + "\n")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:
        print(f"::warning::실사이트 확인 스크립트 오류(무시): {e}" if GH else f"오류: {e}")
        sys.exit(0)
