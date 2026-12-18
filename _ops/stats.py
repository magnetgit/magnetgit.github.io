#!/usr/bin/env python3
"""작업 방식 기록용 숫자 뽑기 (git 기록만 씀, 서버·개인 정보 안 봄).

  python3 _ops/stats.py                 # 주(월~일, 한국 시각)마다
  python3 _ops/stats.py --since 2026-12-14 --until 2026-12-17

뽑는 숫자(모두 git 기록에서 센 '추정'이다):
  - 합친 PR 수
  - 뒤따른 고침 PR 수: 제목에 고침·복구·되살림·빠진·안 보이던·맞춤 이 든 PR
  - 충돌 정리 커밋 수: 메시지에 충돌·main 합치기·main 병합 이 든 커밋(합치기 버튼 커밋 제외)
  - PR 첫 커밋 → 합친 시각(중간값·가장 긴 것): 작업 시간이 아니라 '올린 뒤 기다린 시간'에 가깝다
  - 공용 파일 ?v 를 안 올린 PR 수: _ops/check.py 로 다시 돌려 '?v 가 그대로' 경고가 난 PR
"""
import argparse, datetime as dt, re, subprocess, statistics, os, sys

KST = dt.timezone(dt.timedelta(hours=9))
FIX = re.compile(r"고침|고쳤|복구|되살림|빠진|빠뜨|안 보이던|맞춤|다시 넣")
CONF = re.compile(r"충돌|main.{0,20}합치기|합치기.{0,20}main|main 병합")


def git(*a):
    return subprocess.run(["git", "-c", "core.quotePath=false", *a], capture_output=True, text=True).stdout


def merges():
    rows = []
    for l in git("log", "--first-parent", "--merges", "--pretty=%H\t%ct\t%s\t%b").splitlines():
        p = l.split("\t")
        if len(p) < 3:
            continue
        m = re.match(r"Merge pull request #(\d+)", p[2])
        if not m:
            continue
        h, t = p[0], int(p[1])
        title = git("log", "-1", "--pretty=%b", h).strip().splitlines()
        title = title[0] if title else ""
        firsts = git("log", "--pretty=%at", f"{h}^1..{h}^2").split()
        start = min(int(x) for x in firsts) if firsts else t
        rows.append(dict(n=int(m.group(1)), h=h, t=t, title=title, hours=(t - start) / 3600))
    return rows


def conflicts():
    out = []
    for l in git("log", "--no-merges", "--pretty=%ct\t%s").splitlines() + git("log", "--merges", "--pretty=%ct\t%s").splitlines():
        t, s = l.split("\t", 1)
        if s.startswith("Merge pull request"):
            continue
        if CONF.search(s):
            out.append(int(t))
    return out


def stale_v(h):
    """그 PR 을 _ops/check.py 로 다시 돌려 ?v 경고가 났는지."""
    here = os.path.dirname(os.path.abspath(__file__))
    wt = f"/tmp/_lounge_wt_{h[:8]}"
    subprocess.run(["git", "worktree", "add", "-q", "--detach", wt, h], capture_output=True)
    try:
        r = subprocess.run([sys.executable, os.path.join(here, "check.py"), "--base", f"{h}^1"], cwd=wt,
                           capture_output=True, text=True, env={**os.environ, "GITHUB_ACTIONS": ""})
        return "?v 가 그대로" in r.stdout
    finally:
        subprocess.run(["git", "worktree", "remove", "--force", wt], capture_output=True)


def day(t):
    return dt.datetime.fromtimestamp(t, KST).date()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--since")
    ap.add_argument("--until")
    ap.add_argument("--no-v", action="store_true", help="?v 다시 점검 생략(빠름)")
    a = ap.parse_args()
    ms, cs = merges(), conflicts()
    if a.since or a.until:
        s = dt.date.fromisoformat(a.since) if a.since else dt.date(2000, 1, 1)
        u = dt.date.fromisoformat(a.until) if a.until else dt.date(2100, 1, 1)
        buckets = [(f"{s}~{u}", s, u)]
    else:
        ds = sorted({day(m["t"]) for m in ms})
        if not ds:
            return
        w = ds[0] - dt.timedelta(days=ds[0].weekday())
        buckets = []
        while w <= ds[-1]:
            buckets.append((f"{w}~{w + dt.timedelta(days=6)}", w, w + dt.timedelta(days=6)))
            w += dt.timedelta(days=7)
    print("| 기간 | 합친 PR | 뒤따른 고침 PR | 충돌 정리 커밋 | PR 첫 커밋→합치기 (중간값·가장 긴 것) | ?v 안 올린 PR |")
    print("|---|---|---|---|---|---|")
    for name, s, u in buckets:
        mm = [m for m in ms if s <= day(m["t"]) <= u]
        if not mm:
            continue
        fx = sum(1 for m in mm if FIX.search(m["title"]))
        cc = sum(1 for t in cs if s <= day(t) <= u)
        hs = [m["hours"] for m in mm]
        hr = f"{statistics.median(hs) * 60:.0f}분 · {max(hs):.1f}시간"
        sv = "-" if a.no_v else str(sum(1 for m in mm if stale_v(m["h"])))
        print(f"| {name} | {len(mm)} | {fx} | {cc} | {hr} | {sv} |")


if __name__ == "__main__":
    main()
