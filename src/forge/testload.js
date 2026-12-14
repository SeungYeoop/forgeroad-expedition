// 시험장(테스트 모드) 로딩 화면: 매트릭스풍 검정 · 초록 — 흐르는 눈금 격자 · 철사로 엮은 구(돌아가는 경선) · 훑는 빛줄 · 점검 목록 · 칸 진행 막대
//   loadscreen.js showLoad와 같은 L 모양을 돌려준다 (zonesys startLoad가 그대로 쓴다)
import * as ALB from "./albkit.js";
import { VIEW } from "./view.js";

const W = 640, H = 360, D = 10100; // 10100부터 = 달밤 보정을 받지 않는 카메라 (moon.js splitUi)
const STEPS = ["TERRAIN BUILD", "DEVICE SETUP", "MONSTER SAMPLES", "ITEM INDEX", "READY"], TITLE = "TEST ARENA"; // 시험장 로딩 글은 영어 (사용자 12/13)

function gridTex(sc) {
  const key = "tl_grid";
  if (sc.textures.exists(key)) return key;
  const cv = sc.textures.createCanvas(key, 64, 64), g = cv.getContext();
  g.fillStyle = "#000000", g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(40,255,120,0.06)";
  for (let i = 0; i < 64; i += 8) (g.fillRect(i, 0, 1, 64), g.fillRect(0, i, 64, 1));
  g.fillStyle = "rgba(40,255,120,0.16)", g.fillRect(0, 0, 64, 1), g.fillRect(0, 0, 1, 64);
  g.fillStyle = "rgba(160,255,200,0.5)", g.fillRect(0, 0, 2, 1), g.fillRect(0, 0, 1, 2);
  cv.refresh();
  return key;
}
function vignetteTex(sc) {
  const key = "tl_vig";
  if (sc.textures.exists(key)) return key;
  const cv = sc.textures.createCanvas(key, W, H), g = cv.getContext();
  const r = g.createRadialGradient(W * 0.34, H * 0.46, 40, W * 0.5, H * 0.5, W * 0.62);
  r.addColorStop(0, "rgba(20,120,60,0.18)"), r.addColorStop(0.55, "rgba(0,0,0,0)"), r.addColorStop(1, "rgba(0,0,0,0.9)");
  g.fillStyle = r, g.fillRect(0, 0, W, H);
  cv.refresh();
  return key;
}

export function testLoad(sc, z, R, o = {}) {
  const objs = [];
  // 넓어진 화면(view.js): 디자인 좌표로 X0 … X0+VW · Y0 … Y0+VH가 보인다 → 바탕 · 빛줄 · 막대는 그 끝까지, 달 · 글은 가운데 그대로 (늘리지 않음 __noFit)
  const X0 = -VIEW.ox, Y0 = -VIEW.oy, VW = VIEW.w, VH = VIEW.h;
  const add = (x, d = 0) => (objs.push(x), (x.__noFit = 1), x.setScrollFactor(0).setDepth(D + d), x);
  add(sc.add.rectangle(X0, Y0, VW, VH, 0x000000).setOrigin(0), 0);
  const grid = add(sc.add.tileSprite(X0 + VW / 2, Y0 + VH / 2, VW, VH, gridTex(sc)));
  add(sc.add.image(X0, Y0, vignetteTex(sc)).setOrigin(0).setDisplaySize(VW, VH), 0.1);
  const fx = add(sc.add.graphics(), 0.2);
  // 오른쪽 글: 이름 · 점검 목록 · 퍼센트
  const TX = 360;
  const name = add(R.mkText(sc, TX, 76, TITLE, "title", "#9dffc0", ALB.darkStyle), 0.4);
  const rows = STEPS.map((s, i) => add(R.mkText(sc, TX + 16, 140 + i * 22, s, "small", "#1c5a32", ALB.darkStyle), 0.4));
  const pct = add(R.mkText(sc, X0 + VW - 22, Y0 + VH - 40, "0%", "small", "#9dffc0", ALB.darkStyle).setOrigin(1, 0), 0.4);
  const ui = add(sc.add.graphics(), 0.3);
  const MX = 196, MY = 168, MR = 74; // 철사 달
  const L = {
    stage: "plan", t: 0, alpha: o.instant ? 1 : 0, want: 1, p: 0, shownP: 0, onOpaque: [], painted: 0, total: 1,
    setP(p) { L.p = Math.max(L.p, Math.min(1, p)); },
    update(dt) {
      L.t += dt;
      L.alpha += Math.sign(L.want - L.alpha) * Math.min(Math.abs(L.want - L.alpha), dt / (L.want ? 0.22 : 0.4));
      if (L.alpha >= 1 && L.onOpaque.length) for (const f of L.onOpaque.splice(0)) f();
      if (L.stage === "plan") L.setP(0.55 * (1 - Math.exp(-L.t / 2.2)));
      else if (L.stage === "paint") L.setP(0.55 + 0.45 * (L.painted / Math.max(1, L.total)));
      L.shownP += (L.p - L.shownP) * Math.min(1, dt * 6);
      for (const x of objs) x.setAlpha(L.alpha);
      const hud = sc.hud?.();
      hud?.cameras?.main && hud.cameras.main.setAlpha(1 - L.alpha);
      grid.tilePositionX += dt * 6, grid.tilePositionY += dt * 3;
      draw();
      if (L.closing && L.alpha <= 0) L.destroy();
    },
    close(cb) { L.stage = "ready"; L.setP(1); L.closing = 1; L.want = 0; cb && cb(); },
    destroy() {
      if (L.dead) return;
      L.dead = 1;
      for (const x of objs) x.destroy();
      const hud = sc.hud?.();
      hud?.cameras?.main && hud.cameras.main.setAlpha(1);
    },
  };
  function draw() {
    const t = L.t, g = fx;
    g.clear();
    // 달: 어두운 몸 + 왼쪽 위 빛 (초승달 모양 밝은 면)
    g.fillStyle(0x000000, 0.92).fillCircle(MX, MY, MR);
    for (let i = 0; i < 10; i++) g.fillStyle(0x40ff90, 0.035).fillCircle(MX - 8 - i * 2.2, MY - 8 - i * 1.6, MR - 6 - i * 6.5);
    // 위선
    for (let k = -3; k <= 3; k++) {
      const y = MY + (k / 4) * MR, rx = Math.sqrt(Math.max(0, MR * MR - (y - MY) ** 2));
      g.lineStyle(1, 0x28c060, k ? 0.32 : 0.5).strokeEllipse(MX, y, rx * 2, Math.max(2, rx * 0.12));
    }
    // 경선: 돌아간다 (앞쪽은 밝게, 뒤쪽은 흐리게)
    for (let k = 0; k < 12; k++) {
      const a = ((k / 12) * Math.PI + t * 0.35) % Math.PI, c = Math.cos(a), front = Math.sin(a);
      g.lineStyle(1, 0x50ff98, 0.12 + 0.4 * front).strokeEllipse(MX, MY, Math.max(1, Math.abs(c) * MR * 2), MR * 2);
    }
    g.lineStyle(2, 0xb0ffd0, 0.75).strokeCircle(MX, MY, MR);
    // 궤도 고리 + 도는 점
    g.lineStyle(1, 0x9dffc0, 0.35).strokeEllipse(MX, MY, MR * 2.7, MR * 0.7);
    const oa = t * 1.1, ox = MX + Math.cos(oa) * MR * 1.35, oy = MY + Math.sin(oa) * MR * 0.35;
    Math.sin(oa) > -0.2 || Math.abs(Math.cos(oa)) > 0.55 ? g.fillStyle(0xe0ffe8, 1).fillRect(ox - 2, oy - 2, 4, 4) : 0;
    // 십자선 · 눈금 (달 둘레)
    g.lineStyle(1, 0x1e8a48, 0.5);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, r0 = MR + 8, r1 = MR + (i % 4 ? 12 : 18);
      g.lineBetween(MX + Math.cos(a) * r0, MY + Math.sin(a) * r0, MX + Math.cos(a) * r1, MY + Math.sin(a) * r1);
    }
    g.lineStyle(1, 0x28c060, 0.4).lineBetween(MX - MR - 34, MY, MX - MR - 12, MY).lineBetween(MX + MR + 12, MY, MX + MR + 34, MY).lineBetween(MX, MY - MR - 34, MX, MY - MR - 12).lineBetween(MX, MY + MR + 12, MX, MY + MR + 34);
    // 훑는 빛줄 (위에서 아래로)
    const sy = Y0 + ((t * 70) % (VH + 60)) - 30;
    for (let i = 0; i < 14; i++) g.fillStyle(0x40ff90, 0.012 * (14 - i)).fillRect(X0, sy - i * 2, VW, 2);
    g.fillStyle(0xb0ffd0, 0.18).fillRect(X0, sy, VW, 1);
    // 점검 목록: 진행에 따라 하나씩 켜진다
    const u = ui.clear(), n = STEPS.length;
    for (let i = 0; i < n; i++) {
      const on = L.shownP >= (i + 1) / n - 0.02, cur = !on && L.shownP >= i / n - 0.02, y = 147 + i * 22;
      const c = on ? 0x9dffc0 : cur ? 0x40ff90 : 0x0c3018, s = cur ? 3 + Math.sin(t * 8) : 3;
      u.fillStyle(c, cur ? 0.6 + 0.4 * Math.sin(t * 8) : 1).fillTriangle(TX + 4 - s, y, TX + 4, y - s, TX + 4 + s, y).fillTriangle(TX + 4 - s, y, TX + 4, y + s, TX + 4 + s, y);
      rows[i].setColor(on ? "#d8ffe4" : cur ? "#60e090" : "#1c5a32");
    }
    u.fillStyle(0x9dffc0, 0.8).fillRect(TX, 120, 220, 1).fillStyle(0x1e8a48, 0.6).fillRect(TX, 121, 220, 1);
    // 칸 진행 막대 (40칸)
    const N = 40, bx = X0 + 20, by = Y0 + VH - 22, cw = (VW - 40) / N, lit = L.shownP * N;
    u.fillStyle(0x000000).fillRect(bx - 3, by - 3, VW - 34, 12).fillStyle(0x1e8a48).fillRect(bx - 2, by - 2, VW - 36, 1).fillRect(bx - 2, by + 7, VW - 36, 1);
    for (let i = 0; i < N; i++) {
      const f = Math.max(0, Math.min(1, lit - i));
      u.fillStyle(0x04140a).fillRect(bx + i * cw, by, cw - 2, 6);
      f > 0 && u.fillStyle(i < lit - 1 ? 0x40ff90 : 0xe0ffe8, 0.35 + 0.65 * f).fillRect(bx + i * cw, by, cw - 2, 6);
    }
    pct.setText(`${Math.round(L.shownP * 100)}%`);
  }
  name.setText(TITLE);
  for (const x of objs) x.setAlpha(L.alpha);
  draw();
  return L;
}
