# 에버홀트 (forgeroad-web) — 작업 안내

Phaser 3.80 · Vite 5 · 순수 JS(ES 모듈). 화면 640×360 도트. 게임 이름은 에버홀트지만 저장 키·URL·폴더는 옛 이름 forgeroad 그대로.
배포: `git push origin HEAD:main` → Vercel (로컬 가지 이름은 blue-remake). 배포 상태: `gh api repos/{owner}/{repo}/commits/<sha>/status`

## 먼저 볼 것
- `docs/CODEMAP.md` — 모든 모듈의 줄 수 + 하는 일 한 줄. 파일을 찾을 때 grep보다 먼저 본다
- `tools/README.md` — 헤드리스 크롬(9333) 사용법 · 시험 도구 · 안전망
- 설계 의도 `docs/intent/` · 계획·기록 `docs/plan/` · 지도·배경 그림 기준 `docs/reference/maps/README.md` · 몬스터 만들기 `docs/FOES_GUIDE.md` · 이력 `PROGRESS.md`

## 실행 · 검사
- `npm run dev` → http://localhost:5173 · 디버그 손잡이: `window.__game` `__run`(탐험 장면) `__hub` `__save` `__FG`(glue) `__audio` `__computeStats` `__perks` `__econ`
- `npm run lint` — 정의 안 된 이름 · 중복 키 등. 오류 0개가 기준 (늘면 guard가 실패)
- `npm run guard` — 기준과 비교: 검사기 · 빌드 · 모듈 데이터 export 2,400여 개 · 지형 9곳 · 실게임 한 바퀴(타이틀 → 거점 시설 9곳 → 탐험 → 싸움 → 쓰러짐 → 결과). dev 서버(5173)와 디버깅 크롬(9333)이 켜져 있어야 함. 3~4분
  - 동작이 바뀌면 안 되는 작업(정리 · 이름 바꾸기 · 나누기) 뒤에 돌린다
  - 일부러 바꾼 뒤에는 `npm run guard:save` (부분만: `node --import ./tools/json-hook.mjs tools/guard/guard.mjs save data`)
  - 코드를 안 바꿨는데 다르다고 나오면(무작위 값): `npm run guard:learn`
- 배포 뒤 확인: `node tools/guard/live.mjs` — 라이브 사이트에서 새 저장 → 타이틀 → 거점 → 탐험, 오류 0인지
- `npm run fonts` — 화면 글자를 새로 넣었는데 guard가 "글꼴에 없는 글자"라고 하면 글꼴 다시 자르기 (python + fonttools · brotli)
- `node tools/guard/memwalk.mjs` — 구역을 오가며 메모리 재기
- `npm run bake` — 몬스터 시트 · 배경 · 덮개 · 세계 지도 그림이나 지형 설계(natgen · zones와 딸린 파일)를 고친 뒤 **커밋 전에 꼭**: 바뀐 묶음만 다시 구워 `public/baked`와 `src/forge/baked.json`에 넣는다 (같이 커밋). 몬스터 일부만: `npm run bake -- foe gm_goblin`. 안 돌리면 빌드가 `[baked]` 경고를 내고 그 묶음은 폰이 직접 구워 초반에 심하게 끊긴다
- `node tools/fxbake.mjs [묶음…]` — 이펙트 그림(`tools/fxart` · `tools/fxlist.mjs` · `tools/pixelfx`)을 고친 뒤 **커밋 전에 꼭**: `public/baked/fx`와 `src/forge/fxsheets.json`을 같이 커밋. 파일 이름이 바뀌므로 개발 서버는 껐다 켠다. 게임에서는 `forge/fxp.js`가 튼다 (못 받으면 예전 그림)
- 선 · 띠 이펙트는 `sc.add.graphics()` 대신 `forge/fxline.js`의 `g(sc)`로 만든다 (그은 획이 구운 띠 그림으로 나온다)
- 티어가 오를수록 실제로 세지는 것(사거리 · 범위 · 투사체 속도 · 관통 · 돌진 거리 · 도약 높이 · 넉백 · 색 · 바람 꼬리 · 공기 고리)은 `forge/tierpow.js` (한 티어마다 같은 비율), 숫자는 balance.js `TIER_POW`. 캐릭터에 붙는 티어 효과는 넣지 않는다
- 티어마다 모양이 다른 pixelFX 그림: 근접 칼빛 `tierfx.swing` (무기 종류마다 cut · stab · blunt · quick, fxlist.mjs CUT · STAB · BLUNT · QUICK — 크기는 구울 때 줄임으로, 늘려 키우면 도트가 뭉개진다) · 맞힘 `fxp.tierHit` · 투사체 `fxp.tierShot` (묶음 `t2~9_속성`의 hit · pj, tools/fxlist.mjs HIT · PJ) · 주인공 화살 몸통 `forge/tierarrow.js` · 4티어부터 터짐 그림 한 단계 위 모양(fxp.play)
- 티어별 이펙트(T1~T9 크기 · 덧붙는 빛)는 `forge/fxtier.js` 한 곳. 이펙트를 내는 새 자리는 `FXT.run(티어, f)` 안에서 부르고, 나중에 터지는 것은 `FXT.cap(f)`. 속성 · 단계 묶음 `t1~4_속성`은 낀 장비 것만 받는다(`glue/fields.js` gearArt)
- `node tools/fxall.mjs <폴더> "W01@1,W01@9,M01+M02@5,F-LG-01"` — 아이템 이펙트를 실제 게임에서 찍어 한 장으로 (`@` 뒤 = 티어, `ww` · `lg` = 전체)
- `npm run codemap` — 파일을 만들거나 나눈 뒤 코드 지도 다시 만들기
- `npm run build`

## 구조
```
src/main.js          입구(72줄): 장면 등록 · FG.bind(엔진 참조 넘기기) · 게임 시작 · 나갈 때 저장
src/engine/          옛 엔진(압축을 풀고 이름 붙임): scenes/(boot·title·hub·run·hud·result) · player · enemy · boss · world
                     levelgen · save · ui(mkText·mkPanel·mkButton) · data/(무기·방어구·스킬·몬스터·특성·진행 표) · art/
src/forge/           게임 본체: 구역 · 지형 생성 · 배경 · 몬스터 · 아이템 · 길드 · 소리 · 창(UI)
src/forge/glue.js    엔진↔forge 입구: bind + glue/의 함수를 모두 다시 내보냄
src/forge/glue/      연결 본체 26개 (cast · hits · loot · inventory · shops · zonesys …)
src/forge/foes/      몬스터: core.js(시스템) · r*.js(지역별) · boss*.js
```
- 엔진 장면 코드는 게임 내용을 `FG.xxx(...)`로 부른다. 장면 안 `FG.` 자리가 연결 지점
- 엔진 참조: main.js `FG.bind({ mkText, save, sound, GAME_W, Phaser, WEAPONS, … })` → `glue/base.js`의 `R`(setR · HERO_R) → 모듈마다 `bindX(R)`나 함수 인자로 받아 `R.mkText(...)`처럼 쓴다. 키 이름 = 엔진 이름. forge에서 엔진 값을 새로 쓰려면 bind 목록에 넣는다
- 예외: finephys.js는 옛 짧은 키(gt · vt · Oe · fe · ze · Ft)로 받는다(world.js의 installFinePhysics). natgen 옵션의 `Ft` = 월드 줄 수

## 무엇을 고치려면
| 할 일 | 파일 |
|---|---|
| 난이도 · 보상 숫자 | forge/balance.js (다른 파일은 읽기만) |
| 구역 격자 · 이름 | forge/zones.js |
| 지형 생성 | forge/natgen.js + archi*.js(지역별 설계) · skyisles.js · cavefield.js · angular.js |
| 지형 그림 · 충돌 | forge/terrain.js · finephys.js |
| 배경 | forge/bg*.js (bgworker.js = 별도 스레드) |
| 소품 · 잔디테일 | forge/propkits.js · detailkits.js |
| 몬스터 명단 · 행동 | forge/bestiary.js · foes/ |
| 아이템 · 융합 규칙 · 전리품 | forge/items.js · loot.js |
| 주인공 · 무기 그림 | forge/hero.js · weaponart.js · weapongrid.js |
| 거점 · 시설 창 | forge/hub4.js · screens.js · glue/shops.js · sell.js · stash.js |
| 강화 · 각인 | glue/enhance.js + anvilroom.js (대장간 「강화」 탭) · glue/engrave.js + engraveroom.js (석공장 「각인」 탭) · 숫자 balance.js ENH_* · ENGR_* |
| 길드 | forge/guild*.js · glue/guild.js |
| 소리 | forge/aud*.js (출처 표 docs/audio-credits.md) |
| 타이틀 · UI 부품 | forge/title2.js · albkit.js |
| 달밤 색 · 분위기 | forge/moon.js · atmo.js |

## 규칙
- 게임 글자와 답변은 한국어. 화면에 조작 안내 글(ESC/↑↓/Enter 꼬리말, 부제, 우클릭 안내)을 넣지 않는다
- 새 파일은 첫 줄에 `// 하는 일 한 줄` (코드 지도가 이 줄을 읽는다)
- 큰 파일 나누기 · 이름 바꾸기는 `tools/refactor/` 도구(범위 분석)로 → `npm run lint` → `npm run guard`
- 다른 모듈의 `let` 값에 직접 쓰지 말고 setter로 넣는다 (ESM import는 읽기 전용)

## 함정
- 이 환경의 Bash 도구는 heredoc · 인라인 코드 안 백슬래시를 망가뜨린다 → 백슬래시가 든 스크립트는 Write 도구로 파일을 만들어 실행
- 경로에 한글(바탕 화면)이 있다 → Node에서 `new URL(...).pathname` 대신 `fileURLToPath`
- phaser를 불러오는 모듈은 Node에서 못 연다. forge 모듈 대부분과 engine/data는 열린다 (`node --import ./tools/json-hook.mjs …`)
- 97개 구역 지형을 전부 만들면 4~5분. 실게임 검사와 무거운 계산을 같이 돌리면 로딩 시간 초과가 난다
- guard · 긴 측정을 dev 서버(5173)에서 돌리는 동안 src를 고치면 페이지가 다시 불러와져 중간에 끊긴다 → 그동안 고치지 않거나, `npx vite build` 뒤 `npx vite preview --port 4173`에서 잰다
- 로컬 빌드는 작업 폴더 드라이브 글자가 소문자(`c:\`)면 같은 모듈이 두 벌 묶여 거점에서 멈춘다(`Cannot set properties of undefined`) → 대문자 `C:\` 경로에서 빌드한다. Vercel 빌드는 상관없다
- 앱(PWA): `public/manifest.webmanifest` · 아이콘 `node tools/appicon.mjs` · 새 배포 알아채기 `forge/appupdate.js`(빌드마다 바뀌는 version.json과 비교)
- 저장 열쇠: 기본 장비는 글자 열쇠(`W02@3+5~G05.4` = 티어 3 · 강화 +5 · 각인 G05 티어 4), 융합템은 `fr.items[열쇠]`에 통째로. 열쇠 꼬리를 늘리면 shops.js `itemKey` · `mkItem`을 같이 고친다
- 라이브 주소는 https://everholt.vercel.app/ (옛 forgeroad-expedition.vercel.app은 넘겨줌)
- guard의 힙(MB)은 같은 코드에서도 400~630 사이로 흔들린다. 비교 신호가 아니다
- 결함 목록: docs/plan/audit-2026-12-09.md
