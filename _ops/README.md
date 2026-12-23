# _ops: 작업 방식 도구 (밑줄 폴더라 공개 사이트에는 안 보임)

| 파일 | 하는 일 |
|---|---|
| `check.py` | PR 점검. 경고만 띄우고 합치기는 막지 않는다. `.github/workflows/pr-check.yml` 이 PR 마다 돌린다 |
| `live.py` | main 에 합쳐진 뒤 바뀐 파일이 실사이트에 실제로 올라갔는지 1분마다 확인(최대 20분). `.github/workflows/live-check.yml` |
| `stats.py` | git 기록으로 주마다 합친 PR·뒤따른 고침·충돌 정리·걸린 시간·?v 안 올린 PR 을 센다 |
| `기록.md` | 자동화 전후 숫자 기록(과거 값은 추정) |
| `새게임-체크리스트.md` | 새 게임 공개 전 목록(반복 지시 모음) |

## check.py 가 보는 것
| 종류 | 무엇 | 단계 |
|---|---|---|
| 충돌 | `<<<<<<<`·`>>>>>>>` 가 남은 파일 | 경고 |
| 공개 저장소 | `.bak`·`.env`·키 파일, 메일 주소, 내부 IP, 비밀 키·service_role 키(더해진 줄만) | 경고 |
| ?v | 바뀐 js·css·json 을 부르는 페이지의 `?v=` 가 그대로(news.json 은 news.js 의 ?v, gpu.js 끝 로더 포함) | 경고 |
| 두 판 | 원래 루트·pv3 가 같던 `g3kit` 파일이 한쪽만 바뀜 | 알림(미리보기 먼저는 정상) |
| 업데이트 내역 | news.json 문법, d·g·items, 게임 키가 GAMES 에 있는지, 위가 최신인지, 두 판 중 한쪽만 바뀜 | 경고/알림 |
| 새 게임 | acct·how·wrap·news 등록, advertise 의 `phase!=="over"`, gpu.js(테마 층)·news.js·snd.js, 영어 설정(i18n.js·GAMES·en-<게임>.js), 첫 화면 카드, 출처.md | 경고/알림 |
| 공유 문구 | 바뀐 루트 페이지의 og:description 이 첫 화면과 다름 | 알림 |
| SQL | 맨 위 한국어 설명, 기존 함수 고칠 때 md5 안전장치, security definer 의 search_path, anon 권한, drop·delete | 경고/알림 |
| 원정대 | `raid/version.txt` 와 번들 버전 | 경고 |

내 컴퓨터에서: `python3 _ops/check.py --base origin/main`, 저장소 전체 ?v 어긋남은 `python3 _ops/check.py --all`.

경고가 맞지 않으면(일부러 그런 것) 고치지 말고 PR 설명에 한 줄 이유를 적는다. 점검이 자주 틀리면 check.py 를 고친다.
처음 몇 주는 경고만 둔다. 경고가 믿을 만해지면 사용자에게 묻고 일부를 "합치기 막기"로 올릴 수 있다.
