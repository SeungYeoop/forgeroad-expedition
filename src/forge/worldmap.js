// 세계 지도 (2026-11-29 · 알비온식 4판): 어두운 허공에 떠 있는 땅덩어리들 (worldmap_gen.js가 그린다)
//   휠로 확대(맞춤~3배) · 끌어서 이동 · 가 본 구역만 밝게, 안 가 본 구역은 검은 실루엣 · 이름은 양피지 띠
import { ZONES, cell, HUB_ID, dangerOf, isLocked, isSealed, LAYER_NAME, zoneOfPocket, zoneBoss } from "./zones.js";
import * as ALB from "./albkit.js";
import { MW, MH, mix, HUBPAL, buildStatic } from "./worldmap_gen.js";
import { stakePinKey, burnKey } from "./guildart2.js";

const zoneOf = (gx, gy) => (gx === 3 && gy === 3 ? HUB_ID : cell(gx - 3, gy - 3));
const palOf = (z) => (z === HUB_ID || !z ? HUBPAL : z.reg?.pal ?? HUBPAL);
const PALS = () => Array.from({ length: 49 }, (_, k) => {
  const p = palOf(zoneOf(k % 7, (k / 7) | 0));
  return { sky: p.sky, top: p.top, topHi: p.topHi, soil: p.soil, soilDark: p.soilDark, rock: p.rock, accent: p.accent };
});
let ST = null, WK = null;
const WAIT = [];
// 바탕이 준비되면 f() — 아직이면 일꾼을 기다린다 (그 자리에서 만들면 화면이 몇 초 멈춘다)
export const mapReady = () => !!ST || WK === 1;
export const whenMap = (f) => (mapReady() ? f() : (WAIT.push(f), warmMap()));
const mapDone = () => { for (const f of WAIT.splice(0)) f(); };
// 탐험을 시작하면 일꾼에게 바탕을 맡겨 둔다 (지도를 열 때는 어둡게 칠하기만)
export function warmMap() {
  if (ST || WK) return;
  try {
    WK = new Worker(new URL("./worldmap_worker.js", import.meta.url), { type: "module" });
    WK.onmessage = (ev) => {
      WK.terminate();
      ev.data && !ev.data.error ? (ST ??= ev.data) : (WK = 1);
      mapDone();
    };
    WK.onerror = () => ((WK = 1), mapDone());
    WK.postMessage({ pals: PALS() });
  } catch (e) {
    WK = 1;
    mapDone();
  }
}
function paintBase(scene, seen, hereK) {
  const sig = ZONES.filter((z) => z.kind === "zone").map((z) => (seen[z.id] ? 1 : 0)).join("") + "_" + hereK;
  const key = `wm4_${sig}`;
  const t0 = performance.now();
  ST ??= buildStatic(PALS());
  const { buf, L, edges } = ST, N = MW * MH;
  scene._wmLab = L, scene._wmBox = ST.box, scene._wmAnchor = ST.anchor;
  if (scene.textures.exists(key)) return key;
  const vis = (k) => {
    const z = zoneOf(k % 7, (k / 7) | 0);
    return z === HUB_ID || k === hereK || !!(z && seen[z.id]);
  };
  const VK = Array.from({ length: 49 }, (_, k) => vis(k));
  const SEAL = Array.from({ length: 49 }, (_, k) => {
    const z = zoneOf(k % 7, (k / 7) | 0);
    return !!(z && z !== HUB_ID && isSealed(z.id));
  });
  const EV = edges.map(([a, b]) => VK[a] && VK[b]);
  const cvs = document.createElement("canvas");
  cvs.width = MW;
  cvs.height = MH;
  const ctx = cvs.getContext("2d"), img = ctx.createImageData(MW, MH), D = img.data;
  for (let i = 0; i < N; i++) {
    const o = L[i];
    let col = buf[i];
    // 안 가 본 땅덩어리 · 이어진 길: 검은 실루엣 (면 음영은 아주 희미하게 남긴다)
    if (o >= 0 && (o < 1000 ? !VK[o] : o >= 2000 ? !VK[o - 2000] : !EV[o - 1000])) col = mix(col, o < 1000 && SEAL[o] ? 0x0e0808 : 0x08090c, 0.95);
    const p = i * 4;
    // 달밤 지도: 땅 색의 차이는 남기고 달빛을 입힌다
moonPx(D, p, (col >> 16) & 255, (col >> 8) & 255, col & 255), D[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  for (const kk of scene.textures.getTextureKeys()) kk.startsWith("wm4_") && !kk.startsWith("wm4_hl") && !kk.startsWith("wm4_rib") && scene.textures.remove(kk);
  scene.textures.addCanvas(key, cvs);
  // 많이 축소할 때 쓰는 줄인 그림 (지글거림 방지)
  for (const d of [2, 4]) {
    const c2 = document.createElement("canvas");
    c2.width = Math.ceil(MW / d);
    c2.height = Math.ceil(MH / d);
    const x2 = c2.getContext("2d");
    x2.imageSmoothingEnabled = !0;
    x2.imageSmoothingQuality = "high";
    x2.drawImage(cvs, 0, 0, c2.width, c2.height);
    scene.textures.addCanvas(`${key}_d${d}`, c2);
  }
  scene._wmMs = Math.round(performance.now() - t0);
  return key;
}
// 한 땅덩어리 윗면 테두리
function hlKey(scene, k, col) {
  const key = `wm4_hl_${k}_${col}`;
  const [x0, y0, x1, y1] = scene._wmBox[k];
  if (scene.textures.exists(key)) return { key, x0, y0 };
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), lab = scene._wmLab, c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d"), img = ctx.createImageData(w, h), D = img.data;
  const r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255;
  const inK = (x, y) => x >= x0 && y >= y0 && x <= x1 && y <= y1 && lab[y * MW + x] === k;
  for (let py = y0; py <= y1; py++)
    for (let px = x0; px <= x1; px++) {
      if (!inK(px, py)) continue;
      const edge = !inK(px + 1, py) || !inK(px - 1, py) || !inK(px, py - 1);
      const o = ((py - y0) * w + (px - x0)) * 4;
      edge && ((D[o] = r), (D[o + 1] = g), (D[o + 2] = b), (D[o + 3] = 230));
    }
  ctx.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, c);
  return { key, x0, y0 };
}
// 양피지 이름 띠 (알비온 지도 띠: 접힌 양 끝 · 짙은 테)
function ribbonKey(scene, w) {
  const key = `wm4_rib_${w}`;
  if (scene.textures.exists(key)) return key;
  const h = 13, c = document.createElement("canvas");
  c.width = w + 8;
  c.height = h + 2;
  const x = c.getContext("2d");
  const px = (a, b, ww, hh, col) => ((x.fillStyle = col), x.fillRect(a, b, ww, hh));
  // 접힌 끝 (뒤쪽 · 어둡게)
  for (const [ex, dir] of [[0, 1], [w + 8, -1]])
    for (let j = 0; j < h - 2; j++) {
      const ww = 5 - Math.abs(j - (h - 2) / 2) * 0.7;
      px(dir > 0 ? ex : ex - Math.max(1, ww), 3 + j, Math.max(1, ww), 1, "#9a7a52");
    }
  px(4, 1, w, h, "#3a2414");
  px(5, 2, w - 2, h - 2, "#e4cfa6");
  px(5, 2, w - 2, 2, "#f2e2c0");
  px(5, h - 1, w - 2, 1, "#c4a678");
  px(4, h + 1, w, 1, "rgba(0,0,0,0.35)");
  scene.textures.addCanvas(key, c);
  return key;
}

export function drawMap(hud, R, cur, seen, extra = {}) {
  const { GAME_W: W, GAME_H: Hh, mkText } = R;
  const objs = [];
  const add = (o, d = 0) => (objs.push(o), o.setScrollFactor?.(0), o.setDepth?.(460 + d), o);
  ALB.makeArt(hud);
  const DS = ALB.darkStyle;
  add(hud.add.rectangle(-480, -320, W + 960, Hh + 640, 0x050408, 0.7).setOrigin(0).setInteractive());
  const FX = 6, FY = 6, FW = W - 12, FH = Hh - 12;
  add(hud.add.image(FX, FY, ALB.darkPanelKey(hud, FW, FH, 15)).setOrigin(0));
  add(mkText(hud, FX + 12, FY + 6, "세계 지도", "small", "#e2bf98", DS), 2);
  const visited = ZONES.filter((z) => z.kind === "zone" && seen[z.id]).length;
  add(mkText(hud, FX + FW - 32, FY + 8, `밟은 구역 ${visited} / 48`, "tiny", "#a89a8a", DS).setOrigin(1, 0), 2);
  add(ALB.closeBtn(hud, FX + FW - 5, FY + 3, () => extra.onClose?.()), 9);
  const here = cur?.kind === "dungeon" ? zoneOfPocket(cur) : cur;
  const kOf = (z) => (z === HUB_ID || !z ? 24 : (z.y + 3) * 7 + (z.x + 3));
  const hk = kOf(here);
  const VX = 12, VY = FY + 24, VW = W - 24, VH = FH - 30;
  add(hud.add.rectangle(VX - 2, VY - 2, VW + 4, VH + 4, 0x08080a).setOrigin(0).setStrokeStyle(1, 0x6a6a72), 0.5);
  const baseKey = paintBase(hud, seen, hk);
  const AN = hud._wmAnchor;
  const world = add(hud.add.container(0, 0), 1);
  const baseImg = hud.add.image(0, 0, baseKey).setOrigin(0);
  world.add(baseImg);
  const hHere = hlKey(hud, hk, 0xf0c860);
  world.add(hud.add.image(hHere.x0, hHere.y0, hHere.key).setOrigin(0));
  const hov = hud.add.image(0, 0, "__DEFAULT").setOrigin(0).setVisible(!1);
  world.add(hov);
  const maskG = hud.make.graphics({}).fillStyle(0xffffff).fillRect(VX, VY, VW, VH);
  objs.push(maskG);
  world.setMask(maskG.createGeometryMask());
  const V = { z: 1, x: 0, y: 0 };
  const ZS = [Math.min(VW / MW, VH / MH), 0.3, 0.5, 0.75, 1, 1.5, 2, 3];
  let zi = 2;
  // 표시물 (확대해도 크기 그대로 · 화면 좌표로 다시 놓는다)
  const marks = [];
  let curK = -1;
  const mark = (o, wx, wy, d = 4) => (add(o, d), marks.push({ o, wx, wy, dy: 0, lab: curK >= 0, here: curK === hk }), marks[marks.length - 1]);
  const vis = (k) => {
    const z = zoneOf(k % 7, (k / 7) | 0);
    return z === HUB_ID || k === hk || !!(z && seen[z.id]);
  };
  for (let k = 0; k < 49; k++) {
    if (!vis(k) || !AN[k]) continue;
    const z = zoneOf(k % 7, (k / 7) | 0), a = AN[k];
    curK = k;
    const name = z === HUB_ID ? "갈림길 요새" : z?.name;
    if (!name) continue;
    const t = mkText(hud, 0, 0, name, "tiny", "#3a2414").setOrigin(0.5, 0);
    const iconW = z === HUB_ID ? 0 : 9, zb = z !== HUB_ID ? zoneBoss(z) : null, bossW = zb ? 10 : 0;
    const w = Math.ceil(t.width) + 10 + iconW + bossW;
    const rb = mark(hud.add.image(0, 0, ribbonKey(hud, w)).setOrigin(0.5, 0), a.x, a.y, 3.5);
    rb.oy = -1;
    const tm = mark(t, a.x, a.y);
    tm.ox = (iconW - bossW) / 2, tm.oy = 2;
    if (z !== HUB_ID) {
      const D = dangerOf(z);
      const gi = hud.add.graphics();
      gi.fillStyle(0x3a2414).fillTriangle(-4, 0, 0, -4, 4, 0).fillTriangle(-4, 0, 0, 4, 4, 0);
      gi.fillStyle(D.color).fillTriangle(-3, 0, 0, -3, 3, 0).fillTriangle(-3, 0, 0, 3, 3, 0);
      const mi = mark(gi, a.x, a.y);
      mi.ox = -w / 2 + 9, mi.oy = 7;
      if (zb) {
        const dead = extra.bossKills?.[zb.id];
        const gb = hud.add.graphics();
        gb.fillStyle(dead ? 0x6a6a70 : 0x9a1a14).fillCircle(0, 0, 3.5).fillRect(-2, 2, 4, 2);
        gb.fillStyle(0xf4e6d0).fillRect(-2, -1, 1, 2).fillRect(1, -1, 1, 2);
        const mb = mark(gb, a.x, a.y);
        mb.ox = w / 2 - 7, mb.oy = 6;
      }
    }
  }
  curK = -1;
  // 길드 소식: 던전 말뚝 · 범람 · 죽은 자리 짐 (2026-12-01)
  const GD = extra.guild, news = {}, kOfId = (id) => { const z = ZONES.find((q) => q.id === id); return z ? kOf(z) : -1; };
  const note = (k, s) => (news[k] = news[k] ? `${news[k]}\n${s}` : s);
  const DCOL = [0x8a8a8a, 0x8a8a8a, 0x5aa07a, 0x4a82c8, 0x8a5ac0, 0xd06a3a, 0xd8a830];
  for (const [zid, n] of Object.entries(GD?.flood ?? {})) {
    const k = kOfId(zid), a = AN[k];
    if (!a) continue;
    const m = mark(hud.add.image(0, 0, burnKey(hud)).setScale(0.8), a.x, a.y, 3.2);
    m.oy = -20;
    note(k, `범람, 출정 ${n}번 동안`);
  }
  for (const d of GD?.dg ?? []) {
    const k = kOfId(d.zid), a = AN[k];
    if (!a) continue;
    const m = mark(hud.add.image(0, 0, stakePinKey(hud, DCOL[d.rank], d.sealed)).setOrigin(0.45, 1), a.x, a.y, 4.4);
    m.oy = -4;
    const t = mark(mkText(hud, 0, 0, d.rk, "tiny", "#fff4d8", DS).setOrigin(0.5, 0), a.x, a.y, 4.6);
    (t.ox = 6), (t.oy = -33);
    note(k, `${d.kind}, ${d.sealed ? "봉쇄 " : ""}${d.rk}급, 남은 출정 ${d.left}번${d.can ? "" : ", 아직 들어갈 수 없다"}`);
  }
  if (GD?.pack) {
    const k = kOfId(GD.pack.zid), a = AN[k];
    if (a) {
      const gp = hud.add.graphics();
      for (const [c, o] of [[0x1a0806, 1], [0xe04a3a, 0]]) for (let i = -4; i <= 4; i++) gp.fillStyle(c).fillRect(i - o, i - o, 2 + o * 2, 2 + o * 2).fillRect(i - o, -i - o, 2 + o * 2, 2 + o * 2);
      const m = mark(gp, a.x, a.y, 4.5);
      (m.ox = -14), (m.oy = -10);
      note(k, `내 짐 ${GD.pack.items.length}개, 출정 ${GD.pack.left}번 안에`);
    }
  }
  // 지금 위치: 붉은 표식 (알비온 지도 표식)
  const ha = AN[hk] ?? { x: MW / 2, y: MH / 2 };
  const pinG = hud.add.graphics();
  pinG.fillStyle(0x1a0806).fillRect(-3, -16, 6, 12).fillTriangle(-3, -4, 3, -4, 0, 1);
  pinG.fillStyle(0xc02a1e).fillRect(-2, -15, 4, 10).fillTriangle(-2, -5, 2, -5, 0, -1);
  pinG.fillStyle(0xf06a4a).fillRect(-2, -15, 1, 9);
  const pin = mark(pinG, ha.x, ha.y - 4, 6);
  const bob = { v: 0 };
  const bobT = hud.tweens.add({ targets: bob, v: -3, duration: 600, yoyo: !0, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => pinG.active && ((pin.dy = bob.v), place(pin)) });
  pinG.once("destroy", () => bobT.remove());
  function place(m) {
    const x = Math.round(VX + V.x + m.wx * V.z + (m.ox ?? 0)), y = Math.round(VY + V.y + m.wy * V.z + (m.oy ?? 0) + m.dy);
    // 보이는지는 기준점으로 정한다 (이름 띠와 글자가 따로 사라지지 않게)
    const bx = VX + V.x + m.wx * V.z, by = VY + V.y + m.wy * V.z;
    m.o.setPosition(x, y).setVisible(!m.hideSmall && bx > VX + 8 && bx < VX + VW - 8 && by > VY + 6 && by < VY + VH - 16);
  }
  function apply() {
    const dw = MW * V.z, dh = MH * V.z;
    V.x = dw <= VW ? (VW - dw) / 2 : Math.max(VW - dw, Math.min(0, V.x));
    V.y = dh <= VH ? (VH - dh) / 2 : Math.max(VH - dh, Math.min(0, V.y));
    V.x = Math.round(V.x), V.y = Math.round(V.y);
    world.setScale(V.z).setPosition(VX + V.x, VY + V.y);
    // 축소 정도에 맞는 그림
    const d = V.z <= 0.3 ? 4 : V.z < 0.75 ? 2 : 1;
    baseImg.setTexture(d === 1 ? baseKey : `${baseKey}_d${d}`).setScale(d);
    // 너무 작게 보이면 이름 띠는 지금 위치 것만
    marks.forEach((m) => (m.lab && (m.hideSmall = V.z < 0.4 && !m.here), place(m)));
  }
  const zoomTo = (nz, sx, sy) => {
    const wx = (sx - VX - V.x) / V.z, wy = (sy - VY - V.y) / V.z;
    V.z = nz;
    V.x = sx - VX - wx * nz;
    V.y = sy - VY - wy * nz;
    apply();
  };
  // 처음엔 0.5배로 지금 위치를 가운데에
  V.z = ZS[zi];
  V.x = VW / 2 - ha.x * V.z;
  V.y = VH / 2 - ha.y * V.z;
  apply();
  // 이름표 (마우스)
  const tipBg = add(hud.add.rectangle(0, 0, 10, 10, 0x141318, 0.92).setOrigin(0).setStrokeStyle(1, 0x5a5048).setVisible(!1), 7);
  const tipT = add(mkText(hud, 0, 0, "", "tiny", "#e2bf98", DS).setVisible(!1), 8);
  const tipS = add(mkText(hud, 0, 0, "", "tiny", "#a89a8a", DS).setVisible(!1), 8);
  const tipN = add(mkText(hud, 0, 0, "", "tiny", "#ffc890", { ...DS, lineSpacing: 2 }).setVisible(!1), 8);
  const hit = add(hud.add.zone(VX, VY, VW, VH).setOrigin(0).setInteractive(), 5);
  let last = -2, drag = null;
  const hideTip = () => (tipBg.setVisible(!1), tipT.setVisible(!1), tipS.setVisible(!1), tipN.setVisible(!1));
  const hide = () => ((last = -2), hov.setVisible(!1), hideTip());
  const hover = (p) => {
    const px = Math.floor((p.x - VX - V.x) / V.z), py = Math.floor((p.y - VY - V.y) / V.z);
    if (px < 0 || py < 0 || px >= MW || py >= MH) return hide();
    let k = hud._wmLab[py * MW + px];
    k >= 1000 && (k = -1);
    if (k !== last) {
      last = k;
      if (k < 0) return void (hov.setVisible(!1), hideTip());
      const z = zoneOf(k % 7, (k / 7) | 0), v = vis(k);
      const hb = hlKey(hud, k, 0xfff4d8);
      hov.setTexture(hb.key).setPosition(hb.x0, hb.y0).setVisible(k !== hk);
      tipN.setText(news[k] ?? "");
      if (z === HUB_ID) (tipT.setText("갈림길 요새").setColor("#f0d898"), tipS.setText("거점 · 안전 지대").setColor("#a89a8a"));
      else if (!z) (tipT.setText(""), tipS.setText(""));
      else {
        const D = dangerOf(z), lk = isLocked(z.id);
        tipT.setText(v ? z.name : "미지의 땅").setColor(v ? "#e2bf98" : "#8a8278");
        tipS.setText(`${LAYER_NAME(z.y)} · ${lk ? (isSealed(z.id) ? "봉인" : "닫힘") : `${D.name} ${D.label}`}${k === hk ? " · 지금 여기" : ""}${v && zoneBoss(z) ? " · 보스" : ""}`).setColor(lk ? "#c87a70" : D.css);
      }
    }
    if (k < 0) return;
    const nh = news[k] ? tipN.height + 2 : 0, w = Math.max(tipT.width, tipS.width, news[k] ? tipN.width : 0) + 12, tx = Math.min(VX + VW - w, p.x + 10), ty = Math.max(VY, p.y - 30 - nh);
    tipN.setPosition(tx + 6, ty + 27).setVisible(!!news[k] && !!tipT.text);
    tipBg.setPosition(tx, ty).setSize(w, 28 + nh).setVisible(!!tipT.text);
    tipT.setPosition(tx + 6, ty + 3).setVisible(!!tipT.text);
    tipS.setPosition(tx + 6, ty + 15).setVisible(!!tipT.text);
  };
  hit.on("pointerdown", (p) => (drag = { x: p.x, y: p.y, vx: V.x, vy: V.y }));
  hit.on("pointerup", () => (drag = null));
  hit.on("pointermove", (p) => {
    if (drag && p.isDown) {
      V.x = drag.vx + (p.x - drag.x);
      V.y = drag.vy + (p.y - drag.y);
      apply();
      hideTip();
      return;
    }
    drag = null;
    hover(p);
  });
  hit.on("pointerout", () => ((drag = null), hide()));
  hit.on("wheel", (p, dx, dy) => {
    const ni = Math.max(0, Math.min(ZS.length - 1, zi + (dy > 0 ? -1 : 1)));
    if (ni === zi) return;
    zi = ni;
    zoomTo(ZS[zi], p.x, p.y);
    last = -2;
    hover(p);
  });
  hud._wmView = { V, zoomTo, apply, ZS, setZi: (i) => (zi = i) };
  return objs;
}

// 지도 한 점의 달밤 색 (moon.js 셰이더와 같은 규칙): 풀 → 옥빛 · 흙 → 라벤더 · 밝은 곳 → 진주빛
export function moonPx(D, p, r, g, b) {
  const L = r * 0.3 + g * 0.59 + b * 0.11, gr = Math.max(0, Math.min(1, (g - Math.max(r * 0.96, b) - 5) / 36)) * 0.55, wm = Math.max(0, Math.min(1, (r - b - 8) / 43)) * (1 - gr) * 0.6;
  const f = (c, G, W2, m, a) => { let v = c + (L * G - c) * gr; v += (L * W2 - v) * wm; return Math.max(0, Math.min(255, v * m + a * (1 - L / 255))); };
  D[p] = f(r, 0.6, 1.0, 0.72, 10), D[p + 1] = f(g, 1.12, 0.9, 0.8, 7), D[p + 2] = f(b, 1.1, 1.28, 1.12, 24);
}
