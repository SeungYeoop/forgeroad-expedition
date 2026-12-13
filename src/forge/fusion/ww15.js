// 무기+무기 융합 2판 · 마도서 · 사슬낫 · 용암검 · 폭풍 깃털 줄 (12/13 밤, docs/plan/ww-remake-1213b.md)
//   대마법서 · 사슬 마도서 · 화염의 서 · 바람의 서 / 쌍 사슬낫 · 불사슬 · 돌풍 사슬 / 대용암검 · 화염 폭풍검 / 천둥새 활
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, wrap, done } = GT;
const { blade, SUB } = GT1;
const mapRows = (rows, m) => rows.map((r) => [...r].map((c) => m[c] ?? c).join(""));

// ── 마도서 줄 ──
function grandTome(book) {
  const g = blank(30, 30);
  // 두 권을 겹친 두꺼운 마도서 · 표지 모서리 쇠 장식 · 위로 떠오르는 유령 깃발
  stamp(g, 6, 2, mapRows(book.rows, { R: "q", r: "R" }));
  stamp(g, 3, 6, book.rows);
  for (const [x, y] of [[3, 6], [18, 6], [3, 19], [18, 19]]) stamp(g, x, y, ["xy", "yz"]);
  for (let i = 0; i < 6; i++) put(g, 24 + (i % 2), 2 + i, i % 2 ? "B" : "v");
  return done(g, [10, 12]);
}
function bookHead(tb) { return { rows: tb.rows, ax: 0, ay: 3 }; }
function chainTome(tb) {
  const g = blank(40, 22), y = 6;
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "e" : "f"), put(g, x, y, "d"), put(g, x, y + 1, "c");
  stamp(g, 9, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  line(g, 11, y + 1, 19, y + 9, (i) => (i % 2 ? "2" : "4")), line(g, 19, y + 9, 26, y + 10, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 7, tb.rows);
  return done(g, [4, y]);
}
function fireTome(book) {
  const g = blank(26, 26);
  stamp(g, 3, 6, mapRows(book.rows, { R: "n", r: "c", q: "d", v: "o", u: "n", B: "O" }));
  // 책 위로 타오르는 불 글씨 셋
  for (const [x, h] of [[7, 5], [11, 6], [15, 4]]) for (let i = 0; i < h; i++) put(g, x + (i % 2), 5 - i, i < 2 ? "o" : "O");
  return done(g, [10, 13]);
}
function windTome(book) {
  const g = blank(26, 26);
  stamp(g, 3, 6, mapRows(book.rows, { R: "h", r: "t", q: "h", v: "T", u: "t", B: "W" }));
  // 펼쳐진 책장 사이로 빠져나오는 바람 줄 둘
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) put(g, 9 + i, 4 - k * 2 + Math.round(Math.sin(i * 0.8 + k) * 1.5), i % 3 ? "T" : "t");
  return done(g, [10, 13]);
}

// ── 사슬낫 줄 ──
function twinKamaHead() { return { rows: ["...1W", "..12.", ".12..", "3333.", "y3...", "z...."], ax: 0, ay: 3 }; }
function twinKama() {
  const g = blank(40, 26), y = 6;
  // 낫 두 자루를 한 사슬로 잇고, 사슬 가운데 쇠 고리
  for (let x = 0; x < 8; x++) put(g, x, y - 1, x % 2 ? "e" : "f"), put(g, x, y, "d"), put(g, x, y + 1, "c");
  stamp(g, 8, y - 4, ["...1W", "..12.", ".12..", "3333.", "y3...", "z...."]);
  line(g, 10, y + 1, 18, y + 10, (i) => (i % 2 ? "2" : "4")), stamp(g, 17, y + 9, [".2.", "2.2", ".2."]), line(g, 19, y + 10, 26, y + 11, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 8, twinKamaHead().rows);
  return done(g, [4, y]);
}
function fireWeightHead() { return { rows: ["..555..", ".5nOn5.", "5nOoOn5", "5OoyoO5", "5nOoOn5", ".5nOn5.", "..555.."], ax: 0, ay: 3 }; }
function fireChain() {
  const g = blank(40, 22), y = 6;
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "c" : "d"), put(g, x, y, "n"), put(g, x, y + 1, "d");
  stamp(g, 9, y - 2, ["nd", "dn", "nd", "dn", "nd"]);
  line(g, 11, y + 1, 19, y + 9, (i) => (i % 2 ? "n" : "4")), line(g, 19, y + 9, 26, y + 10, (i) => (i % 2 ? "4" : "n"));
  stamp(g, 26, y + 7, fireWeightHead().rows);
  return done(g, [4, y]);
}
function galeHookHead() { return { rows: ["..tT...", ".t..T..", "t....T.", "t.....W", ".h...T.", "..hhT.."], ax: 0, ay: 3 }; }
function galeChain() {
  const g = blank(40, 22), y = 6;
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, "t"), put(g, x, y + 1, "h");
  stamp(g, 9, y - 2, ["tT", "Tt", "tT", "Tt", "tT"]);
  line(g, 11, y + 1, 19, y + 9, (i) => (i % 2 ? "t" : "h")), line(g, 19, y + 9, 26, y + 10, (i) => (i % 2 ? "h" : "t"));
  stamp(g, 26, y + 7, galeHookHead().rows);
  return done(g, [4, y]);
}

// ── 용암검 줄 ──
// 쇳물 날 겉의 식은 껍질: 칸마다 위아래 끝 두 칸을 검은 바위 · 그 안쪽 한 칸을 어두운 쇳물로, 군데군데 갈라진 틈
const crust = (g, x0, x1) => {
  for (let x = x0; x < x1; x++) {
    let lo = -1, hi = -1;
    for (let y = 0; y < g.length; y++) if (g[y][x] !== "." && "Oon".includes(g[y][x])) (lo < 0 && (lo = y)), (hi = y);
    if (lo < 0 || hi - lo < 3) continue;
    put(g, x, lo, "5"), put(g, x, hi, "5"), put(g, x, lo + 1, x % 3 ? "4" : "n"), put(g, x, hi - 1, x % 4 ? "n" : "4");
    if (x % 9 === 4) for (let k = 0; k < 3; k++) put(g, x + k, lo + 1 + k, "O");
  }
};
function grandMolten() {
  const g = blank(78, 22), y = 11;
  // 긴 손잡이 · 검은 바위 가드 · 두 배로 넓은 쇳물 날 (가운데 쇳물 홈)
  wrap(g, 0, y, 14);
  stamp(g, 13, y - 6, ["55", "5n", "5O", "5n", "5n", "5O", "5n", "5n", "5O", "5n", "5n", "55", "55"]);
  blade(g, 15, y, 58, 7, { tip: 10, sub: SUB.molten });
  crust(g, 16, 70);
  for (let x = 18; x < 64; x++) put(g, x, y, x % 4 ? "O" : "o");
  return done(g, [7, y]);
}
function flameStormBlade() {
  const g = blank(74, 24), y = 12;
  wrap(g, 0, y, 12);
  stamp(g, 11, y - 5, ["5t", "nT", "5t", "nT", "5t", "nT", "5t", "nT", "5t", "nT", "5t"]);
  blade(g, 13, y, 52, 5, { tip: 9, sub: SUB.molten });
  crust(g, 14, 64);
  // 날을 감아 도는 바람 줄 (폭풍빛) — 불과 바람이 꼬인 칼
  for (let x = 14; x < 62; x++) put(g, x, y + Math.round(Math.sin(x / 3) * 4), x % 3 ? "t" : "T");
  return done(g, [6, y]);
}

// ── 폭풍 깃털 ──
function thunderbirdBow(bow) {
  const g = blank(32, 52);
  stamp(g, 8, 4, mapRows(bow.rows, { e: "t", f: "h", s: "T", m: "Y", k: "T" }));
  // 활대 등을 따라 박힌 깃털 날개 (위아래로 펼침) · 손잡이 번개 무늬
  for (const [y0, s] of [[14, -1], [34, 1]]) for (let i = 0; i < 5; i++) { const a = 0.15 + i * 0.28, L = 9 - Math.abs(i - 2), bx = 18 - i, by = y0 + s * i * 2; for (let k = 0; k < L; k++) { const x = bx + Math.round(Math.cos(a) * k), y = by + s * Math.round(Math.sin(a) * k); put(g, x, y, k === L - 1 ? "T" : k < 2 ? "h" : "t"), k > 1 && k < L - 1 && put(g, x, y - s, i % 2 ? "h" : "T"); } }
  for (const [x, y] of [[17, 22], [18, 23], [17, 24], [18, 25]]) put(g, x, y, "Y");
  return done(g, [19, 24]);
}

export function row15(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: "new", grip, hits, sp, grid, ...o });
  F("W15+W15", "대마법서", "staff", ["staff.0", "staff.1", "staff.2"], "summonKnight", () => grandTome(PT.book), {
    kind: "shot", base: "W15", shot: "pages", el: "arcane",
    desc: "두 권을 겹쳐 쇠 모서리로 묶은 두꺼운 마법서. 내밀어 쏘고 → 쓸어 올려 쏘고 → 땅을 찍어 쏜다 — 쏠 때마다 책장이 부채꼴로 덧붙어 나간다. 특수 「유령 기사」: 책에서 푸른 유령 기사를 불러내면 앞으로 내달리며 세 번 크게 베고 사라진다",
  });
  F("W15+W16", "사슬 마도서", "1h", ["kusari.3", "kusari.0", "kusari.2"], "pageCyclone", () => chainTome(PT.tinybook), {
    kind: "chain", rope: "chain", el: "arcane", flex: { grip: { rows: [".fe.", "fdcd", ".dc."], ax: 3, ay: 1 }, hoff: 0, head: bookHead(PT.tinybook), rope: "chain", lenK: 1.0 },
    desc: "나무 자루에 쇠사슬로 작은 마도서를 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 책으로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「책장 회오리」: 책을 머리 위로 1.5초 동안 돌리면 책장이 소용돌이를 그리며 사방으로 흩어져 닿는 적을 벤다",
  });
  F("W15+B01", "화염의 서", "staff", ["staff.1", "staff.0", "staff.2"], "fireScript", () => fireTome(PT.book), {
    kind: "shot", base: "W15", shot: "pages", el: "fire",
    desc: "검게 그을린 표지 위로 불 글씨가 타오르는 마법서. 쓸어 올려 쏘고 → 내밀어 쏘고 → 땅을 찍어 쏜다 — 쏠 때마다 책장이 부채꼴로 덧붙어 나간다. 특수 「불 글씨 고리」: 내 둘레에 불 글씨 여덟을 고리로 띄우면 고리가 돌며 글씨마다 차례로 바깥으로 불덩이를 쏘아 보낸다",
  });
  F("W15+B10", "바람의 서", "staff", ["staff.0", "staff.1", "staff.0"], "windSpirit", () => windTome(PT.book), {
    kind: "shot", base: "W15", shot: "storm", el: "wind",
    desc: "펼친 책장 사이로 바람 줄이 빠져나오는 폭풍빛 마법서. 내밀어 쏘고 → 쓸어 올려 쏘고 → 다시 내민다 — 쏠 때마다 바람 화살이 지나는 적을 밀어내며 덧붙어 나간다. 특수 「바람 정령」: 바람 정령을 불러내면 4초 동안 내 어깨 위를 떠다니며 가장 가까운 적에게 돌풍 탄을 쏜다",
  });
  F("W16+W16", "쌍 사슬낫", "1h", ["kusari.3", "kusari.0", "kusari.2"], "chainNet", twinKama, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".fe.", "fdcd", ".dc."], ax: 3, ay: 1 }, hoff: 0, head: twinKamaHead(), rope: "chain", lenK: 1.1 },
    desc: "낫 두 자루를 한 사슬로 잇고 가운데 쇠 고리를 단 사슬낫. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 낫으로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「사슬 그물」: 사슬을 그물처럼 앞으로 펼쳐 던져 안에 든 적을 모두 묶고, 한꺼번에 내 앞까지 끌어온 뒤 크게 벤다",
  });
  F("W16+B01", "불사슬", "1h", ["kusari.3", "kusari.0", "kusari.2"], "fireCircle", fireChain, {
    kind: "chain", rope: "chain", el: "fire", flex: { grip: { rows: [".dn.", "dnnd", ".nd."], ax: 3, ay: 1 }, hoff: 0, head: fireWeightHead(), rope: "chain", lenK: 1.0 },
    desc: "쇳물빛 사슬 끝에 갈라져 빛나는 불 추를 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 추로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「불의 원」: 추를 몸 둘레로 2초 동안 돌려 불의 고리를 두르고, 고리에 닿는 적을 태우며 바깥으로 튕겨 낸다",
  });
  F("W16+B10", "돌풍 사슬", "1h", ["kusari.3", "kusari.0", "kusari.2"], "swingLeap", galeChain, {
    kind: "chain", rope: "chain", el: "wind", flex: { grip: { rows: [".hT.", "htTt", ".th."], ax: 3, ay: 1 }, hoff: 0, head: galeHookHead(), rope: "chain", lenK: 1.0 },
    desc: "폭풍빛 사슬 끝에 바람 갈고리를 단 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 갈고리로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「그네 도약」: 갈고리를 앞 위 허공에 걸어 그네처럼 크게 날아가며 지나는 적을 발로 걷어차고, 끝에 사슬을 놓아 앞으로 내려선다 (나는 동안 맞지 않는다)",
  });
  F("B01+B01", "대용암검", "2h", ["two.1", "two.0", "two.2"], "lavaRiver", grandMolten, {
    el: "fire",
    desc: "날 가운데 쇳물 홈이 흐르는 두 배로 넓은 용암 대검. 뒤에서 앞으로 크게 휩쓸고 → 비스듬히 내려 베고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「용암 강」: 대검을 땅에 꽂으면 앞으로 용암이 강처럼 흘러 나가 2초 동안 닿는 적을 태우며 밀어낸다 (벽에서 멈춘다)",
  });
  F("B01+B10", "화염 폭풍검", "2h", ["two.0", "fin.spin", "two.2"], "fireTornado", flameStormBlade, {
    el: "fire",
    desc: "쇳물빛 날을 폭풍 바람 줄이 감아 도는 대검. 비스듬히 내려 베고 → 몸을 한 바퀴 돌려 둘레를 베고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「불 회오리」: 대검을 쥐고 1.5초 동안 팽이처럼 돌아 불 회오리를 일으켜, 둘레 적을 빨아들이며 태우고 끝에 위로 날려 보낸다",
  });
  F("B10+B10", "천둥새 활", "bow", ["bow.1", "bow.2", "bow.0"], "skyVolley", () => thunderbirdBow(PT.bow), {
    kind: "shot", base: "B10", shot: "storm", el: "wind",
    desc: "활대 등에 깃털 날개를 펼치고 손잡이에 번개 무늬를 새긴 활. 반걸음 물러나 쏘고 → 무릎 꿇고 강하게 쏘고 → 재빨리 쏜다 — 쏠 때마다 화살 대신 바람 화살이 지나는 적을 밀어내며 나간다. 특수 「천둥새 비상」: 높이 날아올라 잠시 떠 있는 동안 아래로 무거운 화살 다섯 대를 부채꼴로 쏘아 내리고, 화살이 박힌 자리마다 돌풍이 터진다",
  });
  return R;
}
