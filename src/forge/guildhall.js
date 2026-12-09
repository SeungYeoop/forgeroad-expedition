// 길드 홀 실내 (2026-11-30): 거점 장면(Hub)을 같은 엔진으로 쓰되 배경만 실내로 짠다
import * as GP from "./guildpaint.js";
import { fgOn } from "./scapefg.js";

let CACHE = null;
export const hallX = (k) => (GP.HALL_AT[k] ?? 130) - 40;
export const HALL_W = GP.HALL_W;
// 사람 자리: [그림, x, 발 높이(땅 위), 뒤집기, 깊이]
const A0 = GP.HALL_AT;
const PEOPLE = [
  ["npc_clerk", A0.desk - 8, 16, !1, 1.4], ["npc_clerk2", A0.desk + 70, 16, !0, 1.4], ["npc_apprais", A0.appraise + 6, 16, !0, 1.4], ["npc_barkeep", A0.tavern + 64, 0, !0, 7.4],
  ["adv_0", A0.board + 46, 0, !0, 7.4], ["adv_1", A0.board - 62, 0, !1, 7.4], ["adv_2", A0.tavern - 92, 0, !1, 7.4], ["adv_3", A0.tavern - 52, 0, !0, 7.4], ["adv_4", A0.tavern + 120, 0, !0, 7.4], ["adv_5", A0.map - 70, 0, !1, 7.4], ["adv_0", A0.yard - 60, 0, !1, 7.4],
  // 2층 회랑
  ["adv_4", 250, 100, !1, 0.9], ["adv_1", 640, 100, !0, 0.9], ["adv_3", 1040, 100, !1, 0.9], ["adv_0", 1240, 100, !0, 0.9],
];
// 실내 사람들 (rival 6명 · 접수원 둘 · 감정사 · 술집 주인): char.js 옷 사양
export const LOOKS = {
  npc_clerk: { body: 0x2e4a6a, trim: 0xd8b040, dark: 0x3a2a1e, helm: "none", hair: "brown", beard: 0, braid: !0, cape: 0x24384e, skirt: !0 },
  npc_clerk2: { body: 0x2e4a6a, trim: 0xd8b040, dark: 0x3a2a1e, helm: "none", hair: "grey", beard: 1, cape: 0x24384e },
  npc_apprais: { body: 0x5a2238, trim: 0xc89a3a, dark: 0x2a1a1e, helm: "hood", hair: "grey", beard: 2, cape: 0x3a1424, skirt: !0 },
  npc_barkeep: { body: 0x8a6a44, trim: 0xe0d0a8, dark: 0x3a2a1e, helm: "bandana", hair: "red", beard: 2, shoulder: "none", cape: 0x5a4028 },
  adv_0: { body: 0x5a5e66, trim: 0x8a8880, dark: 0x2a2a30, helm: "helm", hair: "black", beard: 1, shoulder: "plate", cape: 0x5a1e1e },
  adv_1: { body: 0x3e5a3a, trim: 0x8a6a3a, dark: 0x2e2a20, helm: "hood", hair: "brown", beard: 0, cape: 0x2e402a },
  adv_2: { body: 0x7a3a22, trim: 0x3a2418, dark: 0x3a3022, helm: "horns", hair: "blond", beard: 2, shoulder: "fur", cape: 0x5a4a34 },
  adv_3: { body: 0x44406a, trim: 0xb0a0d0, dark: 0x24223a, helm: "none", hair: "black", beard: 0, braid: !0, cape: 0x2a284a, skirt: !0 },
  adv_4: { body: 0x6a5a3a, trim: 0x3a2a1a, dark: 0x3a3428, helm: "bandana", hair: "red", beard: 1, shoulder: "pad", cape: 0x4a3a26 },
  adv_5: { body: 0x2a3a3e, trim: 0x6a8a8a, dark: 0x1e2426, helm: "hood", hair: "grey", beard: 2, cape: 0x1e2a2e },
};
// 거점 바깥 건물의 움직이는 것: 종 · 깃발 · 굴뚝 연기 · 문 횃불
export function guildAlive(sc, ADD, ox, oy, PT) {
  const tex = (key, w, h, fn) => { if (sc.textures.exists(key)) return key; const c = document.createElement("canvas"); (c.width = w), (c.height = h); const x = c.getContext("2d"), put = (a, b, col) => ((x.fillStyle = "#" + col.toString(16).padStart(6, "0")), x.fillRect(Math.round(a), Math.round(b), 1, 1)); fn(put); sc.textures.addCanvas(key, c); return key; };
  // 놋쇠 종
  const bell = tex("gh_bell", 24, 26, (p) => { for (let j = 0; j < 18; j++) { const hw = 3.2 + (j / 18) ** 1.7 * 7; for (let i = -Math.round(hw); i <= hw; i++) p(12 + i, 4 + j, j > 15 ? (i < 0 ? 0xe0b44c : 0x74521c) : j === 4 ? 0xae822e : i < -hw * 0.45 ? 0xffe890 : i < hw * 0.2 ? 0xe0b44c : i < hw * 0.65 ? 0xae822e : 0x74521c); } for (let j = 0; j < 4; j++) p(12, j, 0x3e3a36), p(11, j, 0x58544e); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) p(12 + i, 22 + j, 0x48320f); });
  const bs = sc.add.image(ox + PT.bell[0], oy + PT.bell[1], bell).setOrigin(0.5, 0).setDepth(1.02);
  sc.tweens.add({ targets: bs, angle: { from: -7, to: 7 }, duration: 1500, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  // 깃발 (물결 6장)
  PT.flags.forEach(([fx, fy], k) => {
    const col = k ? [0xd86a50, 0xb0442e, 0x8a2c20] : [0x86a6ca, 0x5c7fa6, 0x406088];
    for (let f = 0; f < 6; f++) tex(`gh_flag${k}_${f}`, 36, 24, (p) => { for (let i = 0; i < 32; i++) { const dy = Math.sin(i * 0.28 - (f / 6) * Math.PI * 2) * (i / 32) * 3.4, hh = 14 - i * 0.12; for (let j = 0; j < hh; j++) { if (i > 25 && Math.abs(j - hh / 2) < (i - 25) * 0.9) continue; const sl = Math.cos(i * 0.28 - (f / 6) * Math.PI * 2); p(i + 1, 4 + j + dy, j < 1 || j > hh - 2 ? 0xe0b44c : Math.abs(i - 11) + Math.abs(j - hh / 2) < 4 ? 0xffe890 : col[sl > 0.35 ? 0 : sl > -0.4 ? 1 : 2]); } } });
    const ak = `gh_flag${k}`;
    sc.anims.exists(ak) || sc.anims.create({ key: ak, frames: [0, 1, 2, 3, 4, 5].map((f) => ({ key: `gh_flag${k}_${f}` })), frameRate: 9, repeat: -1 });
    sc.add.sprite(ox + fx + 1, oy + fy - 4, `gh_flag${k}_0`).setOrigin(0, 0).setDepth(1.05).play(ak);
    k && sc.add.rectangle(ox + fx, oy + fy - 6, 2, 30, 0x58544e).setOrigin(0).setDepth(1.04);
  });
  const [cx, cy] = PT.chimney;
  sc.add.particles(ox + cx, oy + cy - 24, "hub_smoke", { speedY: { min: -22, max: -10 }, speedX: { min: 4, max: 14 }, lifespan: 3600, frequency: 260, alpha: { start: 0.42, end: 0 }, scale: { start: 0.5, end: 1.9 } }).setDepth(0.5);
  for (const [x, y] of PT.torch) sc.add.particles(ox + x, oy + y, "vx_px", { x: { min: -2.5, max: 2.5 }, speedY: { min: -38, max: -16 }, lifespan: 460, frequency: 36, scale: { start: 2.2, end: 0.2 }, tint: [0xfff0b0, 0xffc050, 0xff8020], blendMode: ADD }).setDepth(8);
}
let FRONT = null;
export function buildHall(sc, R, gy) {
  const ADD = R.Phaser.BlendModes.ADD, W = GP.HALL_W;
  const P = (CACHE = CACHE ?? GP.hallCanvas()), FR = (FRONT = FRONT ?? GP.hallFront());
  sc.textures.exists("gh_hall") || sc.textures.addCanvas("gh_hall", P.c);
  sc.textures.exists("gh_front") || sc.textures.addCanvas("gh_front", FR.c);
  sc.cameras.main.postFX?.clear();
  sc._moonIn = 1; // 실내: 달빛을 옅게 (moon.js)
  sc.add.image(0, 0, "gh_hall").setOrigin(0).setDepth(0.5);
  // 앞으로 나온 것(계산대 앞면 · 회랑 난간)은 사람 앞에: 같은 그림에서 잘라 덧댄다
  for (const [x0, x1] of [[GP.HALL_AT.desk - 122, GP.HALL_AT.desk + 122], [GP.HALL_AT.appraise - 98, GP.HALL_AT.appraise + 98]]) {
    const ct = gy - GP.COUNTER_H;
    sc.add.image(0, 0, "gh_hall").setOrigin(0).setCrop(x0, ct, x1 - x0, gy - ct + 1).setDepth(2);
  }
  sc.add.image(0, 0, "gh_hall").setOrigin(0).setCrop(0, 112, W, 12).setDepth(1);
  sc.add.image(0, 0, "gh_hall").setOrigin(0).setCrop(0, 141, W, 22).setDepth(1);
  // 앞쪽 시차 물건 (카메라 가까이)
  const FS = 1.28, fr = sc.add.image(-40, R.GAME_H + 26, "gh_front").setOrigin(0, 1).setScrollFactor(FS, 0).setDepth(30), front = [fr];
  for (const [x, y, s, col] of FR.lights) {
    const lx = fr.x + x, ly = fr.y - FR.h + y;
    front.push(sc.add.image(lx, ly, "vx_glow").setTint(col).setBlendMode(ADD).setAlpha(0.4).setScale(s / 18).setScrollFactor(FS, 0).setDepth(31));
    front.push(sc.add.particles(lx, ly + 3, "vx_px", { x: { min: -1.5, max: 1.5 }, speedY: { min: -30, max: -14 }, lifespan: 400, frequency: 45, scale: { start: 2, end: 0.2 }, tint: [0xfff0b0, 0xffc050, 0xff8020], blendMode: ADD }).setScrollFactor(FS, 0).setDepth(32));
  }
  // 설정에서 앞 배경을 끄면 앞쪽 물건도 감춘다
  const showFront = () => front.forEach((o) => o.setVisible(fgOn()));
  showFront(), sc.events.on("update", showFront), sc.events.once("shutdown", () => sc.events.off("update", showFront));
  const glow = (x, y, s, col, a, dep = 7) => {
    const g = sc.add.image(x, y, "vx_glow").setBlendMode(ADD).setTint(col).setAlpha(a).setScale(s / 22).setDepth(dep);
    sc.tweens.add({ targets: g, alpha: a * 0.65, scale: (s / 22) * 0.94, duration: 500 + Math.random() * 700, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  };
  const flame = (x, y, w, up, sz, freq, dep = 6.5) => sc.add.particles(x, y, "vx_px", { x: { min: -w, max: w }, speedY: { min: -up, max: -up * 0.45 }, speedX: { min: -5, max: 5 }, lifespan: { min: 260, max: 520 }, frequency: freq, scale: { start: sz, end: 0.2 }, tint: [0xfff0b0, 0xffc050, 0xff8a2a, 0xe05018], blendMode: ADD }).setDepth(dep);
  for (const [x, y, s, col, kind] of P.lights) {
    if (kind === "torch") (glow(x, y, 46, col, 0.5), glow(x, y, 120, 0xff8a30, 0.1), flame(x, y + 7, 3, 46, 2.6, 32));
    else if (kind === "candle") (glow(x, y, s * 1.5, col, 0.42), flame(x, y + 2, 0.8, 20, 1.5, 90));
    else if (kind === "hearth") {
      glow(x, y, 90, col, 0.6), glow(x, y, 240, 0xff7a20, 0.13);
      flame(x, y + 12, 17, 70, 3.4, 12);
      sc.add.particles(x, y, "vx_px", { x: { min: -14, max: 14 }, speedY: { min: -60, max: -26 }, speedX: { min: -14, max: 14 }, lifespan: 1400, frequency: 130, scale: { start: 1, end: 0 }, tint: [0xffd060, 0xff8030], blendMode: ADD }).setDepth(8);
    } else if (kind === "lamp") (glow(x, y, 44, col, 0.5), glow(x, y, 110, 0xffa040, 0.08));
    else glow(x, y, s * 2.4, col, 0.2);
  }
  // 사람들
  for (const [k, x, up, flip, dep] of PEOPLE) {
    if (!sc.textures.exists(k)) continue;
    up > 0 || sc.add.ellipse(x, gy + 1, 22, 5, 0x0a0604, 0.45).setDepth(dep - 0.1);
    const s = sc.add.sprite(x, gy + 1 - up, k, 0).setOrigin(0.5, 1).setDepth(dep).setFlipX(flip);
    s.play({ key: k + "_idle", startFrame: Math.floor(Math.random() * 4) });
  }
  const A = GP.HALL_AT;
  const list = [["hallExit", "거점", A.door, 112], ["guildTavern", "술집", A.tavern, 112], ["guildMap", "지도 탁자", A.map, 112], ["guildYard", "승급장", A.yard, 112], ["guildPlates", "명패 벽", A.wall, 112], ["guildDesk", "접수대", A.desk, 112], ["guildBoard", "의뢰 게시판", A.board, 112], ["guildAppraise", "감정대", A.appraise, 112]];
  for (const [, name, x, y] of list) R.mkText(sc, x, y, name, "small", "#ffe8c0", { stroke: "#1a0e06", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(9);
  // 화면 가장자리 어둡게 (비네트)
  if (!sc.textures.exists("gh_vig")) {
    const c = document.createElement("canvas");
    (c.width = R.GAME_W), (c.height = R.GAME_H);
    const x = c.getContext("2d"), gr = x.createRadialGradient(R.GAME_W / 2, R.GAME_H * 0.55, R.GAME_H * 0.35, R.GAME_W / 2, R.GAME_H * 0.55, R.GAME_W * 0.62);
    gr.addColorStop(0, "rgba(6,3,2,0)"), gr.addColorStop(1, "rgba(6,3,2,0.42)");
    (x.fillStyle = gr), x.fillRect(0, 0, R.GAME_W, R.GAME_H);
    sc.textures.addCanvas("gh_vig", c);
  }
  sc.add.image(0, 0, "gh_vig").setOrigin(0).setScrollFactor(0).setDepth(45);
  const pshadow = sc.add.ellipse(-100, gy + 1, 22, 5, 0x0a0604, 0.45).setDepth(19.9);
  return { hall: 1, facilities: list.map(([id, name, x]) => ({ id, name, x, labelY: 150 })), layers: [], floor: [], pshadow, gy };
}
