# 공용 소리(g3kit/snd.js)·볼링 핀 소리(bowling/pinsnd.js)

## 지금 상태 (2026-12-19)
- 버그: 라운지 → 볼링 → "← 게임 라운지"로 나간 뒤에도 볼링 배경음이 계속 남. 그 상태로 볼링에 다시 들어가면 곡이 두 개 겹치고, 조절바는 새 페이지 것만 움직임.
- 원인: 브라우저가 나간 페이지를 뒤로 가기용으로 얼려 둘 때(bfcache), 되풀이 중인 배경음(AudioBufferSource loop)은 소리 스레드에서 계속 남.
- 고침: `pagehide` 때 배경음을 멈추고 소리 장치(AudioContext)를 닫음. 뒤로 가기로 되살아나면(`pageshow` persisted) 새 장치로 같은 곡을 다시 틂. pinsnd.js 도 `pagehide` 때 닫음.
- 미리보기(pv3) 반영: `pv3-f50e67874c58/g3kit/snd.js`, `pv3-f50e67874c58/bowling/pinsnd.js`, pv3 페이지 ?v=1219-bfc.
- 정식(루트) 반영은 사용자 확인 뒤: 같은 두 줄을 루트 `g3kit/snd.js`·`bowling/pinsnd.js` 에 넣고 루트 모든 게임 페이지 `snd.js?v` 와 볼링 `pinsnd.js?v` 를 `MMDD-bfc-live` 로, news.json 두 판에 한 줄.

## 확인한 것 / 확인 못 한 것
- 헤드리스 Chromium 은 bfcache 가 꺼져 있어 실제 "얼린 페이지"는 재현 못 함. pagehide/pageshow(persisted) 이벤트를 직접 보내서 멈춤·다시 재생·음량 조절 정상(PC 1280, 휴대폰 390)을 확인.
- 실제 브라우저(사용자 PC·휴대폰)에서 라운지↔볼링 왕복 후 소리가 하나만 나는지는 사용자 확인 필요.

## 맡은 대화
- "Fix bowling BGM after leaving lobby" 스레드.
