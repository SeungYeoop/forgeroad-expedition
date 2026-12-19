// ⑤ 반응하는 세계 5-4 (품질 계획 7-5): 생물
//   구역 표(7-1)의 작은 생물. 쉬기 · 먹기 · 둘러보기 · 달아나기 네 상태. 120px 안에서 뛰면 달아남, 천천히 걸으면 60px까지 참음.
//   새는 싸움 소리(맞힘 · 휘두르기)에 화면 안 새가 한꺼번에 날아오름. 화면당 6마리 이하. 때릴 수 없다(충돌 · 판정 없음).
//   그림: 몸 틀(작은 짐승 · 새 · 벌레 · 개구리 · 도마뱀 · 날벌레 · 물고기)마다 왼쪽 위 빛 3단 명암 + 어두운 외곽선, 오른쪽을 봄.
import * as SND from "./sndgame.js";
const OUT = 0x140c08;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sh = (c, f) => { const g = (s) => { const v = (c >> s) & 255; return Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)))); }; return (g(16) << 16) | (g(8) << 8) | g(0); };

// ── 픽셀 붓 ──
function canvas(w, h) {
  const d = new Uint8ClampedArray(w * h * 4);
  const put = (x, y, c) => { x = Math.round(x), y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; (d[i] = (c >> 16) & 255), (d[i + 1] = (c >> 8) & 255), (d[i + 2] = c & 255), (d[i + 3] = 255); };
  // 왼쪽 위 빛으로 칠한 타원
  const ell = (cx, cy, rx, ry, c) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x - cx) / Math.max(0.5, rx), v = (y - cy) / Math.max(0.5, ry), r = u * u + v * v;
      if (r > 1.05) continue;
      const lit = -(u * 0.6 + v * 0.8);
      put(x, y, lit > 0.45 ? sh(c, 0.28) : lit < -0.35 || r > 0.75 && lit < 0 ? sh(c, -0.32) : c);
    }
  };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); };
  const fin = () => {
    const o = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) d[i * 4 + 3] && (o[i] = 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && o[(y + b) * w + x + a])) put(x, y, OUT);
    return { w, h, data: d };
  };
  return { put, ell, line, fin, w, h };
}

// ── 몸 틀 ──
// 작은 짐승: 토끼 · 다람쥐 · 쥐 · 사막 여우. 프레임 sit eat look run0 run1
function mammal(o, f) {
  const W = o.len + 10, H = o.h + o.ear + 6, B = canvas(W, H), base = H - 2;
  const run = f.startsWith("run"), up = f === "run0" ? 2 : 0, low = f === "eat" ? 2 : 0;
  const bx = 4 + o.len / 2, by = base - o.h / 2 - up - 1;
  // 꼬리
  if (o.tail === "puff") B.ell(bx - o.len / 2, by - 1, 1.6, 1.6, o.belly);
  if (o.tail === "bush") { for (let k = 0; k < 5; k++) B.ell(bx - o.len / 2 - 1 - k * 0.6, by - 1 - k * 1.3, 2.2, 1.8, k > 3 && o.tip ? o.tip : o.col); }
  if (o.tail === "thin") B.line(bx - o.len / 2, by + 1, bx - o.len / 2 - 6, by + 2 + (f === "run1" ? -1 : 1), sh(o.col, -0.2));
  // 다리 (달리면 앞뒤로 벌림)
  const lg = sh(o.col, -0.35);
  if (run) { B.line(bx - o.len / 2 + 1, by + 1, bx - o.len / 2 - (f === "run0" ? 2 : 0), base - up, lg), B.line(bx + o.len / 2 - 1, by + 1, bx + o.len / 2 + (f === "run0" ? 2 : 1), base - up, lg); }
  else { B.line(bx - o.len / 2 + 1, by + 1, bx - o.len / 2 + 1, base, lg), B.line(bx + o.len / 2 - 2, by + 1, bx + o.len / 2 - 2, base, lg); }
  B.ell(bx, by, o.len / 2, o.h / 2, o.col);
  B.ell(bx + 1, by + o.h * 0.22, o.len * 0.32, o.h * 0.22, o.belly);
  // 머리
  const hx = bx + o.len / 2 + (low ? 1 : 0), hy = by - o.h * 0.35 + low - (f === "look" ? 1 : 0);
  B.ell(hx, hy, o.head, o.head * 0.85, o.col);
  B.put(hx + o.head, hy + 1, sh(o.col, -0.5)); // 코
  B.put(hx + 0.5, hy - 0.5, 0x0a0606); // 눈
  // 귀
  const ec = sh(o.col, -0.15);
  if (o.ears === "long") for (let k = 0; k < o.ear; k++) (B.put(hx - 1 - (f === "look" ? 0 : k * 0.3), hy - o.head - k, ec), B.put(hx - (f === "look" ? 0 : k * 0.3), hy - o.head - k, k < o.ear - 1 ? 0xd8a8a0 : ec));
  if (o.ears === "point") for (let k = 0; k < o.ear; k++) (B.put(hx - 1, hy - o.head - k, ec), B.put(hx + 1 - (k > 1 ? 1 : 0), hy - o.head - k, ec), k < o.ear - 1 && B.put(hx, hy - o.head - k, 0x2a1a14));
  if (o.ears === "round") B.ell(hx - 1, hy - o.head, 1, 1, ec);
  return B.fin();
}
// 새: 참새 · 제비 · 비둘기 · 까마귀 · 왜가리 · 물총새 · 부엉이. 프레임 stand peck look fly0 fly1
function bird(o, f) {
  const W = o.len + 12 + (o.wing ?? 0), H = o.len + (o.legs ?? 2) + 10, B = canvas(W, H), base = H - 2;
  const fly = f.startsWith("fly");
  const bx = W / 2 - 1, by = fly ? H / 2 : base - (o.legs ?? 2) - o.len * 0.3;
  // 다리
  if (!fly) { const lc = o.legc ?? 0x7a5a3a; B.line(bx, by + 1, bx - 1, base, lc), B.line(bx + 1, by + 1, bx + 1, base, lc); }
  // 꼬리
  const tc = sh(o.col, -0.2);
  if (o.fork) (B.line(bx - o.len * 0.45, by, bx - o.len * 0.45 - 4, by + 2, tc), B.line(bx - o.len * 0.45, by, bx - o.len * 0.45 - 4, by - 1, tc));
  else B.line(bx - o.len * 0.4, by, bx - o.len * 0.4 - (o.tail ?? 3), by + 1, tc);
  // 몸
  B.ell(bx, by, o.len * 0.45, o.len * (o.round ? 0.42 : 0.28), o.col);
  B.ell(bx + 1, by + o.len * 0.12, o.len * 0.3, o.len * 0.14, o.belly);
  // 날개
  const wc = o.wingc ?? sh(o.col, -0.12);
  if (fly) { const up = f === "fly0", span = o.len * 0.55 + (o.wing ?? 0) * 0.5; for (let k = 0; k < span; k++) B.put(bx - 1 - k * 0.3, by + (up ? -1 - k : 1 + k * 0.6), wc), B.put(bx - k * 0.3, by + (up ? -1 - k : 1 + k * 0.6), sh(wc, 0.15)); }
  else B.ell(bx - 1, by - 0.5, o.len * 0.3, o.len * 0.16, wc);
  // 목 · 머리
  const peck = f === "peck", look = f === "look";
  const neck = o.neck ?? 0;
  const hx = bx + o.len * 0.42 + (peck ? 2 : 0) + (fly ? 1 : 0), hy = by - o.len * 0.22 - neck + (peck ? o.len * 0.35 + neck : 0) - (look ? 1 : 0);
  neck && !peck && B.line(bx + o.len * 0.3, by - 1, hx, hy + 1, o.col);
  B.ell(hx, hy, o.head ?? 2, (o.head ?? 2) * 0.9, o.headc ?? o.col);
  o.crest && B.put(hx - 2, hy - 2, o.headc ?? o.col);
  B.put(hx + 0.5, hy - 0.5, o.eye ?? 0x0a0606);
  o.face && B.put(hx, hy + 1, o.face);
  // 부리
  const bl = o.beak ?? 2;
  for (let k = 1; k <= bl; k++) B.put(hx + (o.head ?? 2) + k - 1, hy + (peck ? k * 0.6 : 0.4), o.beakc ?? 0x4a3a2a);
  return B.fin();
}
// 벌레 · 작은 땅 생물: 풍뎅이 · 전갈 새끼 · 게 · 새끼 거미 · 지네 · 달팽이 · 도마뱀. 프레임 idle walk0 walk1 (달팽이 hide)
function bug(o, f) {
  const W = o.len + 12, H = (o.h ?? 4) + 10, B = canvas(W, H), base = H - 2;
  const st = f === "walk0" ? 1 : f === "walk1" ? -1 : 0;
  const bx = W / 2, by = base - (o.h ?? 4) / 2 - 1;
  const lc = sh(o.col, -0.4);
  if (o.kind === "snail") {
    if (f !== "hide") { B.ell(bx + 1, base - 1, o.len / 2, 1.2, o.belly); B.line(bx + o.len / 2, base - 2, bx + o.len / 2 + 1, base - 5, o.belly), B.put(bx + o.len / 2 + 1, base - 6, 0x2a2a2a); }
    B.ell(bx - 1, base - 4, 3.4, 3.2, o.col);
    B.put(bx - 1, base - 4, sh(o.col, -0.45)), B.put(bx, base - 5, sh(o.col, -0.45)), B.put(bx - 2, base - 3, sh(o.col, 0.3));
    return B.fin();
  }
  // 다리 (몸 아래 엇갈림)
  const nl = o.legs ?? 3;
  for (let k = 0; k < nl; k++) { const x = bx - o.len / 2 + 1 + (k * (o.len - 2)) / Math.max(1, nl - 1), s = (k % 2 ? st : -st); B.line(x, by + 1, x + s, base, lc); }
  if (o.kind === "centi") for (let k = 0; k < o.len; k += 2) B.ell(bx - o.len / 2 + k + 1 + (k % 4 ? 0 : st * 0.5), by, 1.4, 1.4, k === o.len - 1 ? sh(o.col, 0.2) : o.col);
  else B.ell(bx, by, o.len / 2, (o.h ?? 4) / 2, o.col);
  o.kind === "beetle" && (B.line(bx - o.len / 2 + 1, by - 1, bx + o.len / 2 - 1, by - 1, sh(o.col, 0.45)), B.line(bx, by - 1.5, bx, by + 1, sh(o.col, -0.4)));
  if (o.kind === "scorp") { B.line(bx - o.len / 2, by, bx - o.len / 2 - 2, by - 3, o.col), B.line(bx - o.len / 2 - 2, by - 3, bx - o.len / 2 + 1, by - 5 - (f === "idle" ? 0 : 1), o.col), B.put(bx - o.len / 2 + 2, by - 5, 0x2a1a10); B.line(bx + o.len / 2, by, bx + o.len / 2 + 2, by - 1, o.col), B.put(bx + o.len / 2 + 3, by - 1, sh(o.col, 0.2)); }
  if (o.kind === "crab") { B.ell(bx + o.len / 2 + 1, by - 2 - (f === "idle" ? 0 : 1), 1.4, 1.2, sh(o.col, 0.1)), B.ell(bx - o.len / 2 - 1, by - 2 + (f === "idle" ? 0 : 1), 1.4, 1.2, sh(o.col, 0.1)); B.put(bx - 1, by - 2.5, 0x0a0606), B.put(bx + 1, by - 2.5, 0x0a0606); }
  if (o.kind === "spider") { B.ell(bx + o.len / 2, by - 0.5, 1.3, 1.2, o.col); for (let k = 0; k < 4; k++) B.line(bx - 1 + k, by - 1, bx - 3 + k * 2 + (k % 2 ? st : -st), by - 3, lc); B.put(bx + o.len / 2 + 0.5, by - 1, 0xc03030); }
  if (o.kind === "lizard") { B.line(bx - o.len / 2, by, bx - o.len / 2 - 6, by + 1 + st, o.col); B.ell(bx + o.len / 2 + 1, by - 0.5, 2, 1.4, o.col); B.put(bx + o.len / 2 + 1.5, by - 1, 0x0a0606); }
  o.kind === "beetle" || o.kind === "scorp" || o.kind === "centi" ? B.put(bx + o.len / 2, by - 1, 0x0a0606) : 0;
  return B.fin();
}
// 개구리 · 두꺼비: sit eat look hop0 hop1
function frog(o, f) {
  const W = o.len + 10, H = o.len + 6, B = canvas(W, H), base = H - 2;
  const hop = f.startsWith("hop"), up = f === "hop0" ? 3 : f === "hop1" ? 1 : 0;
  const bx = W / 2, by = base - o.len * 0.32 - up;
  const lc = sh(o.col, -0.25);
  if (hop) B.line(bx - 2, by + 1, bx - o.len * 0.6, by + 3, lc), B.line(bx + 2, by + 1, bx + o.len * 0.4, base - up + 1, lc);
  else B.ell(bx - o.len * 0.3, base - 1.5, 2, 1.4, lc), B.put(bx + o.len * 0.3, base, lc);
  B.ell(bx, by, o.len * 0.48, o.len * 0.32, o.col);
  B.ell(bx + 1, by + o.len * 0.12, o.len * 0.3, o.len * 0.12, o.belly);
  o.warts && [[-2, -1], [1, -2], [-1, 1], [3, -1]].forEach(([a, b]) => B.put(bx + a, by + b, sh(o.col, -0.3)));
  const ex = bx + o.len * 0.28, ey = by - o.len * 0.3 - (f === "look" ? 1 : 0);
  B.ell(ex, ey, 1.4, 1.3, sh(o.col, 0.1)), B.put(ex + 0.5, ey - 0.3, 0x0a0606);
  f === "eat" && B.line(bx + o.len * 0.5, by, bx + o.len * 0.5 + 3, by - 1, 0xc05058);
  return B.fin();
}
// 날벌레 · 박쥐: fly0 fly1 rest
function flyer(o, f) {
  const W = o.span + 6, H = o.span + 4, B = canvas(W, H), cx = W / 2, cy = H / 2;
  const up = f === "fly0", rest = f === "rest";
  if (o.kind === "bat") {
    const wy = up ? -3 : 2;
    for (let k = 1; k < o.span / 2; k++) { const yy = cy + (wy * k) / (o.span / 2) - (k % 3 === 0 ? 0 : 0.5); B.put(cx - k, yy, o.wing), B.put(cx + k, yy, o.wing); B.put(cx - k, yy + 1, sh(o.wing, -0.3)), B.put(cx + k, yy + 1, sh(o.wing, -0.3)); }
    B.ell(cx, cy, 1.6, 2, o.col); B.put(cx - 1, cy - 2.5, o.col), B.put(cx + 1, cy - 2.5, o.col);
    return B.fin();
  }
  // 나비 · 나방: 위 날개 큰 둥근 꼴 + 아래 작은 날개, 접으면 세로로 얇게
  const sx = rest ? 0.25 : up ? 1 : 0.55;
  B.ell(cx - (o.span * 0.24) * sx, cy - 1.5, (o.span * 0.24) * sx + 0.5, o.span * 0.22, o.wing);
  B.ell(cx + (o.span * 0.24) * sx, cy - 1.5, (o.span * 0.24) * sx + 0.5, o.span * 0.22, o.wing);
  B.ell(cx - (o.span * 0.16) * sx, cy + 2, (o.span * 0.15) * sx + 0.5, o.span * 0.14, sh(o.wing, -0.15));
  B.ell(cx + (o.span * 0.16) * sx, cy + 2, (o.span * 0.15) * sx + 0.5, o.span * 0.14, sh(o.wing, -0.15));
  o.spot && !rest && (B.put(cx - o.span * 0.26 * sx, cy - 2, o.spot), B.put(cx + o.span * 0.26 * sx, cy - 2, o.spot));
  B.line(cx, cy - 3, cx, cy + 3, o.col);
  B.put(cx - 1, cy - 5, o.col), B.put(cx + 1, cy - 5, o.col);
  return B.fin();
}
// 물고기: swim0 swim1
function fish(o, f) {
  const W = o.len + 8, H = 9, B = canvas(W, H), cy = 4, bx = W / 2;
  const t = f === "swim0" ? 1 : -1;
  B.line(bx - o.len / 2, cy, bx - o.len / 2 - 2, cy - 2 * t, sh(o.col, -0.2)), B.line(bx - o.len / 2, cy, bx - o.len / 2 - 2, cy + 1 + t, sh(o.col, -0.2));
  B.ell(bx, cy, o.len / 2, 1.8, o.col);
  B.ell(bx + 1, cy + 0.8, o.len * 0.3, 0.6, o.belly);
  B.put(bx + o.len / 2 - 1, cy - 0.6, o.eye ?? 0x0a0606);
  return B.fin();
}

// ── 종 표 (구역 → 생물) ──
const SP = {
  rabbit: { t: mammal, o: { len: 9, h: 6, head: 2.2, ear: 4, ears: "long", tail: "puff", col: 0x9a8068, belly: 0xd8c8b0 }, cls: "ground", spd: 150, hop: 1 },
  squirrel: { t: mammal, o: { len: 7, h: 5, head: 2, ear: 2, ears: "point", tail: "bush", col: 0xa85c2c, belly: 0xe0c090 }, cls: "ground", spd: 170 },
  rat: { t: mammal, o: { len: 7, h: 4, head: 1.8, ear: 1, ears: "round", tail: "thin", col: 0x6a6058, belly: 0x9a9088 }, cls: "ground", spd: 160 },
  fox: { t: mammal, o: { len: 13, h: 7, head: 2.6, ear: 4, ears: "point", tail: "bush", tip: 0xf0e8d8, col: 0xd0a874, belly: 0xf0e4cc }, cls: "ground", spd: 190 },
  sparrow: { t: bird, o: { len: 7, col: 0x8a6a4a, belly: 0xd0c0a0, wingc: 0x6a4a30, headc: 0x7a5a3a, face: 0x3a2a1a, beak: 1 }, cls: "bird" },
  swallow: { t: bird, o: { len: 8, col: 0x2a3a5a, belly: 0xe8e0d0, fork: 1, wing: 4, face: 0xa04030, beak: 1 }, cls: "bird" },
  pigeon: { t: bird, o: { len: 9, col: 0x8a8c98, belly: 0x9a9ca8, headc: 0x6a7080, face: 0x5a8a7a, legc: 0xc05050, beak: 1, beakc: 0xd0c8c0 }, cls: "bird" },
  crow: { t: bird, o: { len: 10, col: 0x24262c, belly: 0x30323a, wing: 3, beak: 2, beakc: 0x1a1a1e, legc: 0x1a1a1e }, cls: "bird" },
  heron: { t: bird, o: { len: 11, col: 0x9aa0a8, belly: 0xd8dce0, legs: 8, neck: 4, beak: 4, beakc: 0xc0a040, legc: 0x6a6a50, crest: 1, headc: 0xe8eaec, wing: 6 }, cls: "bird" },
  kingfisher: { t: bird, o: { len: 7, col: 0x2a8ac8, belly: 0xd07030, beak: 3, beakc: 0x2a2a2a, head: 2.2, wingc: 0x1a6aa8 }, cls: "bird" },
  owl: { t: bird, o: { len: 9, col: 0x8a6a48, belly: 0xc8b090, round: 1, head: 2.8, eye: 0xf0c030, beak: 1, beakc: 0x6a5a40, wing: 4 }, cls: "bird" },
  frog: { t: frog, o: { len: 7, col: 0x5a8a3a, belly: 0xc8d890 }, cls: "ground", spd: 120, hop: 1 },
  toad: { t: frog, o: { len: 8, col: 0x7a6a48, belly: 0xb0a080, warts: 1 }, cls: "ground", spd: 90, hop: 1 },
  lizard: { t: bug, o: { kind: "lizard", len: 8, h: 3, legs: 2, col: 0xa89060 }, cls: "ground", spd: 200 },
  beetle: { t: bug, o: { kind: "beetle", len: 5, h: 3, legs: 3, col: 0x2e5a50 }, cls: "ground", spd: 60 },
  scorp: { t: bug, o: { kind: "scorp", len: 6, h: 3, legs: 3, col: 0xc0a060 }, cls: "ground", spd: 90 },
  crab: { t: bug, o: { kind: "crab", len: 6, h: 3, legs: 3, col: 0xb8503a }, cls: "ground", spd: 80 },
  spider: { t: bug, o: { kind: "spider", len: 4, h: 3, legs: 4, col: 0x3a3038 }, cls: "ground", spd: 110 },
  centi: { t: bug, o: { kind: "centi", len: 11, h: 2, legs: 6, col: 0x8a3a2a }, cls: "ground", spd: 70 },
  snail: { t: bug, o: { kind: "snail", len: 6, h: 4, col: 0xb08a5a, belly: 0xa8a890 }, cls: "ground", spd: 6, shy: 1 },
  bat: { t: flyer, o: { kind: "bat", span: 12, col: 0x3a3038, wing: 0x4a3e48 }, cls: "air", spd: 140 },
  butterfly: { t: flyer, o: { span: 9, col: 0x2a2020, wing: 0xe0a040, spot: 0x3a2010 }, cls: "air", spd: 60 },
  glowfly: { t: flyer, o: { span: 9, col: 0x2a3030, wing: 0x90e8ff, spot: 0xffffff }, cls: "air", spd: 60, glow: 0x90e8ff },
  moth: { t: flyer, o: { span: 10, col: 0x5a5448, wing: 0xe8e4d8, spot: 0x8a8070 }, cls: "air", spd: 70 },
  cavefish: { t: fish, o: { len: 7, col: 0xd0d0c8, belly: 0xf0f0e8, eye: 0x8a8a80 }, cls: "water", spd: 70 },
  lightfish: { t: fish, o: { len: 6, col: 0x60d8c8, belly: 0xc0fff0, eye: 0xffffff }, cls: "water", spd: 70, glow: 0x80f0e0 },
};
const ZONE = {
  g1_0: ["rabbit", "sparrow"], gm1_0: ["frog", "sparrow"], g0_m1: ["swallow"], g1_m1: ["pigeon"], gm1_m1: ["squirrel", "sparrow"],
  g0_1: ["rat", "bat"], g1_1: ["cavefish", "bat"], gm1_1: ["centi"], g0_2: ["lightfish"], g1_m2: ["crow"], gm2_0: ["toad"],
  gm2_m1: ["heron"], g2_m2: ["rat", "crow"], g1_2: ["lizard"], g2_0: ["scorp"], g2_1: ["beetle"], g0_m2: ["glowfly", "butterfly"],
  gm2_1: ["crab", "kingfisher"], g2_m1: ["fox"], g2_2: ["moth"], gm2_2: ["owl"], gm1_m2: ["pigeon"], gm1_2: ["spider"], gm2_m2: ["snail"],
};
const FRAMES = { [mammal.name]: ["sit", "eat", "look", "run0", "run1"], [bird.name]: ["stand", "peck", "look", "fly0", "fly1"], [bug.name]: ["idle", "walk0", "walk1", "hide"], [frog.name]: ["sit", "eat", "look", "hop0", "hop1"], [flyer.name]: ["fly0", "fly1", "rest"], [fish.name]: ["swim0", "swim1"] };
export function texOf(sc, id) {
  const S = SP[id], keys = {};
  for (const f of FRAMES[S.t.name]) {
    const key = `cr_${id}_${f}`;
    keys[f] = key;
    if (sc.textures.exists(key)) continue;
    const D = S.t(S.o, f), cv = document.createElement("canvas");
    cv.width = D.w, cv.height = D.h;
    const g = cv.getContext("2d"), img = g.createImageData(D.w, D.h);
    img.data.set(D.data);
    g.putImageData(img, 0, 0);
    sc.textures.addCanvas(key, cv);
  }
  return keys;
}

// ── 행동 ──
export function build(sc, z) {
  const ids = ZONE[z?.id] ?? [];
  return { zid: z?.id, ids, list: [], cells: new Map(), t: 0, alarm: 0 };
}
export function clear(C) {
  if (!C) return;
  for (const q of C.list) q.img.destroy();
  C.list = [];
}
const CELLW = 300, MAX = 6;
// 지형 물음: 아직 안 불러온 칸이면 막힘으로 (멀리 달아난 생물)
//   (물어보는 것만으로 그 조각 지형을 새로 지으면 게임이 몇백 ms씩 멈춘다 — 12/19)
const SOL = (c, x, y) => { try { return c.loadedAtPx && !c.loadedAtPx(x) ? !0 : c.solidAtPx(x, y); } catch (e) { return !0; } };
function groundY(sc, x, y) {
  const c = sc.collider;
  if (SOL(c, x, y - 1)) { for (let k = 0; k < 10 && SOL(c, x, y - 1); k++) y -= 2; return SOL(c, x, y - 1) ? null : y; }
  for (let k = 0; k < 6; k++) { if (SOL(c, x, y)) return y; y += 2; }
  return null;
}
// 화면 안 땅 자리 (평평 · 위 비어 있음)
function findGround(sc, x, y0, y1) {
  const c = sc.collider;
  let prev = SOL(c, x, y0 - 2);
  for (let y = y0; y < y1; y += 2) { const s = SOL(c, x, y); if (s && !prev && !SOL(c, x, y - 20) && SOL(c, x - 10, y + 2) && SOL(c, x + 10, y + 2)) return y; prev = s; }
  return null;
}
export function alarm(C, x, y, r = 220) {
  if (!C) return;
  for (const q of C.list) Math.hypot(q.x - x, q.y - y) < r && (q.state !== "flee") && ((q.state = "flee"), (q.t = 0), (q.fx = Math.sign(q.x - x) || 1), SND.critter(q.S.cls, q.x, q.y));
}
export function update(C, sc, dt, on, water) {
  if (!C?.ids.length || !sc.collider?.solidAtPx || !sc.player?.body) return;
  if (!on) { C.list.length && clear(C); return; }
  const cam = sc.cameras.main, p = sc.player, t = (C.t += dt);
  const vx0 = cam.scrollX, vx1 = cam.scrollX + cam.width / cam.zoom, vy0 = cam.scrollY, vy1 = cam.scrollY + cam.height / cam.zoom;
  const br = sc._br?.rm?.b, bo = sc._br?.ox ?? 0, inBoss = (x) => br && x > bo + br.x0 - 60 && x < bo + br.x1 + 60;
  // 태어남: 화면 가장자리 밖 칸에서 (칸마다 쿨다운), 화면당 6 이하
  if (C.list.length < MAX && Math.random() < dt * 2) {
    const side = Math.random() < 0.5 ? -1 : 1, x = Math.round(side < 0 ? vx0 - 30 - Math.random() * 80 : vx1 + 30 + Math.random() * 80);
    const cell = Math.floor(x / CELLW), cd = C.cells.get(cell) ?? -1;
    if (t > cd && hash(cell, 5) < 0.75 && !inBoss(x)) {
      const id = C.ids[Math.floor(hash(cell, 9) * C.ids.length)], S = SP[id];
      let y = null;
      if (S.cls === "water") { const q = water?.pools.find((w) => x > w.x0 + 6 && x < w.x1 - 6 && w.y1 - w.y0 > 14 && w.y0 < vy1 && w.y1 > vy0); q && (y = q.y0 + 6 + Math.random() * (q.y1 - q.y0 - 10)); y != null && (C._pool = q); }
      else y = findGround(sc, x, vy0 + 10, vy1 - 10);
      if (y != null) {
        const keys = texOf(sc, id), f0 = FRAMES[S.t.name][0];
        const img = sc.add.image(x, y, keys[f0]).setOrigin(0.5, S.cls === "ground" || S.cls === "bird" ? 1 : 0.5).setDepth(S.cls === "water" ? 22.4 : 6);
        S.glow && img.setTint(0xffffff);
        const q = { id, S, keys, img, x, y, home: y, vx: 0, vy: 0, state: "rest", t: 0, dur: 1 + Math.random() * 2, face: Math.random() < 0.5 ? -1 : 1, cell, f: f0, ph: Math.random() * 6, pool: S.cls === "water" ? C._pool : null, air: S.cls === "air" ? y - 30 - Math.random() * 40 : 0 };
        S.cls === "air" && (q.y = q.air);
        C.list.push(q);
        C.cells.set(cell, t + 25);
      } else C.cells.set(cell, t + 8);
    }
  }
  // 놀람: 주인공이 뛰면 120px, 걸으면 60px
  const run = Math.abs(p.body.vx ?? 0) > 120 || !p.body.onGround;
  for (let i = C.list.length - 1; i >= 0; i--) {
    const q = C.list[i], S = q.S;
    q.t += dt;
    const dx = q.x - p.cx, dy = q.y - p.body.y, d = Math.hypot(dx, dy);
    if (q.state !== "flee" && !p.dead && d < (run ? 120 : 60) * (S.shy ? 0.6 : 1)) (q.state = "flee"), (q.t = 0), (q.fx = Math.sign(dx) || 1), SND.critter(S.cls, q.x, q.y); // 소리: 날갯짓 · 후다닥
    const FR = FRAMES[S.t.name];
    let f = FR[0];
    if (q.state === "flee") {
      if (S.cls === "bird") {
        // 날아오름: 위로 비스듬히, 날갯짓
        q.vx += (q.fx * 160 - q.vx) * dt * 3, q.vy += (-130 - q.vy) * dt * 3;
        q.x += q.vx * dt, q.y += q.vy * dt, (q.face = q.fx);
        f = Math.floor(t * 14 + q.ph) % 2 ? "fly0" : "fly1";
      } else if (S.cls === "air") {
        q.x += q.fx * S.spd * 1.8 * dt, q.y -= 40 * dt, (q.face = q.fx);
        f = Math.floor(t * 16 + q.ph) % 2 ? "fly0" : "fly1";
      } else if (S.cls === "water") {
        const nx = q.x + q.fx * S.spd * 2 * dt;
        if (q.pool && (nx < q.pool.x0 + 4 || nx > q.pool.x1 - 4)) (q.fx *= -1); else q.x = nx;
        q.face = q.fx, (f = Math.floor(t * 12) % 2 ? "swim0" : "swim1");
        q.t > 1.2 && ((q.state = "rest"), (q.t = 0));
      } else if (S.shy) f = "hide", q.t > 4 && d > 80 && ((q.state = "rest"), (q.t = 0));
      else {
        // 땅: 진행 방향으로 달림, 벽 · 낭떠러지면 사라짐(굴 · 덤불로)
        const nx = q.x + q.fx * S.spd * 1.4 * dt, gy = groundY(sc, nx, q.y);
        if (gy == null || Math.abs(gy - q.y) > 8) q.gone = 1; else (q.x = nx), (q.y = gy);
        q.face = q.fx;
        f = S.hop ? (Math.floor(t * 8 + q.ph) % 2 ? FR[3] : FR[4]) : FR.length > 3 ? (Math.floor(t * 12) % 2 ? FR[3] : FR[4]) : FR[1 + (Math.floor(t * 12) % 2)];
        S.t.name === bug.name && (f = Math.floor(t * 12) % 2 ? "walk0" : "walk1");
      }
      const off = q.x < vx0 - 120 || q.x > vx1 + 120 || q.y < vy0 - 80;
      if (off || q.gone || q.t > 6) { q.fade = (q.fade ?? 1) - dt * 3; if (q.fade <= 0) { q.img.destroy(); C.list.splice(i, 1); continue; } }
    } else {
      // 쉬기 → 먹기 → 둘러보기 (가끔 조금 움직임)
      if (q.t > q.dur) { q.t = 0, q.dur = 1 + Math.random() * 2.5; q.state = ["rest", "eat", "look", "move"][Math.floor(Math.random() * 4)]; Math.random() < 0.3 && (q.face *= -1); }
      if (S.cls === "air") {
        q.x += Math.sin(t * 1.3 + q.ph) * 18 * dt * q.face, q.y = q.air + Math.sin(t * 2.1 + q.ph) * 8;
        f = S.o.kind === "bat" || Math.floor(t * (S.o.kind === "bat" ? 14 : 8) + q.ph) % 3 ? (Math.floor(t * 10 + q.ph) % 2 ? "fly0" : "fly1") : "rest";
      } else if (S.cls === "water") {
        const nx = q.x + q.face * S.spd * 0.3 * dt;
        q.pool && (nx < q.pool.x0 + 4 || nx > q.pool.x1 - 4) ? (q.face *= -1) : (q.x = nx);
        q.y += Math.sin(t * 1.7 + q.ph) * 3 * dt, (f = Math.floor(t * 4 + q.ph) % 2 ? "swim0" : "swim1");
      } else {
        if (q.state === "move") {
          const nx = q.x + q.face * S.spd * 0.25 * dt, gy = groundY(sc, nx, q.y);
          gy != null && Math.abs(gy - q.y) < 4 ? ((q.x = nx), (q.y = gy)) : (q.face *= -1);
          f = FR.length > 3 && S.t.name !== bug.name ? (S.hop ? FR[3] : FR[3 + (Math.floor(t * 6) % 2)]) : FR[1 + (Math.floor(t * 6) % 2)];
          S.t.name === bird.name && (f = Math.floor(t * 5) % 2 ? "stand" : "peck");
        } else f = q.state === "eat" ? FR[1] : q.state === "look" ? FR[2] : FR[0];
        S.t.name === bug.name && q.state !== "move" && (f = "idle");
      }
      // 화면 밖 멀리 가면 정리
      if (q.x < vx0 - 400 || q.x > vx1 + 400 || q.y < vy0 - 300 || q.y > vy1 + 300) { q.img.destroy(); C.list.splice(i, 1); continue; }
    }
    q.img.setTexture(q.keys[f] ?? q.keys[FR[0]]).setPosition(Math.round(q.x), Math.round(q.y)).setFlipX(q.face < 0).setAlpha(q.fade ?? 1);
  }
}
