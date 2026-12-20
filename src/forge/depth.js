// 지형 입체감 + 지하 어둠
// 1) 지형 뒤에 같은 그림을 화면 중심(소실점) 쪽으로 조금씩 작게 겹쳐 그려, 블록이 앞으로 튀어나온 것처럼 보이게 한다
// 2) 카메라가 지하로 내려가면 배경을 어두운 굴로 덮고, 플레이어 주변만 밝게 남긴다
import { undergroundState, CAVE_STYLES } from "./underground.js";
import { LIGHTFIX, HERO_GLOW, VEIL_MAX } from "./lightfix.js";
import { coverArt } from "./coverart.js";
import { bakedImage, slice } from "./baked.js";
const mixc = (a, b, t) => { const g = (k) => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t); return (g(16) << 16) | (g(8) << 8) | g(0); };
let R = null;
export function bindDepth(r) {
  R = r;
}
const LAYERS = [
  { k: 0.014, tint: 0x9a8a9c, d: -0.3 },
  { k: 0.028, tint: 0x786a80, d: -0.32 },
  { k: 0.042, tint: 0x5c5066, d: -0.34 },
  { k: 0.056, tint: 0x443a50, d: -0.36 },
  { k: 0.07, tint: 0x2e2638, d: -0.38 },
];
const WALL_K = LAYERS[LAYERS.length - 1].k;
const shade = (color, factor) => (Math.round((color >> 16 & 255) * factor) << 16) | (Math.round((color >> 8 & 255) * factor) << 8) | Math.round((color & 255) * factor);
function lightTex(sc) {
  if (sc.textures.exists("dp_light")) return "dp_light";
  const s = 256, c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.45, "rgba(0,0,0,0.25)");
  g.addColorStop(1, "rgba(0,0,0,1)");
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  sc.textures.addCanvas("dp_light", c);
  return "dp_light";
}
// 공용 덮개(동굴 · 높은 하늘)는 뒤 스레드에서 그린다 (coverart.js) — 동굴에 들어서는 순간 화면이 몇 초 멈추던 것 (12/19). 다 되면 true
const ASKED = new Map();
function cover(sc, kind, key) {
  if (sc.textures.exists(key)) return !0;
  if (ASKED.has(kind)) {
    const d = ASKED.get(kind);
    if (!d) return !1;
    for (const q of d) {
      if (sc.textures.exists(q.key)) continue;
      if (q.cv) { sc.textures.addCanvas(q.key, slice(q.cv, 0, q.w, q.h)); continue; } // 장면이 지운 뒤에도 다시 쓰게 베껴 올린다
      const c = document.createElement("canvas");
      c.width = q.w, c.height = q.h;
      c.getContext("2d").putImageData(new ImageData(q.data, q.w, q.h), 0, 0);
      sc.textures.addCanvas(q.key, c);
    }
    return !0;
  }
  ASKED.set(kind, null);
  const here = () => ASKED.set(kind, coverArt(kind)); // 스레드를 못 쓰면 그 자리에서
  // 미리 구운 파일 (12/20) → 없으면 뒤 스레드
  bakedImage("cover", kind, !1).then((im) => {
    let y = 0;
    const L = im && COVERS[kind].map(([k, h]) => { const cv = slice(im, y, im.width, h); return (y += h), { key: k, w: im.width, h, cv }; });
    im?.close?.();
    L ? ASKED.set(kind, L) : byWorker(kind, here);
  });
  return !1;
}
const COVERS = { cave: [["dp_cave", 520]], day: [["dp_day", 360], ["dp_cloud", 120]] };
function byWorker(kind, here) {
  try {
    const w = new Worker(new URL("./bgworker.js", import.meta.url), { type: "module" });
    w.onmessage = ({ data: d }) => (d.cover ? ASKED.set(kind, d.cover) : here(), w.terminate());
    w.onerror = () => (here(), w.terminate());
    w.postMessage({ cover: kind });
  } catch (e) { here(); }
}
function ensure(sc) {
  if (sc._dp && sc._dp.scene === sc && sc._dp.alive) return sc._dp;
  const W = R.GAME_W, Hh = R.GAME_H;
  const D = { scene: sc, alive: !0, backs: new Map(), walls: new Map() };
  D.cave = sc.add.tileSprite(W / 2, Hh / 2, W, Hh, lightTex(sc)).setScrollFactor(0).setDepth(-90).setAlpha(0);
  D.day = sc.add.image(W / 2, Hh / 2, lightTex(sc)).setScrollFactor(0).setDepth(-89.6).setDisplaySize(W, Hh).setAlpha(0);
  D.cloud = sc.add.tileSprite(W / 2, Hh - 60, W, 120, lightTex(sc)).setScrollFactor(0).setDepth(-89.5).setAlpha(0);
  D.light = sc.add.image(W / 2, Hh / 2, lightTex(sc)).setScrollFactor(0).setDepth(40).setScale(4.2, 3.4).setAlpha(0);
  D.light.__noFit = 1; // 아래 가장자리 판과 맞물리므로 view.js가 따로 늘리지 않게
  // 빛 이미지 바깥(가장자리)을 같은 어둠으로 채운다: 시야가 좁아질 때 네모난 경계가 보이지 않게
  D.edge = [0, 1, 2, 3].map(() => sc.add.rectangle(0, 0, 1, 1, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(40).setAlpha(0));
  for (const e of D.edge) e.__noFit = 1;
  // (6-6) 배경 막: 배경 겹 위 · 뒷벽 아래
  D.veil = sc.add.rectangle(W / 2, Hh / 2, W + 8, Hh + 8, 0x000000).setScrollFactor(0).setDepth(-60).setAlpha(0);
  D.glow = sc.add.image(0, 0, "vx_glow").setBlendMode(R.Phaser.BlendModes.ADD).setTint(0xa8c4ff).setDepth(9).setScale(3).setAlpha(0);
  sc.events.once("shutdown", () => (D.alive = !1));
  sc._dp = D;
  return D;
}
export function update(sc) {
  if (!R || !sc.world || !sc.player) return;
  const D = ensure(sc);
  const cam = sc.cameras.main, W = R.GAME_W, Hh = R.GAME_H;
  const vx = cam.scrollX + W / 2, vy = cam.scrollY + Hh / 2;
  const { amount: deep, biome } = undergroundState(sc);
  const LF = LIGHTFIX[(sc.currentRegion?.() ?? sc.bg?.region)?.id?.slice(2)] ?? {};
  // 옅은 공기빛 막: 구역 안개 색을 달빛 흰색 쪽으로 (배경 색 그대로 옅게만)
  D.veil.setFillStyle(mixc(sc._mood?.haze ?? 0xb4c0dc, 0xdce4f4, 0.5), 1).setAlpha(Math.min(VEIL_MAX, LF.veil ?? 0));
  const wdim = 1 - (LF.wall ?? 0);
  const caveStyle = CAVE_STYLES[biome] ?? CAVE_STYLES.drip;
  // 1) 지형 돌출
  const live = new Set();
  // 뒷벽 깊이 (뒷벽 소품의 빛무리·창 빛줄기도 같은 깊이로 옮긴다: natanim)
  // 겹 깊이는 구역 종류로 고정 (12/11): 카메라 높이(deep)를 따르면 지상·지하 경계에서 점프할 때 뒷벽이 다가왔다 멀어졌다 했다
  const dk = sc._frUnderZone ? 0.65 : 0;
  const ws = 1 - WALL_K * (1 + dk);
  D.wp = { vx, vy, s: ws };
  // 조각마다 여러 띠(세로로 나눈 그림판)
  //   화면 밖 띠의 겹(띠마다 여섯 장)은 그리지 않는다
  const rts = [], z0 = cam.zoom, hx = cam.width / z0 / 2 + 60, hy = cam.height / z0 / 2 + 60;
  for (const ch of sc.world.loaded.values()) for (const B of ch.bands?.values() ?? []) { const t = B.rt; t && t.x < vx + hx && t.x + t.width > vx - hx && t.y < vy + hy && t.y + t.height > vy - hy && rts.push(t); }
  for (const rt of rts) {
    const E = sc._frTerr?.get(rt), key = E?.keyF;
    if (!rt || !rt.visible || !key || rt._frJob || (E.noF && E.noW)) continue; // 아직 그리는 중이거나 빈 띠
    live.add(rt);
    const wallKey = E.keyW;
    let wall = D.walls.get(rt);
    if (E.noW) wall?.setVisible(!1);
    else {
    if (!wall) {
      wall = sc.add.image(0, 0, wallKey).setOrigin(0).setDepth(-1);
      D.walls.set(rt, wall);
    }
    if (wall.texture.key !== wallKey) wall.setTexture(wallKey);
    // 뒷벽은 입체 겹의 가장 뒤 층과 같은 깊이에 둔다 (앞면과 같이 움직이면 튀어나온 바위보다 앞에 붙어 보인다)
    wall.setVisible(true).setPosition(vx + (rt.x - vx) * ws, vy + (rt.y - vy) * ws).setScale(ws).setTint(shade(0xffffff, (deep > 0 ? 1 - deep * 0.12 : 1) * wdim));
    }
    let bs = D.backs.get(rt);
    if (E.noF) { bs?.forEach((b) => b.setVisible(!1)); continue; }
    if (!bs) {
      bs = LAYERS.map((L) => sc.add.image(0, 0, key).setOrigin(0, 0).setTint(L.tint).setDepth(L.d));
      D.backs.set(rt, bs);
    }
    bs[0].texture.key !== key && bs.forEach((b) => b.setTexture(key));
    LAYERS.forEach((L, i) => {
      const s = 1 - L.k * (1 + dk), b = bs[i];
      b.setTint(deep > 0 ? shade(caveStyle.tint, 1 - i * 0.14) : L.tint);
      b.setVisible(!0).setPosition(vx + (rt.x - vx) * s, vy + (rt.y - vy) * s).setScale(s);
    });
  }
  for (const [rt, bs] of D.backs) if (!live.has(rt)) for (const b of bs) b.setVisible(!1);
  for (const [rt, wall] of D.walls) if (!live.has(rt)) wall.setVisible(false);
  // 2) 지하 어둠: 화면 가운데가 옛 지면보다 얼마나 아래인지
  // 전용 배경(zbg)이 있는 구역은 공용 동굴·낮 하늘 덮개를 쓰지 않는다 (배경 층이 그 역할)
  const zb = !sc.bg || !!sc.bg.region?.zbg;
  // 덮개 그림은 정말 보일 때 처음 그린다 (전용 배경 구역에서는 쓰지 않는데 들어갈 때마다 몇 초씩 걸렸다 — 12/19)
  //   전용 배경이 없는 구역에 들어서면 미리 맡겨 둔다
  !zb && !D.caveOn && !sc.frLoad && cover(sc, "cave", "dp_cave") && ((D.caveOn = 1), D.cave.setTexture("dp_cave"));
  D.cave.setAlpha(zb || !D.caveOn ? 0 : deep).setTilePosition(cam.scrollX * 0.3, cam.scrollY * 0.3);
  // 높은 하늘: 밝은 낮 하늘과 구름이 서서히 나타난다
  // 하늘 구역은 높이와 상관없이 밝은 하늘과 구름
  sc._mood && D.mood !== sc._mood && ((D.mood = sc._mood), D.cave.setTint(mixc(sc._mood.haze, 0xffffff, 0.45)));
  const alt = zb || sc.bg?._sp ? 0 : sc._frSkyZone ? 1 : Math.max(0, Math.min(1, (R.OREF - 520 - vy) / 260));
  alt > 0 && !D.dayOn && cover(sc, "day", "dp_cloud") && ((D.dayOn = 1), D.day.setTexture("dp_day").setDisplaySize(W, Hh), D.cloud.setTexture("dp_cloud"));
  D.day.setAlpha(D.dayOn ? alt : 0);
  D.cloud.setAlpha(D.dayOn ? alt : 0).setTilePosition(cam.scrollX * 0.15, 0);
  const p = sc.player;
  // 시야 축소 (안개탄·저주): 플레이어 주변만 남기고 어둡게
  sc._blindT = Math.max(0, (sc._blindT ?? 0) - sc.game.loop.delta / 1000);
  const bl = Math.min(1, sc._blindT * 2);
  const la = Math.max(deep * 0.28, bl * 0.88), lsx = 4.2 - bl * 2.3, lsy = 3.4 - bl * 1.9, lx = p.cx - cam.scrollX, ly = p.cy - cam.scrollY;
  D.light.setAlpha(la).setScale(lsx, lsy).setPosition(lx, ly);
  if (D.edge) {
    const hw = 128 * lsx, hh = 128 * lsy, l = lx - hw, r = lx + hw, t = ly - hh, b2 = ly + hh;
    // 넓어진 화면(view.js)은 왼쪽 · 위로도 더 보인다 → 640×360 바깥까지 넉넉히 덮는다
    const X0 = -480, X1 = W + 480, Y0 = -320, Y1 = Hh + 320, SW = X1 - X0;
    const rs = [[X0, Y0, SW, t - Y0], [X0, b2, SW, Y1 - b2], [X0, t, l - X0, b2 - t], [r, t, X1 - r, b2 - t]];
    D.edge.forEach((e, i) => { const [x, y, w, h] = rs[i]; e.setVisible(la > 0.01 && w > 0 && h > 0).setPosition(x, y).setSize(Math.max(1, w), Math.max(1, h)).setAlpha(la); });
  }
  // (6-6) 주인공 뒤 달빛: 동굴 빛과 구역 보정 중 큰 쪽 — 실루엣이 배경에 묻히지 않게
  const hg = LF.hero ?? HERO_GLOW;
  D.glow.setTint(deep * 0.13 > hg ? caveStyle.glow : 0xa8c4ff).setAlpha(Math.max(deep * 0.13, hg)).setPosition(p.cx, p.cy);
}
