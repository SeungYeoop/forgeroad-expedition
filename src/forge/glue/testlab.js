// 시험장 덧그림 (테스트 모드): 매트릭스풍 검은 평지 — 검은 벽 · 검은 땅, 초록 빛 포인트 몇 개만
//   (흐린 초록 격자 · 땅 윗면의 빛나는 선 · 가운데 = 0인 바닥 거리 눈금 · 화면 위 주인공 X 좌표 · 드문드문 흘러내리는 글자 줄)
//   지형 설계는 archi_dungeon.js arena (칸 = 8px, 바닥 줄 600). 여기서는 실제 충돌(solidAtPx)을 칸마다 읽어 땅을 덮는다
import { zoneOfPlayer } from "./zonesys.js";

const W = 640, H = 360, B = 8, F0 = 600, ROW0 = 588, ROWS = 40;
const GLYPHS = "01" + String.fromCharCode(...Array.from({ length: 26 }, (_, i) => 0xff71 + i)) + "0123456789"; // 0~1 · 반각 가타카나 · 숫자 (캔버스 시스템 글꼴로 그림)
let L = null;

export function labTick(sc) {
  // 로딩 화면이 사라지는 동안(closing)에도 미리 그려 둔다 — 그 사이 원래 돌 지형이 비치지 않게
  const z = zoneOfPlayer(sc), on = !!z?.arena && (!sc.frLoad || !!sc.frLoad.closing) && !!sc.world;
  if (!on) return void labOff();
  if (L && L.sc === sc && L.zid === z.id && L.bg.active) return void follow(sc);
  labOff();
  build(sc, z);
}
export function labOff() {
  if (!L) return;
  for (const o of L.objs) o.destroy();
  L = null;
}

function gridTex(sc) {
  const key = "tm_mx_grid";
  if (sc.textures.exists(key)) return key;
  const S = 64, cv = sc.textures.createCanvas(key, S, S), g = cv.getContext();
  g.fillStyle = "rgba(40,255,120,0.045)", g.fillRect(0, 0, S, 1), g.fillRect(0, 0, 1, S);
  g.fillStyle = "rgba(80,255,150,0.16)", g.fillRect(0, 0, 1, 1);
  cv.refresh();
  return key;
}
// 흘러내리는 글자 한 줄 (세로 띠 텍스처)
function rainTex(sc) {
  const key = "tm_mx_rain";
  if (sc.textures.exists(key)) return key;
  const cv = sc.textures.createCanvas(key, 10, 200), g = cv.getContext();
  g.font = "9px monospace", g.textBaseline = "top";
  for (let i = 0; i < 18; i++) {
    const a = i / 17;
    g.fillStyle = i === 17 ? "rgba(200,255,220,0.9)" : `rgba(40,230,110,${0.05 + 0.5 * a * a})`;
    g.fillText(GLYPHS[(i * 7 + 3) % GLYPHS.length], 1, i * 11);
  }
  cv.refresh();
  return key;
}

function build(sc, z) {
  const W0 = sc.world, x0 = W0.lx(z.c0 * 32), cols = ((z.c1 - z.c0) * 32 * 16) / B, cc = cols >> 1; // cc = 가운데 칸 = x 0
  const solid = (x, y) => { try { return W0.solidAtPx(x, y); } catch (e) { return !1; } };
  // 바닥 높이: 한가운데서 아래로 내려가며 첫 단단한 칸
  const px = x0 + cc * B;
  let fy = null;
  for (let y = sc.player.body.y - 200; y < sc.player.body.y + 400; y += 2) if (solid(px, y)) { fy = y; break; }
  if (fy == null) return;
  const yTop = fy + (ROW0 - F0) * B, fr = F0 - ROW0;
  const objs = [];
  const bg = sc.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(-0.9);
  const grid = sc.add.tileSprite(0, 0, W, H, gridTex(sc)).setOrigin(0).setScrollFactor(0).setDepth(-0.89);
  objs.push(bg, grid);
  // 흘러내리는 글자 줄: 화면에 고정, 6줄만 드문드문
  const rain = [];
  for (let i = 0; i < 6; i++) {
    const r = sc.add.image(40 + i * 104 + ((i * 37) % 50), -200, rainTex(sc)).setOrigin(0).setScrollFactor(0).setDepth(-0.88).setAlpha(0.35 + (i % 3) * 0.12);
    r.v = 22 + ((i * 13) % 5) * 9, r.y0 = -200 - i * 140;
    r.y = r.y0;
    rain.push(r), objs.push(r);
  }
  // 땅: 검게 덮고, 윗면만 빛나는 초록 선 · 아래로 흐린 격자
  const sol = new Uint8Array(cols * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) sol[r * cols + c] = solid(x0 + c * B + 4, yTop + r * B + 4) ? 1 : 0;
  const at = (c, r) => (c < 0 || c >= cols || r < 0 || r >= ROWS ? 1 : sol[r * cols + c]);
  const key = "tm_mx_ground_" + z.id;
  sc.textures.exists(key) && sc.textures.remove(key);
  const cv = sc.textures.createCanvas(key, cols * B, ROWS * B), g = cv.getContext();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
    if (!sol[r * cols + c]) continue;
    const x = c * B, y = r * B, d = Math.max(0, r - fr);
    g.fillStyle = "#000", g.fillRect(x, y, B, B);
    const a = Math.max(0, 0.13 - d * 0.006);
    a > 0 && c % 8 === 0 && ((g.fillStyle = `rgba(40,255,120,${a})`), g.fillRect(x, y, 1, B));
    a > 0 && (r - fr) % 8 === 0 && r > fr && ((g.fillStyle = `rgba(40,255,120,${a})`), g.fillRect(x, y, B, 1));
    if (!at(c, r - 1)) {
      g.fillStyle = "#9dffc0", g.fillRect(x, y, B, 1);
      g.fillStyle = "rgba(40,255,120,0.55)", g.fillRect(x, y + 1, B, 1);
      g.fillStyle = "rgba(40,255,120,0.18)", g.fillRect(x, y + 2, B, 2);
    }
  }
  // 바닥 거리 눈금: 가운데(태어나는 자리) = 0, 8칸마다 작은 점 · 32칸마다 숫자 (왼쪽 −, 오른쪽 +)
  g.font = "8px monospace", g.textBaseline = "top";
  for (let c = cc % 8; c < cols; c += 8) {
    if (!sol[fr * cols + c] || at(c, fr - 1)) continue;
    const x = c * B, y = fr * B, d = c - cc, zero = d === 0;
    g.fillStyle = zero ? "#ffffff" : "#c8ffd8", g.fillRect(x, y + 5, 1, zero ? 7 : d % 32 ? 2 : 4);
    (zero || d % 32 === 0) && ((g.fillStyle = zero ? "#d8ffe4" : "rgba(80,255,150,0.6)"), g.fillText(String(d), x + 3, y + 6));
  }
  cv.refresh();
  objs.push(sc.add.image(x0, yTop, key).setOrigin(0).setDepth(0.6));
  // 땅 위 빛 번짐 (윗면 바로 위 몇 px)
  const glow = sc.add.graphics().setDepth(0.59);
  for (let i = 0; i < 8; i++) glow.fillStyle(0x28ff78, 0.018 * (8 - i)).fillRect(x0, yTop + fr * B - i - 1, cols * B, 1);
  objs.push(glow);
  const pos = sc.add.text(320, 6, "", { fontFamily: "monospace", fontSize: "9px", color: "#9dffc0", resolution: 2 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(90).setAlpha(0.85);
  objs.push(pos);
  L = { sc, zid: z.id, bg, grid, rain, objs, x0, yTop, cx: x0 + cc * B + 4, pos, t: performance.now() };
  follow(sc);
}
function follow(sc) {
  const cam = sc.cameras.main, now = performance.now(), dt = Math.min(0.1, (now - L.t) / 1000);
  L.t = now;
  L.grid.setTilePosition(Math.round(cam.scrollX - L.x0), Math.round(cam.scrollY - L.yTop));
  const px = Math.round((sc.player.cx - L.cx) / B);
  px !== L.px && ((L.px = px), L.pos.setText(`X ${px}`));
  for (const r of L.rain) (r.y += r.v * dt) > H && (r.y = -220 - Math.random() * 300, r.x = 20 + Math.random() * 600);
}
