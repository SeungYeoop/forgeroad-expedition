// 무기+무기 융합 형태 (12/13): 두 무기를 녹여 아예 새 무기 한 자루로 — 그림 · 동작(타 순서) · 우클릭 특수가 모두 새것. 153쌍 전부
//   형태가 있는 쌍은 옛 "혼 무기가 마지막 타에 나타나기"(ww.js) 대신 이것을 쓴다 (defs.js · art.js · glue/items.js · hero.js · formsp.js)
//   항목: name · desc · base(엔진 원형을 빌릴 무기) · grip(1h · 2h · pole · claw · bow · staff) · hits(타 부품 id, heroatk3.js) · kind(rigid · snake · chain · shot)
//         sp(특수 갈래, formsp.js) · grid()(그림, wwparts.js) · mat(날 재질) · el(타격 빛) · head(사슬 끝 부품) · shot(쏘는 무기의 덧붙는 발사)
//   설명은 같은 표(타 부품 이름 · 특수 설명)에서 만들어 동작과 어긋나지 않는다 · 수치 balance.js ART_HIT(타 부품) · SPECIAL(특수 갈래)
//   엔진 독립 (노드에서 열린다)
import { PART as P, board, flipX, flipY, rotCW, rotCCW, recolor, snakeBlade } from "./wwparts.js";
import { row09 } from "./ww09.js";
import { row01 } from "./ww01.js";
import { row02 } from "./ww02.js";
import { row03 } from "./ww03.js";
import { row04 } from "./ww04.js";
import { row05 } from "./ww05.js";
import { row06 } from "./ww06.js";
import { row07 } from "./ww07.js";
import { row08 } from "./ww08.js";
import { row10 } from "./ww10.js";
import { row11 } from "./ww11.js";
import { row12 } from "./ww12.js";
import { row13 } from "./ww13.js";
import { row15 } from "./ww15.js";

export const ORDER = ["W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10", "W11", "W12", "W13", "W14", "W15", "W16", "B01", "B10"];

// ── 타 부품: 화면에 보이는 동작 이름 (설명에 쓴다) ──
export const PRIM = {
  "one.0": "어깨 위에서 앞 아래로 베기", "one.1": "손목을 돌려 올려 베기", "one.2": "한 발 내딛어 가로로 크게 베기",
  "quick.0": "짧게 내지르기", "quick.1": "어깨를 돌려 크게 휘두르기", "quick.2": "파고들며 올려치기",
  "two.0": "비스듬히 내려 베기", "two.1": "뒤에서 앞으로 크게 휩쓸기", "two.2": "머리 뒤까지 들어 땅을 내려찍기",
  "thrust.0": "가슴 높이로 곧게 찌르기", "thrust.1": "한 발 더 디디며 위로 찌르기", "thrust.2": "머리 위로 돌려 크게 내려치기",
  "axe.0": "어깨 너머로 내려찍기", "axe.1": "아래에서 걸어 올려치기", "axe.2": "뛰어 내려찍어 땅에 박았다 뽑기",
  "reap.0": "머리 위에서 내려 걸어 당기기", "reap.1": "발목 높이로 몸을 돌며 휩쓸기",
  "halb.0": "멀리 찌르기", "halb.1": "걸어서 몸 쪽으로 끌어내리기", "halb.2": "머리 위에서 내려찍기",
  "snake.0": "내려 베기", "snake.1": "올려 베기", "snake.2": "날을 풀어 채찍처럼 멀리 후려치기",
  "kusari.0": "줄을 내려 휘둘러 끝으로 치기", "kusari.1": "줄을 올려 휘두르기", "kusari.2": "머리 위로 돌려 둘레를 치기", "kusari.3": "앞으로 곧게 던졌다 감아 들이기",
  "meteor.0": "옆으로 크게 돌려 치기", "meteor.1": "머리 위로 넘겨 앞 땅을 찍기", "meteor.2": "머리 위에서 두 바퀴 돌려 곧게 던지기",
  "staff.0": "앞으로 내밀어 쏘기", "staff.1": "아래에서 쓸어 올려 쏘기", "staff.2": "두 손으로 땅을 찍어 쏘기",
  "bow.0": "재빨리 쏘기", "bow.1": "반걸음 물러나 쏘기", "bow.2": "무릎 꿇고 강하게 쏘기", "bow.3": "어깨에 대고 쏘기",
  "fin.spin": "몸을 한 바퀴 돌려 둘레 베기", "fin.leap": "뛰어올라 내려찍기", "fin.upper": "웅크렸다 하늘로 올려 베어 띄우기",
  "fin.cross": "X자로 두 번 베기", "fin.throw": "회전시켜 던져 되돌아오게 하기", "fin.lunge": "몸을 던져 깊게 찌르기",
  "fin.twirl": "장대를 머리 위로 돌려 내려치기", "fin.shot": "물러서며 덧붙은 활로 쏘기", "fin.cast": "끝에서 마력탄을 쏘기", "fin.pages": "책장을 부채꼴로 날리기",
};

// ── 특수 갈래 (formsp.js): 이름 · 화면에 보이는 그대로의 설명 ──
export const SPA = {
  twinRings: ["교차 쌍륜", "두 고리가 엇갈리며 벤다"],
  planetRings: ["행성 고리", "고리 셋이 돌며 퍼진다"],
  sealRing: ["봉인 고리", "고리 안의 적을 묶는다"],
  yoyoLift: ["타고 오르는 륜", "적을 타고 올라 걷어 올린다"],
  fireWheel: ["불바퀴 굴대", "바퀴살 불줄기로 휩쓴다"],
  galeBoomerang: ["돌풍 부메랑", "끌고 돌아와 띄운다"],
  arcaneBeam: ["마력 광선", "광선으로 쓸어 태운다"],
  timeGlyph: ["멈춘 시간", "멈췄다 풀리며 한 번 더"],
  orbMines: ["구슬 씨앗", "구슬을 심어 터뜨린다"],
  lavaGeyser: ["용암 분수", "발밑에서 용암이 솟는다"],
  stormEye: ["폭풍의 눈", "바람 벽으로 밀어낸다"],
  summonKnight: ["유령 기사", "기사가 내달려 벤다"],
  pageCyclone: ["책장 회오리", "책장이 사방으로 흩어진다"],
  fireScript: ["불 글씨 고리", "글씨마다 불덩이를 쏜다"],
  windSpirit: ["바람 정령", "정령이 따라다니며 쏜다"],
  chainNet: ["사슬 그물", "묶어 끌어와 벤다"],
  fireCircle: ["불의 원", "불사슬을 돌려 태운다"],
  swingLeap: ["그네 도약", "그네처럼 날아 걷어찬다"],
  lavaRiver: ["용암 강", "용암 물결이 밀고 간다"],
  fireTornado: ["불 회오리", "빨아들여 태우고 띄운다"],
  skyVolley: ["천둥새 비상", "날아올라 내리쏜다"],
  snakeSpin: ["뱀 회오리", "날을 풀어 머리 위로 두 바퀴 휘돌려 둘레를 모두 베고, 마지막에 앞으로 길게 뻗어 꿰뚫는다"],
  snakeHook: ["뱀 물기", "풀린 날을 앞으로 던져 처음 걸린 적을 휘감아 내 앞으로 끌어오고, 감긴 채로 조여 여러 번 벤다"],
  hookSlam: ["걸어 메치기", "멀리 있는 적을 걸어 공중으로 끌어 올린 뒤 땅에 메친다"],
  meteorDrop: ["낙하 강타", "머리 위에서 돌린 끝을 하늘 높이 던져 올려 겨눈 자리에 떨어뜨린다"],
  chainSweep: ["사슬 맷돌", "줄을 길게 풀어 몸 둘레로 세 바퀴 크게 돌려, 바퀴마다 둘레 적을 치고 안으로 끌어모은다"],
  ropeDart: ["꿰뚫어 당기기", "끝을 앞으로 곧게 던져 줄지은 적을 꿰뚫고, 가장 먼 적을 내 앞으로 끌어온다"],
  whirlwind: ["선풍", "무기를 쥔 채 몸째 다섯 바퀴 돌며 앞으로 밀고 나가고, 마지막 바퀴에 둘레를 크게 날려 보낸다"],
  leapQuake: ["도약 지진", "앞으로 높이 뛰어 내려찍고, 찍은 자리부터 앞으로 땅이 차례로 갈라진다"],
  skyRain: ["검우", "무기와 똑같은 날 여섯 자루가 하늘에서 앞쪽 땅에 차례로 내리꽂힌다"],
  boomerang: ["회귀", "무기를 회전시켜 앞으로 던지면 멀리 날아갔다가 되돌아오며, 오갈 때 모두 벤다"],
  dashFlurry: ["섬광 연격", "앞으로 순식간에 꿰뚫고 지나간 뒤, 지나온 길의 적들에게 베인 자국이 차례로 터진다"],
  launchSlam: ["띄워 메치기", "앞의 적을 올려 쳐 띄우고 뒤따라 뛰어올라 공중에서 땅으로 내리친다"],
  counter: ["받아치기", "무기를 세워 잠깐 막는 자세를 잡고, 그사이 맞으면 크게 되받아 베며, 아니어도 끝에 앞으로 검기를 날린다"],
  volley: ["뒤로 뛰며 일제 사격", "뒤로 뛰어 물러나며 공중에서 부채꼴로 다섯 발을 한꺼번에 쏜다"],
  runeField: ["룬 진", "무기를 땅에 꽂아 둘레에 룬 원을 새기고, 원이 네 번 맥박치며 안의 적을 치고 느리게 한다"],
  // 2판 (formsp2.js) — 설명은 형태마다 desc에 따로 (같은 이름은 한 무기만)
  ribbonStorm: ["강철 꽃", "몸째 세 바퀴 돌며 띠가 둘레를 원반처럼 베고, 세 갈래로 앞을 후려친다"],
  fangOrbit: ["쌍아 돌개", "끈 비수가 몸 둘레를 돌며 베다가 앞 적에 꽂혀 묶고, 당겨 뽑으며 벤다"],
  flickFan: ["꽃잎 찌르기", "휘는 날을 부채꼴로 여덟 번 튕겨 찌른다"],
  harpoon: ["작살 던지기", "던져 꿴 적을 끌어와 내 앞 땅에 내리꽂는다"],
  axeTether: ["도끼 줄타기", "도끼를 던져 박고, 끈을 당겨 날아가 걷어차며 뽑는다"],
  thresh: ["타작", "걸어 나가며 네 번 연달아 넘겨 내리찍는다"],
  lassoSpin: ["올가미 휘돌리기", "올가미로 건 적을 머리 위로 두 바퀴 돌려 둘레를 치고 던진다"],
  thunderCrack: ["천둥 채찍", "앞 반원에 다섯 번 연달아 끝이 터진다"],
  grappleFist: ["갈고리 비행", "닻을 쏘아 걸린 곳으로 날아가 내리꽂는 주먹"],
  tetherVolley: ["포박 사격", "끈 화살 셋이 꿴 적들을 한 점으로 모아 묶는다"],
  pinShot: ["꿰어 박기", "작살이 꿴 적을 싣고 날아가 벽에 박아 묶는다"],
  bolaBind: ["볼라 던지기", "처음 맞은 적의 다리를 감아 묶고 둘레를 쇠공이 친다"],
  slingMeteor: ["운석 투석", "빛을 모은 큰 돌을 높이 던져 터뜨린다"],
  ribbonBind: ["결박 주문", "책갈피 끈이 적 셋을 묶고 책장이 벤다"],
  ironWheel: ["쇠바퀴", "마디를 바퀴처럼 돌리며 걸어 나가 치고 투사체를 쳐 낸다"],
  fireLasso: ["불 올가미", "불 고리가 적들을 감싸 조이며 태우다 터진다"],
  whipTornado: ["용오름", "회오리를 일으켜 앞으로 보내 적을 빨아들여 벤다"],
  // 3판 장검 줄 (formsp3.js)
  crossVerdict: ["십자 결단", "세로 · 가로로 베어 십자를 새기고, 잠시 뒤 십자가 터진다"],
  waveCleave: ["파도 가르기", "걸어 나가며 세 번 휩쓸고 땅을 내려찍어 앞으로 갈라지게 한다"],
  combBreak: ["칼날 꺾기", "빗살을 세워 투사체를 부수고, 앞 적을 걸어 비틀어 벤다"],
  pierceTriple: ["갑옷 꿰기", "두 번 찌르고 셋째에 몸째 뚫고 나간다"],
  moonVault: ["원월 베기", "장대를 짚고 뛰어넘으며 공중에서 둥글게 벤다"],
  butcher: ["도살 연참", "나아가며 점점 빠르게 세 번 내리찍는다"],
  ravenBeak: ["까마귀 부리", "부리로 끌어내리고 망치로 기절시킨 뒤 송곳으로 찌른다"],
  harvestMarch: ["추수 행진", "걸어 나가며 발목 높이로 네 번 휩쓴다"],
  scissorKatar: ["가위 카타르", "파고들어 네 번 찌르고 X자로 끊어 벤다"],
  plantedBlades: ["꽂히는 검", "칼 화살 넷을 앞 땅에 꽂고, 차례로 튀어 올라 벤다"],
  bayonetCharge: ["총검 돌격", "볼트를 쏘고 총검으로 돌진해 꿰고 코앞에 한 발 더 쏜다"],
  crescentCross: ["반월 교차", "반달 날 둘을 던져 앞 한 점에서 X자로 엇갈린다"],
  runeCarve: ["룬 새기기", "벤 적마다 룬을 새기고 룬 자리에서 마력 기둥이 솟는다"],
  oathBlades: ["검의 서약", "빛의 검 다섯을 불러 차례로 쏜다"],
  emberWave: ["잉걸 파도", "녹은 땅이 세 번 물결쳐 앞으로 굴러간다"],
  vacuumCut: ["진공 참", "번개처럼 지나간 뒤 지나온 길의 적마다 칼자국이 터진다"],
  // 4판 대검 줄 (formsp4.js)
  highlandCharge: ["하일랜드 돌격", "적을 날 위에 걸어 밀고 가다 하늘로 퍼 올린다"],
  sevenBranch: ["칠지 번개", "가지 여섯에서 번개가 갈라져 둘레 적에게 떨어진다"],
  pataSpiral: ["나선 찌르기", "뛰어들어 꿰뚫고, 돌아 베고, 다시 꿰뚫는다"],
  crescentMoon: ["청룡 언월", "반달 칼바람을 앞으로 날려 보낸다"],
  guillotine: ["단두대", "하늘에서 빛의 칼날이 떨어져 앞 적을 내리찍는다"],
  wedgeWall: ["쐐기 박기", "앞 땅을 바위벽으로 솟구치게 한다"],
  harpeReap: ["하르페 낚기", "적들을 걸어 등 뒤로 넘겨 메치고 돌아서며 벤다"],
  swordToss: ["던지고 주먹", "대검을 던져 박고 권갑으로 치고 뽑아 벤다"],
  greatArrow: ["대검 화살", "메긴 대검을 쏘아 줄지은 적을 모두 꿰뚫는다"],
  ballista: ["노포 발사", "적 셋까지 꿰는 창 볼트 — 마지막 적은 박혀 멈춘다"],
  sawGrind: ["톱날 갈기", "원반을 돌려 밀고 나가며 여덟 번 갈아 벤다"],
  spectralBlade: ["마력 해방", "빛의 대검이 앞으로 크게 내리친다"],
  sealBreak: ["봉인 해제", "봉인 진으로 적을 모으고 가운데를 내려찍는다"],
  chainYank: ["사슬 당기기", "대검을 사슬째 던져 박고 끌어오거나 날아간다"],
  eruption: ["분화", "앞으로 다섯 군데서 차례로 용암이 솟구친다"],
  typhoonCut: ["태풍 베기", "세 바퀴 돌아 베고 앞에 회오리를 남긴다"],
  // 5판 쌍단검 줄 (formsp5.js)
  drillSpin: ["송곳 회전", "뛰어들며 세 바퀴 돌아 베고 두 날을 땅에 꽂는다"],
  riposte: ["흘려 찌르기", "물러나며 흘리고 튀어 나가 세 번 찌른다"],
  javelinRain: ["투창 세례", "투창 셋을 포물선으로 차례로 던진다"],
  tomahawkRain: ["토마호크 비", "뛰어올라 손도끼 넷을 내리던진다"],
  chiselDrive: ["정 박기", "정을 박아 묶고 망치로 세 번 내리친다"],
  karambitWeave: ["휘감아 지나기", "적을 스치며 세 번 빠져나가며 벤다"],
  tigerPounce: ["범 덮치기", "덮쳐 다섯 번 할퀴고 걷어차며 물러난다"],
  rollShot: ["구르며 쏘기", "굴러 빠져나가 돌아서서 네 발을 쏜다"],
  hiddenBlade: ["숨은 칼날", "독침 셋을 쏘고 숨은 칼날로 찌른다"],
  shurikenStorm: ["표창 폭풍", "표창 여덟을 부채꼴로 흩뿌린다"],
  shadowClones: ["그림자 분신", "그림자 셋이 차례로 뛰쳐나가 꿰뚫는다"],
  talismanBurst: ["부적 꽂기", "부적 단검 넷을 꽂고 한꺼번에 터뜨린다"],
  twinChains: ["쌍사슬 회전", "사슬 비수 둘을 돌리며 나아가고 앞으로 내던진다"],
  emberDash: ["불꽃 질주", "세 번 내달려 베고 땅에 불길을 남긴다"],
  galeChain: ["질풍 연격", "둘레 적 다섯까지 차례로 날아가 벤다"],
  // 6판 레이피어 줄 (formsp6.js)
  fleche: ["플레쉬", "화살처럼 멀리 뛰어들어 지나는 적을 꿰뚫는다"],
  lanceCharge: ["창 돌격", "내달려 연달아 찌르며 밀고 크게 들이받는다"],
  bardicheDrag: ["끌어 베기", "적들을 걸어 끌어당기며 베고 쳐올린다"],
  armorPick: ["갑옷 쪼개기", "세 번 점점 깊이 내리찍는다"],
  legHook: ["발 걸기", "발목을 걸어 넘어뜨리고 내리찍는다"],
  thousandJabs: ["천 번 찌르기", "1초 동안 열두 번 내지른다"],
  snipe: ["저격", "조준선을 겨눈 뒤 빠른 화살로 꿰뚫는다"],
  repeaterBurst: ["연노 난사", "볼트 열 발을 흩뿌린다"],
  drillPierce: ["드릴 관통", "송곳을 돌려 갈며 밀어붙이고 꿰뚫는다"],
  constellation: ["별자리 찌르기", "별 다섯을 새기고 빛줄기로 잇는다"],
  signature: ["서명", "허공에 서명을 쓰고 선을 따라 터뜨린다"],
  dartWhirl: ["승표 꿰기", "꿴 적을 몸 둘레로 두 바퀴 휘돌린다"],
  phoenixLunge: ["불새 찌르기", "뛰어들고 지나온 불새 날개가 터진다"],
  windTunnel: ["바람 구멍", "적을 굴로 빨아들이고 돌풍으로 꿰뚫는다"],
  pikeWall: ["창벽", "버티고 서서 다가오는 적을 멈추고 찌른다"],
  goedendag: ["좋은 아침", "곤봉으로 기절시키고 송곳으로 꿰찌른다"],
  figureEight: ["팔자 베기", "8자로 두 바퀴 베고 길게 찌른다"],
  springSpear: ["창 사출", "창을 쏘아 꿰고 끌어와 쳐 날린다"],
  atlatlVolley: ["투창 세례", "다트 셋을 머리 위로 내리꽂는다"],
  spearBolt: ["창 박기", "적을 벽이나 땅에 창으로 박아 둔다"],
  moonSpade: ["달 삽", "걸어 밀고 땅을 퍼 올려 돌을 흩뿌린다"],
  tridentBolt: ["삼지 낙뢰", "세 곳에 벼락을 내리고 빛줄기로 잇는다"],
  warBanner: ["군기 꽂기", "깃발이 펄럭일 때마다 둘레 적을 친다"],
  pinChain: ["꿰어 날기", "적을 꿰어 박고 날아가 짓밟는다"],
  flameJavelin: ["불꽃 투창", "꽂힌 자리에 불기둥과 번지는 불길"],
  spiralSpear: ["회오리 창", "회오리를 보내 휘말고 꿰뚫는다"],
  labrysSpin: ["나비 회전", "팽이처럼 돌며 나아가고 내려찍는다"],
  poleaxeCombo: ["세 얼굴", "망치 · 도끼날 · 송곳을 차례로 쓴다"],
  beardHook: ["어깨 넘기기", "적을 걸어 머리 위로 넘겨 메친다"],
  bearMaul: ["곰의 난타", "네 번 할퀴고 두 주먹으로 내리친다"],
  franciscaBounce: ["튀는 도끼", "땅에 세 번 튀며 찍고 돌아온다"],
  cleaveBolt: ["쪼개는 화살", "반달 날이 적을 싣고 가다 터진다"],
  wheelRoll: ["바퀴 굴리기", "바퀴날을 굴려 적을 갈고 되돌린다"],
  runeSplitter: ["룬 쪼개기", "룬 금을 따라 룬 빛이 터져 띄운다"],
  verdict: ["판결", "적 셋에게 빛의 도끼를 떨어뜨린다"],
  axeReel: ["도끼 감기", "도끼로 꿴 적을 휘둘러 뒤에 꽂는다"],
  magmaSplit: ["용암 쪼개기", "용암 틈을 따라 차례로 솟구친다"],
  galeDrop: ["돌풍 낙하", "띄운 적과 날아올라 베며 내려찍는다"],
  quakeTriple: ["지진 삼연타", "세 번 내려찍어 땅을 가르고 적을 띄운다"],
  lucerneVault: ["장대 넘기", "적을 넘어가 등을 내려찍는다"],
  pileBunker: ["말뚝 박기", "화약으로 말뚝을 터뜨려 꿰뚫는다"],
  pelletBarrage: ["탄알 비", "튀는 돌 탄 여덟 발로 다리를 친다"],
  boulderShot: ["바위 탄", "떨어진 바위가 굴러가며 깔아뭉갠다"],
  hammerThrow: ["포환 던지기", "세 바퀴 돌아 던지고 굴려 받는다"],
  anvilDrop: ["모루 낙하", "적 머리 위로 모루를 떨어뜨린다"],
  gavelOrder: ["정숙", "세 번 내려쳐 고리에 닿은 적을 굳힌다"],
  forgeStrike: ["담금질", "불똥을 튀기고 달군 망치로 터뜨린다"],
  vacuumSlam: ["진공 강타", "밀어냈다 빨아들여 다시 내려찍는다"],
  reaperWaltz: ["수확의 춤", "두 바퀴 돌며 끌어 모아 거둔다"],
  harvestClaw: ["움켜 갈기", "움켜 들고 다섯 번 긁어 내던진다"],
  crescentReturn: ["초승 회귀", "낫날을 던져 갔다 돌아오며 벤다"],
  sickleTrap: ["낫 덫", "덫 셋을 박아 밟은 적을 묶는다"],
  sickleOrbit: ["낫 궤도", "낫날 둘이 3초 동안 몸 둘레를 돈다"],
  soulHarvest: ["영혼 수확", "베인 영혼을 모아 터뜨린다"],
  ledgerBind: ["명부 묶기", "책장으로 끌어 묶고 거둔다"],
  reapLasso: ["거둬 감기", "등에 걸어 끌어오며 벤다"],
  wildfireReap: ["들불", "거둔 땅에 불길이 번진다"],
  galeReap: ["돌개 거두기", "돌개바람으로 빨아들여 날린다"],
  airJuggle: ["공중 연타", "띄워 쫓아가 때리고 내리꽂는다"],
  pointBlank: ["코앞 사격", "쳐올린 적에게 아래서 화살 셋"],
  hookZip: ["갈고리 주먹", "갈고리로 날아가 크게 때린다"],
  sawRush: ["톱니 돌진", "끌고 가며 갈아 밀쳐 낸다"],
  palmBurst: ["장심 폭발", "부채꼴 마력 물결로 날린다"],
  sealBurst: ["부적 터뜨리기", "붙인 부적을 한꺼번에 터뜨린다"],
  giantSwing: ["거인 돌리기", "움켜쥔 적을 휘둘러 내던진다"],
  eruptionFist: ["분화권", "불기둥 넷이 앞으로 솟는다"],
  galeDash: ["돌풍 질주", "세 번 내달려 지르고 밀어낸다"],
  pierceDraw: ["만궁 관통", "벽까지 꿰뚫고 끝 적을 박는다"],
  pulleyStream: ["도르래 속사", "여덟 대를 훑어 쏟아 낸다"],
  ricochet: ["튕김 화살", "적에서 적으로 다섯 번 튕긴다"],
  starSeekers: ["별 사냥꾼", "별빛 화살 여섯이 적을 쫓는다"],
  markedRain: ["예언의 비", "낙인 찍힌 적 위로 화살이 떨어진다"],
  bolaShot: ["볼라 사격", "사슬 화살로 적을 한데 묶는다"],
  phoenixArrow: ["불새 화살", "불길을 남기고 끝에서 터진다"],
  cycloneArrow: ["회오리 화살", "회오리가 휘말아 날려 보낸다"],
  wallPin: ["벽 박기", "적을 끌고 날아가 벽에 박는다"],
  sawDisc: ["구르는 톱날", "톱날이 굴러가며 갈고 튕긴다"],
  gravityOrb: ["중력 구슬", "빨아들이다 안으로 터진다"],
  autoTurret: ["주문 포탑", "세워 둔 쇠뇌가 스스로 쏜다"],
  tripwire: ["덫줄", "정강이 높이 사슬로 넘어뜨린다"],
  stickyBomb: ["달라붙는 단지", "박힌 단지가 타들어 가 터진다"],
  recoilBlast: ["반동 돌풍", "앞을 밀어내고 뒤로 미끄러진다"],
};

// ── 그림: 바탕 무기 몸 (자루 + 날/머리) — 손은 자루, 붙는 점(코등이)은 x = 0 ──
const HILT = { W01: [P.hilt1, -4], W02: [P.hilt2, -10], W03: [P.dhilt, -4], W04: [P.rhilt, -3], B01: [P.mhilt, -10] };
const BLADE = { W01: P.blade1, W02: P.blade2, W03: P.dag, W04: P.rap, B01: P.mblade };
const LEN = (Q) => Q.rows[0].length;
// 몸 놓기: 돌려줌 { end(날 끝 x) }
function body(B, id, mat) {
  if (BLADE[id]) {
    const [h, hx] = HILT[id];
    B.place(h, 0, 0).place(BLADE[id], 1, 0, mat).hand(hx, 0);
    return { end: LEN(BLADE[id]), top: -3, bot: 3 };
  }
  if (id === "W05" || id === "W08") {
    B.place(P.shaft, 0, 0).hand(-22, 0);
    if (id === "W05") B.place(P.tip, 1, 0, mat);
    else B.place(P.scy, 0, 0, mat);
    return { end: id === "W05" ? 18 : 4, top: id === "W08" ? -18 : -4, bot: 3 };
  }
  // 도끼 · 망치: 짧은 자루 + 머리
  B.place(P.hshaft, 0, 0).hand(-17, 0);
  if (id === "W06") B.place(P.axe, 1, -1, mat);
  else B.place(P.ham, 1, 0, mat);
  return { end: 12, top: -8, bot: id === "W06" ? 11 : 8 };
}
const cut = (Q, n) => ({ ...Q, rows: Q.rows.map((r) => r.slice(0, n)) });
const flames = (B, x0, x1, y, seed = 3) => { for (let x = x0; x < x1; x += 2) { const r = ((x * 7 + seed * 13) % 10) / 10; B.put(x, y - 1, "o"); r < 0.5 && B.put(x - 1, y - 2, "O"); r < 0.2 && B.put(x - 1, y - 3, "o"); } };
const teeth = (B, x0, x1, y) => { for (let x = x0; x < x1; x += 4) B.put(x, y, "2"), B.put(x + 1, y, "1"), B.put(x + 1, y - 1, "W"); };
const MAT_OF = (a, b) => (a === "B01" || b === "B01" ? "molten" : a === "B10" || b === "B10" ? "storm" : null);

// ── 형태 갈래마다 그림 ──
const ART = {
  // 사복검: 자루 + 마디 날
  snake: (bl, mat, style) => () => {
    const B = board(), [h, hx] = HILT[bl];
    B.place(h, 0, 0).hand(hx, 0);
    const big = bl === "W02" || bl === "B01";
    snakeBlade(B, 1, 0, bl === "W03" ? 3 : bl === "W04" ? 6 : big ? 6 : 5, mat ?? (bl === "B01" ? "molten" : "steel"), big, style);
    // 채찍 쪽: 자루 끝에 늘어진 가죽 술
    if (style === "cord") { const L = LEN(h); [[0, 1, "b"], [-1, 2, "a"], [-1, 3, "b"], [-2, 4, "c"], [0, 3, "c"], [-1, 5, "d"]].forEach(([dx, dy, c]) => B.put(-L + 1 + dx, dy, c)); }
    return B.done();
  },
  // 사슬 무기: 채찍 쪽 = 가죽 손잡이 + 꼰 가죽줄 · 사슬낫 쪽 = 손에 낫 + 쇠사슬 · 끝 머리
  chain: (head, mat, rope) => () => {
    const B = board();
    if (rope === "cord") {
      B.place(P.whipH, 0, 0).hand(-9, 0);
      for (let x = 1; x <= 20; x++) { const sag = Math.round(Math.sin((x / 20) * Math.PI) * 2); B.put(x, sag, x % 2 ? "a" : "b"); B.put(x, sag + 1, x % 2 ? "c" : "b"); }
    } else {
      B.place(P.kama, 0, 0).hand(-4, 0);
      for (let i = 0; i < 6; i++) { const x = 1 + i * 3, sag = Math.round(Math.sin((i / 5) * Math.PI) * 2); i % 2 ? (B.put(x + 1, sag - 1, "2"), B.put(x, sag, "3"), B.put(x + 2, sag, "3"), B.put(x + 1, sag + 1, "4")) : (B.put(x, sag, "2"), B.put(x + 1, sag, "3"), B.put(x + 2, sag, "4")); }
    }
    const hx = rope === "cord" ? 21 : 19;
    B.place(HEAD_ART[head] ?? HEAD[head], hx, 0, mat);
    head === "feather" && B.place(P.arrowhead, hx, 0, "storm");
    return B.done();
  },
  // 장대: 자루 + 머리 조합
  pole: (f) => () => { const B = board(); B.place(P.shaft, 0, 0).hand(-22, 0); f(B); return B.done(); },
  // 몸 하나 + 덧붙임
  on: (id, f, mat) => () => { const B = board(), m = body(B, id, mat); f?.(B, m); return B.done(); },
  free: (f) => () => { const B = board(); f(B); return B.done(); },
};
export const HEAD = { tip: P.tip, axe: P.axe, ham: P.ham, scy: cut(P.scyHead, 28), fist: P.fist, arrow: P.arrowhead, bolt: P.arrowhead, ring: P.ring, orb: P.orb, book: P.tinybook, sickle: P.sickle, feather: P.feather, ball: P.ball };
export const HEAD_ART = { axe: rotCCW(P.axeHead) }; // 사슬 끝 도끼는 날이 앞을 보게 눕힌다
// 사슬 끝 머리의 붙는 점 (flexwpn.js가 사슬 끝에 맞춘다): 부품 그대로
// 덧붙임 부품
const add = {
  limbs: (B, x, mat) => B.place(mat ? recolor(P.limbs, mat) : P.limbs, x, 0),
  prod: (B, x) => B.place(recolor(P.limbs, null), x, 0).place(P.mag, x - 2, 2),
  ring: (B, x) => B.place(P.ring, x, 0),
  orbPommel: (B) => B.butt(flipX(P.orb), 0),
  bookCharm: (B, x) => (B.put(x, 1, "4"), B.put(x, 2, "3"), B.place(P.tinybook, x - 2, 6)),
};

// ── 153쌍 ──
//   [이름, 갈래, grip, 타들, 특수, 그림, { 덧: el · head · shot · mat · base }]
const T = {};
const F = (k, name, cls, grip, hits, sp, grid, o = {}) => (T[k] = { name, cls, grip, hits, sp, grid, ...o });

// 사복검 (날 + 채찍 · 사슬낫)
F("W01+W09", "사복검", "snake", "1h", ["one.0", "one.1", "snake.2"], "snakeSpin", ART.snake("W01", null, "cord"), { kind: "snake", rope: "cord" });
F("W01+W16", "쇄린검", "snake", "1h", ["snake.1", "one.2", "snake.2"], "snakeHook", ART.snake("W01", null, "chain"), { kind: "snake", rope: "chain" });
F("W02+W09", "뱀등 대검", "snake", "1h", ["one.2", "fin.cross", "snake.2"], "snakeSpin", ART.snake("W02", null, "cord"), { kind: "snake", rope: "cord" });
F("W02+W16", "사슬 거검", "snake", "1h", ["one.0", "snake.2", "fin.spin"], "snakeHook", ART.snake("W02", null, "chain"), { kind: "snake", rope: "chain" });
F("W03+W09", "뱀이빨 비수", "snake", "1h", ["quick.0", "quick.2", "snake.2"], "snakeSpin", ART.snake("W03", null, "cord"), { kind: "snake", rope: "cord" });
F("W03+W16", "사슬 비수", "snake", "1h", ["quick.1", "snake.2", "quick.2"], "snakeHook", ART.snake("W03", null, "chain"), { kind: "snake", rope: "chain" });
F("W04+W09", "채찍 세검", "snake", "1h", ["fin.lunge", "one.1", "snake.2"], "snakeSpin", ART.snake("W04", null, "cord"), { kind: "snake", rope: "cord" });
F("W04+W16", "사슬 세검", "snake", "1h", ["snake.2", "fin.lunge", "snake.2"], "snakeHook", ART.snake("W04", null, "chain"), { kind: "snake", rope: "chain" });
F("W09+B01", "불뱀검", "snake", "1h", ["one.0", "snake.2", "fin.upper"], "snakeSpin", ART.snake("B01", null, "cord"), { kind: "snake", rope: "cord", el: "fire" });
F("W16+B01", "쇄염검", "snake", "1h", ["snake.2", "one.2", "snake.2"], "snakeHook", ART.snake("B01", null, "chain"), { kind: "snake", rope: "chain", el: "fire" });

// 사슬 무기 (채찍 · 사슬낫 + 머리)
const ROPE = (k) => (k.includes("W09") ? "cord" : "chain");
const CH = (k, name, head, hits, sp, o = {}) => F(k, name, "chain", "1h", hits, sp, ART.chain(head, o.mat, ROPE(k)), { kind: "chain", head, rope: ROPE(k), ...o });
CH("W05+W09", "밧줄 창", "tip", ["kusari.0", "kusari.3", "kusari.2"], "ropeDart");
CH("W05+W16", "사슬창", "tip", ["kusari.1", "kusari.2", "kusari.3"], "ropeDart");
CH("W06+W09", "편부", "axe", ["meteor.0", "kusari.1", "meteor.1"], "chainSweep");
CH("W06+W16", "사슬 도끼", "axe", ["kusari.0", "meteor.1", "meteor.2"], "meteorDrop");
CH("W07+W09", "철퇴 채찍", "ham", ["meteor.1", "meteor.0", "meteor.2"], "chainSweep");
F("W07+W16", "유성추", "chain", "1h", ["meteor.0", "meteor.1", "meteor.2"], "meteorDrop", ART.chain("ball"), { kind: "chain", head: "ball" });
CH("W08+W09", "낫 채찍", "scy", ["kusari.0", "kusari.1", "meteor.0"], "chainSweep");
CH("W08+W16", "쌍사슬낫", "scy", ["meteor.0", "kusari.2", "kusari.3"], "meteorDrop");
CH("W09+W10", "비권", "fist", ["kusari.3", "meteor.0", "kusari.3"], "ropeDart");
CH("W10+W16", "사슬 비권", "fist", ["meteor.1", "kusari.3", "meteor.2"], "meteorDrop");
CH("W09+W11", "밧줄 화살", "arrow", ["kusari.3", "kusari.0", "kusari.2"], "ropeDart");
CH("W09+W12", "밧줄 볼트", "bolt", ["kusari.0", "kusari.3", "kusari.3"], "ropeDart", { mat: null });
CH("W09+W13", "채찍륜", "ring", ["kusari.2", "meteor.0", "kusari.3"], "chainSweep");
CH("W09+W14", "마력 채찍추", "orb", ["kusari.1", "kusari.2", "meteor.1"], "runeField", { el: "arcane" });
CH("W09+W15", "주문 채찍", "book", ["kusari.0", "kusari.1", "kusari.2"], "runeField", { el: "arcane" });
CH("W09+W16", "철편", "sickle", ["kusari.0", "meteor.0", "kusari.2", "kusari.3"], "chainSweep");
CH("W09+B10", "폭풍 밧줄 화살", "feather", ["kusari.3", "kusari.2", "kusari.3"], "ropeDart", { el: "wind" });
CH("W11+W16", "사슬 화살", "arrow", ["kusari.1", "kusari.3", "meteor.0"], "ropeDart");
CH("W12+W16", "사슬 볼트", "bolt", ["kusari.3", "kusari.1", "kusari.3"], "ropeDart");
CH("W13+W16", "사슬륜", "ring", ["kusari.0", "meteor.1", "kusari.2"], "chainSweep");
CH("W14+W16", "마력 사슬추", "orb", ["meteor.1", "kusari.2", "meteor.2"], "runeField", { el: "arcane" });
CH("W15+W16", "주문 사슬", "book", ["kusari.1", "meteor.0", "kusari.2"], "runeField", { el: "arcane" });
CH("W16+B10", "폭풍 사슬 화살", "feather", ["kusari.1", "kusari.0", "kusari.3"], "ropeDart", { el: "wind" });

// 장대 (창 · 대낫 + 다른 머리)
F("W01+W05", "참마창", "pole", "pole", ["reap.0", "thrust.0", "fin.twirl"], "whirlwind", ART.pole((B) => B.place(P.blade1, 1, 0).place(P.tip, 20, 0)));
F("W02+W05", "대도창", "pole", "pole", ["two.1", "reap.1", "halb.2"], "whirlwind", ART.pole((B) => B.place(P.blade2, 1, 0)));
F("W03+W05", "삼지창", "pole", "pole", ["thrust.0", "thrust.1", "fin.lunge"], "dashFlurry", ART.pole((B) => B.place(P.dag, 1, -4).place(P.dag, 1, 4).place(P.tip, 1, 0)));
F("W04+W05", "기창", "pole", "pole", ["fin.lunge", "thrust.0", "fin.lunge"], "dashFlurry", ART.pole((B) => B.place(P.rap, 4, 0).place({ rows: ["...x", "..xy", ".xyz", "xyzz", ".xyz", "..xy", "...x"], ax: 0, ay: 3 }, 0, 0)));
F("W05+W06", "미늘창", "pole", "pole", ["halb.0", "halb.1", "halb.2"], "hookSlam", null, { hand: 1 });
F("W05+W07", "망치창", "pole", "pole", ["thrust.0", "two.2", "fin.leap"], "leapQuake", ART.pole((B) => B.place(P.ham, 1, 0).place(P.tip, 12, 0)));
F("W05+W08", "낫창", "pole", "pole", ["thrust.1", "reap.0", "reap.1"], "hookSlam", ART.pole((B) => B.place(P.scy, 0, 0).tip(P.tip, 0)));
F("W05+B01", "용암창", "pole", "pole", ["thrust.0", "fin.twirl", "halb.2"], "whirlwind", ART.pole((B) => (B.place(P.mblade, 1, 0), flames(B, 3, 30, -3))), { el: "fire" });
F("W01+W08", "양두 낫", "pole", "pole", ["reap.0", "fin.spin", "reap.1"], "whirlwind", ART.pole((B) => B.place(P.scy, 0, 0).place(flipX(P.blade1), -39, 0)));
F("W02+W08", "대낫검", "pole", "pole", ["two.1", "reap.0", "fin.twirl"], "hookSlam", ART.pole((B) => B.place(P.scy, 0, 0).place(P.blade2, 4, 0)));
F("W03+W08", "비수 대낫", "pole", "pole", ["reap.1", "thrust.0", "fin.spin"], "dashFlurry", ART.pole((B) => B.place(P.scy, 0, 0).place(flipX(P.dag), -39, 0)));
F("W04+W08", "바늘 대낫", "pole", "pole", ["fin.lunge", "reap.0", "reap.1"], "hookSlam", ART.pole((B) => B.place(P.scy, 0, 0).place(cut(P.rap, 24), 4, 0)));
F("W06+W08", "낫도끼", "pole", "pole", ["axe.0", "reap.1", "halb.1"], "hookSlam", ART.pole((B) => B.place(P.scy, 0, 0).place(flipX(P.axe), -38, -1)));
F("W07+W08", "망치 대낫", "pole", "pole", ["reap.0", "two.2", "fin.leap"], "leapQuake", ART.pole((B) => B.place(P.scy, 0, 0).place(flipX(P.ham), -38, 0)));
F("W08+B01", "용암 대낫", "pole", "pole", ["reap.1", "fin.upper", "reap.0"], "whirlwind", ART.pole((B) => (B.place(P.scy, 0, 0, "molten"), flames(B, -6, 6, -16))), { el: "fire" });

// 날 + 날
F("W01+W02", "참마대도", "blades", "2h", ["two.0", "fin.spin", "two.2"], "skyRain", ART.free((B) => B.place(P.hilt2, 0, 0).place(P.blade2, 1, 0).tip(cut(P.blade1, 18), 0).hand(-10, 0)));
F("W01+W03", "쌍날검", "blades", "1h", ["one.0", "quick.1", "fin.spin"], "whirlwind", ART.free((B) => B.place(P.hilt1, 0, 0).place(P.blade1, 1, 0).butt(flipX(P.dag), 0).hand(-4, 0)));
F("W01+W04", "관통 장검", "blades", "1h", ["fin.lunge", "one.1", "fin.lunge"], "dashFlurry", ART.on("W01", (B) => B.place(cut(P.rap, 26), 21, 0)));
F("W01+B01", "화염 장검", "blades", "1h", ["one.2", "fin.upper", "one.0"], "counter", ART.on("W01", (B) => flames(B, 2, 21, -2), "molten"), { el: "fire" });
F("W02+W03", "톱날 대검", "blades", "2h", ["two.1", "fin.cross", "fin.upper"], "launchSlam", ART.on("W02", (B) => teeth(B, 2, 30, -4)));
F("W02+W04", "찌르기 대검", "blades", "2h", ["fin.lunge", "two.0", "fin.lunge"], "counter", ART.free((B) => B.place(P.rhilt, 0, 0).place(P.blade2, 1, 0).place(cut(P.rap, 16), 32, 0).hand(-3, 0)));
F("W02+B01", "용암 거검", "blades", "2h", ["two.2", "two.1", "fin.leap"], "skyRain", ART.on("B01", (B) => (flames(B, 2, 32, -3), flames(B, 6, 30, -5, 7))), { el: "fire" });
F("W03+W04", "막이 세검", "blades", "1h", ["quick.0", "fin.lunge", "fin.cross"], "dashFlurry", ART.on("W04", (B) => B.place(P.dag, 1, -3)));
F("W03+B01", "불씨 쌍날", "blades", "1h", ["quick.1", "fin.spin", "quick.2"], "whirlwind", ART.free((B) => B.place(P.dhilt, 0, 0).place(P.dag, 1, 0, "molten").butt(flipX(recolor(P.dag, "molten")), 0).hand(-4, 0)), { el: "fire" });
F("W04+B01", "녹은 세검", "blades", "1h", ["fin.lunge", "fin.cross", "fin.lunge"], "dashFlurry", ART.on("W04", (B) => flames(B, 2, 38, -1), "molten"), { el: "fire" });

// 머리 (도끼 · 망치 섞음)
F("W06+W07", "도끼망치", "heads", "2h", ["axe.0", "two.2", "fin.leap"], "leapQuake", ART.free((B) => B.place(P.hshaft, 0, 0).place(P.ham, 1, 0).tip(P.axe, 0).hand(-17, 0)));
F("W01+W06", "칼도끼", "heads", "1h", ["one.0", "axe.1", "fin.cross"], "counter", ART.on("W01", (B) => B.place(P.axe, 10, -1)));
F("W01+W07", "철퇴검", "heads", "1h", ["one.2", "fin.leap", "one.0"], "launchSlam", ART.free((B) => B.place(P.hilt1, 0, 0).place(P.ham, 1, 0).tip(cut(P.blade1, 14), 0).hand(-4, 0)));
F("W02+W06", "도끼 대검", "heads", "2h", ["two.0", "axe.1", "axe.2"], "whirlwind", ART.on("W02", (B) => B.place(P.axe, 22, -1)));
F("W02+W07", "망치 대검", "heads", "2h", ["two.1", "two.2", "fin.leap"], "leapQuake", ART.on("W02", (B) => B.place(P.ham, 30, 0)));
F("W03+W06", "갈고리 손도끼", "heads", "1h", ["quick.1", "axe.1", "fin.throw"], "dashFlurry", ART.free((B) => B.place(P.dhilt, 0, 0).place(P.axe, 1, -1).tip(P.dag, 0).hand(-4, 0)));
F("W03+W07", "가시 철퇴", "heads", "1h", ["quick.2", "one.0", "fin.upper"], "launchSlam", ART.free((B) => B.place(P.dhilt, 0, 0).place(P.ham, 1, 0).place(rotCCW(P.dag), 7, -8).place(rotCW(P.dag), 5, 8).hand(-4, 0)));
F("W04+W06", "찌르개 도끼", "heads", "1h", ["fin.lunge", "axe.0", "axe.1"], "counter", ART.on("W06", (B) => B.tip(cut(P.rap, 22), 0)));
F("W04+W07", "부리 망치", "heads", "2h", ["axe.0", "fin.lunge", "two.2"], "leapQuake", ART.on("W07", (B) => B.place(rotCW(cut(P.rap, 14)), 7, 9)));
F("W06+B01", "녹은 도끼", "heads", "2h", ["axe.0", "axe.2", "fin.spin"], "whirlwind", ART.on("W06", (B) => flames(B, 2, 12, -9), "molten"), { el: "fire" });
F("W07+B01", "녹은 망치", "heads", "2h", ["two.2", "fin.upper", "fin.leap"], "leapQuake", ART.on("W07", (B) => flames(B, 2, 12, -8), "molten"), { el: "fire" });

// 주먹칼 (건틀릿 + 날 · 머리)
const CL = (k, name, f, hits, sp, o) => F(k, name, "claw", "1h", hits, sp, ART.free((B) => (B.place(P.fist, 0, 0).hand(0, 0), f(B))), o);
CL("W01+W10", "주먹검", (B) => B.place(P.blade1, 10, 1), ["quick.0", "quick.1", "fin.lunge"], "dashFlurry");
CL("W02+W10", "거권도", (B) => B.place(P.blade2, 10, 1), ["quick.1", "two.0", "fin.upper"], "launchSlam");
CL("W03+W10", "범발톱", (B) => B.place(P.dag, 10, -2).place(P.dag, 10, 1).place(P.dag, 10, 4), ["quick.0", "quick.2", "fin.cross"], "dashFlurry");
CL("W04+W10", "관통권", (B) => B.place(P.rap, 10, 1), ["fin.lunge", "quick.0", "fin.lunge"], "dashFlurry");
CL("W05+W10", "창권", (B) => B.place(P.tip, 10, 1), ["quick.0", "fin.lunge", "quick.2"], "counter");
CL("W06+W10", "도끼권", (B) => B.place(P.axe, 10, 0), ["quick.1", "axe.1", "fin.spin"], "whirlwind");
CL("W07+W10", "파쇄권", (B) => B.place(P.ham, 10, 1), ["quick.2", "fin.leap", "quick.1"], "launchSlam");
CL("W08+W10", "갈퀴권", (B) => B.tip(cut(P.scyHead, 28), 1), ["quick.0", "quick.2", "fin.upper"], "whirlwind");
CL("W10+W13", "륜권", (B) => B.place(P.ring, 3, 1), ["quick.0", "quick.1", "fin.throw"], "boomerang");
CL("W10+B01", "녹은 주먹검", (B) => (B.place(P.mblade, 10, 1), flames(B, 12, 40, -2)), ["quick.2", "fin.upper", "fin.leap"], "launchSlam", { el: "fire" });

// 활검 (활 · 석궁 · 폭풍 깃 + 근접 무기): 근접 타 + 덧붙은 활로 쏘는 마지막 타
const BB = (k, name, mel, bow, hits, sp, o = {}) => F(k, name, "bowblade", mel === "W05" || mel === "W08" ? "pole" : mel === "W02" || mel === "B01" || mel === "W06" || mel === "W07" ? "2h" : "1h", hits, sp, ART.on(mel, (B) => (bow === "W12" ? add.prod(B, 2) : add.limbs(B, 2, bow === "B10" ? "storm" : null), bow === "B10" && B.place(P.feather, 6, -6)), mel === "B01" ? "molten" : null), { shot: bow === "W11" ? "arrow3" : bow === "W12" ? "bolt" : "storm", el: bow === "B10" ? "wind" : mel === "B01" ? "fire" : null, ...o });
BB("W01+W11", "궁검", "W01", "W11", ["one.0", "one.1", "fin.shot"], "volley");
BB("W01+W12", "노검", "W01", "W12", ["one.2", "fin.shot", "one.0"], "volley");
BB("W01+B10", "폭풍 궁검", "W01", "B10", ["one.1", "fin.shot", "fin.spin"], "volley");
BB("W02+W11", "대궁검", "W02", "W11", ["two.0", "two.1", "fin.shot"], "skyRain");
BB("W02+W12", "대노검", "W02", "W12", ["two.1", "fin.shot", "two.2"], "volley");
BB("W02+B10", "폭풍 대궁검", "W02", "B10", ["fin.shot", "two.0", "fin.leap"], "volley");
BB("W03+W11", "비수궁", "W03", "W11", ["quick.0", "fin.shot", "quick.2"], "volley");
BB("W03+W12", "비수노", "W03", "W12", ["quick.1", "quick.0", "fin.shot"], "dashFlurry");
BB("W03+B10", "바람 비수궁", "W03", "B10", ["fin.shot", "quick.1", "fin.shot"], "volley");
BB("W04+W11", "바늘 궁검", "W04", "W11", ["fin.lunge", "fin.shot", "fin.lunge"], "volley");
BB("W04+W12", "바늘 노검", "W04", "W12", ["fin.shot", "fin.lunge", "fin.shot"], "dashFlurry");
BB("W04+B10", "폭풍 바늘검", "W04", "B10", ["fin.lunge", "fin.shot", "fin.cross"], "volley");
BB("W05+W11", "궁창", "W05", "W11", ["thrust.0", "fin.shot", "thrust.2"], "volley");
BB("W05+W12", "노창", "W05", "W12", ["fin.shot", "thrust.1", "fin.lunge"], "volley");
BB("W05+B10", "폭풍 궁창", "W05", "B10", ["thrust.1", "fin.twirl", "fin.shot"], "volley");
BB("W06+W11", "도끼궁", "W06", "W11", ["axe.0", "fin.shot", "axe.1"], "volley");
BB("W06+W12", "도끼노", "W06", "W12", ["axe.1", "axe.0", "fin.shot"], "leapQuake");
BB("W06+B10", "폭풍 도끼궁", "W06", "B10", ["fin.shot", "axe.2", "fin.shot"], "volley");
BB("W07+W11", "망치궁", "W07", "W11", ["two.2", "fin.shot", "two.0"], "volley");
BB("W07+W12", "망치노", "W07", "W12", ["fin.shot", "two.1", "two.2"], "leapQuake");
BB("W07+B10", "폭풍 망치궁", "W07", "B10", ["two.0", "fin.shot", "fin.leap"], "volley");
BB("W08+W11", "낫궁", "W08", "W11", ["reap.0", "fin.shot", "reap.1"], "volley");
BB("W08+W12", "낫노", "W08", "W12", ["reap.1", "reap.0", "fin.shot"], "hookSlam");
BB("W08+B10", "폭풍 낫궁", "W08", "B10", ["fin.shot", "reap.1", "fin.shot"], "volley");
BB("W11+B01", "용암 궁검", "B01", "W11", ["two.0", "fin.shot", "two.2"], "volley");
BB("W12+B01", "용암 노검", "B01", "W12", ["fin.shot", "two.1", "fin.leap"], "leapQuake");
BB("B01+B10", "용암 폭풍검", "B01", "B10", ["two.1", "fin.shot", "fin.spin"], "volley");

// 원반검 (차크람 + 근접 무기): 코등이에 고리 날, 마지막 타에 무기째 던져 되돌아옴
const RB = (k, name, mel, hits, o = {}) => F(k, name, "ringblade", mel === "W05" || mel === "W08" ? "pole" : mel === "W02" || mel === "B01" || mel === "W06" || mel === "W07" ? "2h" : "1h", hits, "boomerang", ART.on(mel, (B) => add.ring(B, mel === "W05" || mel === "W08" ? -8 : 2), mel === "B01" ? "molten" : null), { el: mel === "B01" ? "fire" : null, ...o });
RB("W01+W13", "윤검", "W01", ["one.1", "one.0", "fin.throw"]);
RB("W02+W13", "대륜검", "W02", ["two.1", "fin.throw", "two.2"]);
RB("W03+W13", "쌍륜비수", "W03", ["quick.0", "fin.throw", "quick.1"]);
RB("W04+W13", "륜 세검", "W04", ["fin.lunge", "fin.throw", "fin.lunge"]);
RB("W05+W13", "륜창", "W05", ["thrust.0", "fin.twirl", "fin.throw"]);
RB("W06+W13", "륜도끼", "W06", ["axe.1", "fin.throw", "axe.0"]);
RB("W07+W13", "륜 망치", "W07", ["two.2", "two.1", "fin.throw"]);
RB("W08+W13", "륜 대낫", "W08", ["reap.1", "fin.throw", "reap.0"]);
RB("W13+B01", "용암륜검", "B01", ["two.0", "fin.throw", "fin.spin"]);

// 마검 (지팡이 · 마도서 + 근접 무기): 날이 마력 빛, 마지막 타에 마력탄 · 책장
const SB = (k, name, mel, mag, hits, sp) => F(k, name, "spellblade", mel === "W05" || mel === "W08" ? "pole" : mel === "W02" || mel === "B01" || mel === "W06" || mel === "W07" ? "2h" : "1h", hits, sp, ART.on(mel, (B, m) => (mag === "W14" ? add.orbPommel(B) : add.bookCharm(B, -2)), mel === "B01" ? "molten" : "violet"), { el: mel === "B01" ? "fire" : "arcane", shot: mag === "W14" ? "arcane" : "pages" });
SB("W01+W14", "마검", "W01", "W14", ["one.0", "one.2", "fin.cast"], "runeField");
SB("W01+W15", "주문검", "W01", "W15", ["one.1", "fin.pages", "one.2"], "skyRain");
SB("W02+W14", "마력 대검", "W02", "W14", ["two.0", "fin.cast", "two.2"], "runeField");
SB("W02+W15", "주문 대검", "W02", "W15", ["fin.pages", "two.1", "fin.leap"], "skyRain");
SB("W03+W14", "마력 비수", "W03", "W14", ["quick.0", "fin.cast", "quick.2"], "dashFlurry");
SB("W03+W15", "주문 비수", "W03", "W15", ["quick.1", "quick.0", "fin.pages"], "runeField");
SB("W04+W14", "마력 세검", "W04", "W14", ["fin.lunge", "fin.cast", "fin.lunge"], "dashFlurry");
SB("W04+W15", "주문 세검", "W04", "W15", ["fin.pages", "fin.lunge", "fin.cross"], "runeField");
SB("W05+W14", "마력창", "W05", "W14", ["thrust.0", "thrust.1", "fin.cast"], "runeField");
SB("W05+W15", "주문창", "W05", "W15", ["fin.pages", "thrust.0", "fin.twirl"], "skyRain");
SB("W06+W14", "마력 도끼", "W06", "W14", ["axe.0", "fin.cast", "axe.2"], "runeField");
SB("W06+W15", "주문 도끼", "W06", "W15", ["axe.1", "fin.pages", "axe.0"], "leapQuake");
SB("W07+W14", "마력 망치", "W07", "W14", ["two.2", "fin.cast", "fin.leap"], "runeField");
SB("W07+W15", "주문 망치", "W07", "W15", ["fin.pages", "two.0", "two.2"], "leapQuake");
SB("W08+W14", "마력 대낫", "W08", "W14", ["reap.0", "fin.cast", "reap.1"], "runeField");
SB("W08+W15", "주문 대낫", "W08", "W15", ["reap.1", "fin.pages", "fin.spin"], "skyRain");
SB("W14+B01", "마력 용암검", "B01", "W14", ["two.1", "fin.cast", "two.2"], "runeField");
SB("W15+B01", "주문 용암검", "B01", "W15", ["fin.pages", "two.0", "fin.upper"], "skyRain");

// 마력 주먹
F("W10+W14", "마력권", "spellfist", "1h", ["quick.1", "quick.0", "fin.cast"], "runeField", ART.free((B) => B.place(recolor(P.fist, "violet"), 0, 0).place(P.orb, 9, 1).hand(0, 0)), { el: "arcane", shot: "arcane" });
F("W10+W15", "주문권", "spellfist", "1h", ["quick.1", "fin.pages", "fin.upper"], "launchSlam", ART.free((B) => B.place(recolor(P.fist, "violet"), 0, 0).place(P.tinybook, 2, -8).hand(0, 0)), { el: "arcane", shot: "pages" });
// 팔활 (건틀릿 + 활 · 석궁 · 폭풍 깃): 주먹 + 팔뚝 위 활대
const AB = (k, name, bow, hits, sp) => F(k, name, "armbow", "1h", hits, sp, ART.free((B) => (B.place(P.fist, 0, 0).hand(0, 0), bow === "W12" ? B.place(P.xbow, 2, -5) : bow === "W11" ? B.place(P.bow, 5, 0) : (add.limbs(B, 6, "storm"), add.limbs(B, 3, "storm"), B.place(P.feather, 8, -8), B.place(flipY(P.feather), 8, 8)))), { shot: bow === "W11" ? "arrow3" : bow === "W12" ? "bolt" : "storm", el: bow === "B10" ? "wind" : null });
AB("W10+W11", "팔활", "W11", ["quick.1", "fin.shot", "fin.upper"], "volley");
AB("W10+W12", "팔쇠뇌", "W12", ["fin.shot", "quick.0", "fin.lunge"], "dashFlurry");
AB("W10+B10", "폭풍 팔활", "B10", ["quick.1", "fin.shot", "fin.upper"], "volley");

// 쏘는 무기끼리 · 마력 활 · 마도장: 활 동작 순서가 바뀌고 쏠 때마다 덧붙는 발사가 있다
const SH = (k, name, base, hits, sp, grid, shot, o = {}) => F(k, name, "shot", base === "W14" ? "staff" : "bow", hits, sp, grid, { kind: "shot", base, shot, ...o });
SH("W11+W12", "연노", "W12", ["bow.3", "bow.3", "bow.0"], "volley", ART.free((B) => B.place(P.xbow, 0, 0).place(P.mag, 3, -4).hand(0, 0)), "fan3");
SH("W11+W13", "륜궁", "W11", ["bow.0", "bow.1", "bow.2"], "boomerang", ART.free((B) => B.place(P.bow, 0, 0).place(P.ring, 3, -19).place(P.ring, 3, 19).hand(0, 0)), "disc");
SH("W11+B10", "쌍폭궁", "W11", ["bow.1", "bow.0", "bow.2"], "volley", ART.free((B) => B.place(P.bow, 0, 0).place(recolor(flipX(P.bow), "stormwood"), -6, 0).hand(0, 0)), "storm", { el: "wind" });
SH("W12+W13", "륜 쇠뇌", "W12", ["bow.3", "bow.0", "bow.3"], "boomerang", ART.free((B) => B.place(P.xbow, 0, 0).place(P.ring, 22, -1).hand(0, 0)), "disc");
SH("W12+B10", "폭풍 쇠뇌", "W12", ["bow.3", "bow.1", "bow.3"], "volley", ART.free((B) => (B.place(recolor(P.xbow, "storm"), 0, 0).hand(0, 0), B.place(P.feather, 12, -7))), "storm", { el: "wind" });
SH("W13+B10", "폭풍륜", "W11", ["bow.0", "bow.2", "bow.1"], "boomerang", ART.free((B) => (B.place(recolor(P.ring, "storm"), 0, 0).hand(-5, 0), B.place(P.feather, -6, -6), B.place(flipX(P.feather), 7, 7))), "disc", { el: "wind" });
SH("W11+W14", "마궁", "W11", ["bow.1", "fin.cast", "bow.2"], "runeField", ART.free((B) => B.place(P.bow, 0, 0).place(P.orb, -2, 0).hand(0, 0)), "arcane", { el: "arcane" });
SH("W11+W15", "주문궁", "W11", ["bow.2", "bow.1", "fin.pages"], "skyRain", ART.free((B) => B.place(recolor(P.bow, "violetwood"), 0, 0).place(P.tinybook, -10, 4).hand(0, 0)), "pages", { el: "arcane" });
SH("W12+W14", "마노", "W12", ["bow.3", "fin.cast", "bow.0"], "runeField", ART.free((B) => B.place(P.xbow, 0, 0).butt(flipX(P.orb), 0).hand(0, 0)), "arcane", { el: "arcane" });
SH("W12+W15", "주문 쇠뇌", "W12", ["bow.0", "bow.3", "fin.pages"], "volley", ART.free((B) => B.place(recolor(P.xbow, "violet"), 0, 0).place(P.tinybook, 4, 6).hand(0, 0)), "pages", { el: "arcane" });
SH("W13+W14", "마력륜", "W14", ["staff.0", "staff.1", "staff.2"], "boomerang", ART.free((B) => B.place(recolor(P.ring, "violet"), 0, 0).place(P.orb, -5, 0).hand(-5, 0)), "disc", { el: "arcane" });
SH("W13+W15", "주문륜", "W14", ["staff.1", "staff.0", "staff.2"], "runeField", ART.free((B) => B.place(recolor(P.ring, "violet"), 0, 0).place(P.tinybook, -3, -3).hand(-5, 0)), "pages", { el: "arcane" });
SH("W14+W15", "마도장", "W14", ["staff.0", "staff.2", "staff.1"], "runeField", ART.free((B) => B.place(P.sshaft, 0, 0).place(P.book, 1, 0).hand(-16, 0)), "pages", { el: "arcane" });
SH("W14+B10", "마력 폭풍궁", "W11", ["bow.2", "bow.0", "bow.1"], "runeField", ART.free((B) => B.place(recolor(P.bow, "stormwood"), 0, 0).place(P.orb, -2, 0).place(flipX(P.feather), -9, -19).place(flipY(flipX(P.feather)), -9, 19).hand(0, 0)), "arcane", { el: "wind" });
SH("W15+B10", "주문 폭풍궁", "W11", ["bow.0", "bow.1", "bow.0"], "skyRain", ART.free((B) => B.place(recolor(P.bow, "stormwood"), 0, 0).place(P.tinybook, -10, 4).place(flipX(P.feather), -9, -19).place(flipY(flipX(P.feather)), -9, 19).hand(0, 0)), "pages", { el: "wind" });

// ── 2판 줄 덮어쓰기 (12/13 저녁): 채찍 줄 — 쌍마다 다른 무기 (fusion/ww09.js) ──
Object.assign(T, row09(P), row01(P), row02(P), row03(P), row04(P), row05(P), row06(P), row07(P), row08(P), row10(P), row11(P), row12(P), row13(P), row15(P));

// ── 만들기: 위력 · 속도 · 원형 · 설명 ──
const GRIP_BASE = { "1h": "W01", "2h": "W02", pole: "W05", claw: "W01", bow: "W11", staff: "W14" };
const GRIP_POW = { "1h": 1, "2h": 1.35, pole: 1.15, bow: 1, staff: 0.9 };
const GRIP_SPD = { "1h": 1.05, "2h": 0.9, pole: 0.95, bow: 1, staff: 1 };
const FIN = new Set(["fin.leap", "fin.upper", "fin.cross", "fin.throw", "fin.lunge", "fin.twirl", "fin.spin", "fin.shot", "fin.cast", "fin.pages", "snake.2", "meteor.1", "meteor.2", "two.2", "axe.2", "halb.2", "kusari.3", "reap.1", "thrust.2"]);
const ARTWORD = {
  snake: "날이 마디로 갈라져 속 사슬로 이어진 검", chain: "사슬 끝에 무게를 단 무기", pole: "긴 장대 끝에 두 머리를 단 무기", blades: "두 날을 한 자루로 벼린 검", heads: "날과 머리를 한 몸에 단 무기",
  claw: "주먹 앞으로 날을 뻗은 권갑", bowblade: "코등이에 활대를 단 근접 무기", ringblade: "코등이에 고리 날을 두른 무기", spellblade: "날에 마력이 서린 무기", spellfist: "마력이 서린 권갑", armbow: "팔뚝에 활대를 단 권갑", shot: "쏘는 무기를 둘 합친 것",
};
const ROPEWORD = { snakecord: "날이 마디로 갈라져 가죽 힘줄로 이어진 검 (자루 끝에 가죽 술)", snakechain: "날이 마디로 갈라져 쇠사슬로 이어진 검 (끝에 갈고리)", chaincord: "가죽 손잡이에 꼰 가죽줄, 줄 끝에 머리를 단 무기", chainchain: "손에 낫을 쥐고, 낫 자루 끝 쇠사슬에 머리를 단 무기" };
const SHOTWORD = { arrow3: "화살 셋이 부채꼴로", bolt: "무거운 볼트가 줄지은 적을 꿰뚫으며", storm: "바람 화살이 지나는 적을 밀어내며", arcane: "마력탄이 가까운 적을 쫓아", pages: "책장 넷이 부채꼴로", disc: "작은 원반이 날아갔다 되돌아오며", fan3: "볼트 셋이 연달아" };
export const WW_FORM = {};
for (const [key, f] of Object.entries(T)) {
  const n = f.hits.length, pw = GRIP_POW[f.grip] ?? 1;
  const pows = f.pows ?? f.hits.map((h, i) => +((FIN.has(h) || i === n - 1 ? 1.7 : 1) * pw * (n > 3 ? 0.85 : 1)).toFixed(2));
  const [spN, spD] = SPA[f.sp];
  const shotD = f.shot && f.kind === "shot" ? (["W11", "W12", "B10"].includes(f.base) ? ` 쏠 때마다 ${f.shot === "arrow3" || f.shot === "fan3" || f.shot === "bolt" ? "" : f.base === "W12" ? "볼트 대신 " : "화살 대신 "}${SHOTWORD[f.shot]} 나간다.` : ` 쏠 때마다 ${SHOTWORD[f.shot]} 덧붙어 나간다.`) : f.shot && f.hits.includes("fin.shot") ? ` 덧붙은 활로 쏘는 타에는 ${SHOTWORD[f.shot]} 나간다.` : "";
  const art = f.rope ? ROPEWORD[f.cls + f.rope] : ARTWORD[f.cls], desc = f.desc ?? `${art}. ${f.hits.map((h) => PRIM[h]).join(" → ")}.${shotD} 특수 「${spN}」: ${spD}`;
  // 사슬 무기를 휘두를 때 따로 찍을 부품 (flexwpn.js): 손잡이(손 자리 = 붙는 점에서 hoff칸 뒤) · 끝 머리
  const flex = f.flex ? { ...f.flex, head: f.flex.head && recolor(f.flex.head, f.mat ?? MAT_OF(...key.split("+"))) } : f.kind === "chain" ? { grip: f.rope === "cord" ? P.whipH : P.kama, hoff: f.rope === "cord" ? 9 : 4, head: recolor(HEAD_ART[f.head] ?? HEAD[f.head], f.mat ?? MAT_OF(...key.split("+"))), tip: f.head === "feather" ? recolor(P.arrowhead, "storm") : null, rope: f.rope } : null;
  WW_FORM[key] = { ...f, key, desc, flex, pows, spd: f.spd ?? GRIP_SPD[f.grip] ?? 1, base: f.base ?? (f.kind === "chain" ? "W07" : f.kind === "whip" ? "W09" : GRIP_BASE[f.grip]), kind: f.kind ?? "rigid", mat: f.mat ?? MAT_OF(...key.split("+")) ?? "steel", spN, spD };
}
// 견본 셋은 손으로 찍은 그림 · 손본 설명 그대로 (12/13 사용자 OK)
WW_FORM["W01+W09"].grid = snakeGrid;
WW_FORM["W05+W06"].grid = halberdGrid;
WW_FORM["W07+W16"].grid = meteorGrid;
WW_FORM["W01+W09"].desc = "장검의 날이 다섯 마디로 갈라져 속 사슬로 이어진 검. 두 번은 곧은 검으로 베고, 세 번째에 날이 풀려 채찍처럼 멀리 후려친 뒤 다시 한 자루로 맞물린다. 특수 「뱀 회오리」: 날을 풀어 머리 위로 두 바퀴 휘돌려 둘레를 모두 베고, 마지막에 앞으로 길게 뻗어 꿰뚫는다";
WW_FORM["W05+W06"].desc = "창끝 아래에 반달 도끼날, 위에 갈고리 미늘을 단 장대 무기. 멀리 찌르고 → 미늘로 걸어 내 앞으로 끌어당기고 → 머리 위에서 도끼날로 내려찍어 땅을 쪼갠다. 특수 「걸어 메치기」: 멀리 있는 적을 미늘로 걸어 공중으로 끌어 올린 뒤 도끼날로 땅에 메친다";
WW_FORM["W07+W16"].desc = "사슬 끝에 가시 쇠공을 단 무기. 쇠공을 옆으로 크게 돌려 치고 → 머리 위로 넘겨 앞 땅을 내리찍어 둘레를 흔들고 → 머리 위에서 두 바퀴 돌려 앞으로 곧게 던졌다 감아 들인다. 특수 「유성 낙하」: 쇠공을 하늘 높이 던져 올려 겨눈 자리에 운석처럼 떨어뜨린다";
Object.assign(WW_FORM["W01+W09"], { pows: [1, 1.1, 1.8], spd: 1 });
Object.assign(WW_FORM["W05+W06"], { pows: [0.9, 1.1, 2.1], spd: 0.95 });
Object.assign(WW_FORM["W07+W16"], { pows: [1.1, 1.6, 1.9], spd: 0.9 });
Object.assign(WW_FORM["W07+W16"], { spN: "유성 낙하", spD: "쇠공을 하늘 높이 던져 올려 겨눈 자리에 운석처럼 떨어뜨린다" });
export const formOf = (key) => (key ? WW_FORM[key] ?? null : null);

// ── 견본 셋 손 그림 ──
function blank(w, h) { return Array.from({ length: h }, () => Array(w).fill(".")); }
function put(g, x, y, c) { y >= 0 && y < g.length && x >= 0 && x < g[0].length && (g[y][x] = c); }
function stamp(g, x0, y0, rows) { rows.forEach((r, y) => [...r].forEach((c, x) => c !== " " && c !== "." && put(g, x0 + x, y0 + y, c))); }
function snakeGrid() {
  const g = blank(42, 12);
  stamp(g, 0, 0, ["...........xy", "...x.......yz", "..xyx......yz", "..yzy......yz2", ".xyzzxbababyz2", "..yzyybcbcbyz3", "..zyzydcdcdyz3", "...z.......yz3", "...........zz"]);
  const Q = ["1...", "21..", "W111", "2445", "4544", "3554", "3222"];
  for (let i = 0; i < 5; i++) { const x = 14 + i * 5; stamp(g, x, 1, Q); put(g, x + 4, 5, "5"); }
  stamp(g, 38, 3, ["1..", "22.", "41W", "33.", "3.."]);
  return { rows: g.map((r) => r.join("")), hand: [8, 5] };
}
function halberdGrid() {
  const g = blank(62, 22);
  stamp(g, 0, 8, [".24eefeeeeeeeababababafeeeeefeeeeeeefeeeeeee", ".34ffffbfffffcbcbcbcbcfbffffffbfbbfffbffffff", ".34ccdcdcdccccdcdcdcdcddcdccdcdcccdcdccdcccc"]);
  stamp(g, 42, 6, ["....1.............", "..y1y1....11......", "y4344431111111....", "24344432W11W11W11W", "34344433333333....", "..y3y3....33......", "....3............."]);
  stamp(g, 39, 1, ["21....", "3321..", "..4321", "...432", "....43", "....44"]);
  stamp(g, 43, 11, ["4333.......", "43334......", "432234.....", "4322234....", "43222234...", "432221234..", "4322212223.", "41111111113", ".4W111W11W."]);
  return { rows: g.map((r) => r.join("")), hand: [17, 9] };
}
function meteorGrid() {
  const g = blank(32, 17);
  stamp(g, 0, 6, [".bab.", "ac.cb", "bc.da", ".bab."]);
  for (let i = 0; i < 5; i++) { const x = 5 + i * 3; i % 2 ? stamp(g, x, 7, [".2.", "3.3", ".4."]) : stamp(g, x, 8, ["234"]); }
  const cx = 25, cy = 8;
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d > 5.2) continue; const l = -x - y; put(g, cx + x, cy + y, d > 4.3 ? "5" : l > 4 ? "1" : l > 1 ? "2" : l > -3 ? "3" : "4"); }
  put(g, cx - 2, cy - 2, "W");
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; put(g, Math.round(cx + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6), "2"), put(g, Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7), k % 2 ? "3" : "1"); }
  return { rows: g.map((r) => r.join("")), hand: [2, 7] };
}
