// 2차 융합(형태 + 마법) 무기 그림: 속성마다 하나 — 형태 그림의 날을 그 속성 몸으로 칠하고, 속성마다 다른 무늬를 칸에 새긴다
//   불 = 검게 달군 날 + 금빛 균열 + 위로 이는 불꽃 혀 · 얼음 = 서리 날 + 아래 고드름 + 위로 돋은 결정
//   번개 = 보랏빛 날 + 날을 가르는 금빛 번개 + 위로 튀는 지그재그 · 바람 = 청록 날 + 날 곁을 나란히 흐르는 바람 줄
//   땅 = 모래돌 날 + 갈라진 금 + 위아래로 붙은 바위 덩이 · 독 = 독초 날 + 썩은 반점 + 아래로 늘어져 떨어지는 방울
//   빛 = 금빛 흰 날 + 칼끝에서 사방으로 뻗는 빛살 + 위에 반짝이는 십자 · 어둠 = 보라 날 + 빛나는 새김 + 위아래 가시 + 위로 피는 연기
import { WGRID } from "../weapongrid.js";
import { setBladeOf } from "../weaponart.js";
import { MAT, fusedWeaponGrid } from "./art.js";
import { formOf } from "./wwform.js";

const hs = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
// 속성 → 날 재질(손에 든 날 빛) · 날 몸 칠 (쇠 글자 W 1 2 3 4 5 → 그 속성 글자)
const BODY = {
  fire: { mat: "molten", W: "O", 1: "o", 2: "n", 3: "n", 4: "r", 5: "q" },
  ice: { mat: "frost", W: "B", 1: "B", 2: "v", 3: "v", 4: "u", 5: "u" },
  lightning: { mat: "lightning", W: "G", 1: "G", 2: "V", 3: "V", 4: "j", 5: "j" },
  wind: { mat: "storm", W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" },
  earth: { mat: "stone", W: "Q", 1: "Q", 2: "3", 3: "U", 4: "4", 5: "X" },
  poison: { mat: "venom", W: "N", 1: "N", 2: "S", 3: "S", 4: "Z", 5: "Z" },
  light: { mat: "radiant", W: "A", 1: "A", 2: "C", 3: "C", 4: "D", 5: "D" },
  dark: { mat: "shadow", W: "p", 1: "p", 2: "j", 3: "j", 4: "j", 5: "j" },
};
export const WWM_ART = Object.fromEntries(Object.entries(BODY).map(([k, v]) => [k, { mat: v.mat }]));
// 날 칸 알아보기: 쇠 글자 + 어느 속성 재질 글자든 (형태가 이미 재질 날일 수 있다) → 쇠 밝기 글자로
const INV = { W: "W", 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" };
for (const M of Object.values(MAT)) for (const k of ["5", "4", "3", "2", "1", "W"]) INV[M[k]] ??= k;
for (const [c, k] of Object.entries({ P: "W", p: "2", j: "4" })) INV[c] ??= k;

// 따로 찍는 부품(사슬 끝 머리)의 날 칸을 그 속성 몸으로
export const wwmRecolor = (part, el) => { const B = BODY[el]; return B && part?.rows ? { ...part, rows: part.rows.map((r) => [...r].map((c) => (INV[c] ? B[INV[c]] : c)).join("")) } : part; };

const MOTIF = {
  fire(S) {
    for (const [x, y] of S.inner) hs(x, y, S.seed) < 0.2 && S.put(x, y, "O"); // 금빛 균열
    for (const [x, y] of S.top) {
      const r = hs(x, y, S.seed + 1);
      if (r > 0.72) continue;
      const h = 1 + Math.floor(r * 4.4);
      for (let k = 1; k <= h; k++) S.free(x - (k >> 1), y - k, k === h ? "O" : k === 1 ? "n" : "o");
    }
  },
  ice(S) {
    for (const [x, y] of S.bot) {
      const r = hs(x, y, S.seed + 2);
      if (r > 0.5) continue;
      const h = 1 + Math.floor(r * 7);
      for (let k = 1; k <= h; k++) S.free(x, y + k, k === h ? "B" : "v");
    }
    for (const [x, y] of S.top) {
      const r = hs(x, y, S.seed + 3);
      r < 0.22 && (S.free(x, y - 1, "B"), S.free(x, y - 2, "B"), r < 0.1 && (S.free(x + 1, y - 3, "B"), S.free(x - 1, y - 1, "u")));
    }
  },
  lightning(S) {
    // 날을 가르는 번개: 날 칸을 따라 지그재그로 흰 노랑
    const col = new Map();
    for (const [x, y] of S.blade) (col.get(x) ?? col.set(x, []).get(x)).push(y);
    for (const [x, ys] of col) {
      if (ys.length < 2) continue;
      ys.sort((p, q) => p - q);
      const y = ys[(ys.length - 1) >> 1] + [-1, 0, 1, 0][(x >> 1) % 4];
      ys.includes(y) && S.put(x, y, "Y");
    }
    for (const [x, y] of S.top) {
      const r = hs(x, y, S.seed + 4);
      r < 0.2 && (S.free(x + 1, y - 1, "Y"), S.free(x, y - 2, "G"), S.free(x + 1, y - 3, "Y"), r < 0.08 && S.free(x + 2, y - 4, "Y"));
    }
    for (const [x, y] of S.bot) hs(x, y, S.seed + 5) < 0.12 && (S.free(x - 1, y + 1, "G"), S.free(x, y + 2, "Y"));
  },
  wind(S) {
    // 날 곁 한 칸 떨어져 나란히 흐르는 바람 줄 (자루 쪽으로 꼬리)
    for (const [list, dy] of [[S.top, -2], [S.bot, 2]]) for (const [x, y] of list) {
      const r = hs(x, y, S.seed + 6 + dy);
      if (r > 0.3) continue;
      const n = 2 + Math.floor(r * 10);
      for (let k = 0; k < n; k++) S.free(x - k, y + dy + (k > n - 2 ? Math.sign(dy) : 0), k < 2 ? "T" : "t");
    }
  },
  earth(S) {
    for (const [x, y] of S.inner) hs(x, y, S.seed + 7) < 0.16 && S.put(x, y, "X");
    for (const [list, dy] of [[S.top, -1], [S.bot, 1]]) for (const [x, y] of list) {
      const r = hs(x, y, S.seed + 8 + dy);
      if (r > (dy < 0 ? 0.34 : 0.2)) continue;
      S.free(x, y + dy, "U"), S.free(x + 1, y + dy, "X"), r < 0.16 && (S.free(x, y + dy * 2, "Q"), S.free(x + 1, y + dy * 2, "U"));
    }
  },
  poison(S) {
    for (const [x, y] of S.inner) hs(x, y, S.seed + 9) < 0.2 && S.put(x, y, "Z");
    for (const [x, y] of S.bot) {
      const r = hs(x, y, S.seed + 10);
      if (r > 0.45) continue;
      const h = 1 + Math.floor(r * 6);
      for (let k = 1; k <= h; k++) S.free(x, y + k, k === h ? "N" : "S");
      r < 0.14 && S.free(x, y + h + 2, "S");
    }
    for (const [x, y] of S.top) hs(x, y, S.seed + 11) < 0.1 && S.free(x, y - 1, "S");
  },
  light(S) {
    const [tx, ty] = S.tip;
    for (const [dx, dy, n] of [[1, 0, 4], [1, -1, 3], [1, 1, 3], [0, -1, 3], [0, 1, 3], [-1, -1, 2], [-1, 1, 2]]) for (let k = 1; k <= n; k++) S.free(tx + dx * k, ty + dy * k, k < 2 ? "A" : k < 3 ? "C" : "D");
    for (const [x, y] of S.top) {
      if (hs(x, y, S.seed + 12) > 0.09) continue;
      S.free(x, y - 3, "A"), S.free(x - 1, y - 3, "C"), S.free(x + 1, y - 3, "C"), S.free(x, y - 4, "C"), S.free(x, y - 2, "C");
    }
  },
  dark(S) {
    for (const [x, y] of S.inner) hs(x, y, S.seed + 13) < 0.14 && S.put(x, y, "P");
    for (const [list, dy] of [[S.top, -1], [S.bot, 1]]) for (const [x, y] of list) {
      const r = hs(x, y, S.seed + 14 + dy);
      r < 0.22 && (S.free(x, y + dy, "j"), S.free(x - 1, y + dy * 2, "p"));
    }
    for (const [x, y] of S.top) {
      const r = hs(x, y, S.seed + 15);
      r < 0.12 && (S.free(x + 1, y - 3, "j"), S.free(x, y - 4, "p"), r < 0.05 && S.free(x + 1, y - 5, "j"));
    }
  },
};

export function wwmWeaponGrid(key, el) {
  const base = fusedWeaponGrid(key, key.split("+")[0], {}), B = BODY[el];
  if (!B || !formOf(key)) return base;
  const id = `F_${key}~${el}`;
  if (WGRID[id]) return id;
  const G = WGRID[base], P = 5, W = G.rows[0].length + P * 2, H = G.rows.length + P * 2;
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y >= P && y < H - P && x >= P && x < W - P ? G.rows[y - P][x - P] : ".")));
  const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g[y][x] : "#");
  const blade = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) INV[g[y][x]] && blade.push([x, y]);
  const isB = new Set(blade.map(([x, y]) => y * W + x));
  const S = {
    seed: [...key, ...el].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0,
    blade,
    top: blade.filter(([x, y]) => at(x, y - 1) === "."),
    bot: blade.filter(([x, y]) => at(x, y + 1) === "."),
    inner: blade.filter(([x, y]) => isB.has((y - 1) * W + x) && isB.has((y + 1) * W + x)),
    tip: blade.reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a), [0, 0]),
    put: (x, y, c) => x >= 0 && y >= 0 && x < W && y < H && (g[y][x] = c),
    free: (x, y, c) => at(x, y) === "." && (g[y][x] = c),
  };
  for (const [x, y] of blade) g[y][x] = B[INV[g[y][x]]];
  MOTIF[el](S);
  WGRID[id] = { ...G, rows: g.map((r) => r.join("")), hand: [G.hand[0] + P, G.hand[1] + P] };
  setBladeOf(id, B.mat);
  return id;
}
