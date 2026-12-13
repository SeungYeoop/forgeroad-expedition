// 무기+무기 융합 2판 · 차크람 줄 + 마력 지팡이 줄 (12/13 밤, docs/plan/ww-remake-1213b.md)
//   차크람: 쌍륜 · 성환 지팡이 · 봉인 고리서 · 사슬 요요륜 · 불바퀴 · 바람개비 륜 / 지팡이: 쌍구 지팡이 · 현자의 지팡이 · 구슬 사슬 · 용암 지팡이 · 폭풍 지팡이
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
// 차크람 고리 (가운데 cx,cy · 바깥 반지름 r): 바깥 날 2칸 (위왼쪽 밝게) + 안쪽 테 + 손잡이 감개 한쪽
const chakram = (g, cx, cy, r, m = {}) => {
  for (let a = 0; a < 72; a++) {
    const q = (a / 72) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), lit = -c - s > 0.4;
    put(g, cx + Math.round(c * r), cy + Math.round(s * r), m[lit ? "W" : "2"] ?? (lit ? "W" : "2"));
    put(g, cx + Math.round(c * (r - 1)), cy + Math.round(s * (r - 1)), m[lit ? "1" : "3"] ?? (lit ? "1" : "3"));
    put(g, cx + Math.round(c * (r - 2)), cy + Math.round(s * (r - 2)), m["4"] ?? "4");
  }
};
const orbHead = (g, cx, cy, r, m = {}) => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const L = Math.hypot(dx, dy); if (L > r + 0.3) continue; const lit = -dx - dy; put(g, cx + dx, cy + dy, L > r - 0.8 ? m.j ?? "j" : lit > r * 0.6 ? m.P ?? "P" : m.p ?? "p"); }
  put(g, cx - 1, cy - 1, m.B ?? "W");
};

// ── 차크람 줄 ──
function twinRings() {
  const g = blank(34, 26), cy = 13;
  chakram(g, 20, cy, 10), chakram(g, 11, cy + 2, 8);
  // 큰 고리 바깥 날끝 여덟 (돌면 톱니처럼 문다)
  for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + 0.2; put(g, 20 + Math.round(Math.cos(q) * 11), cy + Math.round(Math.sin(q) * 11), "1"), put(g, 20 + Math.round(Math.cos(q + 0.1) * 12), cy + Math.round(Math.sin(q + 0.1) * 12), "W"); }
  wrap(g, 3, cy + 2, 4);
  return done(g, [5, cy + 2]);
}
function planetStaff() {
  const g = blank(54, 28), y = 14;
  shaft(g, 0, y, 38), wrap(g, 10, y, 7);
  stamp(g, 36, y - 3, ["yz.", "zyy", "yz.", "zyy", "yz."]);
  orbHead(g, 44, y, 5);
  // 구슬 둘레를 비스듬히 도는 고리 (앞쪽은 구슬을 가림)
  for (let a = 0; a < 60; a++) { const q = (a / 60) * Math.PI * 2, x = 44 + Math.round(Math.cos(q) * 9), yy = y + Math.round(Math.sin(q) * 3 - Math.cos(q) * 2); (Math.sin(q) > -0.1 || Math.abs(x - 44) > 5) && put(g, x, yy, a % 6 ? "2" : "W"); }
  return done(g, [14, y]);
}
function sealRingBook(book) {
  const g = blank(26, 26);
  stamp(g, 4, 5, book.rows);
  chakram(g, 12, 12, 11);
  return done(g, [12, 12]);
}
function yoyoHead() { return { rows: ["..2W2..", ".24342.", "2y4.4y2", "W3...3W", "2y4.4y2", ".24342.", "..2W2.."], ax: 0, ay: 3 }; }
function yoyoRing() {
  const g = blank(40, 22), y = 6;
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "a" : "b"), put(g, x, y, "c"), put(g, x, y + 1, "d");
  stamp(g, 9, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  line(g, 11, y + 1, 19, y + 9, (i) => (i % 2 ? "2" : "4")), line(g, 19, y + 9, 26, y + 10, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 7, yoyoHead().rows);
  return done(g, [4, y]);
}
const MOLTEN = { W: "O", 1: "o", 2: "n", 3: "n", 4: "5" };
function fireWheel() {
  const g = blank(32, 32), c = 16;
  chakram(g, c, c, 11, MOLTEN);
  // 바퀴살 여섯 (쇳물빛) · 바깥 불꽃 혀
  for (let i = 0; i < 6; i++) { const q = (i / 6) * Math.PI * 2; for (let k = 3; k < 9; k++) put(g, c + Math.round(Math.cos(q) * k), c + Math.round(Math.sin(q) * k), k > 6 ? "o" : "n"); }
  stamp(g, c - 1, c - 1, ["nOn", "OyO", "nOn"]);
  for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + 0.3; put(g, c + Math.round(Math.cos(q) * 13), c + Math.round(Math.sin(q) * 13), i % 2 ? "O" : "o"); }
  wrap(g, c - 3, c + 12, 6);
  return done(g, [c, c + 12]);
}
const STORM = { W: "T", 1: "T", 2: "t", 3: "h", 4: "h" };
function pinwheelRing() {
  const g = blank(32, 32), c = 16;
  chakram(g, c, c, 9, STORM);
  // 바깥으로 휜 바람개비 날 넷
  for (let i = 0; i < 4; i++) {
    const q0 = (i / 4) * Math.PI * 2 + 0.4;
    for (let k = 0; k < 9; k++) { const q = q0 + k * 0.09, R = 9 + k * 0.6, w = k < 6 ? 2 : 1; for (let j = 0; j < w; j++) put(g, c + Math.round(Math.cos(q - j * 0.12) * R), c + Math.round(Math.sin(q - j * 0.12) * R), k > 6 ? "T" : j ? "h" : "t"); }
  }
  wrap(g, c - 3, c + 9, 6);
  return done(g, [c, c + 9]);
}

// ── 마력 지팡이 줄 ──
function twinOrbStaff() {
  const g = blank(58, 26), y = 13;
  shaft(g, 0, y, 42), wrap(g, 10, y, 7), wrap(g, 26, y, 3);
  // 갈래 진 은 물림이 큰 구슬과 작은 구슬을 앞뒤로 문다
  line(g, 40, y, 46, y - 6, () => "2"), line(g, 40, y, 46, y + 6, () => "2");
  orbHead(g, 49, y - 5, 4), orbHead(g, 49, y + 5, 3);
  return done(g, [14, y]);
}
function sageStaff(tb) {
  const g = blank(56, 30), y = 10;
  shaft(g, 0, y, 42), wrap(g, 10, y, 7);
  stamp(g, 40, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  orbHead(g, 47, y, 5);
  // 머리 아래 사슬로 매단 작은 마도서
  line(g, 40, y + 2, 40, y + 9, (i) => (i % 2 ? "2" : "4"));
  stamp(g, 37, y + 10, tb.rows);
  return done(g, [14, y]);
}
function orbChainHead() { return { rows: ["..jjj..", ".jpPPj.", "jpPWPpj", "jpPPPpj", "jppPppj", ".jpppj.", "..jjj.."], ax: 0, ay: 3 }; }
function orbChain() {
  const g = blank(40, 22), y = 6;
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "e" : "f"), put(g, x, y, "d"), put(g, x, y + 1, "c");
  stamp(g, 9, y - 2, ["pj", "jp", "pj", "jp", "pj"]);
  line(g, 11, y + 1, 19, y + 9, (i) => (i % 2 ? "2" : "4")), line(g, 19, y + 9, 26, y + 10, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 7, orbChainHead().rows);
  return done(g, [4, y]);
}
function lavaStaff() {
  const g = blank(56, 26), y = 13;
  for (let x = 0; x < 40; x++) put(g, x, y - 1, x % 6 === 2 ? "c" : "d"), put(g, x, y, x % 9 === 4 ? "n" : "c"), put(g, x, y + 1, "d");
  wrap(g, 10, y, 7);
  // 갈라진 검은 바위 머리 · 틈마다 쇳물 · 위로 불씨
  stamp(g, 38, y - 7, ["...555...", "..54n45..", ".5n4O455.", "54OoO4n45", "5n4oOo445", "54n4O4n45", ".55n4O45.", "..54n45..", "...555..."]);
  for (const [x, yy] of [[44, y - 10], [47, y - 12], [41, y - 11]]) put(g, x, yy, "o");
  return done(g, [14, y]);
}
function stormStaff() {
  const g = blank(56, 28), y = 14;
  for (let x = 0; x < 40; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 3 ? "t" : "h"), put(g, x, y + 1, "h");
  wrap(g, 10, y, 7);
  // 끝 고리 안에서 도는 바람 구슬 · 고리 둘레 바람 줄 셋
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2; put(g, 46 + Math.round(Math.cos(q) * 6), y + Math.round(Math.sin(q) * 6), a % 5 ? "t" : "T"); }
  orbHead(g, 46, y, 3, { j: "h", p: "t", P: "T", B: "W" });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const q = (i / 3) * Math.PI * 2 + k * 0.25; put(g, 46 + Math.round(Math.cos(q) * (8 + k * 0.4)), y + Math.round(Math.sin(q) * (8 + k * 0.4)), k > 3 ? "T" : "t"); }
  return done(g, [14, y]);
}

export function row13(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: "new", grip, hits, sp, grid, ...o });
  // 차크람 줄
  F("W13+W13", "쌍륜", "1h", ["quick.0", "quick.1", "fin.throw"], "twinRings", twinRings, {
    desc: "크고 작은 차크람 두 개를 한 손에 겹쳐 쥔 무기. 짧게 베고 → 반대로 베고 → 몸을 틀어 던졌다 받는다. 특수 「교차 쌍륜」: 두 고리를 하나는 높게, 하나는 낮게 호를 그려 던지면 앞에서 엇갈리며 베고 되돌아오는데, 두 고리가 엇갈린 자리에서 칼바람이 한 번 더 터진다",
  });
  F("W13+W14", "성환 지팡이", "staff", ["staff.0", "staff.1", "staff.2"], "planetRings", planetStaff, {
    kind: "shot", base: "W14", shot: "arcane", el: "arcane",
    desc: "마력 구슬 둘레로 쇠 고리가 비스듬히 도는 지팡이. 앞으로 내밀어 쏘고 → 쓸어 올려 쏘고 → 땅을 찍어 쏜다 — 쏠 때마다 마력탄이 적을 쫓아 덧붙어 나간다. 특수 「행성 고리」: 앞 허공 한 점에 고리 셋을 띄우면 그 점을 돌며 점점 넓게 퍼져 나가 닿는 적을 잇달아 벤다 (2초)",
  });
  F("W13+W15", "봉인 고리서", "staff", ["staff.0", "staff.1", "staff.0"], "sealRing", () => sealRingBook(PT.book), {
    kind: "shot", base: "W15", shot: "pages", el: "arcane",
    desc: "차크람 고리로 표지를 둘러 잠근 마도서. 내밀어 쏘고 → 쓸어 올려 쏘고 → 다시 내민다 — 쏠 때마다 책장이 부채꼴로 덧붙어 나간다. 특수 「봉인 고리」: 고리를 풀어 앞 땅에 던지면 큰 봉인 원이 되어, 안에 든 적을 1.5초 동안 묶고 잇달아 깎아 내린다",
  });
  F("W13+W16", "사슬 요요륜", "1h", ["kusari.3", "kusari.0", "kusari.2"], "yoyoLift", yoyoRing, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".ab.", "acbc", ".cd."], ax: 3, ay: 1 }, hoff: 0, head: yoyoHead(), rope: "chain", lenK: 1.0 },
    desc: "가죽 손잡이에 쇠사슬로 작은 차크람을 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 고리로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「타고 오르는 륜」: 고리를 바닥으로 굴려 보내면 앞 적에게 닿아 몸을 타고 오르며 네 번 갈고, 꼭대기에서 적을 위로 걷어 올린 뒤 사슬째 되감긴다",
  });
  F("W13+B01", "불바퀴", "1h", ["quick.0", "quick.1", "fin.throw"], "fireWheel", fireWheel, {
    el: "fire",
    desc: "쇳물빛 바퀴살 여섯을 박고 바깥에 불꽃 혀를 두른 차크람. 짧게 베고 → 반대로 베고 → 몸을 틀어 던졌다 받는다. 특수 「불바퀴 굴대」: 바퀴를 앞 허공에 던져 세우면 제자리에서 돌며 바퀴살마다 불줄기를 뿜어 둘레를 1.2초 동안 휩쓸고, 끝에 터진다",
  });
  F("W13+B10", "바람개비 륜", "1h", ["quick.1", "quick.0", "fin.throw"], "galeBoomerang", pinwheelRing, {
    el: "wind",
    desc: "바깥으로 휜 바람개비 날 넷을 단 폭풍빛 차크람. 반대로 베고 → 짧게 베고 → 몸을 틀어 던졌다 받는다. 특수 「돌풍 부메랑」: 고리를 멀리 던지면 지나는 적을 베고, 되돌아올 때 둘레 적을 빨아들여 함께 끌고 오며, 내가 받아 드는 순간 돌풍이 터져 끌려온 적을 위로 띄운다",
  });
  // 마력 지팡이 줄
  F("W14+W14", "쌍구 지팡이", "staff", ["staff.0", "staff.2", "staff.1"], "arcaneBeam", twinOrbStaff, {
    kind: "shot", base: "W14", shot: "arcane", el: "arcane",
    desc: "갈래 진 은 물림이 크고 작은 마력 구슬 둘을 문 지팡이. 앞으로 내밀어 쏘고 → 땅을 찍어 쏘고 → 쓸어 올려 쏜다 — 쏠 때마다 마력탄이 적을 쫓아 덧붙어 나간다. 특수 「마력 광선」: 두 구슬 사이로 굵은 광선을 1.2초 동안 내뿜으며 겨눔이 위에서 아래로 훑어 내려가, 닿는 적을 쉬지 않고 태운다 (벽에서 끊긴다)",
  });
  F("W14+W15", "현자의 지팡이", "staff", ["staff.1", "staff.0", "staff.2"], "timeGlyph", () => sageStaff(PT.tinybook), {
    kind: "shot", base: "W14", shot: "pages", el: "arcane",
    desc: "구슬 아래 사슬로 작은 마도서를 매단 지팡이. 쓸어 올려 쏘고 → 앞으로 내밀어 쏘고 → 땅을 찍어 쏜다 — 쏠 때마다 책장이 부채꼴로 덧붙어 나간다. 특수 「멈춘 시간」: 앞 땅에 시계 문장을 펼치면 안의 적이 1.5초 동안 멈추고, 멈춘 동안 받은 피해의 절반만큼을 풀리는 순간 한 번 더 받는다",
  });
  F("W14+W16", "구슬 사슬", "1h", ["kusari.3", "kusari.0", "kusari.2"], "orbMines", orbChain, {
    kind: "chain", rope: "chain", el: "arcane", flex: { grip: { rows: [".fe.", "fdcd", ".dc."], ax: 3, ay: 1 }, hoff: 0, head: orbChainHead(), rope: "chain", lenK: 1.0 },
    desc: "나무 자루에 쇠사슬로 마력 구슬을 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 구슬로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「구슬 씨앗」: 구슬을 크게 휘두르며 지나는 길 세 곳에 마력 씨앗을 떨구고, 씨앗은 떨군 차례대로 터진다",
  });
  F("W14+B01", "용암 지팡이", "staff", ["staff.2", "staff.0", "staff.1"], "lavaGeyser", lavaStaff, {
    kind: "shot", base: "W14", shot: "sling", el: "fire",
    desc: "갈라진 검은 바위 머리 틈마다 쇳물이 비치는 지팡이. 땅을 찍어 쏘고 → 앞으로 내밀어 쏘고 → 쓸어 올려 쏜다 — 쏠 때마다 높이 휘어 떨어지는 돌이 덧붙어 떨어진 자리 둘레를 친다. 특수 「용암 분수」: 가장 가까운 적의 발밑에서 용암이 세 번 솟구치는데, 적이 움직이면 다음 분수가 따라간다 — 솟을 때마다 띄우고 태운다",
  });
  F("W14+B10", "폭풍 지팡이", "staff", ["staff.0", "staff.1", "staff.0"], "stormEye", stormStaff, {
    kind: "shot", base: "W14", shot: "storm", el: "wind",
    desc: "끝 고리 안에서 바람 구슬이 도는 폭풍빛 지팡이. 앞으로 내밀어 쏘고 → 쓸어 올려 쏘고 → 다시 내밀어 쏜다 — 쏠 때마다 바람 화살이 지나는 적을 밀어내며 덧붙어 나간다. 특수 「폭풍의 눈」: 2초 동안 내 둘레에 바람 벽을 둘러 다가오는 적을 거듭 밀어내고 벤다",
  });
  return R;
}
