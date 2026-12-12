// 융합 아이템 그림 (5단계 5-4): 겹치기 없이 한 물건으로 다시 그린다
//   무기: 바탕 무기의 칸 그림(weapongrid.js)을 복사해 날 재질을 혼의 재질로 바꾸고, 혼의 특징을 칸에 직접 새긴다
//     불(molten) = 쇳물 날 + 날 위로 이는 불꽃 혀 + 코등이 속 불씨 보석 · 얼음(frost) = 서리 날 + 아래로 맺힌 고드름 + 위로 돋은 결정
//     번개(lightning) = 번개 날 + 자루를 타고 내려오는 금빛 균열 + 목에 감긴 번개 고리 + 튀는 불티
//   만든 그림은 WGRID에 `F_<키>`로 넣는다 → 손에 든 그림 · 아이콘(drawWeaponIcon)이 그대로 쓴다. 같은 조합 = 같은 그림(시드 고정)
import { WGRID } from "../weapongrid.js";
import { setBladeOf } from "../weaponart.js";

const hs = (a, b, c = 0) => { let x = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const MAT = {
  molten: { W: "O", 1: "O", 2: "o", 3: "o", 4: "n", 5: "n" },
  frost: { W: "B", 1: "B", 2: "v", 3: "v", 4: "u", 5: "u" },
  lightning: { W: "Y", 1: "Y", 2: "G", 3: "G", 4: "V", 5: "V" },
  storm: { W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" },
  stone: { W: "Q", 1: "Q", 2: "U", 3: "U", 4: "X", 5: "X" },
  venom: { W: "N", 1: "N", 2: "S", 3: "S", 4: "Z", 5: "Z" },
  radiant: { W: "A", 1: "A", 2: "C", 3: "C", 4: "D", 5: "D" },
  shadow: { W: "P", 1: "P", 2: "p", 3: "p", 4: "j", 5: "j" },
};
const STEEL = new Set(["W", "1", "2", "3", "4", "5"]);
const WOOD = new Set(["a", "b", "c", "d", "e", "f"]);
const BRONZE = new Set(["x", "y", "z"]);

export function fusedWeaponGrid(key, baseId, art) {
  const id = `F_${key}`;
  if (WGRID[id]) return id;
  const G = WGRID[baseId];
  if (!G) return baseId;
  const P = 3, w0 = G.rows[0].length, W = w0 + P * 2, H = G.rows.length + P * 2;
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y >= P && y < H - P && x >= P && x < W - P ? G.rows[y - P][x - P] : ".")));
  const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g[y][x] : "#");
  const put = (x, y, c) => x >= 0 && y >= 0 && x < W && y < H && (g[y][x] = c);
  const steel = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) STEEL.has(g[y][x]) && steel.push([x, y]);
  const seed = [...key].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
  const M = MAT[art.mat];
  // 1) 날 재질 바꿈
  if (M) for (const [x, y] of steel) g[y][x] = M[g[y][x]];
  const isBlade = (x, y) => M && Object.values(M).includes(at(x, y));
  // 2) 불꽃 혀: 날 윗면 칸 위로 1~3칸, 끝은 밝게 (칼끝 쪽으로 조금 휘게)
  if (art.flames) for (const [x, y] of steel) {
    if (at(x, y - 1) !== ".") continue;
    const r = hs(x, y, seed);
    if (r < 0.55) {
      put(x, y - 1, "o");
      r < 0.3 && at(x - 1, y - 2) === "." && put(x - 1, y - 2, r < 0.12 ? "O" : "o");
      r < 0.12 && at(x - 1, y - 3) === "." && put(x - 2, y - 3, "O");
    }
  }
  // 3) 고드름 (아래로) · 서리 결정 (위로)
  if (art.icicles) for (const [x, y] of steel) {
    if (at(x, y + 1) !== ".") continue;
    const r = hs(x, y, seed + 1);
    if (r < 0.45) { put(x, y + 1, "v"); r < 0.22 && (put(x, y + 2, "B"), r < 0.08 && put(x, y + 3, "B")); }
  }
  if (art.crystals) for (const [x, y] of steel) {
    if (at(x, y - 1) !== ".") continue;
    const r = hs(x, y, seed + 2);
    r < 0.3 && (put(x, y - 1, "B"), r < 0.14 && (put(x, y - 2, "B"), put(x + 1, y - 1, "v")));
  }
  // 4) 번개: 머리(날) 왼쪽 끝 = 목 → 자루를 타고 내려오는 금빛 균열 · 목의 번개 고리 · 끝 둘레 불티
  if (art.bolts || art.coil) {
    let hx = W, tipX = 0, rows = new Set();
    for (const [x, y] of steel) x > W * 0.5 && ((hx = Math.min(hx, x)), (tipX = Math.max(tipX, x))); // 머리 = 날 쪽(오른쪽 절반)의 쇠
    if (art.bolts) for (let x = hx - 1; x > hx - 16; x--) for (let y = 0; y < H; y++) {
      if (!WOOD.has(at(x, y))) continue;
      rows.add(y);
      const k = hx - x;
      ((x + y * 2 + seed) % 4 === 0 || (k < 4 && (x + y) % 2 === 0)) && put(x, y, k % 5 === 0 ? "Y" : "G");
    }
    if (art.coil) {
      const ys = [...Array(H).keys()].filter((y) => WOOD.has(at(hx - 2, y)) || at(hx - 2, y) === "G" || at(hx - 2, y) === "Y");
      if (ys.length) {
        const t = Math.min(...ys) - 1, b = Math.max(...ys) + 1;
        for (const x of [hx - 3, hx - 2]) (put(x, t, "Y"), put(x, b, "G"));
        put(hx - 4, t + 1 > b - 1 ? t : t + 1, "G"), put(hx - 1, b, "V");
      }
    }
    for (let k = 0; k < 6; k++) { const x = tipX - Math.floor(hs(k, 1, seed) * 10), y = Math.floor(hs(k, 2, seed) * H); at(x, y) === "." && isBlade(x, y + 1) === !1 && put(x, y, k % 2 ? "Y" : "G"); }
  }
  // 4b) 독 방울 (아래로 맺혀 떨어짐) · 바람 결 (날 둘레로 휘는 청록 줄) · 빛살 (끝에서 뻗는 금빛) · 바위 돌기 (윗면 모난 돌) · 어둠 연기 (위로 피는 보라)
  if (art.drips) for (const [x, y] of steel) {
    if (at(x, y + 1) !== ".") continue;
    const r = hs(x, y, seed + 5);
    r < 0.4 && (put(x, y + 1, "S"), r < 0.18 && (put(x, y + 2, "N"), r < 0.07 && put(x, y + 4, "S")));
  }
  if (art.wisps) for (const [x, y] of steel) {
    const r = hs(x, y, seed + 6);
    if (r > 0.22) continue;
    const up = at(x, y - 1) === "." ? -1 : at(x, y + 1) === "." ? 1 : 0;
    up && (put(x, y + up, "t"), put(x - 1, y + up * 2, "T"), r < 0.08 && put(x - 2, y + up * 3, "t"));
  }
  if (art.rays) {
    let tx = 0, ty = 0;
    for (const [x, y] of steel) x > tx && ((tx = x), (ty = y));
    for (const [dx, dy] of [[1, 0], [2, 0], [1, -1], [2, -2], [1, 1], [2, 2], [0, -2], [0, 2]]) at(tx + dx, ty + dy) === "." && put(tx + dx, ty + dy, Math.abs(dx) + Math.abs(dy) > 2 ? "C" : "A");
    for (const [x, y] of steel) at(x, y - 1) === "." && hs(x, y, seed + 7) < 0.12 && put(x, y - 1, "A");
  }
  if (art.rocks) for (const [x, y] of steel) {
    if (at(x, y - 1) !== ".") continue;
    const r = hs(x, y, seed + 8);
    r < 0.25 && (put(x, y - 1, "U"), r < 0.12 && (put(x, y - 2, "Q"), put(x + 1, y - 1, "X")));
  }
  if (art.smoke) for (const [x, y] of steel) {
    if (at(x, y - 1) !== ".") continue;
    const r = hs(x, y, seed + 9);
    r < 0.3 && (put(x, y - 1, "j"), r < 0.16 && put(x + (r < 0.08 ? -1 : 1), y - 2, "p"), r < 0.06 && put(x, y - 3, "P"));
  }
  // 5) 코등이 속 불씨 보석: 손잡이 오른쪽 가까운 청동 칸 하나
  if (art.gem) {
    const hx = G.hand[0] + P, hy = G.hand[1] + P;
    let best = null, bd = 1e9;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BRONZE.has(g[y][x])) { const d = Math.abs(x - hx - 3) + Math.abs(y - hy) * 2; d < bd && ((bd = d), (best = [x, y])); }
    best && (put(best[0], best[1], art.gem), put(best[0], best[1] + 1, "n"));
  }
  WGRID[id] = { rows: g.map((r) => r.join("")), hand: [G.hand[0] + P, G.hand[1] + P], ...(G.bow ? { bow: G.bow } : {}) };
  art.mat && setBladeOf(id, art.mat);
  return id;
}
