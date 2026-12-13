// 무기+무기 융합 형태 그림 조립 (12/13): 바탕 무기 칸 그림(weapongrid.js)에서 오려 낸 부품(날 · 자루 · 머리 · 고리 …)을 형태 갈래마다 정해진 자리에 맞춰 한 자루로
//   부품 = { rows, ax, ay } (ax, ay = 붙는 점) · 그림은 오른쪽을 향함(손잡이 왼쪽) · 재질 바꿈 = 쇠 칸(W 1~5)을 쇳물 · 폭풍 · 마력 글자로
//   엔진 독립 (노드에서 열린다)
import { WGRID } from "../weapongrid.js";

// ── 오리기 ──
const crop = (id, x0, y0, x1, y1, ax, ay, skip = "") => ({ rows: WGRID[id].rows.slice(y0, y1 + 1).map((r) => [...r.slice(x0, x1 + 1)].map((c) => (skip.includes(c) ? "." : c)).join("")), ax, ay });
const flipX = (P) => ({ rows: P.rows.map((r) => [...r].reverse().join("")), ax: P.rows[0].length - 1 - P.ax, ay: P.ay });
const flipY = (P) => ({ rows: [...P.rows].reverse(), ax: P.ax, ay: P.rows.length - 1 - P.ay });
// 90° 돌림 (시계 방향): (x, y) → (H-1-y, x)
const rotCW = (P) => { const H = P.rows.length, W = P.rows[0].length; return { rows: Array.from({ length: W }, (_, x) => Array.from({ length: H }, (_, y) => P.rows[H - 1 - y][x]).join("")), ax: H - 1 - P.ay, ay: P.ax }; };
const rotCCW = (P) => flipY(flipX(rotCW(P)));
const MATS = {
  molten: { W: "O", 1: "O", 2: "o", 3: "o", 4: "n", 5: "n" },
  storm: { W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" },
  violet: { W: "P", 1: "P", 2: "p", 3: "p", 4: "j", 5: "j" },
  // 나무 · 가죽까지 물들이기 (활대처럼 쇠가 없는 부품)
  stormwood: { e: "T", f: "t", a: "t", b: "h", c: "h", d: "h", s: "T", W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" },
  violetwood: { e: "P", f: "p", a: "p", b: "j", c: "j", d: "j", W: "P", 1: "P", 2: "p", 3: "p", 4: "j", 5: "j" },
};
const recolor = (P, mat) => (MATS[mat] ? { ...P, rows: P.rows.map((r) => [...r].map((c) => MATS[mat][c] ?? c).join("")) } : P);

// ── 부품 (바탕 그림에서) ──
export const PART = {
  hilt1: crop("W01", 0, 1, 12, 9, 12, 5), // 장검 자루: 붙는 점 = 코등이 오른쪽 가운데
  blade1: crop("W01", 13, 4, 33, 8, 0, 2),
  hilt2: crop("W02", 0, 1, 16, 15, 16, 7),
  blade2: crop("W02", 17, 5, 48, 11, 0, 3),
  dhilt: crop("W03", 0, 3, 8, 7, 8, 2),
  dag: crop("W03", 9, 3, 21, 7, 0, 2),
  rhilt: crop("W04", 0, 1, 13, 11, 13, 5),
  rap: crop("W04", 14, 5, 52, 7, 0, 1),
  shaft: crop("W05", 1, 4, 39, 6, 38, 1), // 창 자루: 붙는 점 = 오른끝
  tip: crop("W05", 40, 1, 57, 7, 0, 4, "Rrqz"),
  axe: crop("W06", 42, 9, 53, 21, 0, 2), // 도끼 머리 (자루 꿰인 채): 붙는 점 = 자루 줄 왼끝
  axeHead: crop("W06", 42, 9, 53, 21, 0, 2, "efcd"), // 자루 없는 도끼 머리 (사슬 끝 · 주먹)
  hshaft: crop("W07", 1, 8, 23, 12, 22, 2), // 망치 자루
  ham: crop("W07", 24, 2, 35, 18, 0, 8),
  scy: crop("W08", 12, 4, 39, 24, 22, 18), // 낫날 + 목: 붙는 점 = 자루 끝
  scyHead: crop("W08", 12, 4, 39, 24, 22, 18, "abcdef"), // 자루 없는 낫날
  fist: crop("W10", 0, 2, 16, 14, 6, 6),
  bow: crop("W11", 0, 0, 14, 40, 11, 20),
  xbow: crop("W12", 0, 1, 27, 17, 7, 8),
  ring: crop("W13", 0, 0, 18, 18, 9, 9),
  orb: crop("W14", 28, 2, 39, 12, 0, 5),
  sshaft: crop("W14", 1, 5, 27, 9, 26, 2),
  book: crop("W15", 2, 2, 18, 15, 0, 7),
  sickle: crop("W16", 6, 1, 17, 10, 0, 9),
  mblade: crop("B01", 17, 5, 48, 11, 0, 3),
  whipH: crop("W09", 1, 3, 14, 7, 13, 2), // 채찍 손잡이 (매듭 고리 포함): 붙는 점 = 오른끝
  kama: flipX(crop("W16", 1, 1, 18, 12, 0, 10)), // 사슬낫의 낫 (뒤집어 날이 손 뒤로): 붙는 점 = 자루 끝(사슬 고리)
  mhilt: crop("B01", 0, 1, 16, 15, 16, 7),
  // 손으로 찍은 작은 부품
  limbs: { rows: ["..1.", ".1e.", ".fe.", "1fe.", "1fe.", "1f..", "1f..", "1f..", "zyz.", "1f..", "1f..", "1f..", "1fe.", "1fe.", ".fe.", ".1e.", "..1."], ax: 1, ay: 8 }, // 짧은 활대 (가운데에 쥠)
  arrowhead: { rows: ["..1....", ".421...", "4322W11", ".432...", "..3...."], ax: 0, ay: 2 },
  tinybook: { rows: ["RRRRRq", "RxrryqR", "RrBvrqk", "RrvBrql", "Rxrryqk", "qqqqqq."], ax: 0, ay: 3 },
  gripring: { rows: [".bab.", "ac.cb", "bc.da", ".bab."], ax: 4, ay: 1 },
  mag: { rows: ["fefef", "e2b2e", "f2b2f", "efefe"], ax: 2, ay: 0 }, // 쇠뇌 탄창 상자
  feather: { rows: ["T..", "tT.", "htT", ".ht"], ax: 2, ay: 3 },
  ball: { rows: ["...1...", "..525..", ".52215.", "1521135", ".53335.", "..535..", "...3..."], ax: 0, ay: 3 },
};

// ── 그림판 ──
export function board() {
  const C = new Map();
  let hand = [0, 0];
  const B = {
    put(x, y, c) { c !== "." && c !== " " && C.set(x + "," + y, c); },
    // 부품을 붙는 점이 (x, y)에 오게
    place(P, x, y, mat) { const Q = mat ? recolor(P, mat) : P; Q.rows.forEach((r, j) => [...r].forEach((c, i) => B.put(x + i - Q.ax, y + j - Q.ay, c))); return B; },
    hand(x, y) { hand = [x, y]; return B; },
    // 끝에 잇기: y 줄의 오른끝 바로 다음에 부품의 붙는 줄 왼끝이 오게 (빈틈 없이) · 꼬리에 잇기: 왼끝 바로 앞에 오른끝
    tip(P, y, mat) { const Q = mat ? recolor(P, mat) : P, r = Q.rows[Q.ay], c0 = r.search(/[^.]/); return B.place(Q, B.edge(y, 1) + 1 - c0 + Q.ax, y); },
    butt(P, y, mat) { const Q = mat ? recolor(P, mat) : P, r = Q.rows[Q.ay], c1 = r.length - 1 - [...r].reverse().join("").search(/[^.]/); return B.place(Q, B.edge(y, -1) - 1 - c1 + Q.ax, y); },
    edge(y, s) { let v = s > 0 ? -1e9 : 1e9; for (const k of C.keys()) { const [x, yy] = k.split(",").map(Number); if (yy === y) v = s > 0 ? Math.max(v, x) : Math.min(v, x); } return v; },
    // 결과: 여백 1칸, 손 자리 옮김
    done() {
      const ks = [...C.keys()].map((k) => k.split(",").map(Number));
      const x0 = Math.min(...ks.map((k) => k[0])) - 1, y0 = Math.min(...ks.map((k) => k[1])) - 1, x1 = Math.max(...ks.map((k) => k[0])) + 1, y1 = Math.max(...ks.map((k) => k[1])) + 1;
      const rows = [];
      for (let y = y0; y <= y1; y++) { let s = ""; for (let x = x0; x <= x1; x++) s += C.get(x + "," + y) ?? "."; rows.push(s); }
      return { rows, hand: [hand[0] - x0, hand[1] - y0] };
    },
  };
  return B;
}
export { flipX, flipY, rotCW, rotCCW, recolor };

// 마디 날 (사복검): 길이 n마디, 재질
export function snakeBlade(B, x, y, n, mat = "steel", big = 0, style = "cord") {
  const P = big ? ["1...", "21..", "W111", "2445", "4544", "4544", "3554", "3222"] : ["1...", "21..", "W111", "2445", "4544", "3554", "3222"];
  const M = MATS[mat];
  const rc = (c) => (M?.[c] ?? c);
  // cord(채찍): 마디 사이 가죽끈 매듭 · chain(사슬낫): 마디 사이 쇠고리가 드러남 + 끝 갈고리
  const st = style === "chain" ? 6 : 5;
  for (let i = 0; i < n; i++) {
    const px = x + i * st;
    P.forEach((r, j) => [...r].forEach((c, k) => c !== "." && B.put(px + k, y - 4 + j, rc(c))));
    if (style === "chain") { B.put(px + 4, y, "3"); B.put(px + 5, y - 1, "2"); B.put(px + 5, y + 1, "4"); B.put(px + 5, y, "."); }
    else { B.put(px + 4, y + (big ? 1 : 0), "b"); B.put(px + 4, y + (big ? 2 : 1) + (i % 2), "c"); }
  }
  const tx = x + n * st - (style === "chain" ? 2 : 1);
  [["1..", -2], ["22.", -1], ["41W", 0], ["33.", 1], ["3..", 2]].forEach(([r, dy]) => [...r].forEach((c, k) => c !== "." && B.put(tx + k, y + dy, rc(c))));
  // 갈고리: 끝 위로 젖힌 가시
  if (style === "chain") [[0, -3, "4"], [-1, -4, "3"], [-2, -5, "2"], [-3, -5, "1"], [-1, -3, "W"]].forEach(([dx, dy, c]) => B.put(tx + dx, y + dy, rc(c)));
}
