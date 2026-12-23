#!/usr/bin/env python3
"""게임 라운지 PR 점검 (경고만, 합치기를 막지 않음).

쓰는 법(저장소 맨 위에서):
  python3 _ops/check.py --base origin/main          # 이 브랜치에서 바뀐 것만 점검
  python3 _ops/check.py --all                       # 저장소 전체 ?v 어긋남 목록(주간 점검용)

GitHub Actions 에서는 경고를 PR 화면의 노란 표시(::warning)로, 요약을 작업 요약으로 남긴다.
무엇을 보는지는 _ops/README.md 에 있다. 늘 0 으로 끝난다(경고만).
"""
import argparse, json, os, re, subprocess, sys, posixpath, base64

PV3 = "pv3-f50e67874c58"
TEXT_EXT = (".html", ".js", ".css", ".json", ".md", ".sql", ".txt", ".yml", ".yaml", ".py", ".sh")
GH = os.environ.get("GITHUB_ACTIONS") == "true"

out = []          # (level, file, line, msg)
summary = []      # 요약 줄


def say(level, msg, file=None, line=None):
    out.append((level, file, line, msg))


def git(*a, check=True):
    r = subprocess.run(["git", "-c", "core.quotePath=false", *a], capture_output=True)
    if check and r.returncode != 0:
        raise RuntimeError(r.stderr.decode("utf-8", "replace"))
    return r.stdout


def show(ref, path):
    r = subprocess.run(["git", "show", f"{ref}:{path}"], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def read(path):
    try:
        with open(path, "rb") as f:
            return f.read()
    except OSError:
        return None


def txt(b):
    return b.decode("utf-8", "replace") if b is not None else ""


def side(path):
    if path.startswith(PV3 + "/"):
        return "pv3"
    if path.startswith("pv-"):
        return "pvb"
    return "root"


def twin(path):
    """루트 ↔ 미리보기(pv3) 짝 경로."""
    if path.startswith(PV3 + "/"):
        return path[len(PV3) + 1:]
    if side(path) == "root":
        return PV3 + "/" + path
    return None


VREF = re.compile(r'''["'(]([^"'()\s]*?([\w.-]+\.(?:js|css|json)))\?v=([\w.:-]+)''')


def refs(text):
    """파일 안의 '경로?v=값' 목록: (원래 경로, 파일 이름, 값)."""
    return [(m.group(1), m.group(2), m.group(3)) for m in VREF.finditer(text)]


def resolve(from_file, rel):
    if rel.startswith(("http:", "https:", "//")):
        return None
    if rel.startswith("/"):
        return rel.lstrip("/")
    return posixpath.normpath(posixpath.join(posixpath.dirname(from_file), rel))


# ── 1. 충돌 표시 ─────────────────────────────────────────────────────────────
def chk_conflict(path, text):
    for i, l in enumerate(text.splitlines(), 1):
        if l.startswith("<<<<<<< ") or l.startswith(">>>>>>> ") or l == "<<<<<<<" or l == ">>>>>>>":
            say("warning", "합치기 충돌 표시가 남아 있어요", path, i)
            return


# ── 2. 공개 저장소에 올리면 안 되는 것 ─────────────────────────────────────────
MAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
MAIL_OK = ("noreply@anthropic.com", "noreply@github.com", "example.com", "users.noreply.github.com")
PRIV_IP = re.compile(r"\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b")
JWT = re.compile(r"eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}")
SECRET = re.compile(r"sb_secret_[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY")


def chk_public(path, added_lines):
    low = path.lower()
    if low.endswith((".bak", ".env", ".pem", ".key", ".pyc")) or "/.env" in low or low.endswith("~"):
        say("warning", "공개 저장소에 올리면 안 되는 종류의 파일이에요(.bak·.env·키·.pyc)", path)
    for i, l in added_lines:
        for m in MAIL.finditer(l):
            if not any(ok in m.group(0) for ok in MAIL_OK):
                say("warning", f"메일 주소가 들어 있어요({m.group(0).split('@')[0][:2]}…@…). 공개 저장소라 빼야 해요", path, i)
                break
        if PRIV_IP.search(l):
            say("warning", "내부 주소(IP)가 들어 있어요", path, i)
        if SECRET.search(l):
            say("warning", "비밀 키처럼 보이는 값이 들어 있어요", path, i)
        for m in JWT.finditer(l):
            try:
                p = m.group(1)
                body = json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)))
                if body.get("role") == "service_role":
                    say("warning", "service_role 키예요. 절대 공개하면 안 돼요", path, i)
            except Exception:
                pass


# ── 3. 바뀐 파일의 ?v ─────────────────────────────────────────────────────────
ALIAS = {"news.json": "news.js"}   # news.json 은 news.js 의 ?v 로 받음


def chk_versions(base, changed, all_text_files):
    assets = [p for p in changed if p.endswith((".js", ".css", ".json")) and not p.startswith(("_", ".")) and read(p) is not None]
    if not assets:
        return
    # 누가 무엇을 부르는지(지금 판)
    callers = {}
    for f in all_text_files:
        if not f.endswith((".html", ".js")):
            continue
        t = txt(read(f))
        if "?v=" not in t:
            continue
        for rel, name, v in refs(t):
            tgt = resolve(f, rel)
            if tgt is None:
                continue
            if "/" not in rel and f.endswith(".js"):
                # gpu.js 끝 로더처럼 경로를 이어 붙이는 js: 같은 폴더로 봄
                tgt = posixpath.join(posixpath.dirname(f), name)
            callers.setdefault(tgt, []).append((f, v))
    for a in assets:
        if show(base, a) == read(a):
            continue
        tgt = a
        name = posixpath.basename(a)
        if name in ALIAS:
            tgt = posixpath.join(posixpath.dirname(a), ALIAS[name])
        cs = callers.get(tgt, [])
        if not cs:
            continue
        stale = []
        for f, v in cs:
            old = txt(show(base, f))
            oldv = {ov for rel, n, ov in refs(old) if resolve(f, rel) == tgt or (("/" not in rel) and posixpath.join(posixpath.dirname(f), n) == tgt)}
            if v in oldv:
                stale.append((f, v))
        if stale:
            ex = ", ".join(f"{f}(?v={v})" for f, v in stale[:4]) + (f" 외 {len(stale)-4}곳" if len(stale) > 4 else "")
            say("warning", f"{a} 가 바뀌었는데 부르는 곳의 ?v 가 그대로예요: {ex}. ?v 를 올려야 새 파일을 받아요", a)


def version_drift():
    """같은 공용 파일을 페이지마다 다른 ?v 로 부르는 곳(저장소 전체)."""
    files = [f for f in git("ls-files").decode().splitlines() if f.endswith(".html")]
    d = {}
    for f in files:
        t = txt(read(f))
        for rel, name, v in refs(t):
            tgt = resolve(f, rel)
            if tgt and "/g3kit/" in "/" + tgt:
                d.setdefault(tgt, {}).setdefault(v, []).append(f)
    rows = []
    for tgt, vs in sorted(d.items()):
        if len(vs) > 1:
            main_v = max(vs, key=lambda k: len(vs[k]))
            odd = sum(len(x) for k, x in vs.items() if k != main_v)
            rows.append((tgt, main_v, len(vs[main_v]), odd, {k: x for k, x in vs.items() if k != main_v}))
    return rows


# ── 4. 루트·미리보기 짝 ──────────────────────────────────────────────────────
def chk_twins(base, changed):
    for p in changed:
        if not p.startswith(("g3kit/", PV3 + "/g3kit/")):
            continue
        t = twin(p)
        if t is None or t in changed:
            continue
        b_me, b_tw = show(base, p), show(base, t)
        if b_me is not None and b_me == b_tw and read(p) != read(t):
            which = "미리보기(pv3)" if side(p) == "pv3" else "정식판(루트)"
            say("notice", f"{which} 쪽만 바뀌었어요. 원래 두 판이 같은 파일이었어요({t}). 정식 반영 때 같이 맞추세요", p)


# ── 5. 업데이트 내역(news.json) ─────────────────────────────────────────────
def news_keys():
    t = txt(read("g3kit/news.js")) + txt(read(PV3 + "/g3kit/news.js"))
    return set(re.findall(r'\["([a-z0-9]+)","', t))


def chk_news(base, changed):
    paths = ["g3kit/news.json", PV3 + "/g3kit/news.json"]
    keys = news_keys()
    tops = {}
    for p in paths:
        if p not in changed:
            continue
        try:
            arr = json.loads(txt(read(p)))
        except Exception as e:
            say("warning", f"news.json 문법 오류: {e}", p)
            continue
        last = None
        for i, e in enumerate(arr):
            if not isinstance(e, dict) or "d" not in e or "g" not in e or not e.get("items"):
                say("warning", f"{i+1}번째 줄에 d·g·items 가 다 있어야 해요", p)
                continue
            if keys and e["g"] not in keys:
                say("warning", f"{i+1}번째 줄의 게임 키 '{e['g']}' 가 news.js GAMES 에 없어요", p)
            k = (e.get("d", ""), e.get("t", "00:00"))
            if last and not e.get("old") and k > last:
                say("notice", f"{i+1}번째 줄이 위 줄보다 늦은 시각이에요(위가 최신이어야 해요)", p)
            if not e.get("old"):
                last = k
        tops[p] = json.dumps(arr[:1], ensure_ascii=False) if arr else ""
    ch = [p for p in paths if p in changed]
    if len(ch) == 1:
        other = [p for p in paths if p not in changed][0]
        say("notice", f"업데이트 내역은 {ch[0]} 만 바뀌었어요. 두 판에 같은 줄을 넣는 게 규칙이에요({other})", ch[0])


# ── 6. 새 게임 폴더 ──────────────────────────────────────────────────────────
def new_games(base, changed):
    found = set()
    for p in changed:
        m = re.match(rf"^(?:{PV3}/)?([a-z][a-z0-9]{{1,15}})/game\.js$", p)
        if m and show(base, p) is None:
            found.add((p.rsplit("/", 2)[0] if p.startswith(PV3) else "", m.group(1)))
    return found


def chk_new_game(pre, key):
    root = f"{pre}/" if pre else ""
    sidename = "미리보기" if pre else "정식판"
    kit = root + "g3kit/"
    need = [
        (kit + "acct.js", rf"\b{key}\s*:", "acct.js 표(GN·G3G 등)에 등록"),
        (kit + "how.js", rf"\b{key}\s*:\s*{{\s*title", "how.js 게임 설명서 등록"),
        (kit + "wrap.js", rf"\b{key}\s*:", "wrap.js(연말 결산) 등록"),
        (kit + "news.js", rf'\["{key}",', "news.js GAMES(업데이트 내역 탭) 등록"),
    ]
    for f, pat, what in need:
        if not re.search(pat, txt(read(f))):
            say("warning", f"새 게임 {key}({sidename}): {what}이 안 보여요", f)
    g = root + f"{key}/game.js"
    gt = txt(read(g))
    adv = [l for l in gt.splitlines() if "advertise(" in l and "function" not in l]
    if adv and not any(re.search(r'phase\s*!==?\s*"over"', l) for l in adv):
        say("warning", f"새 게임 {key}: 방 목록 알림(advertise)에 G.phase!==\"over\" 가 없어요. 끝난 방이 목록에 남아요", g)
    page = root + f"{key}/index.html"
    pt = txt(read(page))
    if pt:
        if "gpu.js" not in pt and "theme3d.js" not in pt:
            say("warning", f"새 게임 {key}: gpu.js·theme3d.js 를 안 불러서 공통 3D 테마 층이 안 붙어요", page)
        if "news.js" not in pt:
            say("notice", f"새 게임 {key}: 업데이트 내역 단추(news.js)가 페이지에 없어요", page)
        if "snd.js" not in pt:
            say("notice", f"새 게임 {key}: 음량 조절바(snd.js)가 페이지에 없어요", page)
        if "i18n.js" not in pt:
            say("warning", f"새 게임 {key}: 영어 설정(g3kit/i18n.js)을 <head> 에서 안 불러요(사용자 규칙 12-23, _handoff/i18n.md)", page)
    i18 = txt(read(kit + "i18n.js"))
    if i18 and not re.search(rf"GAMES\s*=\s*/\^\([^)]*\b{key}\b", i18):
        say("warning", f"새 게임 {key}({sidename}): i18n.js 의 GAMES 에 게임 키가 없어 영어 사전을 안 받아요", kit + "i18n.js")
    if read(kit + f"i18n/en-{key}.js") is None:
        say("warning", f"새 게임 {key}({sidename}): 영어 사전 g3kit/i18n/en-{key}.js 가 없어요", page)
    homes = [PV3 + "/home/index.html", PV3 + "/lounge/index.html"] if pre else ["index.html"]
    for h in homes:
        if f'data-live="{key}"' not in txt(read(h)):
            say("warning", f"새 게임 {key}: 첫 화면 카드(data-live=\"{key}\")가 {h} 에 없어요", h)
    src = f"assets/{key}/출처.md"
    if read(src) is None and read(root + src) is None:
        say("notice", f"새 게임 {key}: assets/{key}/출처.md(그림·소리 출처)가 없어요", page)


# ── 7. 공유 문구(meta) ───────────────────────────────────────────────────────
OGD = re.compile(r'<meta property="og:description" content="(가입 없이 링크 하나로 바로! 요트 다이스 · [^"]*)"')


def chk_meta(changed):
    ref = OGD.search(txt(read("index.html")))
    if not ref:
        return
    want = ref.group(1)
    for p in changed:
        if not p.endswith("index.html") or side(p) != "root":
            continue
        m = OGD.search(txt(read(p)))
        if m and m.group(1) != want:
            say("notice", "공유 문구(og:description)의 게임 목록이 첫 화면과 달라요", p)


# ── 8. SQL ───────────────────────────────────────────────────────────────────
def chk_sql(path, text):
    head = "\n".join(text.splitlines()[:3])
    if not head.lstrip().startswith("--") or not re.search(r"[가-힣]", head):
        say("notice", "SQL 맨 위에 한국어 설명(무엇을·순서·되돌리기)이 없어요", path)
    low = text.lower()
    if "create or replace function" in low and "md5(prosrc)" not in low:
        say("warning", "기존 함수를 고치는데 '0) 안전장치'(운영 정의 md5 대조, 다르면 전체 취소)가 없어요", path)
    for m in re.finditer(r"security\s+definer", low):
        chunk = low[m.end():m.end() + 200]
        if "search_path" not in chunk:
            line = low[:m.start()].count("\n") + 1
            say("warning", "security definer 함수에 set search_path 가 없어요", path, line)
    for i, l in enumerate(low.splitlines(), 1):
        s = l.split("--")[0]
        if re.search(r"\bgrant\b.*\bto\b.*\banon\b", s):
            say("warning", "anon(로그인 안 한 사람)에게 권한을 주고 있어요", path, i)
        if re.search(r"\b(drop|truncate)\b|\bdelete\s+from\b", s):
            say("notice", "지우는 문장이 있어요. 운영 적용은 이 PR 에서 사용자 허락을 받은 뒤에만", path, i)
            break


# ── 9. 주사위 원정대 버전 ────────────────────────────────────────────────────
def chk_raid(changed):
    if not any(p.startswith("raid/") for p in changed):
        return
    v = txt(read("raid/version.txt")).strip()
    for f in os.listdir("raid") if os.path.isdir("raid") else []:
        if f.startswith("app.") and f.endswith(".js"):
            m = re.search(r'ou="([^"]+)"', txt(read("raid/" + f)))
            if m and m.group(1) != v:
                say("warning", f"raid/version.txt({v}) 와 번들 버전({m.group(1)})이 달라요", "raid/version.txt")


def added_lines(base, path):
    d = txt(git("diff", "-U0", f"{base}...HEAD", "--", path, check=False))
    res, ln = [], 0
    for l in d.splitlines():
        m = re.match(r"^@@ -\S+ \+(\d+)", l)
        if m:
            ln = int(m.group(1))
            continue
        if l.startswith("+") and not l.startswith("+++"):
            res.append((ln, l[1:]))
            ln += 1
    return res


def emit():
    order = {"warning": 0, "notice": 1}
    out.sort(key=lambda x: (order.get(x[0], 2), x[1] or "", x[2] or 0))
    for lv, f, ln, msg in out:
        if GH:
            loc = ""
            if f:
                loc = f" file={f}" + (f",line={ln}" if ln else "")
            print(f"::{lv}{loc}::{msg}")
        else:
            print(f"[{'경고' if lv == 'warning' else '알림'}] {f or ''}{':' + str(ln) if ln else ''} {msg}")
    w = sum(1 for x in out if x[0] == "warning")
    n = sum(1 for x in out if x[0] == "notice")
    lines = ["## 게임 라운지 PR 점검 (경고만, 합치기는 막지 않음)", ""]
    lines += [f"- 경고 {w}개, 알림 {n}개"] + summary + [""]
    for lv, f, ln, msg in out:
        lines.append(f"- {'⚠️' if lv == 'warning' else 'ℹ️'} `{f or '-'}{':' + str(ln) if ln else ''}` {msg}")
    s = "\n".join(lines) + "\n"
    if GH and os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as fh:
            fh.write(s)
    if os.environ.get("CHECK_OUT"):
        with open(os.environ["CHECK_OUT"], "w", encoding="utf-8") as fh:
            fh.write(s)
    if not GH:
        print(f"\n경고 {w}개, 알림 {n}개")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="origin/main")
    ap.add_argument("--all", action="store_true", help="저장소 전체 ?v 어긋남 목록")
    a = ap.parse_args()
    if a.all:
        rows = version_drift()
        print(f"공용 파일을 페이지마다 다른 ?v 로 부르는 곳: {len(rows)}개")
        for tgt, mv, mn, odd, rest in rows:
            ex = "; ".join(f"{k}: {', '.join(v[:3])}{' …' if len(v) > 3 else ''}" for k, v in rest.items())
            print(f"- {tgt}: 대부분 ?v={mv}({mn}쪽), 다른 값 {odd}쪽 — {ex}")
        return 0
    changed = [p for p in txt(git("diff", "--name-only", "--diff-filter=ACMR", f"{a.base}...HEAD")).splitlines() if p]
    summary.append(f"- 바뀐 파일 {len(changed)}개 (기준 {a.base})")
    all_text = [f for f in git("ls-files").decode().splitlines() if f.endswith((".html", ".js"))]
    for p in changed:
        b = read(p)
        if b is None:
            continue
        if p.endswith(TEXT_EXT):
            t = txt(b)
            chk_conflict(p, t)
            chk_public(p, added_lines(a.base, p))
            if p.endswith(".sql"):
                chk_sql(p, t)
        else:
            chk_public(p, [])
    chk_versions(a.base, changed, all_text)
    chk_twins(a.base, changed)
    chk_news(a.base, changed)
    for pre, key in sorted(new_games(a.base, changed)):
        chk_new_game(pre, key)
    chk_meta(changed)
    chk_raid(changed)
    emit()
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # 점검이 고장 나도 PR 은 막지 않음
        print(f"::warning::점검 스크립트 오류(무시하고 진행): {e}" if GH else f"점검 스크립트 오류: {e}")
        sys.exit(0)
