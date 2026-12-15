# 테스트 도구 (헤드리스 크롬 원격 제어)

## 안전망 (동작이 바뀌면 안 되는 정리 작업 전후 비교) — `tools/guard/`
- 기준 저장: `npm run guard:save` (검사기 · 빌드 · 모듈 데이터 export 2천여 개 · 지형 9곳 · 실게임 한 바퀴×2). 기준은 `tools/guard/base/*.json`(커밋됨)
- 비교: `npm run guard` → 다르면 종료 코드 1. 부분만: `node --import ./tools/json-hook.mjs tools/guard/guard.mjs check lint,build,data`
- 실게임 한 바퀴 = 새 저장 → 타이틀 → 거점 시설 창 9개 → 탐험(가방·지도·운명·일시정지·걷기·싸움) → 쓰러짐 → 결과 → 거점. 화면 글자 · 저장 · 주인공 값 · 텍스처 픽셀 해시를 비교하고 스크린샷은 `shots/guard/now/`
- 같은 코드인데 다르다고 나오면(무작위 값): 코드를 안 바꾼 상태에서 `npm run guard:learn` → 다른 값을 기준에서 뺀다
- game은 Vite(5173)와 디버깅 크롬(9333)이 켜져 있어야 한다. 다른 무거운 일과 같이 돌리면 로딩 시간 초과가 날 수 있다
- 데이터 검사는 phaser를 (간접으로라도) 불러오는 모듈은 건너뛴다(Node에서 못 엶 — 실게임 검사가 맡음). 엔진 모듈은 맨 끝에 불러온다(불러올 때 forge 표를 채움)
- 배포본 점검: `node tools/guard/live.mjs [주소]` — 배포된 빌드에서 새 저장 → 타이틀 → 거점 → 탐험, 오류·네트워크 실패 0인지 (기본 주소 = 라이브 사이트 everholt.vercel.app)
- 힙(MB) 숫자는 같은 코드에서도 400~630 사이로 흔들린다 — 비교 신호 아님
- 지형 기준을 다른 커밋 기준으로 다시 만들기: `node tools/guard/mapsbase.mjs <커밋> all` (97곳 약 4~5분)
- 코드 지도: `npm run codemap` → `docs/CODEMAP.md` (파일마다 첫 주석 줄). 파일을 새로 만들거나 나눈 뒤 다시 돌린다
- 정리 도구 `tools/refactor/`: `shake.mjs`(안 쓰는 코드 찾기) · `remove.mjs`(지우기) · `rename.mjs`(이름 바꾸기, 범위 분석) · `split.mjs`(파일 나누기, import/export 자동 · 계획 json의 start=이름 / startText=문장 첫머리) · `methods.mjs`(안 불리는 메서드) · `sections.mjs` · `toplevel.mjs`(나누기 전 최상위 실행문 보기) · `refkeys.mjs`(엔진 참조 R 키 이름 바꾸기, 구조 분해 포함) · `refleak.mjs`/`refwho.mjs`(R이 다른 모양으로 쓰이는 곳 · 엔진 참조가 아닌 R 가려내기)

1. `npx vite build` → `npx vite preview --port 4173`
2. 크롬을 원격 디버깅으로 켠다 (PowerShell):
   `chrome.exe --headless=new --mute-audio --remote-debugging-port=9333 --user-data-dir=<임시폴더> --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1280,720 http://localhost:4173/`
3. `node tools/cdp.mjs <스크립트.js> [스크린샷.png]` — 스크립트는 async 함수 몸통. `LOG=1` 이면 콘솔 출력도 보인다.

- `foetest/gallery.js`: 몬스터 시트를 크게 늘어놓아 그림 확인. 앞에 `window.__LIST=[["fr0_0",[["idle"],["wind",3]],3]];` 를 붙여 실행.
- `foetest/step.js`: 몬스터마다 update를 직접 90번 돌려 오류 확인.
- `foetest/fight.js`: 탐험 장면에서 몬스터들을 소환해 0.6초마다 상태 기록.
- `foetest/teleport.js`: `window.__D=거리;` 를 붙여 지역 이동.
- 지형 회귀 검사: Vite를 `node node_modules/vite/bin/vite.js --port 5198`로 실행하고, 디버깅 포트 9333의 크롬에서 `node tools/check-terrain.mjs tools/foetest/terrain.js`를 실행한다. `TEST_URL` 환경 변수로 다른 서버 주소를 지정할 수 있다.
- 지형 검사는 별도 탭에서 맵 캐시 삭제·역순 재생성, 화면과 충돌 데이터 일치, 빈 공간 이동·벽 충돌·바닥 착지를 확인한다. 실패하면 종료 코드 1을 반환한다.
- 재진입 검사: `node tools/check-terrain.mjs tools/foetest/terrain-reentry.js`. 8회 재진입하며 이전 지형 이미지와 작업이 정리되는지, 새 맵의 실제 픽셀이 원본 지형과 같은지 확인한다. `DISABLE_WORKERS=1` 환경 변수로 작업 스레드 없이도 검사할 수 있다.
- 지하 연출 검사: `node tools/check-terrain.mjs tools/foetest/underground.js [스크린샷.png]`. 지하 5종의 입체 레이어, 비·눈 차단과 지상 복귀, 충돌 데이터 유지를 검사한다.
- 탐험 장면 시작: `window.__game.scene.start("Run")`, 장면 객체: `window.__run`, 글루: `window.__FG`.

## 자연 지형 (natgen.js · finephys.js · terrfine.js)
노드에서 바로 (JSON import를 위해 `--import ./tools/json-hook.mjs`):
- 종합 검사: `node --import ./tools/json-hook.mjs tools/natterrain-test.mjs` — 같은 시드 같은 지형, 그림 = 충돌(1px), 모든 출구 도달·갇힘 0, 길찾기 이동을 실제 충돌로 재현, 경사 분포, 지역 차이, 시간. `SEEDS=1,2,3`, `FAST=1`
- 일괄 검사·구조 그림: `SEEDS=1,2 ZONES=g1_0,gm3_0 IMG=폴더 node --import ./tools/json-hook.mjs tools/natlab.mjs` (`QUIET=1`이면 문제 있는 구역만)
- 실제 게임 그림 PNG: `node --import ./tools/json-hook.mjs tools/natpaint.mjs gm3_0 1 out.png [x y w h]`
- 길찾기 ↔ 충돌 재현: `node --import ./tools/json-hook.mjs tools/natphys.mjs`
- 실게임(헤드리스 크롬, Vite는 `localhost`로 열린다 — 127.0.0.1이 아니다): `TEST_URL=http://localhost:5198/ node tools/natcheck.mjs <스크린샷 폴더> [구역id,…]`
- 실게임 순간이동 화면: `TEST_URL=http://localhost:5198/ node tools/natview.mjs <스크린샷 폴더> g1_0 "x,y,이름;x,y,이름"` (x·y = 구역 안 px, y = 발 높이, `ZOOM=0.6`). 설계가 오래 걸리는 구역은 natcheck에 `TRAVEL_WAIT=25000`
- 설계도 구역(`src/forge/natbp.js`, 지금은 g1_0): 하늘섬·동굴 방·던전 방을 정한 대로 짓는다. 진단 (모두 `node --import ./tools/json-hook.mjs tools/<이름> g1_0`): 못 닿은 마디 무리 `natunr.mjs` · 하늘 디딤돌 뛰기 `nathops.mjs` · 상자·적·역할 수 `natloot.mjs` · 지표 높이·평평한 곳·섬 목록 `natgprof.mjs` · 하늘에서 가장 높이 닿은 곳 `natup.mjs` · 하늘 오르기 실패 이유 `natsky.mjs`
- 시드 여러 개 한 번에 (고치기 없이): `node --import ./tools/json-hook.mjs tools/natseeds.mjs g1_0 1-30` — 갇힌 곳·못 닿은 곳 무리 좌표. 원인 찾기: `natdbgs.mjs g1_0 <시드>`(설계 길·구멍 실패), `natnodes.mjs`(마디 도달), `natcolumn.mjs`(세로줄 공기 구간)
- 3D 픽셀 소품(`src/forge/natprops.js`) 모아 보기: `node tools/natprops-sheet.mjs out.png 2` · 크게 `node tools/natprops-big.mjs out.png`
- 여러 시드 비교 디버그 페이지: `npm run dev` → http://localhost:5173/terrain-lab.html?zone=gm3_0&seeds=1,2,3,4 (배포판에도 포함: …/terrain-lab.html)
- 주의: 이 노트북은 계속 100% 부하가 걸리면 몇 초 뒤 CPU가 크게 느려진다. 긴 일괄 검사의 시간 수치는 앞쪽 몇 개만 믿을 것
- 주의: 헤드리스는 느려서 게임 시간이 실제보다 천천히 간다(속도 판단 금지). 페이지 새로고침 직후 7~10초 기다릴 것(부팅 렌더링).
- 소리(음원 파일 없는 합성 엔진 `src/forge/audio.js` + `audcore/audvoice/audmusic/audsfx/audamb.js`): 들어 보기 http://localhost:5173/sound-lab.html (배포판에도 포함).
  - 크기·주파수 분포·스펙트로그램: `node tools/audiolab.mjs [music|sfx|amb|all] [초] [키 거르기]` → shots/aud_*.png
  - 계산량(오프라인 렌더 시간 ÷ 소리 길이): `node tools/audtime.mjs empty,boss_frb4,…` (`MUTE=pad+drum`으로 파트 빼고 비교, 탭 첫 측정은 예열 때문에 높게 나옴). 노드를 음마다 만들므로 거름 주파수 자동화·긴 잔향을 늘리면 금방 무거워진다
  - 게임 속 확인: `node --import ./tools/json-hook.mjs tools/audgame.mjs g1_0` (곡·환경음·땅속 울림 상태, 오류, 프레임)

## 모바일 (터치) — `tools/mobile/`
- `node tools/mobile/mtest.mjs <단계.mjs> <스크린샷 폴더> [가로x세로=844x390] [주소]` — 디버깅 크롬(9333)에 새 탭을 휴대폰 가로 화면 · 터치로 흉내 내고 실제 터치 이벤트로 단계를 돌린다
- `play.mjs` 터치 조작 검사(조이스틱 · 점프 · 공격 · 미니맵 탭 → 지도 · 두 손가락 확대 · ✕ 닫기 · 가방 · 일시정지) · `look.mjs` 타이틀/거점/탐험 둘러보기 (`ONLY=run`)
- 터치 구조: `src/forge/touch.js` — 단추는 keys.js `vPress`(행동을 바로 누름), 게임 화면 터치는 마우스로 바꿔 보냄(탭 · 끌기 · 길게=우클릭 · 두 손가락=휠). 목록 창은 `touchScroll(장면, rect, alive)`로 쓸어 넘기기 자리를 등록
