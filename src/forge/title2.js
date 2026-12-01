// 타이틀 화면 (2026-11-28 다듬기 4-7): 거점 「갈림길 요새」 마을을 그대로 배경으로 깔고 카메라가 천천히 훑는다
//   달밤 (2026-12-01): 어둠이 걷히며 달빛 나무 로고가 안개 속에서 떠오름 → 아래 명령 띠가 솟아오른다. 아무 키나 누르면 연출을 건너뛴다
import * as UK from "./uikit.js";
import * as ALB from "./albkit.js";
import { LW, LH, logoData, shimmerData } from "./titlelogo.js";
let R = null;
export const bindTitle = (r) => (R = r);

const SHIM = 22;
const putTex = (sc, key, data, w, h) => {
  if (!sc.textures.exists(key)) {
    const t = sc.textures.createCanvas(key, w, h);
    t.getContext().putImageData(new ImageData(data, w, h), 0, 0);
    t.refresh();
  }
  return key;
};
// 부제 EVERHOLT: 로마자 명조 (9px) · 달빛 은색 → 보라
const CAPS = {
  E: ["#######", ".##..##", ".##...#", ".##.#..", ".####..", ".##.#..", ".##...#", ".##..##", "#######"],
  V: ["###.###", ".##..#.", ".##..#.", ".##..#.", "..##.#.", "..###..", "..###..", "...#...", "...#..."],
  R: ["######.", ".##..##", ".##..##", ".##..##", ".#####.", ".##.##.", ".##.##.", ".##..##", "###..##"],
  H: ["###.###", ".##..#.", ".##..#.", ".##..#.", ".#####.", ".##..#.", ".##..#.", ".##..#.", "###.###"],
  O: ["..###..", ".##..#.", "##...##", "##...##", "##...##", "##...##", "##...##", ".##..#.", "..###.."],
  L: ["####...", ".##....", ".##....", ".##....", ".##....", ".##....", ".##...#", ".##..##", "#######"],
  T: ["#######", "#..##.#", "#..##.#", "...##..", "...##..", "...##..", "...##..", "...##..", "..####."],
};
function capsKey(sc) {
  const key = "t2_caps";
  if (sc.textures.exists(key)) return key;
  const S = "EVERHOLT", P = 17, w = S.length * P + 2, h = 13, d = new Uint8ClampedArray(w * h * 4);
  const set = (x, y, c, a) => x >= 0 && y >= 0 && x < w && y < h && d.set([...c, a], (y * w + x) * 4);
  const on = [];
  [...S].forEach((ch, i) => CAPS[ch].forEach((row, y) => [...row].forEach((v, x) => v === "#" && on.push([i * P + 6 + x, y + 2, y]))));
  for (const [x, y] of on) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) set(x + i, y + j, [24, 18, 66], 235);
  for (const [x, y, k] of on) set(x, y, [250 - k * 7, 250 - k * 9, 255], 255);
  return putTex(sc, key, d, w, h);
}
// 안개 띠 (가로로 이어지는 320×72)
function mistKey(sc) {
  const key = "t2_mist", w = 320, h = 72;
  if (sc.textures.exists(key)) return key;
  const d = new Uint8ClampedArray(w * h * 4), T = Math.PI * 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x / w) * T, v = y / h;
    const n = 0.5 + 0.2 * Math.sin(u * 2 + v * 5) + 0.16 * Math.sin(u * 3 - v * 8 + 1) + 0.12 * Math.sin(u * 7 + v * 11 + 2) + 0.08 * Math.sin(u * 11 - v * 17);
    const a = Math.max(0, n - 0.25) * Math.sin(v * Math.PI) ** 1.5;
    d.set([196, 206, 255, Math.round(a * 150)], (y * w + x) * 4);
  }
  return putTex(sc, key, d, w, h);
}
// 큰 수 줄이기 (칸 넘침 방지): 12,345 → 1.2만
const short = (n) => (n >= 1e8 ? `${(n / 1e8).toFixed(1)}억` : n >= 1e4 ? `${(n / 1e4).toFixed(n >= 1e5 ? 0 : 1)}만` : n.toLocaleString());

// o: { ground(지면 y), items: [{label, primary, small, col, act}], stats, version, onPick }
// 구조 (2026-11-29 확정 C안): 위 레터박스 · 가운데 큰 로고 · 맨 아래 가로 명령 띠 (가운데 솟은 받침 위 진홍 시작)
export function buildTitle(sc, FG, o) {
  const W = R.ot, Hh = R.xt;
  // ── 배경: 거점 마을 (카메라가 천천히 훑는다) ──
  const H2 = FG.buildHub(sc, o.ground);
  for (const c of sc.children.list.slice()) c.type === "Text" && Math.abs((c.depth ?? 0) - 9) < 0.01 && c.destroy();
  const cam = sc.cameras.main;
  cam.setBounds(0, 0, FG.HUB_W ?? 2720, Hh);
  cam.scrollX = 260;
  sc.tweens.add({ targets: cam, scrollX: 1860, duration: 140000, ease: "Sine.easeInOut", yoyo: !0, repeat: -1 });
  sc.frTitleHub = H2;
  // 달밤: 마을 전체를 푸른 보랏빛으로 물들이고, 위 하늘은 더 깊은 쪽빛
  const ADD = R.zt.BlendModes.ADD;
  sc.add.rectangle(0, 0, W, Hh, 0x7488f4, 1).setOrigin(0).setScrollFactor(0).setDepth(59).setBlendMode(R.zt.BlendModes.MULTIPLY);
  const top = sc.add.graphics().setScrollFactor(0).setDepth(60);
  for (let i = 0; i < 70; i++) top.fillStyle(0x1a1450, 0.62 * (1 - i / 70)).fillRect(0, i * 3, W, 3);
  // 별
  for (let i = 0; i < 46; i++) {
    const s = sc.add.rectangle(Math.random() * W, 18 + Math.random() * 120, 1, 1, i % 3 ? 0xdfe8ff : 0xa8f0ff, 0.7).setScrollFactor(0).setDepth(60.5);
    sc.tweens.add({ targets: s, alpha: 0.08, duration: 900 + Math.random() * 2200, yoyo: !0, repeat: -1, delay: Math.random() * 2000 });
  }
  // 흐르는 안개
  for (const [y, sp, a, sx] of [[214, 5, 0.5, 2], [190, -3.5, 0.34, 3], [246, 8, 0.42, 2.4]]) {
    const m = sc.add.tileSprite(0, y, W, 72, mistKey(sc)).setOrigin(0).setScrollFactor(0).setDepth(62.5).setAlpha(a);
    m.tileScaleX = sx;
    sc.tweens.add({ targets: m, tilePositionX: sp * 100, duration: 100000, repeat: -1 });
  }
  UK.vignette(sc, 0.55, 61);
  ALB.makeArt(sc);
  const BY = Hh - 54; // 명령 띠 위쪽
  // ── 레터박스 (위) + 띠 위 그늘 ──
  const lb = sc.add.graphics().setScrollFactor(0).setDepth(70);
  lb.fillStyle(0x050406, 0.92).fillRect(0, 0, W, 14).fillStyle(0x7a86c8, 0.5).fillRect(0, 14, W, 1);
  for (let i = 0; i < 20; i++) lb.fillStyle(0x050406, 0.5 * (i / 20)).fillRect(0, BY - 40 + i * 2, W, 2);
  const verT = R.ct(sc, W - 8, 3, o.version ?? "", "tiny", "#8a90c0").setOrigin(1, 0).setDepth(73).setScrollFactor(0);
  // ── 로고 ──
  const L = sc.add.container(0, 0).setDepth(72).setScrollFactor(0);
  const X0 = Math.round(W / 2 - LW / 2), Y0 = 14, SY = Y0 + LH - 6;
  const halo = sc.add.image(W / 2, Y0 + 45, "vx_glow").setTint(0x9ab0ff).setBlendMode(ADD).setScale(9).setAlpha(0.34).setScrollFactor(0);
  const glow = sc.add.image(W / 2, Y0 + 118, "vx_glow").setTint(0x7ac8f0).setBlendMode(ADD).setScale(14, 4).setAlpha(0.2).setScrollFactor(0);
  const em = sc.add.image(X0, Y0, putTex(sc, "t2_logo", logoData().data, LW, LH)).setOrigin(0).setScrollFactor(0);
  for (let i = 0; i <= SHIM; i++) putTex(sc, `t2_shim${i}`, shimmerData(i / SHIM), LW, LH);
  const shim = sc.add.image(X0, Y0, "t2_shim0").setOrigin(0).setBlendMode(ADD).setScrollFactor(0).setVisible(!1);
  // 글씨를 훑는 달빛
  sc.time.addEvent({ delay: 6200, startAt: 3000, loop: !0, callback: () => {
    let f = 0;
    shim.setVisible(!0);
    sc.time.addEvent({ delay: 60, repeat: SHIM + 1, callback: () => (f > SHIM ? shim.setVisible(!1) : shim.setTexture(`t2_shim${f++}`)) });
  } });
  const t2 = sc.add.image(W / 2, SY, capsKey(sc)).setScrollFactor(0);
  const rule = sc.add.graphics().setScrollFactor(0);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 70; k++) rule.fillStyle(k < 20 ? 0xe8f0ff : 0xb0a8f0, 0.85 * (1 - k / 70)).fillRect(W / 2 + s * (84 + k), SY, 1, 1);
    rule.fillStyle(0xd8fff4, 1).fillRect(W / 2 + s * 80 - 2, SY, 5, 1).fillRect(W / 2 + s * 80, SY - 2, 1, 5);
  }
  L.add([halo, glow, em, shim, t2, rule]);
  sc.tweens.add({ targets: [halo, glow], alpha: "-=0.12", duration: 3200, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 나무에서 떨어지는 빛 잎 + 글씨 둘레 반딧불
  sc.add.particles(0, 0, "vx_px", { x: { min: W / 2 - 60, max: W / 2 + 60 }, y: { min: Y0 + 20, max: Y0 + 76 }, speedY: { min: 5, max: 14 }, speedX: { min: -14, max: 14 }, lifespan: 6500, frequency: 420, scale: { start: 1, end: 0.2 }, alpha: { start: 0.9, end: 0 }, tint: [0x9af0d8, 0xd8c0ff, 0xf4fff0], blendMode: ADD }).setScrollFactor(0).setDepth(72.5);
  sc.add.particles(0, 0, "vx_glow", { x: { min: 60, max: W - 60 }, y: { min: 90, max: 280 }, speedY: { min: -9, max: 3 }, speedX: { min: -9, max: 9 }, lifespan: 5200, frequency: 330, scale: { start: 0.05, end: 0.22 }, alpha: { start: 0.85, end: 0 }, tint: [0x9affe0, 0xb8c8ff, 0xfff2b8], blendMode: ADD }).setScrollFactor(0).setDepth(72.6);
  // ── 명령 띠: 모두 한 컨테이너 (아래에서 솟아오른다) ──
  const bar = sc.add.container(0, 0).setDepth(71).setScrollFactor(0);
  // 마우스 판정은 컨테이너가 아니라 각 물체의 scrollFactor를 쓴다 → 카메라가 훑어도 판정이 밀리지 않게 하나하나 고정
  const put = (o2) => (bar.add(o2), o2.setScrollFactor?.(0), o2);
  put(sc.add.image(-4, BY, ALB.darkPanelKey(sc, W + 8, Hh - BY + 6, 11)).setOrigin(0).setTint(0xa8a8f0));
  put(sc.add.graphics()).fillStyle(0x050406, 0.8).fillRect(0, BY - 2, W, 1).fillStyle(0x9ab4f0, 0.6).fillRect(0, BY - 1, W, 1);
  // 가운데 솟은 받침 + 쇠 방패
  const PW = 200, PX = Math.round(W / 2 - PW / 2), PY = BY - 24;
  const pulse = put(sc.add.image(W / 2, PY + 29, "vx_glow").setTint(0x70c8ff).setBlendMode(R.zt.BlendModes.ADD).setScale(3.6, 1.2).setAlpha(0));
  put(sc.add.image(PX, PY, ALB.raisedKey(sc, PW, 36, 22)).setOrigin(0).setTint(0xa8a8f0));
  const cr = put(sc.add.graphics()), CY = PY - 1;
  // 방패 대신 초승달 (안쪽을 비운 은빛 원)
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    const a = Math.hypot(x, y), b = Math.hypot(x - 4, y + 1.5);
    if (a < 9 && b > 5.6) cr.fillStyle(a < 7.6 && b > 6.9 ? (x + y < -3 ? 0xfafcff : 0xb8c4f0) : 0x141034).fillRect(W / 2 + x, CY + 1 + y, 1, 1);
  }
  // 왼쪽: 내 기록 2×2
  const S = o.stats ?? {};
  const rec = [[["탐험", `${short(S.runs ?? 0)}회`], ["골드", short(S.gold ?? 0)]], [["구역", `${S.zones ?? 0}/${S.zonesMax ?? 48}`], ["보스", `${S.bosses ?? 0}/${S.bossesMax ?? 12}`]]];
  const RX = 12, RY = BY + 10, CW = 50, RH = 15;
  const box = put(sc.add.graphics());
  box.fillStyle(0x060607, 0.6).fillRect(RX, RY, CW * 2, RH * 2).lineStyle(1, 0x3a3c6a).strokeRect(RX + 0.5, RY + 0.5, CW * 2 - 1, RH * 2 - 1);
  box.fillStyle(0x3a3c6a).fillRect(RX + CW, RY + 3, 1, RH * 2 - 6).fillRect(RX + 3, RY + RH, CW * 2 - 6, 1);
  rec.forEach((row, r) => row.forEach(([a, b], c) => {
    const x = RX + c * CW, y = RY + r * RH + 3;
    put(R.ct(sc, x + 5, y, a, "tiny", "#a0a8d8", ALB.darkStyle));
    put(R.ct(sc, x + CW - 5, y, b, "tiny", "#e4e8ff", ALB.darkStyle).setOrigin(1, 0));
  }));
  // 단추
  const cy = BY + 18, menu = [];
  o.items.forEach((m, i) => {
    let P;
    if (m.primary) P = plate(sc, o, put, W / 2 - 78, PY + 12, 156, 34, m.label, "moon", "big", i);
    // 작은 단추 줄 (오른쪽 끝 92px): half 0 = 왼쪽 반 · 1 = 오른쪽 반 · 없으면 통째로
    else if (m.small) P = m.half != null ? plate(sc, o, put, W - 104 + m.half * 47, cy, 45, 13, m.label, "steel", "tiny", i) : plate(sc, o, put, W - 104, cy, 92, 13, m.label, "steel", "tiny", i, m.armLabel);
    else P = plate(sc, o, put, (m.col ?? 0) ? W / 2 + PW / 2 - 4 : W / 2 - PW / 2 + 4 - 100, cy - 3, 100, 18, m.label, "navy", "small", i);
    m.half != null && P.set(m.label); // 반쪽 단추: 글이 넘치면 폭에 맞게 줄인다
    menu.push(P);
  });
  // 시작 단추를 고르고 있으면 받침 뒤 진홍 빛이 맥박친다
  sc.tweens.add({ targets: pulse, alpha: { from: 0.12, to: 0.32 }, duration: 1100, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  menu[0] && (menu[0].onSel = (v) => pulse.setVisible(v));
  const sub = R.ct(sc, -200, -200, "", "tiny", "#000000").setVisible(!1);
  // ── 시작 연출: 불꽃 → 어둠이 걷힘 → 로고 쾅 → 띠가 아래에서 솟아오름 ──
  const black = sc.add.rectangle(0, 0, W, Hh, 0x000000, 1).setOrigin(0).setDepth(90).setScrollFactor(0);
  L.setAlpha(0).setY(10);
  bar.setY(70);
  verT.setAlpha(0);
  let done = !1;
  const finish = () => {
    if (done) return;
    done = !0;
    sc.tweens.killTweensOf([black, L, bar, verT]);
    black.setAlpha(0), L.setAlpha(1).setY(0), bar.setY(0), verT.setAlpha(1);
  };
  sc.tweens.add({ targets: black, alpha: 0, delay: 250, duration: 1900 });
  sc.time.delayedCall(900, () => !done && R.j.play("magic", 0.45));
  sc.tweens.add({ targets: L, alpha: 1, y: 0, delay: 800, duration: 2000, ease: "Sine.easeOut" });
  sc.tweens.add({ targets: bar, y: 0, delay: 2100, duration: 700, ease: "Cubic.easeOut", onComplete: () => (done = !0) });
  sc.tweens.add({ targets: verT, alpha: 1, delay: 2200, duration: 500 });
  // 떠오르는 달빛 가루
  sc.add.particles(0, 0, "vx_px", { x: { min: 0, max: W }, y: Hh + 4, speedY: { min: -18, max: -7 }, speedX: { min: -6, max: 6 }, lifespan: 14000, frequency: 300, scale: { start: 0.8, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: [0x9af0e0, 0xb8b0ff], blendMode: ADD }).setScrollFactor(0).setDepth(62);
  // 가로 순서 (←→): 게시판 · 시작 · 설정 · 맵 갤러리 · 초기화
  return { menu, sub, finish, isDone: () => done, order: menu.length > 4 ? [1, 0, 2, 4, 3] : [1, 0, 2, 3] };
}
// ── 타이틀 단추 (2026-11-29 고급판): 모서리를 깎은 쇠 판 · 금속 테 · 새긴 안쪽 선 · 유리 광택 ──
//   s: 0 보통 · 1 마우스 올림(밝게) · 2 누름(어둡게, 광택 없음)
const TB = {
  red: { face: [0xe0505e, 0xa8202e, 0x520812], trim: [0xfff0b8, 0xd8a050, 0x6a3e14], ink: ["#ffe6a8", "#fff6d8"], glow: 0xff4050 },
  moon: { face: [0x8a9cf0, 0x4a4cb0, 0x241a5c], trim: [0xfafcff, 0xa8c8f0, 0x3c4a90], ink: ["#f0f6ff", "#ffffff"], glow: 0x80d8ff },
  navy: { face: [0x606a80, 0x3a4054, 0x1a1e28], trim: [0xd8e4ff, 0x8a9cd0, 0x343c70], ink: ["#d0dcff", "#ffffff"], glow: 0x90b0ff },
  steel: { face: [0x8a8ab4, 0x5a5a86, 0x2e2c50], trim: [0xe8ecff, 0xa0a4d0, 0x424474], ink: ["#e4e8ff", "#ffffff"], glow: 0xd0d8ff },
};
const mixC = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const chamfer = (w, h) => Math.max(2, Math.min(6, Math.round(h / 5)));
const trimW = (h) => (h >= 24 ? 2 : 1);
// 깎은 사각형 안인가 (inset만큼 안쪽)
const inShape = (x, y, w, h, c, k) => {
  const L = k, Rr = w - 1 - k, T = k, B = h - 1 - k;
  if (x < L || x > Rr || y < T || y > B) return !1;
  const cc = Math.max(0, c - k * 0.55);
  return x - L + (y - T) >= cc && Rr - x + (y - T) >= cc && x - L + (B - y) >= cc && Rr - x + (B - y) >= cc;
};
function tbtnKey(sc, w, h, st, s) {
  const k = `tb2_${w}x${h}_${st}_${s}`;
  if (sc.textures.exists(k)) return k;
  const T = TB[st] ?? TB.navy, c = chamfer(w, h), tw = trimW(h), big = h >= 24;
  const cv = sc.textures.createCanvas(k, w, h), g = cv.getContext();
  const lite = s === 1 ? 0.16 : 0, dark = s === 2 ? 0.22 : 0;
  const hs = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000 / 1000;
  const fi = 2 + tw; // 얼굴이 시작되는 안쪽 깊이
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inShape(x, y, w, h, c, 0)) continue;
      let col;
      if (!inShape(x, y, w, h, c, 1)) col = 0x08060a;
      else if (!inShape(x, y, w, h, c, 1 + tw)) {
        // 금속 테: 위는 밝게 · 아래는 짙게, 왼쪽 위 빛
        const v = y / (h - 1);
        col = v < 0.4 ? mixC(T.trim[0], T.trim[1], v / 0.4) : mixC(T.trim[1], T.trim[2], (v - 0.4) / 0.6);
        x < w * 0.12 && (col = mixC(col, 0xffffff, 0.08));
      } else if (!inShape(x, y, w, h, c, fi)) col = mixC(T.face[2], 0x000000, 0.55); // 새긴 홈
      else {
        const v = (y - fi) / Math.max(1, h - 1 - 2 * fi);
        col = v < 0.5 ? mixC(T.face[0], T.face[1], v * 2) : mixC(T.face[1], T.face[2], (v - 0.5) * 2);
        // 유리 광택 (위 40%) · 누르면 없다
        s !== 2 && v < 0.42 && (col = mixC(col, 0xffffff, 0.13 * (1 - v / 0.42)));
        // 얼굴 첫 줄 밝은 선 · 마지막 줄 그늘
        !inShape(x, y - 1, w, h, c, fi) && (col = mixC(col, 0xffffff, s === 2 ? 0.05 : 0.32));
        !inShape(x, y + 1, w, h, c, fi) && (col = mixC(col, 0x000000, 0.3));
        // 큰 단추: 안쪽에 한 번 더 새긴 얇은 테
        big && inShape(x, y, w, h, c, fi + 2) && !inShape(x, y, w, h, c, fi + 3) && (col = mixC(col, T.trim[1], 0.32));
        col = mixC(col, hs(x, y) > 0.5 ? 0xffffff : 0x000000, 0.02);
      }
      lite && (col = mixC(col, 0xffffff, lite));
      dark && (col = mixC(col, 0x000000, dark));
      g.fillStyle = hex(col);
      g.fillRect(x, y, 1, 1);
    }
  // 양옆 가운데 작은 쇠 마름모 (테 위 장식)
  const my = Math.floor(h / 2), d = big ? 3 : 2;
  for (const ex of [tw + 1, w - 2 - tw]) {
    for (let j = -d; j <= d; j++) for (let i = -(d - Math.abs(j)); i <= d - Math.abs(j); i++) {
      const col = j < 0 ? T.trim[0] : T.trim[2];
      g.fillStyle = hex(mixC(dark ? mixC(col, 0, dark) : col, 0xffffff, lite));
      g.fillRect(ex + i, my + j, 1, 1);
    }
  }
  cv.refresh();
  return k;
}
// 마우스를 올리면 얼굴을 비스듬히 훑는 빛 (프레임 10장)
function shineKey(sc, w, h, f) {
  const k = `tb2s_${w}x${h}_${f}`;
  if (sc.textures.exists(k)) return k;
  const c = chamfer(w, h), fi = 2 + trimW(h), cv = sc.textures.createCanvas(k, w, h), g = cv.getContext();
  const bx = -h + ((w + 2 * h) * f) / 9;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inShape(x, y, w, h, c, fi)) continue;
      const dd = Math.abs(x - bx + (y - h / 2) * 0.7);
      if (dd > 5) continue;
      g.fillStyle = `rgba(255,248,230,${dd < 1.5 ? 0.55 : 0.28 * (1 - (dd - 1.5) / 3.5)})`;
      g.fillRect(x, y, 1, 1);
    }
  cv.refresh();
  return k;
}
// 단추 하나 (st0: red 시작 · navy · steel 초기화). 밝아지는 것은 마우스를 올렸을 때만 (방향키로 고를 때는 예외)
function plate(sc, o, put, x, y, w, h, label, st0, font, i) {
  x = Math.round(x), y = Math.round(y);
  let st = st0, sel = !1, hov = !1, down = !1;
  const P = {};
  const KB = (o.kbMode ??= { on: !1, all: [] });
  const glow = put(sc.add.image(x + w / 2, y + h / 2, "vx_glow").setBlendMode(R.zt.BlendModes.ADD).setScale((w + 16) / 24, (h + 12) / 24).setAlpha(0));
  const bg = put(sc.add.image(x, y, tbtnKey(sc, w, h, st, 0)).setOrigin(0).setInteractive({ useHandCursor: !0 }));
  const shine = put(sc.add.image(x, y, shineKey(sc, w, h, 0)).setOrigin(0).setBlendMode(R.zt.BlendModes.ADD).setVisible(!1));
  const dy = font === "big" ? 9 : font === "small" ? 6 : 4;
  const ty = y + Math.floor(h / 2) - dy;
  const t = put(R.ct(sc, x + w / 2, ty, label, font, TB[st].ink[0], { ...ALB.darkStyle, stroke: "#140a06", strokeThickness: font === "big" ? 3 : 2 }).setOrigin(0.5, 0));
  let sweep = null;
  const runShine = () => {
    sweep?.remove();
    let f = 0;
    shine.setVisible(!0).setTexture(shineKey(sc, w, h, 0));
    sweep = sc.time.addEvent({ delay: 34, repeat: 9, callback: () => (++f > 9 ? shine.setVisible(!1) : shine.setTexture(shineKey(sc, w, h, f))) });
  };
  const lit = () => hov || (sel && KB.on);
  const upd = () => {
    const L = lit(), s = down ? 2 : L ? 1 : 0;
    bg.setTexture(tbtnKey(sc, w, h, st, s));
    t.setColor(TB[st].ink[L ? 1 : 0]).setY(ty + (down ? 1 : 0));
    sc.tweens.killTweensOf(glow);
    sc.tweens.add({ targets: glow, alpha: L ? (st === "red" ? 0.26 : 0.2) : 0, duration: 140 });
    glow.setTint(TB[st].glow);
    P.onSel?.(L);
  };
  bg.on("pointerover", () => {
    KB.on = !1, KB.all.forEach((p) => p !== P && p.refresh());
    hov = !0, upd(), runShine(), o.onPick?.(i, !1);
  });
  bg.on("pointerout", () => ((hov = !1), (down = !1), upd()));
  bg.on("pointerdown", () => {
    down = !0, upd();
    sc.time.delayedCall(90, () => ((down = !1), upd(), o.onPick?.(i, !0)));
  });
  P.select = (v) => {
    const was = sel;
    sel = v, upd();
    v && !was && KB.on && runShine();
  };
  P.refresh = upd;
  // 글이 바뀌면 (초기화 확인) 진홍으로 · 단추 폭을 넘으면 글을 줄인다
  P.set = (s) => {
    t.setText(s).setScale(1);
    t.width > w - 10 && t.setScale((w - 10) / t.width, 1);
    st = s === label ? st0 : "red";
    upd();
  };
  KB.all.push(P);
  // 방향키를 쓰면 고른 단추가 밝아지고, 마우스를 움직이면 다시 마우스 기준
  if (!KB.hooked) {
    KB.hooked = 1;
    sc.input.keyboard?.on("keydown", (e) => /Arrow|^[wasdWASD]$/.test(e.key) && !KB.on && ((KB.on = !0), KB.all.forEach((p) => p.refresh())));
    sc.input.on("pointermove", () => KB.on && ((KB.on = !1), KB.all.forEach((p) => p.refresh())));
  }
  return P;
}
export function titleUpdate(sc, FG) {
  sc.frTitleHub && FG.hubParallax(sc, sc.frTitleHub);
}
