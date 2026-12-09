import { SKY_MAPS } from "./archi_skymaps.js";
// 지역 설계 코드: 지역마다 지도 전체를 그 지역만의 뼈대로 꽉 채운다 (방 몇 개를 굴로 잇는 대신)
//   칸 = 8px 블록 (C.cell: 1 바위, -1 공기). 장치(사다리·승강기·짚라인…)는 P.specReq로 (natgen SPEC)
//   ARCHI[구역 id](K) — K는 아래 kit: 파기·채우기·비탈 굴·장치·뒷벽·재질·방 역할
import { rng } from "./noise.js";
import { greenstep as greenstepTepui } from "./archi_greenstep.js";
import { stonebridge as stonebridgeCity } from "./archi_stonebridge.js";
import { leafcrown as leafcrownForest } from "./archi_leafcrown.js";
import { UNDER_CAVES, UNDER_GROUND } from "./archi_under.js";
import { lightgarden } from "./archi_lightgarden.js";
import { ashsky } from "./archi_ashsky.js";
import { mirage } from "./archi_mirage.js";
import { bogsky } from "./archi_bogsky.js";
import { monastery } from "./archi_monastery.js";
import { sporesky } from "./archi_sporesky.js";
import { citadel } from "./archi_citadel.js";

export function kit(P, C) {
  const { cell, NX, NY } = C;
  const R = rng((P.seed ^ 0xa4c41) >>> 0);
  const inb = (x, y) => x >= 1 && y >= 1 && x < NX - 1 && y < NY - 1;
  const set = (x, y, v) => inb(x, y) && (cell[y * NX + x] = v);
  const get = (x, y) => (inb(x, y) ? cell[y * NX + x] : 1);
  const K = {
    P, C, NX, NY, R, set, get,
    // [x0, x1) × [y0, y1) 칸
    air(x0, y0, x1, y1) {
      for (let y = Math.max(1, y0 | 0); y < Math.min(NY - 1, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(NX, x1); x++) cell[y * NX + x] = -1;
    },
    rock(x0, y0, x1, y1) {
      for (let y = Math.max(1, y0 | 0); y < Math.min(NY - 1, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(NX, x1); x++) cell[y * NX + x] = 1;
    },
    // 굴 한 줄: 바닥 f(그 칸은 바위), 높이 h칸
    hall(x0, x1, f, h) {
      K.air(Math.min(x0, x1), f - h, Math.max(x0, x1), f);
    },
    // 비탈 굴: (xa, fa) → (xb, fb), 기울기 1 이하 (걸어서 오르내린다)
    ramp(xa, fa, xb, fb, h = 7) {
      const n = Math.abs(xb - xa), dir = Math.sign(xb - xa) || 1;
      for (let i = 0; i <= n; i++) {
        const x = xa + i * dir, f = Math.round(fa + ((fb - fa) * i) / Math.max(1, n));
        K.air(x, f - h, x + 1, f);
      }
    },
    // 굽은 굴 (사인 곡선으로 흔들리며): 바닥 높이를 점들로
    wiggle(pts, h = 7, amp = 0, wallM) {
      for (let k = 0; k + 1 < pts.length; k++) {
        const [xa, fa] = pts[k], [xb, fb] = pts[k + 1];
        const n = Math.abs(xb - xa), dir = Math.sign(xb - xa) || 1;
        for (let i = 0; i <= n; i++) {
          const x = xa + i * dir, f = Math.round(fa + ((fb - fa) * i) / Math.max(1, n) + (amp ? Math.sin((x * 0.13) + k) * amp : 0));
          K.air(x, f - h, x + 1, f);
          // 뒷벽 (하늘 섬 속 굴: 하늘이 비치지 않게) — 4칸마다 한 조각
          wallM && i % 4 === 0 && K.wall(x - 2, f - h - 1, x + 3, f, wallM);
        }
      }
    },
    // 초타원 (p가 클수록 네모에 가깝다): 바닥이 넓은 대공동
    sell(cx, cy, rx, ry, p = 3, v = -1, rough = 0) {
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
        for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
          const dx = Math.abs((x - cx) / rx), dy = Math.abs((y - cy) / ry), rr = 1 + (rough ? (Math.sin(x * 0.37 + y * 0.21) + Math.sin(y * 0.29 - x * 0.17)) * rough : 0);
          dx ** p + dy ** p < rr && set(x, y, v);
        }
    },
    ell(cx, cy, rx, ry, v = -1, rough = 0) {
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
        for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry, rr = 1 + (rough ? (Math.sin(x * 0.7 + y * 0.3) + Math.sin(y * 0.9 - x * 0.4)) * rough : 0);
          dx * dx + dy * dy < rr * rr && set(x, y, v);
        }
    },
    // 장치 (칸 좌표). 사다리는 위 바닥 fu보다 3칸 위부터 아래 바닥 fd까지 (가운데 cx, 폭 2칸)
    ladder(cx, fu, fd, k = "ladder") {
      P.specReq.push({ x0: cx - 1, x1: cx + 1, y0: fu - 3, y1: fd, k });
    },
    rope(cx, y0, fd) {
      P.specReq.push({ x0: cx - 1, x1: cx + 1, y0, y1: fd, k: "rope" });
    },
    vine(x0, x1, y0, y1) {
      P.specReq.push({ x0, x1, y0, y1, k: "vine" });
    },
    plank(x0, x1, f) {
      P.specReq.push({ x0, x1, y0: f, y1: f + 1, k: "plank" });
    },
    crumble(x0, x1, f) {
      P.specReq.push({ x0, x1, y0: f, y1: f + 1, k: "crumble" });
    },
    crack(x0, y0, x1, y1) {
      K.air(x0, y0, x1, y1);
      P.specReq.push({ x0, x1, y0, y1, k: "crack" });
    },
    water(x0, y0, x1, y1, k = "water") {
      P.specReq.push({ x0, x1, y0, y1, k });
    },
    // 폭포 (세로 물기둥): 헤엄쳐 오른다
    fallw(x0, y0, x1, y1) {
      K.air(x0, y0, x1, y1);
      P.specReq.push({ x0, x1, y0, y1, k: "water", ex: { fallw: 1 } });
    },
    wind(x0, x1, y0, y1, pow) {
      P.specReq.push({ x0, x1, y0, y1, k: "wind", ex: pow ? { pow } : null });
    },
    geyser(x0, x1, y0, f, ex) {
      P.specReq.push({ x0, x1, y0, y1: f, k: "geyser", ex });
    },
    fall(x0, x1, y0, f) {
      P.specReq.push({ x0, x1, y0, y1: f, k: "fall" });
    },
    // 승강기: 길 [x0, x1), 발판 윗면이 위 바닥 fu ~ 아래 바닥 fd를 오간다 (줄은 top칸부터)
    //   lock: 레버 이름 — 그 레버를 당기기 전엔 park("up"|"down") 끝에 멈춰 있다 (길찾기 검사는 없는 것으로 본다)
    lift(x0, x1, fu, fd, top, lock, park = "up") {
      P.specReq.push({ x0, x1, y0: fu, y1: fd, k: "lift", ex: { top: (top ?? fu - 8) * 8, ...(lock ? { lock, park } : {}) } });
    },
    // 하늘 나룻 바구니: 바구니(폭 w칸) 윗면이 줄 f, 길 [x0, x1) 사이를 옆으로 오간다 (줄은 cab칸 위)
    ferry(x0, x1, f, w = 6, cab = 12) {
      P.specReq.push({ x0, x1, y0: f - cab, y1: f, k: "ferry", ex: { w: w * 8 } });
    },
    // 도개교: [x0, x1) 판이 줄 f에 놓였다가 주기마다 경첩(hinge "L"|"R") 쪽으로 들린다 (길찾기는 놓인 것으로 본다)
    draw(x0, x1, f, hinge = "L", ph = 0) {
      P.specReq.push({ x0, x1, y0: f, y1: f + 1, k: "draw", ex: { hinge, ph } });
    },
    // 덩굴 그네: 칸 (ax, ay)에 매여 len칸 늘어진 덩굴 — 매달려 흔들다 놓으면 날아간다
    swing(ax, ay, len) {
      P.specReq.push({ x0: ax - 1, x1: ax + 1, y0: ay, y1: ay + len, k: "swing", ex: { ax: ax * 8 + 4, ay: ay * 8, len: len * 8 } });
    },
    // 회복 샘: 들어가 있으면 체력이 찬다
    heal(x0, x1, y0, f) {
      P.specReq.push({ x0, x1, y0, y1: f, k: "heal" });
    },
    // 레버: 때리면 켜진다 (id로 승강기·문을 깨운다). 바닥 f 위 3칸
    lever(x, f, id) {
      P.specReq.push({ x0: x - 1, x1: x + 1, y0: f - 3, y1: f, k: "lever", ex: { id } });
    },
    // 가로 바람: dx 방향으로 밀고 살짝 띄운다 (lift px/s)
    windH(x0, x1, y0, y1, dx, pow = 300, lift = 40) {
      P.specReq.push({ x0, x1, y0, y1, k: "wind", ex: { dx, pow, lift } });
    },
    // 정한 자리 소품 (칸 좌표, 바닥 f)
    prop(x, f, k, o = {}) {
      (P.fixedProps ??= []).push({ x: x * 8 + 4, y: f * 8, k, ...o });
    },
    // 구조물 이름표 (검사 도구 · 역할 지도)
    struct(name, role, x0, y0, x1, y1) {
      (P.structs ??= []).push({ name, role, x0: x0 * 8, y0: y0 * 8, x1: x1 * 8, y1: y1 * 8 });
    },
    // 짚라인: 칸 좌표 끝점 (줄 높이) — 높은 쪽에서 낮은 쪽으로
    zip(ax, ay, bx, by) {
      P.specReq.push({ x0: Math.min(ax, bx) - 1, x1: Math.max(ax, bx) + 1, y0: Math.min(ay, by) - 1, y1: Math.max(ay, by) + 1, k: "zip", ex: { ax: ax * 8, ay: ay * 8, bx: bx * 8, by: by * 8 } });
    },
    wall(x0, y0, x1, y1, m) {
      P.walls.push({ x0: x0 * 8, y0: y0 * 8, x1: x1 * 8, y1: y1 * 8, m });
    },
    mat(x0, y0, x1, y1, m) {
      P.mats.push({ x0: x0 * 8, y0: y0 * 8, x1: x1 * 8, y1: y1 * 8, m });
    },
    tag(x0, y0, x1, y1, role, ex) {
      (P.roomTags ??= []).push({ x0: x0 * 8, x1: x1 * 8, y0: y0 * 8, y1: y1 * 8 + 8, role, ...(ex ?? {}) });
    },
    // ── 하늘에 짓기 ──
    // 받침판: 바닥 f부터 t칸 두께 (재질 m)
    slab(x0, x1, f, t = 3, m) {
      K.rock(x0, f, x1, f + t);
      m && K.mat(x0, f, x1, f + t, m);
    },
    // 섬 배: 아래로 갈수록 좁아지는 거꾸로 선 산 (울퉁불퉁)
    belly(x0, x1, f, depth, m) {
      const w = x1 - x0;
      for (let k = 0; k < depth; k++) {
        const u = k / depth, s0 = Math.round(u * u * w * 0.48 + (Math.sin(k * 0.9 + x0) + 1) * 1.5), s1 = Math.round(u * u * w * 0.48 + (Math.sin(k * 0.7 + x1) + 1) * 1.5);
        x0 + s0 < x1 - s1 && K.rock(x0 + s0, f + k, x1 - s1, f + k + 1);
      }
      m && K.mat(x0, f, x1, f + depth, m);
    },
    // 계단 다리: (xa, fa) → (xb, fb), 기울기 1 이하, 두께 t
    stairway(xa, fa, xb, fb, t = 2, m) {
      const n = Math.abs(xb - xa), dir = Math.sign(xb - xa) || 1;
      for (let i = 0; i <= n; i++) {
        const x = xa + i * dir, f = Math.round(fa + ((fb - fa) * i) / Math.max(1, n));
        K.rock(x, f, x + 1, f + t);
        m && K.mat(x, f, x + 1, f + t, m);
      }
    },
    cloud(x0, x1, f) {
      P.specReq.push({ x0, x1, y0: f, y1: f + 2, k: "cloud" });
    },
    bounce(x0, x1, f) {
      P.specReq.push({ x0, x1, y0: f - 1, y1: f, k: "bounce" });
    },
    peak(cx, f) {
      P.peak = { x: Math.round((cx * 8 - 8) / 16) * 16 + 8, y: f * 8 };
    },
    deep(cx, f) {
      P.deep = { x: Math.round((cx * 8 - 8) / 16) * 16 + 8, y: f * 8 };
    },
  };
  return K;
}












export const ARCHI = { g1_m1: stonebridgeCity, g0_m1: greenstepTepui, gm1_m1: leafcrownForest, g0_m2: lightgarden, g1_m2: ashsky, g2_m1: mirage, gm2_m1: bogsky, gm1_m2: monastery, gm2_m2: sporesky, g2_m2: citadel, ...UNDER_CAVES, ...UNDER_GROUND, ...SKY_MAPS };
