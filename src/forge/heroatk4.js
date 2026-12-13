// 무기+무기 융합 형태 153쌍의 동작 계열 (12/13): 형태마다 타 부품(heroatk·2·3 계열의 타 + 여기 마무리 타 10가지)을 이어 붙인 제 계열
//   계열 이름 = 그림 id "F_<키>" · 점프 · 대시 · 모으기 · 놓음은 쥐는 법(grip) · 갈래(kind)가 정한 몸 계열 것 · 특수 6장은 제 타에서 고른다
//   마무리 타(fin.*)는 한 번 찍고 쥐는 법마다 손을 다시 셈: 한손 = 그대로 · 두손 = 뒷손이 자루 위(-4) · 장대 = 뒷손이 자루 끝(-7)
//   견본 셋(W01+W09 · W05+W06 · W07+W16)은 heroatk3.js의 손으로 찍은 계열이 먼저 (hero.js famOf)
import { seq, seq2, FAMILIES as F1 } from "./heroatk.js";
import { FAMILIES2 } from "./heroatk2.js";
import { FAMILIES3 } from "./heroatk3.js";
import { WW_FORM } from "./fusion/wwform.js";

// ── 마무리 타 10가지: 6장 (0·1 앞 · 2·3 휘두름 · 4 멈춤 · 5 거둠) ──
const FIN = {
  // 몸을 한 바퀴: 뒤로 감았다가 앞 → 등 뒤 → 다시 앞 (무기 sx가 뒤집혀 도는 것처럼)
  spin: [
    { lean: -2, hx: 1, fa: [-4, 1], ba: [0, 4], bf: [-6, 0], w: { a: 0.2, sx: -1, back: 1 } },
    { lean: -3, hx: 1, dy: 2, hd: [-1, 0], fa: [-5, 0], ba: [0, 4], bf: [-7, 0], w: { a: 0.1, sx: -1, back: 1 } },
    { lean: 2, dy: 1, fa: [7, 0], ba: [-2, 3], ff: [7, 1], w: { a: 0.1, sx: 1 } },
    { lean: -1, hx: 1, dy: 2, fa: [-5, 1], ba: [2, 3], bf: [-6, 0], ff: [5, 0], w: { a: 0.15, sx: -1, back: 1 } },
    { lean: 3, dy: 2, fa: [8, 1], ba: [-3, 3], ff: [7, 0], w: { a: 0.25, sx: 1 } },
    { lean: 1, fa: [4, 2], ba: [0, 4], w: { a: 0.6 } },
  ],
  // 웅크렸다 뛰어 머리 위로 → 떨어지며 내려찍기
  leap: [
    { dy: 4, sq: 1, fa: [-2, 2], ba: [1, 4], bf: [-5, 0], w: { a: 0.9, back: 1 } },
    { dy: -2, ty: -1, lean: -1, hx: 1, hd: [-1, -1], fa: [-2, -7], ba: [2, 2], ff: [3, 4], bf: [-2, 3], ft: 0, bt: 0, w: { a: -2.7 } },
    { dy: -1, lean: 2, fa: [5, -5], ba: [0, 3], ff: [4, 3], bf: [-2, 2], ft: 0, bt: 0, w: { a: -0.9 } },
    { lean: 4, dy: 5, sq: 1, fa: [8, 3], ba: [-2, 4], ff: [8, 0], bf: [-7, 0], w: { a: 1.25 } },
    { lean: 4, dy: 5, sq: 1, hd: [1, 1], fa: [7, 4], ba: [-2, 4], ff: [8, 0], bf: [-7, 0], w: { a: 1.3 } },
    { lean: 2, dy: 3, fa: [5, 2], ba: [0, 4], ff: [6, 0], w: { a: 0.7 } },
  ],
  // 낮게 웅크려 무기를 뒤 아래로 → 하늘로 올려 베며 발끝이 뜬다
  upper: [
    { dy: 4, sq: 1, lean: 1, fa: [-1, 5], ba: [2, 4], bf: [-6, 0], w: { a: 2.3, back: 1 } },
    { dy: 5, sq: 1, hx: 1, hd: [0, 1], fa: [-3, 5], ba: [2, 4], bf: [-6, 0], w: { a: 2.6, back: 1 } },
    { lean: 2, dy: 1, fa: [6, 1], ba: [-1, 4], ff: [6, 1], w: { a: 0.2 } },
    { lean: 2, ty: -2, dy: -1, fa: [6, -7], ba: [-1, 3], ff: [6, 0], w: { a: -1.5 } },
    { lean: 1, ty: -2, dy: -2, fa: [4, -8], ba: [0, 3], ff: [5, 2], bf: [-3, 2], ft: 0, w: { a: -1.85 } },
    { lean: 1, fa: [4, 0], ba: [1, 4], w: { a: -0.5 } },
  ],
  // X: 위에서 아래로 한 번(앞 장에서) → 아래에서 위로 한 번
  cross: [
    { lean: -1, hx: 1, fa: [-2, -7], ba: [2, 4], w: { a: -2.4 } },
    { lean: 3, dy: 2, fa: [7, 3], ba: [-2, 4], ff: [6, 0], w: { a: 1.0 } },
    { lean: 2, dy: 2, fa: [5, 4], ba: [-1, 4], ff: [6, 0], w: { a: 2.2, back: 1 } },
    { lean: 3, ty: -1, fa: [7, -5], ba: [-2, 4], ff: [7, 0], w: { a: -1.3 } },
    { lean: 3, ty: -1, fa: [6, -6], ba: [-2, 4], ff: [7, 0], w: { a: -1.6 } },
    { lean: 1, fa: [4, 0], ba: [1, 4], w: { a: -0.4 } },
  ],
  // 머리 뒤로 감아 던진다 — 3·4장은 빈손을 뻗은 채 (날아가는 무기는 flexwpn.js) · 5장에서 받음
  throw: [
    { lean: -1, hx: 1, fa: [-3, -6], ba: [3, 3], bf: [-6, 0], w: { a: -2.5 } },
    { lean: -3, hx: 1, hd: [-1, 0], fa: [-5, -5], ba: [4, 2], bf: [-7, 0], w: { a: -2.9 } },
    { lean: 3, fa: [8, -3], ba: [-2, 3], ff: [7, 1], w: { a: -0.3 } },
    { lean: 4, dy: 1, fa: [10, -1], ba: [-3, 3], ff: [8, 0], w: { a: 0 } },
    { lean: 3, dy: 1, fa: [9, 0], ba: [-3, 3], ff: [8, 0], w: { a: 0 } },
    { fa: [5, -3], ba: [0, 4], w: { a: -0.8 } },
  ],
  // 뒤로 몸을 감았다가 몸째 던져 깊게 찌름
  lunge: [
    { lean: -2, hx: 1, fa: [-3, 1], ba: [1, 3], bf: [-6, 0], w: { a: 0 } },
    { lean: -3, hx: 1, dy: 2, fa: [-5, 1], ba: [1, 3], bf: [-7, 0], w: { a: 0.05 } },
    { lean: 4, dy: 2, fa: [8, 0], ba: [-3, 2], ff: [9, 0], w: { a: 0 } },
    { lean: 6, dy: 4, sq: 1, fa: [12, 0], ba: [-4, 2], ff: [11, 0], bf: [-8, 0], w: { a: 0 } },
    { lean: 6, dy: 4, sq: 1, fa: [11, 1], ba: [-4, 2], ff: [11, 0], bf: [-8, 0], w: { a: 0.05 } },
    { lean: 2, dy: 2, fa: [5, 1], ba: [0, 4], ff: [6, 0], w: { a: 0.2 } },
  ],
  // 장대를 머리 위에서 눕혀 돌림 → 앞으로 내려침
  twirl: [
    { ty: -1, fa: [2, -8], ba: [3, 1], w: { a: -1.57, sx: 0.3 } },
    { ty: -2, lean: -2, hx: 1, fa: [0, -8], ba: [3, 1], w: { a: -2.9, sx: -1, back: 1 } },
    { lean: 1, ty: -1, fa: [4, -7], ba: [1, 2], w: { a: -1.4, sx: 1 } },
    { lean: 4, dy: 4, sq: 1, fa: [8, 2], ba: [-2, 3], ff: [8, 0], bf: [-7, 0], w: { a: 1.0 } },
    { lean: 4, dy: 4, sq: 1, fa: [7, 3], ba: [-2, 3], ff: [8, 0], bf: [-7, 0], w: { a: 1.1 } },
    { lean: 2, dy: 2, fa: [5, 1], ba: [0, 4], w: { a: 0.5 } },
  ],
  // 반걸음 물러서며 무기를 겨눠 뒷손으로 시위를 당겼다 놓음 (덧붙은 활대)
  shot: [
    { lean: -2, fa: [3, -1], ba: [1, 1], bf: [-6, 0], w: { a: -0.05 } },
    { lean: -2, dy: 1, fa: [5, -1], ba: [-2, -1], bf: [-6, 0], w: { a: -0.05 } },
    { lean: 1, fa: [9, -1], ba: [-4, 0], w: { a: -0.05 } },
    { fa: [9, -1], ba: [-5, 1], w: { a: -0.08 } },
    { lean: -1, fa: [8, 0], ba: [-3, 2], w: { a: -0.1 } },
    { fa: [5, 1], ba: [0, 4], w: { a: 0.3 } },
  ],
  // 무기를 들어 마력을 모았다가 끝을 앞으로 내밀어 쏨
  cast: [
    { lean: -1, ty: -1, fa: [2, -7], ba: [2, 1], w: { a: -1.4 } },
    { lean: -2, ty: -1, hx: 1, fa: [0, -8], ba: [3, 0], w: { a: -1.7 } },
    { lean: 2, fa: [8, -2], ba: [1, -1], ff: [6, 1], w: { a: -0.1 } },
    { lean: 3, dy: 1, fa: [10, -1], ba: [2, -1], ff: [7, 0], w: { a: 0 } },
    { lean: 3, dy: 1, fa: [10, -1], ba: [2, -1], ff: [7, 0], w: { a: 0 } },
    { lean: 1, fa: [5, 0], ba: [1, 4], w: { a: 0.3 } },
  ],
  // 아래에서 위로 부채처럼 쓸어 올림 (책장이 흩어져 날아감)
  pages: [
    { lean: -1, fa: [3, 4], ba: [2, 3], w: { a: 0.7 } },
    { lean: -2, dy: 1, hx: 1, fa: [1, 5], ba: [2, 3], w: { a: 1.0, back: 1 } },
    { lean: 2, fa: [8, 0], ba: [-1, 3], ff: [6, 1], w: { a: -0.4 } },
    { lean: 2, ty: -1, fa: [7, -5], ba: [-1, 2], ff: [6, 0], w: { a: -1.3 } },
    { lean: 2, ty: -1, fa: [6, -6], ba: [-1, 2], ff: [6, 0], w: { a: -1.5 } },
    { lean: 1, fa: [4, 0], ba: [1, 4], w: { a: -0.3 } },
  ],
  // 받아치기 특수: 0·1 = 무기를 세워 막는 자세 · 2 = 되받아 감기 · 3 = 내려 벰 · 4 = 멈춤 · 5 = 거둠
  guard: [
    { lean: -1, dy: 2, fa: [5, -2], ba: [3, 1], bf: [-6, 0], w: { a: -1.35 } },
    { lean: -1, dy: 3, sq: 1, fa: [5, -1], ba: [3, 2], bf: [-6, 0], w: { a: -1.3 } },
    { lean: -2, hx: 1, fa: [-2, -6], ba: [2, 4], bf: [-6, 0], w: { a: -2.5 } },
    { lean: 4, dy: 2, fa: [8, 2], ba: [-3, 3], ff: [8, 0], w: { a: 0.8 } },
    { lean: 4, dy: 3, fa: [7, 3], ba: [-3, 3], ff: [8, 0], w: { a: 1.0 } },
    { lean: 1, fa: [4, 2], ba: [0, 4], w: { a: 0.6 } },
  ],
};
const ONE_B = { ff: [4, 0], bf: [-4, 0], dy: 1 }, TWO_B = { ff: [5, 0], bf: [-5, 0], dy: 2 };
const GRIP_G = { "2h": -4, pole: -7 };
const finFor = (name, grip) => {
  const L = GRIP_G[grip] ? seq2(GRIP_G[grip], TWO_B, FIN[name].map(({ ba, ...o }) => o)) : seq(ONE_B, FIN[name]);
  L[4] = { ...L[4], x: Math.max(L[4].x, L[3].x + 1) }; // overshoot: 멈춤 장이 휘두름 장보다 조금 더 나아가게
  return L;
};
const FIN_CACHE = {};
const ALL = { ...F1, ...FAMILIES2, ...FAMILIES3 };
// 타 부품 → 6장
export function primFrames(prim, grip) {
  const [fam, i] = prim.split(".");
  if (fam === "fin") return (FIN_CACHE[prim + grip] ??= finFor(i, grip));
  return ALL[fam].hits[+i];
}
// 몸 계열 (점프 · 대시 · 모으기 · 놓음)
const bodyOf = (f) => (f.kind === "snake" ? "snake" : f.kind === "chain" ? "kusari" : f.kind === "whip" ? "whip" : f.grip === "staff" ? "staff" : f.grip === "bow" ? "bow" : f.grip === "claw" ? "quick" : f.grip === "2h" ? "two" : f.grip === "pole" ? "thrust" : "one");

// 특수 6장: 특수 갈래(formsp.js)마다 [부품, 장] — 그 갈래의 pose가 이 차례를 쓴다
const SPF = {
  whirlwind: [["fin.spin", 0], ["fin.spin", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["fin.spin", 5]], // 감기 둘 · 앞 · 등 뒤 · 앞 · 거둠
  leapQuake: [["fin.leap", 0], ["fin.leap", 1], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 5]], // 웅크림 · 솟음 · 떨어짐 · 찍음 · 박힘 · 거둠
  launchSlam: [["fin.upper", 1], ["fin.upper", 3], ["fin.upper", 4], ["fin.leap", 1], ["fin.leap", 3], ["fin.leap", 5]], // 웅크림 · 올려 벰 · 뻗음 · 공중 들기 · 메침 · 거둠
  dashFlurry: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.cross", 1], ["fin.cross", 3], ["fin.lunge", 5]], // 감기 · 꿰뚫기 · 뻗음 · 털기 둘 · 거둠
  counter: [["fin.guard", 0], ["fin.guard", 1], ["fin.guard", 2], ["fin.guard", 3], ["fin.guard", 4], ["fin.guard", 5]],
  boomerang: [["fin.throw", 0], ["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]], // 감기 둘 · 던짐 · 빈손 둘 · 받음
  skyRain: [["fin.cast", 1], ["fin.cast", 0], ["fin.upper", 4], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 5]], // 들기 둘 · 하늘로 · 앞을 겨눔 둘 · 거둠
  volley: [["fin.shot", 0], ["fin.shot", 1], ["fin.shot", 2], ["fin.shot", 3], ["fin.shot", 4], ["fin.shot", 5]],
  runeField: [["fin.twirl", 1], ["fin.twirl", 3], ["fin.twirl", 4], ["fin.cast", 3], ["fin.cast", 4], ["fin.twirl", 5]], // 들기 · 꽂기 · 박힘 · 맥박 둘 · 거둠
  snakeSpin: [["snake.2", 1], ["fin.spin", 2], ["fin.spin", 3], ["snake.2", 3], ["snake.2", 4], ["snake.2", 5]], // 듦 · 휘돌림 둘 · 뻗음 둘 · 거둠
  snakeHook: [["snake.2", 1], ["snake.2", 3], ["snake.2", 4], ["fin.lunge", 0], ["fin.cross", 3], ["snake.2", 5]], // 감기 · 던짐 · 뻗음 · 잡아챔 · 조임 · 거둠
  hookSlam: "halb", // 미늘창 특수 장 그대로: 걸기 · 잡아챔 · 넘김 · 메침 · 박힘
  meteorDrop: "meteor", // 유성추 특수 장: 돌림 둘 · 던져 올림 · 겨눔 · 끌어 들임
  chainSweep: [["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.2", 0], ["kusari.2", 5]], // 머리 위로 돌림 (2~4 · 0 번갈아) · 거둠
  ropeDart: [["kusari.3", 0], ["kusari.3", 1], ["kusari.3", 2], ["kusari.3", 3], ["kusari.3", 4], ["kusari.3", 5]], // 감기 둘 · 던짐 둘 · 당김 · 거둠
  // 2판 채찍 줄 (formsp2.js)
  ribbonStorm: [["kusari.2", 1], ["fin.spin", 2], ["fin.spin", 3], ["kusari.3", 3], ["kusari.3", 4], ["kusari.3", 5]], // 듦 · 돌기 둘 · 세 갈래 후려침 둘 · 거둠
  fangOrbit: [["kusari.2", 1], ["fin.spin", 2], ["fin.spin", 3], ["kusari.3", 3], ["kusari.3", 4], ["fin.lunge", 5]], // 듦 · 돌개 둘 · 던짐 · 묶음 · 뽑음
  flickFan: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["thrust.1", 3], ["fin.lunge", 3], ["fin.lunge", 5]], // 감기 · 튕겨 찌르기 (위 · 아래)
  harpoon: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["halb.1", 3], ["fin.leap", 3], ["fin.throw", 5]], // 감기 · 던짐 · 빈손 · 당김 · 내리꽂음 · 거둠
  axeTether: [["fin.throw", 1], ["fin.throw", 3], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.throw", 5]], // 감기 · 던짐 · 날아감 · 차기 · 착지 · 거둠
  thresh: [["meteor.1", 0], ["meteor.1", 1], ["meteor.1", 2], ["meteor.1", 3], ["meteor.1", 4], ["meteor.1", 5]], // 넘김 · 찍음 (장대 도리깨질)
  lassoSpin: [["halb.0", 3], ["fin.twirl", 0], ["fin.twirl", 1], ["fin.throw", 3], ["fin.throw", 4], ["fin.twirl", 5]], // 걸기 · 머리 위 두 바퀴 · 던짐 · 거둠
  thunderCrack: [["whip.2", 1], ["whip.0", 3], ["whip.1", 3], ["whip.2", 3], ["whip.2", 4], ["whip.2", 5]], // 감기 · 튕김 셋 · 거둠
  grappleFist: [["fin.shot", 2], ["fin.shot", 3], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 5]], // 쏨 · 날아감 · 내리꽂는 주먹 · 거둠
  tetherVolley: [["fin.shot", 0], ["fin.shot", 1], ["fin.shot", 2], ["fin.shot", 3], ["halb.1", 3], ["fin.shot", 5]], // 겨눔 · 쏨 · 끈을 당김
  pinShot: [["fin.shot", 0], ["fin.shot", 1], ["fin.shot", 2], ["fin.shot", 3], ["fin.shot", 4], ["fin.shot", 5]],
  bolaBind: [["meteor.2", 0], ["meteor.2", 1], ["meteor.2", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]], // 돌림 둘 · 던짐 · 빈손
  slingMeteor: [["fin.twirl", 1], ["fin.twirl", 0], ["fin.twirl", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.twirl", 5]], // 돌림 · 던짐
  ribbonBind: [["fin.cast", 1], ["fin.cast", 0], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 4], ["fin.cast", 5]], // 듦 · 끈 날림 · 묶음
  ironWheel: [["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.2", 0], ["kusari.2", 5]], // 앞에서 돌림 · 거둠
  fireLasso: [["whip.2", 1], ["whip.2", 2], ["whip.2", 3], ["whip.2", 4], ["whip.2", 4], ["whip.2", 5]], // 던짐 · 조임
  whipTornado: [["whip.2", 1], ["whip.1", 1], ["whip.0", 1], ["whip.2", 3], ["whip.2", 4], ["whip.2", 5]], // 머리 위 돌림 · 보냄
  // 3판 장검 줄 (formsp3.js)
  crossVerdict: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.1", 3], ["two.1", 4], ["two.2", 5]], // 모음 · 듦 · 세로 · 가로 · 멈춤 · 거둠
  waveCleave: [["two.1", 1], ["two.1", 3], ["two.0", 1], ["two.0", 3], ["two.2", 3], ["two.2", 5]], // 휩쓸기 (아래 · 위) · 내려찍기 · 거둠
  combBreak: [["fin.guard", 0], ["fin.guard", 1], ["fin.guard", 0], ["quick.2", 3], ["quick.2", 4], ["quick.2", 5]], // 세움 · 비틀어 벰 · 거둠
  pierceTriple: [["thrust.0", 1], ["thrust.0", 3], ["thrust.1", 3], ["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 5]],
  moonVault: [["halb.2", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["reap.1", 3], ["reap.1", 5]], // 짚기 · 공중 돌기 · 휩쓸기 · 거둠
  butcher: [["axe.0", 1], ["axe.0", 3], ["one.0", 3], ["axe.2", 3], ["axe.2", 4], ["axe.2", 5]],
  ravenBeak: [["halb.0", 3], ["halb.1", 3], ["halb.2", 1], ["halb.2", 3], ["halb.0", 3], ["halb.2", 5]], // 걸기 · 끌어내림 · 듦 · 망치 · 송곳 · 거둠
  harvestMarch: [["reap.1", 1], ["reap.1", 3], ["reap.0", 1], ["reap.1", 4], ["reap.1", 4], ["reap.1", 5]],
  scissorKatar: [["fin.lunge", 1], ["quick.0", 3], ["quick.1", 3], ["fin.cross", 1], ["fin.cross", 3], ["fin.cross", 5]], // 파고듦 · 찌르기 둘 · 벌림 · X · 거둠
  plantedBlades: [["fin.shot", 0], ["fin.shot", 1], ["fin.shot", 2], ["fin.shot", 3], ["fin.shot", 4], ["fin.shot", 5]],
  bayonetCharge: [["fin.shot", 1], ["fin.shot", 2], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.shot", 3], ["fin.shot", 5]], // 쏨 · 돌진 · 코앞 발사 · 거둠
  crescentCross: [["fin.throw", 0], ["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]],
  runeCarve: [["one.0", 1], ["one.0", 3], ["one.1", 3], ["one.2", 3], ["fin.cast", 3], ["fin.cast", 5]], // 세 번 벰 · 룬 터뜨림 · 거둠
  oathBlades: [["fin.cast", 0], ["fin.cast", 1], ["one.1", 3], ["one.0", 3], ["one.2", 3], ["fin.cast", 5]], // 부름 · 검 보낼 때마다 휘두름 · 거둠
  emberWave: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 4], ["two.2", 5]], // 듦 · 내리꽂음 · 박힘
  vacuumCut: [["one.1", 0], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.cross", 3], ["fin.cross", 4], ["one.1", 5]], // 멈춤 · 지나감 · 칼자국 · 거둠
  // 4판 대검 줄 (formsp4.js)
  highlandCharge: [["two.1", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.upper", 3], ["fin.upper", 4], ["two.2", 5]], // 듦 · 내달림 · 퍼 올림 · 거둠
  sevenBranch: [["fin.cast", 0], ["fin.cast", 1], ["fin.upper", 4], ["fin.upper", 3], ["fin.cast", 1], ["two.2", 5]], // 듦 · 치켜듦 (번개) · 거둠
  pataSpiral: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.spin", 2], ["fin.spin", 3], ["fin.lunge", 4], ["fin.lunge", 5]],
  crescentMoon: [["fin.twirl", 0], ["fin.twirl", 1], ["fin.twirl", 3], ["fin.twirl", 4], ["fin.twirl", 4], ["fin.twirl", 5]],
  guillotine: [["fin.leap", 0], ["fin.leap", 1], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 5]],
  wedgeWall: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 4], ["two.2", 5]],
  harpeReap: [["reap.0", 1], ["reap.0", 3], ["fin.upper", 4], ["two.2", 3], ["two.1", 3], ["two.1", 5]], // 걸기 · 넘김 · 메침 · 돌아 벰 · 거둠
  swordToss: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["quick.0", 3], ["quick.1", 3], ["fin.upper", 4]], // 던짐 · 달림 · 주먹 둘 · 뽑아 올림
  greatArrow: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  ballista: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  sawGrind: [["two.1", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["thrust.0", 3], ["two.1", 4], ["two.1", 5]], // 듦 · 내밀어 갈기 · 거둠
  spectralBlade: [["fin.cast", 0], ["fin.cast", 1], ["fin.upper", 4], ["two.2", 3], ["two.2", 4], ["two.2", 5]],
  sealBreak: [["fin.cast", 3], ["fin.cast", 4], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 5]], // 진 펼침 · 뛰어듦 · 찍음 · 거둠
  chainYank: [["fin.throw", 1], ["fin.throw", 2], ["halb.1", 3], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 5]], // 던짐 · 당김 · 날아감 · 찍음 · 거둠
  eruption: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 4], ["two.2", 5]],
  typhoonCut: [["fin.spin", 0], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["two.1", 3], ["two.1", 5]],
  // 5판 쌍단검 줄 (formsp5.js)
  drillSpin: [["fin.lunge", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["fin.leap", 3], ["fin.leap", 5]],
  riposte: [["fin.guard", 0], ["fin.guard", 1], ["fin.lunge", 3], ["quick.0", 3], ["fin.lunge", 4], ["fin.lunge", 5]],
  javelinRain: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 2], ["fin.throw", 4], ["fin.throw", 5]],
  tomahawkRain: [["fin.leap", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 2], ["fin.leap", 2], ["fin.leap", 5]],
  chiselDrive: [["thrust.0", 1], ["thrust.0", 3], ["axe.0", 1], ["axe.0", 3], ["axe.0", 4], ["axe.0", 5]], // 박음 · 망치 듦 · 내리침 · 거둠
  karambitWeave: [["quick.1", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["quick.2", 3], ["quick.2", 4], ["quick.2", 5]],
  tigerPounce: [["fin.leap", 1], ["quick.0", 3], ["quick.1", 3], ["quick.2", 3], ["fin.upper", 1], ["fin.leap", 5]],
  rollShot: [["fin.lunge", 0], ["bow.0", 1], ["bow.0", 2], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]],
  hiddenBlade: [["bow.3", 0], ["bow.3", 2], ["bow.3", 3], ["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 5]],
  shurikenStorm: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 2], ["fin.throw", 4], ["fin.throw", 5]],
  shadowClones: [["fin.cast", 0], ["fin.cast", 1], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 4], ["fin.cast", 5]],
  talismanBurst: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 5]],
  twinChains: [["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.3", 3], ["kusari.3", 5]],
  emberDash: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 1], ["fin.lunge", 4], ["fin.lunge", 4], ["fin.lunge", 5]],
  galeChain: [["fin.lunge", 1], ["fin.cross", 1], ["fin.cross", 3], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 5]],
  // 6판 레이피어 줄 (formsp6.js)
  fleche: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 4], ["fin.lunge", 4], ["fin.lunge", 5]],
  lanceCharge: [["thrust.0", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["thrust.1", 3], ["thrust.1", 4], ["thrust.0", 5]],
  bardicheDrag: [["reap.0", 1], ["reap.0", 3], ["halb.1", 3], ["fin.upper", 3], ["fin.upper", 4], ["halb.1", 5]],
  armorPick: [["axe.0", 1], ["axe.0", 2], ["axe.0", 2], ["axe.0", 3], ["axe.0", 4], ["axe.0", 5]],
  legHook: [["halb.0", 3], ["halb.1", 3], ["halb.2", 1], ["halb.2", 3], ["halb.2", 4], ["halb.2", 5]],
  thousandJabs: [["quick.0", 1], ["quick.0", 3], ["quick.1", 3], ["quick.0", 4], ["fin.lunge", 3], ["fin.lunge", 5]],
  snipe: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  repeaterBurst: [["bow.3", 0], ["bow.3", 2], ["bow.3", 3], ["bow.0", 3], ["bow.3", 4], ["bow.3", 5]],
  drillPierce: [["thrust.0", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 5]],
  constellation: [["thrust.0", 1], ["thrust.0", 3], ["thrust.1", 3], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 5]],
  signature: [["one.1", 1], ["one.1", 3], ["one.0", 3], ["one.2", 3], ["fin.cast", 3], ["fin.cast", 5]],
  dartWhirl: [["kusari.3", 1], ["kusari.3", 3], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.3", 5]],
  phoenixLunge: [["fin.lunge", 1], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 4], ["fin.lunge", 4], ["fin.lunge", 5]],
  windTunnel: [["thrust.0", 1], ["thrust.0", 3], ["thrust.0", 4], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 5]],
  pikeWall: [["thrust.0", 1], ["thrust.0", 3], ["thrust.0", 4], ["thrust.0", 3], ["thrust.2", 4], ["thrust.2", 5]], // 버팀 · 찌름 둘 · 밀어냄
  goedendag: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["thrust.1", 4], ["thrust.1", 5]], // 들기 · 내리침 · 꿰찌름
  figureEight: [["reap.0", 1], ["reap.0", 3], ["reap.1", 3], ["halb.2", 3], ["thrust.2", 4], ["thrust.2", 5]],
  springSpear: [["quick.0", 1], ["quick.0", 3], ["quick.0", 4], ["quick.1", 3], ["quick.1", 4], ["quick.1", 5]], // 겨눔 · 사출 · 되감기 · 주먹
  atlatlVolley: [["thrust.0", 1], ["fin.twirl", 1], ["fin.twirl", 2], ["fin.lunge", 3], ["fin.lunge", 4], ["thrust.0", 5]], // 겨눔 · 젖힘 · 던짐 · 거둠
  spearBolt: [["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5], ["bow.3", 5]],
  moonSpade: [["halb.0", 1], ["halb.0", 3], ["fin.twirl", 2], ["reap.1", 3], ["reap.1", 4], ["reap.1", 5]], // 걸어 밀기 · 돌기 · 퍼 올림
  tridentBolt: [["thrust.0", 1], ["fin.cast", 1], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 4], ["fin.cast", 5]], // 치켜듦
  warBanner: [["halb.2", 1], ["halb.2", 2], ["halb.2", 3], ["halb.2", 4], ["halb.2", 4], ["halb.2", 5]], // 꽂기
  pinChain: [["kusari.3", 1], ["kusari.3", 3], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 5]], // 던짐 · 날아감 · 짓밟음 · 거둠
  flameJavelin: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 4], ["fin.throw", 5]],
  labrysSpin: [["axe.0", 1], ["fin.spin", 1], ["fin.spin", 2], ["fin.spin", 3], ["axe.0", 3], ["axe.0", 5]], // 돌기 · 내려찍음
  poleaxeCombo: [["two.2", 1], ["two.2", 3], ["halb.1", 3], ["thrust.1", 3], ["thrust.1", 4], ["thrust.1", 5]], // 망치 · 걸기 · 송곳
  beardHook: [["halb.1", 1], ["halb.1", 3], ["fin.upper", 3], ["fin.upper", 4], ["axe.0", 3], ["axe.0", 5]], // 걸기 · 넘김 · 돌아 내려찍음
  bearMaul: [["quick.0", 1], ["quick.0", 3], ["quick.1", 3], ["two.2", 2], ["two.2", 3], ["two.2", 5]], // 할퀴기 · 두 주먹
  franciscaBounce: [["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]],
  cleaveBolt: [["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5], ["bow.3", 5]],
  wheelRoll: [["fin.twirl", 1], ["fin.twirl", 2], ["axe.1", 3], ["axe.1", 4], ["axe.1", 4], ["axe.1", 5]], // 풀기 · 굴림 · 기다림 · 받음
  runeSplitter: [["axe.0", 1], ["axe.0", 2], ["axe.0", 3], ["axe.0", 3], ["fin.cast", 4], ["axe.0", 5]],
  verdict: [["fin.cast", 1], ["fin.cast", 3], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 5]], // 판결 · 도끼 내리침
  axeReel: [["kusari.3", 1], ["kusari.3", 3], ["meteor.1", 1], ["meteor.1", 2], ["meteor.1", 3], ["kusari.3", 5]], // 던짐 · 휘두름 · 거둠
  magmaSplit: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 3], ["two.2", 4], ["two.2", 5]],
  galeDrop: [["axe.1", 1], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 4], ["fin.leap", 5]], // 회오리 · 날아오름 · 공중 베기 · 내려찍음
  quakeTriple: [["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 4], ["two.2", 5]], // 들기 · 내리침 · 박힘
  lucerneVault: [["halb.2", 1], ["fin.leap", 1], ["fin.leap", 2], ["two.2", 3], ["two.2", 4], ["two.2", 5]], // 짚기 · 넘기 · 내려찍음
  pileBunker: [["quick.0", 1], ["quick.0", 2], ["quick.0", 3], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 5]], // 채움 · 터뜨림
  pelletBarrage: [["bow.0", 1], ["bow.0", 2], ["bow.0", 3], ["bow.1", 3], ["bow.1", 4], ["bow.1", 5]],
  boulderShot: [["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5], ["bow.3", 5]],
  hammerThrow: [["fin.spin", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["fin.throw", 3], ["fin.throw", 5]], // 세 바퀴 · 놓음 · 받음
  anvilDrop: [["two.2", 0], ["fin.cast", 1], ["fin.cast", 3], ["two.2", 3], ["two.2", 4], ["two.2", 5]], // 치켜듦 · 내려침
  gavelOrder: [["two.2", 0], ["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 5]],
  forgeStrike: [["two.2", 0], ["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 5]],
  vacuumSlam: [["fin.leap", 1], ["fin.leap", 2], ["fin.leap", 3], ["fin.leap", 4], ["two.2", 4], ["fin.leap", 5]], // 뛰기 · 내려찍음 · 다시 내려침
  reaperWaltz: [["fin.spin", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["reap.1", 3], ["reap.1", 5]], // 두 바퀴 · 거둠
  harvestClaw: [["quick.0", 1], ["quick.0", 3], ["quick.0", 4], ["quick.1", 4], ["fin.upper", 4], ["fin.upper", 5]], // 움켜쥠 · 긁기 · 내던짐
  crescentReturn: [["bow.0", 0], ["bow.0", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["bow.0", 5]], // 떼기 · 던짐
  sickleTrap: [["bow.3", 0], ["bow.3", 3], ["bow.0", 3], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]], // 덫 셋
  sickleOrbit: [["fin.spin", 0], ["fin.spin", 1], ["fin.spin", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]], // 풀어 놓음
  soulHarvest: [["reap.0", 0], ["reap.0", 1], ["reap.0", 3], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 5]], // 거둠 · 모음 · 터뜨림
  ledgerBind: [["fin.pages", 1], ["fin.pages", 2], ["fin.pages", 3], ["reap.0", 1], ["reap.0", 3], ["reap.0", 5]], // 감기 · 묶음 · 거둠
  reapLasso: [["kusari.3", 1], ["kusari.3", 3], ["kusari.1", 3], ["kusari.1", 4], ["kusari.0", 3], ["kusari.0", 5]], // 던짐 · 감아 들임 · 거둠
  wildfireReap: [["reap.1", 1], ["reap.1", 3], ["reap.1", 4], ["reap.0", 3], ["reap.0", 4], ["reap.0", 5]], // 앞 · 뒤로 낮게
  galeReap: [["fin.twirl", 0], ["fin.twirl", 1], ["fin.twirl", 2], ["fin.twirl", 1], ["fin.upper", 4], ["fin.upper", 5]], // 휘돌림 · 날려 보냄
  airJuggle: [["fin.upper", 2], ["fin.upper", 4], ["quick.0", 3], ["quick.1", 3], ["fin.leap", 4], ["fin.leap", 5]], // 쳐올림 · 공중 연타 · 내리꽂음
  pointBlank: [["bow.0", 0], ["fin.lunge", 2], ["fin.upper", 4], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]], // 뛰어듦 · 쳐올림 · 쏨
  hookZip: [["bow.3", 0], ["bow.3", 3], ["fin.lunge", 2], ["fin.lunge", 4], ["fin.lunge", 5], ["bow.3", 5]], // 쏨 · 날아감 · 때림
  sawRush: [["quick.0", 0], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 3], ["fin.lunge", 4], ["fin.lunge", 5]], // 밀고 나감 · 밀침
  palmBurst: [["quick.0", 0], ["fin.cast", 1], ["fin.cast", 2], ["fin.cast", 3], ["fin.cast", 4], ["fin.cast", 5]], // 모음 · 밀어 냄
  sealBurst: [["quick.0", 0], ["quick.0", 3], ["quick.1", 3], ["fin.cast", 2], ["fin.cast", 4], ["fin.cast", 5]], // 네 번 · 쥠
  giantSwing: [["kusari.3", 1], ["kusari.3", 3], ["kusari.2", 2], ["kusari.2", 4], ["kusari.0", 4], ["kusari.0", 5]], // 던짐 · 돌림 · 내던짐
  eruptionFist: [["fin.upper", 0], ["fin.leap", 3], ["fin.leap", 4], ["fin.leap", 4], ["fin.leap", 4], ["fin.leap", 5]], // 땅 내리침
  galeDash: [["quick.0", 0], ["fin.lunge", 3], ["fin.lunge", 4], ["quick.1", 3], ["quick.1", 4], ["quick.1", 5]], // 질주 · 돌풍
  pierceDraw: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]], // 당김 · 놓음
  pulleyStream: [["bow.0", 0], ["bow.0", 1], ["bow.0", 2], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]], // 속사
  ricochet: [["bow.0", 0], ["bow.0", 1], ["bow.0", 2], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]],
  starSeekers: [["fin.cast", 0], ["fin.cast", 1], ["bow.1", 2], ["bow.1", 3], ["bow.1", 4], ["bow.1", 5]], // 띄움 · 풀어 놓음
  markedRain: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  bolaShot: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  phoenixArrow: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  cycloneArrow: [["bow.1", 0], ["bow.1", 1], ["bow.1", 2], ["bow.1", 3], ["bow.1", 4], ["bow.1", 5]],
  wallPin: [["bow.3", 0], ["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5]], // 감기 · 쏨
  sawDisc: [["bow.3", 0], ["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5]],
  gravityOrb: [["bow.3", 0], ["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5]],
  autoTurret: [["bow.3", 0], ["fin.upper", 1], ["fin.upper", 2], ["fin.upper", 3], ["fin.upper", 4], ["bow.3", 5]], // 세움
  tripwire: [["bow.0", 0], ["bow.0", 1], ["bow.0", 2], ["bow.0", 3], ["bow.0", 4], ["bow.0", 5]],
  stickyBomb: [["bow.3", 0], ["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.3", 4], ["bow.3", 5]],
  recoilBlast: [["bow.3", 0], ["bow.3", 1], ["bow.3", 2], ["bow.3", 3], ["bow.1", 4], ["bow.1", 5]], // 쏨 · 미끄러짐
  twinRings: [["fin.throw", 0], ["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]],
  planetRings: [["staff.1", 0], ["staff.1", 1], ["staff.1", 2], ["staff.1", 3], ["staff.1", 4], ["staff.1", 5]],
  sealRing: [["staff.0", 0], ["staff.0", 1], ["staff.0", 2], ["staff.0", 3], ["staff.0", 4], ["staff.0", 5]],
  yoyoLift: [["kusari.3", 0], ["kusari.3", 1], ["kusari.3", 2], ["kusari.3", 3], ["kusari.3", 4], ["kusari.3", 5]],
  fireWheel: [["fin.throw", 0], ["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]],
  galeBoomerang: [["fin.throw", 0], ["fin.throw", 1], ["fin.throw", 2], ["fin.throw", 3], ["fin.throw", 4], ["fin.throw", 5]],
  arcaneBeam: [["staff.0", 0], ["staff.0", 1], ["staff.0", 2], ["staff.0", 3], ["staff.0", 4], ["staff.0", 5]],
  timeGlyph: [["staff.2", 0], ["staff.2", 1], ["staff.2", 2], ["staff.2", 3], ["staff.2", 4], ["staff.2", 5]],
  orbMines: [["kusari.2", 0], ["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.2", 5]],
  lavaGeyser: [["staff.2", 0], ["staff.2", 1], ["staff.2", 2], ["staff.2", 3], ["staff.2", 4], ["staff.2", 5]],
  stormEye: [["staff.1", 0], ["staff.1", 1], ["staff.1", 2], ["staff.1", 3], ["staff.1", 4], ["staff.1", 5]],
  summonKnight: [["staff.1", 0], ["staff.1", 1], ["staff.1", 2], ["staff.1", 3], ["staff.1", 4], ["staff.1", 5]],
  pageCyclone: [["kusari.2", 0], ["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.2", 5]],
  fireScript: [["staff.1", 0], ["staff.1", 1], ["staff.1", 2], ["staff.1", 3], ["staff.1", 4], ["staff.1", 5]],
  windSpirit: [["staff.0", 0], ["staff.0", 1], ["staff.0", 2], ["staff.0", 3], ["staff.0", 4], ["staff.0", 5]],
  chainNet: [["kusari.3", 0], ["kusari.3", 1], ["kusari.3", 2], ["kusari.0", 3], ["kusari.0", 4], ["kusari.0", 5]],
  fireCircle: [["kusari.2", 0], ["kusari.2", 1], ["kusari.2", 2], ["kusari.2", 3], ["kusari.2", 4], ["kusari.2", 5]],
  swingLeap: [["kusari.3", 0], ["kusari.3", 1], ["kusari.3", 2], ["fin.upper", 3], ["fin.upper", 4], ["fin.upper", 5]],
  lavaRiver: [["two.2", 0], ["two.2", 1], ["two.2", 2], ["two.2", 3], ["two.2", 4], ["two.2", 5]],
  fireTornado: [["fin.spin", 0], ["fin.spin", 1], ["fin.spin", 2], ["fin.spin", 3], ["fin.spin", 4], ["fin.spin", 5]],
  skyVolley: [["bow.2", 0], ["bow.2", 1], ["bow.2", 2], ["bow.2", 3], ["bow.2", 4], ["bow.2", 5]],
  spiralSpear: [["fin.twirl", 0], ["fin.twirl", 1], ["fin.twirl", 2], ["thrust.2", 3], ["thrust.2", 4], ["thrust.2", 5]], // 돌림 · 보냄 · 꿰뚫음
};
const spFrames = (f) => { const D = SPF[f.sp]; return typeof D === "string" ? ALL[D].special : D.map(([pr, i]) => primFrames(pr, f.grip)[i]); };

export const FAMILIES4 = {}, ART_FAM4 = {}, FAM_PICK4 = {}, FORM_PRIMS = {}, HOLD_ART4 = {};
for (const [key, f] of Object.entries(WW_FORM)) {
  const name = "F_" + key, B = ALL[bodyOf(f)];
  const hits = f.hits.map((h) => primFrames(h, f.grip)), L = hits[hits.length - 1];
  const special = SPF[f.sp] ? spFrames(f) : [L[1], L[3], L[4], hits[0][3], hits[1][3], L[5]];
  // 장은 부품 계열의 장을 그대로 (같은 물건) — hero.js가 같은 장을 한 번만 굽는다 (153쌍이라도 시트가 커지지 않게)
  FAMILIES4[name] = { hits, jump: B.jump, dash: B.dash, charge: B.charge, release: B.release, special };
  ART_FAM4[name] = name;
  FAM_PICK4[name] = hits.map((_, i) => i);
  FORM_PRIMS[name] = f.hits;
  f.kind === "chain" && (HOLD_ART4[name] = { a: 1.2, hand: 1, ready: 0.9 }); // 사슬 무기: 손 아래로 사슬이 늘어지고 끝에 머리
  f.hold && (HOLD_ART4[name] = f.hold);
}
// 형태 계열 → 형태 (flexwpn · formsp가 쓴다)
export const formOfFam = (fam) => (fam?.startsWith?.("F_") ? WW_FORM[fam.slice(2)] ?? null : null);
