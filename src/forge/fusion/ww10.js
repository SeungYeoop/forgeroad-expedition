// 무기+무기 융합 2판 · 주먹 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 가시 철권 · 활팔찌 · 갈고리 쇠뇌권 · 톱니 너클 · 마력 장갑 · 부적 권갑 · 사슬 주먹 · 분화 건틀릿 · 돌풍 너클
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";

const { blank, put, stamp, line, done } = GT;
// 팔뚝 덧대 (x0~x1 · 가운데 y · 반높이 h): 쇠판 겹 + 리벳 + 끝 테두리
const vambrace = (g, x0, x1, y, h, m = {}) => {
  for (let x = x0; x < x1; x++) for (let k = -h; k <= h; k++) {
    const edge = Math.abs(k) === h, c = edge ? "4" : k < -h / 2 ? "2" : k > h / 2 ? "4" : (x - x0) % 5 === 0 ? "4" : "3";
    put(g, x, y + k, m[c] ?? c);
  }
  for (let x = x0 + 2; x < x1 - 1; x += 5) put(g, x, y - h + 1, m.x ?? "x"), put(g, x, y + h - 1, m.x ?? "x");
  for (let k = -h; k <= h; k++) put(g, x1 - 1, y + k, m.y ?? "y");
};
const fistAt = (g, fist, x, y, m) => stamp(g, x, y - 6, m ? fist.rows.map((r) => [...r].map((c) => m[c] ?? c).join("")) : fist.rows);

function spikeKnuckle(fist) {
  const g = blank(36, 22), y = 11;
  vambrace(g, 0, 12, y, 5);
  fistAt(g, fist, 8, y);
  // 주먹 마디마다 앞으로 솟은 가시 넷 + 손등 위 굽은 가시 하나
  for (const yy of [y - 4, y - 1, y + 2, y + 5]) stamp(g, 23, yy - 1, ["4..", "21W", "4.."]);
  stamp(g, 13, y - 9, ["...W", "..1.", ".12.", "322."]);
  return done(g, [10, y]);
}
function bowBracer(bow, fist) {
  const g = blank(30, 46), y = 22;
  stamp(g, 6, 1, bow.rows);
  // 활 손잡이 자리를 주먹이 쥐고, 팔뚝에 화살 세 대를 꽂은 덧대
  vambrace(g, 0, 8, y, 4);
  fistAt(g, { rows: fist.rows.map((r) => r.slice(0, 12)) }, 4, y);
  for (const yy of [y - 3, y, y + 3]) for (let x = 0; x < 6; x++) put(g, x, yy, x === 0 ? "W" : "e");
  return done(g, [10, y]);
}
function grappleXbow(xb, fist) {
  const g = blank(46, 28), y = 16;
  stamp(g, 4, y - 8, xb.rows);
  fistAt(g, { rows: fist.rows.map((r) => r.slice(0, 11)) }, 2, y + 4);
  // 볼트 끝 세 갈래 갈고리 · 개머리에 감긴 밧줄 타래
  stamp(g, 29, y - 4, ["..1W", ".1..", "33W.", "3333W", "33W.", ".1..", "..1W"]);
  for (let a = 0; a < 18; a++) { const q = (a / 18) * Math.PI * 2; put(g, 10 + Math.round(Math.cos(q) * 3), y - 1 + Math.round(Math.sin(q) * 2), a % 3 ? "l" : "m"); }
  return done(g, [10, y + 4]);
}
function sawKnuckle(fist) {
  const g = blank(36, 28), y = 14;
  vambrace(g, 0, 10, y, 5);
  fistAt(g, fist, 6, y);
  // 주먹 마디를 두른 톱니 고리 (이빨 열두 개)
  const cx = 20, cy = y, r = 9;
  for (let a = 0; a < 64; a++) { const q = (a / 64) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); put(g, cx + Math.round(c * r), cy + Math.round(s * r), s < -0.3 ? "1" : "2"), put(g, cx + Math.round(c * (r - 1)), cy + Math.round(s * (r - 1)), "4"); }
  for (let i = 0; i < 14; i++) { const q = (i / 14) * Math.PI * 2; for (let k = 1; k <= 2; k++) put(g, cx + Math.round(Math.cos(q + k * 0.07) * (r + k)), cy + Math.round(Math.sin(q + k * 0.07) * (r + k)), k === 2 ? "W" : "1"); }
  return done(g, [8, y]);
}
function orbGauntlet(fist) {
  const g = blank(34, 24), y = 12;
  vambrace(g, 0, 12, y, 5, { x: "p" });
  // 팔뚝 덧대를 따라 흐르는 마력 홈
  for (let x = 1; x < 11; x++) put(g, x, y, x % 3 ? "p" : "P");
  fistAt(g, { rows: fist.rows.map((r) => r.slice(0, 12)) }, 8, y);
  // 손바닥에 띄운 마력 구슬 + 둘레 빛 알갱이
  stamp(g, 19, y - 5, ["..jjjj..", ".jpPPpj.", "jpPPPPpj", "jpPPPPpj", "jpPPPPpj", ".jpPPpj.", "..jjjj.."]);
  for (const [dx, dy] of [[28, y - 7], [30, y + 2], [27, y + 6], [18, y - 8]]) put(g, dx, dy, "P");
  return done(g, [10, y]);
}
function talismanGauntlet(fist, book) {
  const g = blank(34, 26), y = 13;
  vambrace(g, 0, 12, y, 5);
  stamp(g, 2, y - 3, book.rows);
  fistAt(g, fist, 8, y);
  // 주먹을 감은 부적 띠 두 장 (붉은 글씨) · 끝이 펄럭임
  for (let k = 0; k < 2; k++) for (let x = 12; x < 22; x++) put(g, x, y - 3 + k * 4 + (x > 19 ? 1 : 0), x % 3 === 1 ? "R" : "k");
  for (let i = 0; i < 6; i++) put(g, 10 - i, y + 6 + (i >> 1), i % 2 ? "k" : "l"), put(g, 11 - i, y + 7 + (i >> 1), "l");
  return done(g, [10, y]);
}
function chainFistHead() { return { rows: [".2222..", "213W33.", "2124323", "2134323", "2124323", "213333.", ".4444.."], ax: 0, ay: 3 }; }
function chainFist() {
  const g = blank(40, 20), y = 6;
  // 짧은 손잡이 (가죽 감개) · 늘어진 사슬 · 끝에 쇠 주먹
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "a" : "b"), put(g, x, y, "c"), put(g, x, y + 1, "d");
  stamp(g, 9, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  line(g, 11, y + 1, 18, y + 9, (i) => (i % 2 ? "2" : "4")), line(g, 18, y + 9, 26, y + 10, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 7, chainFistHead().rows);
  return done(g, [4, y]);
}
const MOLTEN = { 1: "n", 2: "3", 3: "4", 4: "5", W: "O", x: "o", y: "n" };
function eruptGauntlet(fist) {
  const g = blank(34, 24), y = 12;
  vambrace(g, 0, 12, y, 5, { 2: "4", 3: "5", 4: "5", x: "o", y: "n" });
  // 팔뚝 덧대의 배기 구멍 셋 (불씨) · 주먹 마디 갈라진 쇳물 틈
  for (const x of [3, 6, 9]) put(g, x, y - 2, "O"), put(g, x, y - 1, "o"), put(g, x, y + 2, "o");
  fistAt(g, fist, 8, y, MOLTEN);
  for (const [x, yy] of [[17, y - 2], [19, y], [16, y + 2], [20, y + 3], [22, y - 1]]) put(g, x, yy, "O");
  for (const [x, yy] of [[26, y - 6], [28, y - 8], [25, y - 9]]) put(g, x, yy, "o");
  return done(g, [10, y]);
}
const STORM = { 1: "T", 2: "t", 3: "h", 4: "h", W: "T", x: "t", y: "h" };
function galeKnuckle(fist) {
  const g = blank(36, 26), y = 13;
  vambrace(g, 0, 12, y, 5, { 2: "t", 3: "h", 4: "h", x: "T", y: "t" });
  // 손목 뒤로 뻗은 바람 깃 셋 · 주먹 앞 바람 소용돌이
  for (const [yy, L] of [[y - 7, 8], [y - 5, 10], [y + 6, 7]]) for (let i = 0; i < L; i++) put(g, 8 - i, yy + (i >> 2) * (yy < y ? -1 : 1), i % 3 ? "t" : "T");
  fistAt(g, fist, 8, y, STORM);
  for (let i = 0; i < 14; i++) { const q = i * 0.55; put(g, 27 + Math.round(Math.cos(q) * (1 + i * 0.35)), y + Math.round(Math.sin(q) * (1 + i * 0.35)), i % 2 ? "t" : "T"); }
  return done(g, [10, y]);
}

export function row10(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W10+W10", "가시 철권", "claw", ["quick.0", "quick.1", "fin.upper"], "airJuggle", () => spikeKnuckle(PT.fist), {
    desc: "주먹 마디마다 가시 넷을 박고 팔뚝까지 쇠판을 겹친 철권. 짧게 내지르고 → 반대 주먹으로 내지르고 → 아래에서 쳐올린다. 특수 「공중 연타」: 앞 적을 쳐올려 띄우고 뒤따라 뛰어올라 허공에서 세 번 때린 뒤, 두 주먹으로 땅에 내리꽂는다 (무거운 적은 뜨지 않아 제자리에서 맞는다)",
  });
  F("W10+W11", "활팔찌", "bow", ["bow.0", "bow.1", "bow.0"], "pointBlank", () => bowBracer(PT.bow, PT.fist), {
    kind: "shot", base: "W11", shot: "arrow3",
    desc: "주먹이 손잡이를 쥐고 팔뚝 덧대에 화살을 꽂은 활. 재빨리 쏘고 → 반걸음 물러나 쏘고 → 다시 재빨리 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「코앞 사격」: 앞 적에게 뛰어들어 주먹으로 쳐올리고, 뜬 적에게 바로 아래에서 화살 셋을 연달아 박는다",
  });
  F("W10+W12", "갈고리 쇠뇌권", "bow", ["bow.3", "bow.0", "bow.3"], "hookZip", () => grappleXbow(PT.xbow, PT.fist), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "주먹 위에 얹은 쇠뇌에 세 갈래 갈고리 볼트와 밧줄 타래를 단 무기. 어깨에 대고 쏘고 → 재빨리 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「갈고리 주먹」: 갈고리 볼트를 앞으로 쏘아 적이나 벽에 박고, 밧줄을 감아 그곳까지 날아가며 끝에 주먹으로 크게 때린다 (날아가는 동안 맞지 않는다)",
  });
  F("W10+W13", "톱니 너클", "claw", ["quick.0", "quick.1", "fin.lunge"], "sawRush", () => sawKnuckle(PT.fist), {
    desc: "주먹 마디를 톱니 고리로 두른 너클. 짧게 내지르고 → 반대로 내지르고 → 몸을 던져 깊게 지른다. 특수 「톱니 돌진」: 톱니를 돌리며 주먹을 내민 채 앞으로 밀고 나가 걸린 적을 끌고 가며 잇달아 갈아 피를 흘리게 하고, 끝에 크게 밀쳐 낸다",
  });
  F("W10+W14", "마력 장갑", "claw", ["quick.0", "fin.cast", "quick.1"], "palmBurst", () => orbGauntlet(PT.fist), {
    el: "arcane", shot: "arcane",
    desc: "손바닥에 마력 구슬을 띄우고 팔뚝 덧대에 마력 홈을 판 장갑. 짧게 내지르고 → 손바닥에서 마력탄을 쏘고 → 반대로 내지른다. 특수 「장심 폭발」: 손바닥에 마력을 모았다가 앞으로 밀어 내면 부채꼴 마력 물결이 터져 나가 적을 멀리 날리고, 가까울수록 세게 맞고 잠시 기절한다",
  });
  F("W10+W15", "부적 권갑", "claw", ["quick.0", "fin.pages", "quick.1"], "sealBurst", () => talismanGauntlet(PT.fist, PT.tinybook), {
    el: "arcane", shot: "pages",
    desc: "팔뚝에 작은 주문서를 차고 주먹에 붉은 부적 띠를 감은 권갑. 짧게 내지르고 → 책장을 부채꼴로 날리고 → 반대로 내지른다. 특수 「부적 터뜨리기」: 앞으로 걸어가며 네 번 연달아 지르면 맞은 적마다 부적이 한 장씩 붙고, 주먹을 쥐어 붙은 부적을 한꺼번에 터뜨린다 — 부적이 많이 붙은 적일수록 크게 터진다",
  });
  F("W10+W16", "사슬 주먹", "1h", ["kusari.3", "kusari.0", "kusari.2"], "giantSwing", chainFist, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".ab.", "acbc", ".cd."], ax: 3, ay: 1 }, hoff: 0, head: chainFistHead(), rope: "chain", lenK: 1.0 },
    desc: "가죽 손잡이에 쇠사슬로 쇠 주먹을 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 주먹으로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「거인 돌리기」: 쇠 주먹을 날려 앞 적을 움켜쥐고, 사슬째 몸 둘레로 두 바퀴 휘둘러 닿는 적을 치게 한 뒤 앞으로 멀리 내던진다 (무거운 적은 들지 못해 끌어당겨 때린다)",
  });
  F("W10+B01", "분화 건틀릿", "claw", ["quick.0", "quick.1", "fin.upper"], "eruptionFist", () => eruptGauntlet(PT.fist), {
    el: "fire",
    desc: "마디가 갈라져 쇳물이 비치고 팔뚝에 배기 구멍을 낸 건틀릿. 짧게 내지르고 → 반대로 내지르고 → 아래에서 쳐올린다. 특수 「분화권」: 주먹으로 땅을 내리치면 앞으로 한 걸음씩 불기둥 넷이 차례로 솟아 위의 적을 띄우고 태운다 — 벽에 닿으면 멈춘다",
  });
  F("W10+B10", "돌풍 너클", "claw", ["quick.0", "quick.1", "fin.lunge"], "galeDash", () => galeKnuckle(PT.fist), {
    el: "wind",
    desc: "손목 뒤로 바람 깃을 뻗고 주먹 앞에 소용돌이를 두른 너클. 짧게 내지르고 → 반대로 내지르고 → 몸을 던져 깊게 지른다. 특수 「돌풍 질주」: 바람을 타고 앞으로 세 번 번개같이 내달려 지나는 적을 모두 지르고 (달리는 동안 맞지 않는다), 마지막에 돌아서며 돌풍으로 한데 밀어낸다",
  });
  return R;
}
