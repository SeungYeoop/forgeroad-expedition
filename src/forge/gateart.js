// 구역을 잇는 문 그림: 그 자리의 진짜 지형 그리기(terrfine)로 바위 아치를 깎는다 → 구역마다 땅과 같은 돌 · 풀 · 눈 · 덩굴
//   바위(rock) + 안쪽 통로(in) + 소용돌이 8장(sw) + 새김 글자 빛(rune). 작업 스레드(terrworker)에서 돈다
import { H, mix, ramp, lvq, BIOMES } from "./terrpal.js";
import { pixFine, FMARG } from "./terrfine.js";
import { finishRGBA } from "./paintfx.js";

// 그림 크기 · 붙는 점(바닥 가운데) · 소용돌이 장수
export const GW = 128, GH = 128, GY = 112, SWN = 8;
const PW = 512, PH = 144, CX = 256;
const IN = { hw: 20, sp: 36, ry: 25 }; // 안쪽 구멍: 반너비 · 곧은 높이 · 둥근 높이

const vn = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return H(i, s, 5) * (1 - u) + H(i + 1, s, 5) * u; };
// 아치 거리 (음수 = 안): x 가운데에서 · h 바닥에서 위로
const arch = (x, h, hw, sp, ry) => (h <= sp ? Math.abs(x) - hw : (Math.hypot(x / hw, (h - sp) / ry) - 1) * Math.min(hw, ry));
const inner = (x, h, sd) => (h < 0 ? 99 : arch(x + (vn(h / 9, sd + 3) - 0.5) * 4, h, IN.hw, IN.sp, IN.ry));
const outer = (x, h, sd) => {
  const foot = Math.max(0, 12 - h) * 0.8, lean = (vn(h / 30, sd) - 0.5) * 8, a = Math.atan2(h - 30, x);
  return arch(x + lean, h, 39 + foot + (h > 90 ? -2 : 0), 42, 48) + (vn(a * 5 + 20, sd + 1) - 0.5) * 13 + (vn(a * 13 + 60, sd + 2) - 0.5) * 5;
};

// 화면 스레드: 그 자리 구역 자료 (src = natgen bandSrc, x0 = 이 조각 왼쪽 끝의 구역 px, 바닥 높이 py)
export function gateMsg(src, { base, x0, py, region, dir, seed }) {
  const f = src.fine;
  return { base, x0, oy: Math.floor((py - GY - 8) / 4) * 4, py, dir, seed, ug: src.ug, kind: f.kind, pkey: f.pkey, render: f.render, zid: f.zone, region: { pal: region.pal, theme: region.theme, look: region.look, id: region.id } };
}

// 새김 글자 (5×7)
const GLYPH = ["00100 01110 10101 00100 00100 01010 10001", "10001 10011 10101 11001 10001 10001 10001", "00100 01010 10001 01010 00100 00100 00100", "11100 10010 10010 11100 10100 10010 10001", "00100 01100 10100 00100 00101 00110 00100", "10000 11000 10100 10010 10000 10000 10000", "10001 01010 00100 01010 10001 01010 00100"].map((s) => s.split(" "));

export function paintGate(m) {
  const { seed: sd, dir } = m, gy = m.py - m.oy; // gy = 바닥 줄
  const LW = PW / 4 + 2 * FMARG + 1, LH = PH / 4 + 1, d = new Float32Array(LW * LH);
  for (let j = 0; j < LH; j++)
    for (let i = 0; i < LW; i++) {
      const x = (i - FMARG) * 4 - CX, h = gy - j * 4;
      const v = h <= 0 ? (Math.abs(x) < 52 - Math.max(0, -h - 4) ? 4 + -h : -4) : Math.min(-outer(x, h, sd), inner(x, h, sd));
      d[j * LW + i] = Math.max(-6, Math.min(6, v)) / 6;
    }
  const S = { d, LW, LH, y0: m.oy, cropTop: 0, cropH: PH, render: m.render, kind: m.kind, pkey: m.pkey, mats: [], walls: [], spec: [], props: [], ox: m.x0, zid: m.zid };
  const g = pixFine({ ug: m.ug }, m.base, m.region, S);
  let s; do s = g.next(); while (!s.done);
  const img = s.value.img;
  finishRGBA(img.data, PW, PH, { ox: m.base * 16, oy: m.oy, clump: 0.28, mute: 0.16, tex: 0.06, lim: 70, despeck: 1 });
  const N = GW * GH, src = new Uint32Array(img.data.buffer), rock = new Uint32Array(N), ins = new Uint32Array(N), rune = new Uint32Array(N), sw = new Uint32Array(N * SWN);
  const A = (c, a = 255) => ((a << 24) | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0;
  const P = m.region.pal ?? {}, BI = m.ug?.biome ? BIOMES[m.ug.biome] : null, underground = m.kind === "cave";
  const stone = mix(underground ? P.ugRock ?? BI?.rock ?? P.rock ?? 0x7a7068 : P.rock ?? 0x7a7068, P.soil ?? 0x6a5a48, 0.25), RR = ramp(stone);
  const ox = CX - GW / 2, oy = gy - GY;
  const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH || y + oy < 0 || y + oy >= PH ? 0 : src[(y + oy) * PW + x + ox]);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const h = GY - y, c = at(x, y);
      // 통로를 가리는 뿌리 · 고드름은 가장자리 몇 px만 남긴다
      if (h > 5 && inner(x - GW / 2 + 0.5, h, sd) < -4 - H(x >> 1, 9, 302) * 5) continue;
      // 바닥 아래는 14px까지, 끝은 흩어지게 (땅 그림에 이어진다)
      if (c >>> 24 && (h > -8 || H(x >> 1, y >> 1, 301) > (-h - 8) / 7)) rock[y * GW + x] = c;
    }
  // 구멍 안쪽 모서리: 안에서 새는 빛이 닿는 돌 (두께가 보이게)
  const hole = (x, y) => { const h = GY - y; return h >= 0 && inner(x - GW / 2 + 0.5, h, sd) < 2.5; };
  const px = (c, f, k) => { const r = (c & 255) * f, gg = ((c >> 8) & 255) * f, b = ((c >> 16) & 255) * f; return ((c & 0xff000000) | (Math.min(255, b + k) << 16) | (Math.min(255, gg + k) << 8) | Math.min(255, r + k)) >>> 0; };
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const k = y * GW + x, h = GY - y;
      if (!rock[k]) continue;
      const di = inner(x - GW / 2 + 0.5, h, sd);
      if (h > 0 && di < 8) rock[k] = di < 3.2 ? px(rock[k], 1.28, 14) : di < 4.6 ? px(rock[k], 0.62, 0) : px(rock[k], 1.06, 0);
      // 바깥 실루엣: 배경에서 떠오르게 오른쪽 · 안쪽 모서리만 한 단 어둡게
      else if (h > 2 && (!rock[k + 1] || !rock[k + 2])) rock[k] = px(rock[k], 0.72, 0);
    }
  // ── 안쪽 통로: 겹겹이 멀어지는 굴 + 바닥 길 (아래 문 = 내려가는 계단 · 위 문 = 오르는 계단) ──
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (!hole(x, y)) continue;
      const h = GY - y, dx = x - GW / 2 + 0.5;
      let lay = 0;
      for (let q = 1; q <= 4; q++) {
        const z = 1 - q * 0.17, yo = dir === "U" ? q * 4.5 : dir === "D" ? -q * 1.2 : q * 1.6; // 멀리 있는 겹의 바닥 높이
        if (arch(dx / z + (vn(h / 6, sd + q * 11) - 0.5) * 5, (h - yo) / z, IN.hw, IN.sp * 0.96, IN.ry) < 0 && h > yo) lay = q; else break;
      }
      let c;
      if (lay === 4) c = mix(stone, 0x0a0a16, 0.82); // 길 끝 (소용돌이 빛이 앉는다)
      else {
        let L = lvq(x * (1 + lay * 0.25) + lay * 60, y * (1 + lay * 0.25) + sd, Math.max(6, 12 - lay * 2));
        L = Math.min(5, L + 1);
        c = mix(RR[L], 0x07060e, 0.38 + lay * 0.11 + Math.max(0, (h - 30) / 110));
        // 겹 테두리: 안쪽 빛을 받는 얇은 모
        const z = 1 - (lay + 1) * 0.17, yo = (dir === "U" ? 4.5 : dir === "D" ? -1.2 : 1.6) * (lay + 1), e = arch(dx / z + (vn(h / 6, sd + (lay + 1) * 11) - 0.5) * 5, (h - yo) / z, IN.hw, IN.sp * 0.96, IN.ry);
        e < 1.6 && e >= 0 && (c = mix(RR[1], 0x1a1828, 0.3 + lay * 0.08));
      }
      // 바닥: 계단 · 닳은 길
      const fl = dir === "U" ? 22 : dir === "D" ? 17 : 8;
      if (h <= fl) {
        const n = dir === "U" ? 5 : dir === "D" ? 4 : 2, st = h / (fl / n), i = Math.floor(st), fr = st - i, wd = IN.hw - i * (dir ? 2.6 : 2);
        if (Math.abs(dx) < wd + 1) {
          const top = dir === "D" ? fr > 0.74 : fr > 0.7;
          c = mix(RR[top ? (dir === "D" ? Math.min(4, 1 + i) : 1) : 4], 0x07060e, top ? 0.12 + i * (dir === "D" ? 0.17 : 0.05) : 0.55);
          H(x >> 1, i, 305) > 0.82 && (c = mix(c, 0x07060e, 0.3));
        }
      }
      ins[y * GW + x] = A(c);
    }
  // ── 소용돌이: 두 갈래 빛 결이 도는 8장 (흰색 — 위험도 색은 게임에서 물들인다) ──
  const cyS = GY - 34;
  for (let f = 0; f < SWN; f++)
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        const h = GY - y, dx = x - GW / 2 + 0.5;
        if (h < 1 || inner(dx, h, sd) > -1) continue;
        const ry = (y - cyS) * 0.72, r = Math.hypot(dx, ry), a = Math.atan2(ry, dx);
        const fall = Math.max(0, 1 - r / 25), w1 = 0.5 + 0.5 * Math.sin(a * 2 + r * 0.46 - (f / SWN) * Math.PI * 2), w2 = 0.5 + 0.5 * Math.sin(a * 2 - r * 0.2 - (f / SWN) * Math.PI * 2 + 2);
        let v = fall * (0.2 + 0.62 * w1 * w1 + 0.2 * w2) + Math.max(0, 1 - r / 8) * 0.75;
        // 바닥에 깔리는 빛
        h < 12 && (v += (1 - h / 12) * Math.max(0, 1 - Math.abs(dx) / 20) * 0.22);
        // 떠오르는 빛 알갱이
        const col = Math.round(dx), hp = H(col, 7, 311), yy = (h + (dir === "D" ? 1 : -1) * ((f / SWN) * 16) + hp * 64 + 64) % 16;
        hp > 0.8 && yy < 1.5 && (v += 0.5);
        // 도트답게: 5단 + 2px 흩뿌림
        v = Math.floor(v * 6 + (H(x, y, 312) - 0.5) * 0.55 + 0.5) / 6;
        v > 0.05 && (sw[f * N + y * GW + x] = A(0xffffff, Math.round(Math.min(1, v) * 235)));
      }
  // ── 새김 글자: 아치 돌을 따라 일곱 자 (파인 어두운 선 + 빛) ──
  const R = (IN.hw + 39) / 2 + 2;
  for (let q = 0; q < 7; q++) {
    const t = (q - 3) / 3, ang = Math.PI / 2 - t * 1.75, inA = Math.abs(t) < 0.9;
    const cx = inA ? Math.cos(ang) * R : Math.sign(t) * R, ch = inA ? 40 + Math.sin(ang) * (IN.ry + 11) : 26;
    const G = GLYPH[Math.floor(H(q, sd, 321) * GLYPH.length)], gx = Math.round(GW / 2 + cx - 2.5), y0 = Math.round(GY - ch - 3.5);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
      if (G[j][i] !== "1") continue;
      const k = (y0 + j) * GW + gx + i;
      if (!rock[k]) continue;
      rock[k + GW + 1] && (rock[k + GW + 1] = px(rock[k + GW + 1], 1.25, 8));
      rock[k] = px(rock[k], 0.34, 0);
      rune[k] = A(0xffffff, 230);
      for (const o of [1, -1, GW, -GW]) rune[k + o] ||= A(0xffffff, 48);
    }
  }
  return { rock, ins, sw, rune };
}
