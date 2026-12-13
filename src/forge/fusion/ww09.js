// 무기+무기 융합 2판 · 채찍 줄 (12/13 저녁, docs/plan/ww-remake-1213b.md): 쌍마다 실제로 있을 법한 다른 무기 — 우르미 · 작살 · 도리깨 · 포획봉 · 볼라 · 구절편 …
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · 사슬 형태는 손잡이 · 끝 머리 부품을 따로 (flexwpn.js chainForm)
//   wwform.js가 표(T)에 덮어쓴다 · 엔진 독립 (노드에서 열린다)

const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));
const put = (g, x, y, c) => y >= 0 && y < g.length && x >= 0 && x < g[0].length && (g[y][x] = c);
const stamp = (g, x0, y0, rows) => rows.forEach((r, y) => [...r].forEach((c, x) => c !== "." && c !== " " && put(g, x0 + x, y0 + y, c)));
const done = (g, hand) => ({ rows: g.map((r) => r.join("")), hand });
// 선: 칸마다 색 (i = 몇째 칸)
const line = (g, x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) put(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), typeof col === "function" ? col(i) : col); };
// 자루 (나무 결 · 위 밝음 · 아래 그늘): 길이 L, 굵기 3
const shaft = (g, x0, y, L) => { for (let x = 0; x < L; x++) put(g, x0 + x, y - 1, x % 7 === 3 ? "f" : "e"), put(g, x0 + x, y, x % 5 === 1 ? "e" : "f"), put(g, x0 + x, y + 1, x % 6 === 2 ? "c" : "d"); };
// 가죽 감개 (손 자리)
const wrap = (g, x0, y, L) => { for (let x = 0; x < L; x++) put(g, x0 + x, y - 1, x % 2 ? "a" : "b"), put(g, x0 + x, y, x % 2 ? "b" : "c"), put(g, x0 + x, y + 1, x % 2 ? "c" : "d"); };
const P = (rows, ax, ay) => ({ rows, ax, ay });

// ── 사슬 형태 부품 (손잡이 · 끝 머리) ──
export const PART9 = {
  // 우르미 바구니 자루: 둥근 쇠 머리 · 가죽 손잡이 · 손을 감싸는 청동 바구니 (붙는 점 = 오른끝, 띠가 나가는 곳)
  urumiHilt: P(["..xy.......", ".xzzy..xyy.", "yz..bababzy", "z1.cbcbcb.W", "yz..bababzy", ".xzzy..xyy.", "..xy......."], 10, 3),
  ribbonTip: P(["W1", "12"], 0, 0),
  // 쌍아 끈칼: 손 비수 (자루 + 짧은 날) — 붙는 점 = 날 밑 끈 고리
  fangGrip: P(["..yx........", "xyzcbcbz1WW1.", "zydcbcby2333W", "..yx........"], 12, 1),
  fangHead: P(["ab.....1..", "ba2WWW1W1.", ".b3233322W", ".....3...."], 0, 1),
  // 연검: 레이피어 바구니 자루 (붙는 점 = 날이 시작하는 곳)
  rapHilt: P(["...xyx....", "..y...y...", "xyzcbcbzy1", "..y...y...", "...xyx...."], 9, 2),
  // 도리깨: 긴 나무 자루 (끝에 쇠고리) · 쇠테 두른 몽둥이
  flailHandle: P(["fefefefefeeffefefefe.43.", "efefeefefefefefefefe4..3", "dcdcdcdcdccdcdcdcdcd.43."], 23, 1),
  flailClub: P([".43.zyzy.......zyzy...", "4..3yxyefeffefeyxyefe5", ".43.zyzyfefefefzyzyf45", "....zyzy.dcdcd.zyzy5.."], 0, 1),
  // 볼라: 손에 쥔 매듭 · 끈 끝 쇠공
  bolaKnot: P([".bab.", "acbca", ".bab."], 4, 1),
  bolaBall: P([".43.", "4213", "4323", ".33."], 0, 1),
  // 구절편: 짧은 손잡이 (붙는 점 = 첫 마디) · 끝 송곳
  segGrip: P(["xy.......", "zybababy1", "xy.cbcbc2", "........."], 8, 1),
  segTip: P(["..1.....", ".2W1W1..", "32222W1W", ".3333...", "..4....."], 0, 2),
};

// ── 칸 그림 (가방 아이콘 · 손에 든 그림) ──
function urumi() {
  const g = blank(52, 15);
  stamp(g, 0, 4, PART9.urumiHilt.rows);
  // 강철 띠 셋: 붙는 점에서 나와 물결치며 벌어짐 (위 띠 밝음 · 아래 띠 그늘)
  for (const [k, c0, c1, sp] of [[0, "W", "1", -1], [1, "1", "2", 0], [2, "2", "3", 1]]) {
    for (let x = 0; x < 40; x++) { const y = 7 + sp * Math.round((x / 40) * 4) + Math.round(Math.sin(x / 5 + k * 1.3) * 1.4); put(g, 11 + x, y, x % 6 === k ? c0 : c1); }
    put(g, 51, 7 + sp * 4 + Math.round(Math.sin(40 / 5 + k * 1.3) * 1.4), "W");
  }
  return done(g, [6, 7]);
}
function fang() {
  const g = blank(30, 16);
  stamp(g, 0, 2, PART9.fangGrip.rows);
  // 짧은 가죽끈이 아래로 늘어져 둘째 비수
  line(g, 13, 3, 16, 9, (i) => (i % 2 ? "a" : "b")), line(g, 16, 9, 19, 11, (i) => (i % 2 ? "b" : "a"));
  stamp(g, 19, 10, PART9.fangHead.rows);
  return done(g, [5, 3]);
}
function softSword() {
  const g = blank(54, 9);
  stamp(g, 0, 2, PART9.rapHilt.rows);
  // 휘청이는 얇은 강철 띠 (두 칸 → 끝 한 칸)
  for (let x = 0; x < 42; x++) { const y = 4 + Math.round(Math.sin(x / 7) * 1.6 * (x / 42)); put(g, 10 + x, y, x % 5 ? "1" : "W"); x < 30 && put(g, 10 + x, y + 1, x % 4 ? "3" : "2"); }
  put(g, 52, 4 + Math.round(Math.sin(42 / 7) * 1.6), "W");
  return done(g, [5, 4]);
}
function harpoonArt() {
  const g = blank(64, 13);
  shaft(g, 2, 6, 44);
  // 자루에 감긴 밧줄 (가운데 감개) · 끝에서 늘어진 밧줄 꼬리
  for (let x = 14; x < 24; x++) put(g, x, 5, x % 2 ? "a" : "b"), put(g, x, 6, x % 2 ? "b" : "a"), put(g, x, 7, x % 2 ? "c" : "b");
  line(g, 2, 7, 0, 10, (i) => (i % 2 ? "a" : "b")), line(g, 0, 10, 4, 12, (i) => (i % 2 ? "b" : "a"));
  // 작살 머리: 긴 송곳 + 뒤로 젖힌 미늘 둘
  stamp(g, 45, 2, ["....z..........", "....yz.........", "..xyyz.........", "zyyx1W111111...", "zyyx2322222W11W", "zyyx3433333....", "..xyyz.........", "....yz.........", "....z.........."]);
  stamp(g, 51, 1, ["1....", "21...", ".2..."]), stamp(g, 51, 9, [".3...", "32...", "3...."]);
  return done(g, [10, 6]);
}
function hookAxe() {
  const g = blank(40, 26);
  shaft(g, 3, 12, 26);
  wrap(g, 3, 12, 7);
  // 손목 끈 고리 (자루 끝)
  stamp(g, 0, 10, [".ab", "a.b", "a..", ".ab"]);
  // 수염 도끼날 (아래로 길게 늘어진 날) + 등 갈고리
  stamp(g, 26, 2, [
    "......1.....",
    ".....1W1....",
    "....12W1....",
    "...1222W....",
    "..12333W1...",
    "zz233334W...",
    "yz333344W...",
    "yz333344W1..",
    "yz233344W1..",
    "zz233334W1..",
    ".z43333W1...",
    "..4333W1....",
    "...433W1....",
    "....43W1....",
    ".....4W1....",
    "......41....",
  ]);
  stamp(g, 21, 8, ["..3..", ".32..", "321..", "21..."]);
  return done(g, [7, 12]);
}
function flailArt() {
  const g = blank(34, 22);
  stamp(g, 0, 2, PART9.flailHandle.rows);
  // 몽둥이: 고리에서 아래로 꺾여 늘어짐
  const cl = PART9.flailClub;
  for (let i = 0; i < cl.rows[0].length; i++) for (let j = 0; j < cl.rows.length; j++) { const c = cl.rows[j][i]; c !== "." && put(g, 22 + j + Math.round(i * 0.25), 4 + i * 0.8 | 0, c); }
  return done(g, [6, 3]);
}
function catchPole() {
  const g = blank(66, 20);
  shaft(g, 0, 10, 48);
  wrap(g, 6, 10, 8);
  // 끝: 쇠 고리 목 + 밧줄 올가미 (둥근 고리) + 옆으로 굽은 작은 갈고리 날
  stamp(g, 47, 8, ["zy.", "y1W", "z23", "zy."]);
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2, x = 57 + Math.cos(q) * 6.5, y = 9 + Math.sin(q) * 6; put(g, Math.round(x), Math.round(y), a % 3 ? "a" : "b"); }
  line(g, 50, 9, 51, 9, "b");
  stamp(g, 48, 1, ["..1..", ".1W..", "12...", "2....", "3...."]);
  return done(g, [10, 10]);
}
function bullwhip() {
  const g = blank(30, 20);
  // 손잡이 + 둥글게 감긴 굵은 줄 (쇠가시)
  stamp(g, 0, 8, ["xy.......", "zybababa.", "yzcbcbcba", "xy......."]);
  for (let a = 0; a < 70; a++) { const q = (a / 70) * Math.PI * 2 * 1.6, r = 8 - a * 0.05, x = 18 + Math.cos(q) * r, y = 10 + Math.sin(q) * r * 0.85; put(g, Math.round(x), Math.round(y), a % 4 ? (a % 3 ? "a" : "b") : "c"); a % 6 === 0 && put(g, Math.round(x + Math.cos(q) * 1.5), Math.round(y + Math.sin(q) * 1.5), "2"); }
  return done(g, [4, 9]);
}
function grappleFistArt(fist) {
  const g = blank(26, 20);
  stamp(g, 2, 5, fist.rows);
  // 손목 위 닻 (세 갈래 갈고리) + 감긴 끈
  stamp(g, 4, 0, ["...1.1.1", "..12.2.2", ".223222W", "..12.2.2", "...1.1.1"]);
  for (let x = 2; x < 6; x++) put(g, x, 4, x % 2 ? "a" : "b");
  stamp(g, 0, 7, [".ab", "ab.", "ba.", ".ab"]);
  return done(g, [8, 11]);
}
function snareBow(bow) {
  const g = blank(26, 44);
  stamp(g, 4, 1, bow.rows);
  // 활대 가운데 감긴 밧줄 타래 + 끝 고리 화살촉
  for (let y = 17; y < 26; y++) put(g, 3, y, y % 2 ? "a" : "b"), put(g, 2, y, y % 2 ? "b" : "c");
  stamp(g, 0, 26, [".ab.", "a..b", ".ab."]);
  stamp(g, 15, 19, ["..1..", ".2.2.", "..3..", "fefef"]);
  return done(g, [15, 21]);
}
function harpoonXbow(xb) {
  const g = blank(48, 22);
  stamp(g, 2, 2, xb.rows);
  // 장전된 작살 (앞으로 튀어나옴) + 개머리 밑 감개 드럼
  line(g, 18, 10, 40, 10, (i) => (i % 5 ? "e" : "f")), line(g, 18, 11, 40, 11, "d");
  stamp(g, 40, 7, ["1....", "21...", "2W111", "3322W", "32...", "3...."]);
  stamp(g, 6, 15, [".yzy.", "yabay", "zbcbz", ".yzy."]);
  return done(g, [9, 10]);
}
function bolaArt() {
  const g = blank(26, 22);
  stamp(g, 0, 9, PART9.bolaKnot.rows);
  // 매듭에서 셋으로 갈라진 가죽끈 · 끝 쇠공
  for (const [ex, ey] of [[19, 2], [21, 11], [17, 18]]) { line(g, 4, 10, ex, ey, (i) => (i % 2 ? "a" : "b")); stamp(g, ex, ey - 1, PART9.bolaBall.rows); }
  return done(g, [2, 10]);
}
function slingStaff() {
  const g = blank(46, 20);
  shaft(g, 0, 6, 36);
  wrap(g, 10, 6, 6);
  // 끝: 갈래 진 나무 머리 + 늘어진 끈 둘 + 가죽 주머니 (안에 돌)
  stamp(g, 35, 3, [".ef..", "ef.e.", "f...f", "ef.e.", ".ef.."]);
  line(g, 38, 4, 41, 12, (i) => (i % 2 ? "a" : "b")), line(g, 38, 8, 39, 13, (i) => (i % 2 ? "b" : "a"));
  stamp(g, 37, 12, [".bab.", "bcp4b", "ac43a", ".bcb."]);
  return done(g, [13, 6]);
}
function ribbonBook(book) {
  const g = blank(26, 34);
  stamp(g, 2, 0, book.rows);
  // 책 아래로 늘어진 룬 책갈피 끈 셋 (붉은 · 보라 · 남빛) — 룬 점이 박혀 있다
  for (const [x0, c, r] of [[6, "R", "P"], [10, "p", "W"], [14, "v", "B"]]) for (let y = 0; y < 18; y++) { const x = x0 + Math.round(Math.sin(y / 3 + x0) * 1.2); put(g, x, 14 + y, y % 5 === 2 ? r : c); }
  return done(g, [10, 7]);
}
function segWhip() {
  const g = blank(46, 14);
  stamp(g, 0, 5, PART9.segGrip.rows);
  // 쇠막대 아홉 마디 (마디마다 고리) — 살짝 물결
  for (let i = 0; i < 7; i++) { const x = 9 + i * 5, y = 6 + Math.round(Math.sin(i * 0.9) * 2); line(g, x, y, x + 3, y, (k) => (k === 0 ? "4" : k % 2 ? "1" : "2")); line(g, x, y + 1, x + 3, y + 1, "3"); put(g, x + 4, y, "5"); }
  stamp(g, 44 - 8, 6 + Math.round(Math.sin(7 * 0.9) * 2) - 2, PART9.segTip.rows);
  return done(g, [4, 6]);
}
function fireWhip() {
  const g = blank(30, 20);
  stamp(g, 0, 8, ["xy.......", "zynonono.", "yzonnnona", "xy......."]);
  for (let a = 0; a < 66; a++) { const q = (a / 66) * Math.PI * 2 * 1.5, r = 8 - a * 0.05, x = 18 + Math.cos(q) * r, y = 10 + Math.sin(q) * r * 0.85; put(g, Math.round(x), Math.round(y), a % 5 ? (a % 2 ? "o" : "n") : "O"); a % 7 === 0 && put(g, Math.round(x), Math.round(y) - 1, "o"); }
  return done(g, [4, 9]);
}
function windWhip() {
  const g = blank(30, 22);
  stamp(g, 0, 9, ["xy.......", "zyththt..", "yzhththt.", "xy......."]);
  for (let a = 0; a < 66; a++) { const q = (a / 66) * Math.PI * 2 * 1.5, r = 8 - a * 0.05, x = 18 + Math.cos(q) * r, y = 11 + Math.sin(q) * r * 0.85; put(g, Math.round(x), Math.round(y), a % 5 ? (a % 2 ? "t" : "h") : "T"); }
  stamp(g, 6, 2, ["T..", "tT.", "htT", ".ht"]), stamp(g, 22, 0, ["..T", ".Tt", "Tth", "th."]);
  return done(g, [4, 10]);
}

// ── 표: 이름 · 갈래 · 쥐는 법 · 타 · 특수 · 그림 · 덧 (설명은 코드가 하는 것만) ──
export function row09(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W02+W09", "우르미", "1h", ["meteor.0", "kusari.0", "kusari.2"], "ribbonStorm", urumi, {
    kind: "chain", rope: "steel", flex: { grip: PART9.urumiHilt, hoff: 6, head: PART9.ribbonTip, rope: "steel", strands: 3, lenK: 1.1 },
    desc: "바구니 자루에 얇은 강철 띠 세 가닥을 단 검. 띠를 옆으로 크게 휩쓸고 → 내려 휘두르고 → 머리 위로 돌려 둘레를 벤다 (휘두를 때마다 띠 셋이 부채처럼 벌어진다). 특수 「강철 꽃」: 몸째 세 바퀴 돌며 띠가 둘레를 원반처럼 베고 적을 안으로 휘말아 들인 뒤, 세 갈래로 앞을 후려친다",
  });
  F("W03+W09", "쌍아 끈칼", "1h", ["quick.0", "kusari.3", "quick.2"], "fangOrbit", fang, {
    kind: "chain", rope: "cord", flex: { grip: PART9.fangGrip, hoff: 2, head: PART9.fangHead, rope: "cord", lenK: 0.8 },
    desc: "손에 쥔 비수의 날밑에 짧은 가죽끈, 끈 끝에 둘째 비수를 단 무기. 손 비수로 짧게 찌르고 → 끈 비수를 곧게 던졌다 감아 들이고 → 파고들며 올려친다. 특수 「쌍아 돌개」: 끈 비수가 몸 둘레를 두 바퀴 돌며 베다가 앞 적에 날아가 꽂혀 그 자리에 묶고, 당겨 뽑으며 벤다",
  });
  F("W04+W09", "연검", "1h", ["kusari.3", "kusari.0", "kusari.1"], "flickFan", softSword, {
    kind: "chain", rope: "steel", flex: { grip: PART9.rapHilt, hoff: 1, head: PART9.ribbonTip, rope: "steel", wide: 1, lenK: 1.15 },
    desc: "레이피어 자루에 채찍처럼 휘는 얇은 강철 날을 단 검. 날을 곧게 튕겨 찌르고 → 내려 휘감고 → 올려 휘감는다. 특수 「꽃잎 찌르기」: 휘는 날을 위아래로 번갈아 부채꼴로 여덟 번 튕겨 찌른다",
  });
  F("W05+W09", "작살", "pole", ["thrust.0", "halb.1", "thrust.1"], "harpoon", harpoonArt, {
    desc: "미늘 달린 창끝에 밧줄을 감은 장대. 곧게 찌르고 → 걸어서 몸 쪽으로 끌어내리고 → 한 발 더 디디며 위로 찌른다. 특수 「작살 던지기」: 겨눈 쪽으로 던져 처음 꿴 적을 밧줄로 끌어와 내 앞 땅에 내리꽂는다 (무거운 적은 그 자리에 내리꽂고, 벽에 박히면 밧줄을 타고 그리로 날아간다)",
  });
  F("W06+W09", "갈고리 도끼", "2h", ["axe.1", "halb.1", "axe.2"], "axeTether", hookAxe, {
    desc: "아래로 길게 늘어진 수염 날과 등 갈고리를 단 도끼, 자루 끝에 손목 끈. 아래에서 걸어 올려치고 → 갈고리로 걸어 끌어내리고 → 뛰어 내려찍어 땅에 박았다 뽑는다. 특수 「도끼 줄타기」: 도끼를 돌려 던져 적 · 벽에 박고, 손목 끈을 당겨 그리로 날아가 두 발로 걷어차며 도끼를 뽑는다",
  });
  F("W07+W09", "도리깨", "2h", ["meteor.1", "meteor.0", "meteor.1"], "thresh", flailArt, {
    kind: "chain", rope: "link", flex: { grip: PART9.flailHandle, hoff: 16, head: PART9.flailClub, rope: "link", lenK: 0.35 },
    desc: "긴 나무 자루 끝 쇠고리에 쇠테 두른 몽둥이를 매단 무기. 머리 위로 넘겨 앞 땅을 찍고 → 옆으로 크게 돌려 치고 → 다시 넘겨 찍는다. 특수 「타작」: 앞으로 걸어 나가며 네 번 연달아 넘겨 내리찍는다 — 찍을 때마다 앞 땅이 튀고 가벼운 적이 뜨며, 넷째가 가장 세다",
  });
  F("W08+W09", "포획봉", "pole", ["halb.1", "thrust.0", "reap.1"], "lassoSpin", catchPole, {
    desc: "긴 장대 끝에 밧줄 올가미와 작은 갈고리 날을 단 사냥 도구. 걸어서 몸 쪽으로 끌어내리고 → 올가미로 곧게 찌르고 → 발목 높이로 휩쓴다. 특수 「올가미 휘돌리기」: 앞의 가벼운 적을 올가미로 걸어 머리 위로 들어 두 바퀴 돌려 둘레를 치고, 앞으로 내던져 떨어진 자리가 흔들린다 (무거운 적은 올가미로 세게 조여 멈칫하게 한다)",
  });
  F("W09+W09", "가시 장채찍", "1h", ["whip.1", "whip.0", "whip.2", "whip.2"], "thunderCrack", bullwhip, {
    kind: "whip", whip: { lenK: 1.35, barbs: 1, thick: 0.55 }, hold: { a: 1.25, hand: 1, ready: 1.0 },
    desc: "보통 채찍보다 길고 굵게 꼰 가죽에 쇠가시를 박은 채찍. 올려 튕기고 → 내려 튕기고 → 끝을 두 번 멀리 터뜨린다. 특수 「천둥 채찍」: 앞 반원을 따라 다섯 번 연달아 끝이 터지며, 터질 때마다 공기가 고리로 갈라진다 (다섯째가 가장 멀고 세다)",
  });
  F("W09+W10", "갈고리 권갑", "claw", ["quick.0", "quick.1", "fin.lunge"], "grappleFist", () => grappleFistArt(PT.fist), {
    desc: "손목 위에 세 갈래 닻과 감긴 끈을 단 권갑. 짧게 내지르고 → 어깨를 돌려 크게 휘두르고 → 몸을 던져 깊게 찌른다. 특수 「갈고리 비행」: 닻을 쏘아 겨눈 쪽 적 · 벽에 걸고, 끈을 감아 그리로 날아가 내리꽂는 주먹으로 둘레 땅까지 친다",
  });
  F("W09+W11", "올무 활", "bow", ["bow.0", "bow.2", "bow.1"], "tetherVolley", () => snareBow(PT.bow), {
    kind: "shot", base: "W11", shot: "tether",
    desc: "활대 가운데 밧줄 타래를 감은 사냥 활. 재빨리 쏘고 → 무릎 꿇고 강하게 쏘고 → 반걸음 물러나 쏜다 — 쏠 때마다 화살 대신 끈 달린 화살이 나가 맞은 적이 끈에 걸려 멈칫한다. 특수 「포박 사격」: 끈 화살 셋이 적을 꿰고, 끈이 한 점으로 당겨져 꿴 적들을 모아 묶는다",
  });
  F("W09+W12", "작살 쇠뇌", "bow", ["bow.3", "bow.3", "bow.2"], "pinShot", () => harpoonXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "harpoon",
    desc: "작살을 장전하고 개머리 밑에 감개 드럼을 단 쇠뇌. 어깨에 대고 두 번 쏘고 → 무릎 꿇고 강하게 쏜다 — 쏜 볼트마다 손에서 밧줄이 따라가며, 하나 더 꿰뚫고 맞은 적을 크게 밀어낸다. 특수 「꿰어 박기」: 작살이 줄지은 적을 꿰고, 꿴 가벼운 적을 싣고 날아가 벽 · 끝자리에 박아 묶는다",
  });
  F("W09+W13", "볼라", "1h", ["meteor.0", "kusari.2", "meteor.2"], "bolaBind", bolaArt, {
    kind: "chain", rope: "cord", flex: { grip: PART9.bolaKnot, hoff: 0, head: PART9.bolaBall, rope: "cord", strands: 3, lenK: 0.9 },
    desc: "매듭에서 세 갈래로 갈라진 가죽끈 끝에 쇠공을 단 투척 무기. 옆으로 크게 돌려 치고 → 머리 위로 돌려 둘레를 치고 → 두 바퀴 돌려 곧게 던진다 (끈 셋이 따로 늘어져 돈다). 특수 「볼라 던지기」: 머리 위로 두 바퀴 돌려 던지면, 처음 맞은 적의 다리를 끈이 감아 그 자리에 묶고 둘레를 쇠공이 친다",
  });
  F("W09+W14", "투석 지팡이", "staff", ["staff.1", "staff.0", "staff.2"], "slingMeteor", slingStaff, {
    kind: "shot", base: "W14", shot: "sling", el: "arcane",
    desc: "갈래 진 지팡이 끝에 가죽 주머니 투석끈을 단 무기. 쓸어 올려 쏘고 → 앞으로 내밀어 쏘고 → 땅을 찍어 쏜다 — 쏠 때마다 높이 휘어 떨어지는 돌이 덧붙어 떨어진 자리 둘레를 친다. 특수 「운석 투석」: 주머니를 두 바퀴 돌려 빛을 모은 큰 돌을 높이 던지고, 떨어진 자리가 터지며 돌조각이 튄다",
  });
  F("W09+W15", "주문끈 마도서", "staff", ["staff.0", "staff.1", "staff.0"], "ribbonBind", () => ribbonBook(PT.book), {
    kind: "shot", base: "W15", shot: "ribbon", el: "arcane",
    desc: "룬을 새긴 책갈피 끈 셋이 길게 늘어진 마도서. 내밀어 쏘고 → 쓸어 올려 쏘고 → 다시 내민다 — 쏠 때마다 책갈피 끈이 채찍처럼 앞으로 뻗었다 돌아오며 지나는 적을 모두 벤다. 특수 「결박 주문」: 끈 셋이 가까운 적 셋에게 날아가 감아 묶고, 묶인 적마다 책장이 날아와 벤다",
  });
  F("W09+W16", "구절편", "1h", ["kusari.0", "kusari.2", "kusari.3"], "ironWheel", segWhip, {
    kind: "chain", rope: "rods", flex: { grip: PART9.segGrip, hoff: 1, head: PART9.segTip, rope: "rods", lenK: 1 },
    desc: "쇠막대 아홉 마디를 고리로 이은 채찍, 끝에 송곳. 내려 휘둘러 끝으로 치고 → 머리 위로 돌려 둘레를 치고 → 앞으로 곧게 뻗었다 거둔다. 특수 「쇠바퀴」: 마디를 몸 앞에서 바퀴처럼 세워 돌리며 걸어 나간다 — 닿는 적을 연달아 치고 앞에서 날아오는 적 투사체를 쳐 내며, 끝에 크게 밀어낸다",
  });
  F("W09+B01", "불채찍", "1h", ["whip.0", "whip.2", "whip.1"], "fireLasso", fireWhip, {
    kind: "whip", el: "fire", whip: { lenK: 1.1, el: "fire", rim: 0xff9a40, core: 0xffe0a0, lea: [0xb84a1c, 0x8a2a10, 0xff9a40] }, hold: { a: 1.25, hand: 1, ready: 1.0 },
    desc: "쇳물처럼 달아오른 가죽을 꼰 채찍 (휘두를 때마다 불티가 흩날린다). 내려 튕기고 → 끝을 멀리 터뜨리고 → 올려 튕긴다. 특수 「불 올가미」: 앞으로 던진 불 고리가 둘레 적들을 감싸 조여들며 태우다가, 한데 모인 자리에서 터진다",
  });
  F("W09+B10", "회오리 채찍", "1h", ["whip.1", "whip.0", "whip.2"], "whipTornado", windWhip, {
    kind: "whip", el: "wind", whip: { lenK: 1.15, el: "wind", rim: 0x5ac0a0, core: 0xe0fff0, lea: [0x2a7a68, 0x1e5a4c, 0x5ac0a0] }, hold: { a: 1.25, hand: 1, ready: 1.0 },
    desc: "청록 바람 깃을 꼬아 넣은 채찍 (휘두를 때마다 잎이 흩날린다). 올려 튕기고 → 내려 튕기고 → 끝을 멀리 터뜨린다. 특수 「용오름」: 머리 위로 채찍을 돌려 회오리를 일으켜 앞으로 보낸다 — 회오리가 지나는 적을 빨아들여 띄우며 여러 번 벤다",
  });
  return R;
}

// 다른 줄 파일(ww01.js …)이 같이 쓰는 칸 그림 도구
export const GT = { blank, put, stamp, line, shaft, wrap, done, P };
