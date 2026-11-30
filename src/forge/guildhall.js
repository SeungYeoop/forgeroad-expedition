// 길드 홀 실내 (2026-11-30): 거점 장면(Hub)을 같은 엔진으로 쓰되 배경만 실내로 짠다
import * as GP from "./guildpaint.js";

let CACHE = null;
export const HALL_W = GP.HALL_W;
// 사람 자리: [그림, x, 발 높이(땅 위), 뒤집기, 깊이]
const PEOPLE = [
  ["npc_clerk", GP.HALL_AT.desk - 8, 14, !1, 1.4],
  ["npc_clerk2", GP.HALL_AT.desk + 62, 14, !0, 1.4],
  ["npc_apprais", GP.HALL_AT.appraise + 4, 14, !0, 1.4],
  ["npc_barkeep", 1262, 0, !0, 7.4],
  ["adv_0", 702, 0, !0, 7.4], ["adv_1", 620, 0, !1, 7.4],
  ["adv_2", 1018, 0, !1, 7.4], ["adv_3", 1074, 0, !0, 7.4],
  ["adv_4", 1180, 0, !0, 7.4], ["adv_5", 1330, 0, !1, 7.4],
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
export function buildHall(sc, R, gy) {
  const ADD = R.zt.BlendModes.ADD, W = GP.HALL_W;
  const P = (CACHE = CACHE ?? GP.hallCanvas());
  sc.textures.exists("gh_hall") || sc.textures.addCanvas("gh_hall", P.c);
  sc.cameras.main.postFX?.clear();
  sc.add.image(0, 0, "gh_hall").setOrigin(0).setDepth(1);
  // 계산대 앞면은 사람 앞에 (같은 그림에서 잘라 덧댄다)
  for (const [x0, x1] of [[GP.HALL_AT.desk - 112, GP.HALL_AT.desk + 112], [GP.HALL_AT.appraise - 76, GP.HALL_AT.appraise + 76]]) {
    const ct = gy - GP.COUNTER_H;
    sc.add.image(0, 0, "gh_hall").setOrigin(0).setCrop(x0, ct, x1 - x0, gy - ct + 1).setDepth(2);
  }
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
    } else glow(x, y, s * 2, col, 0.22);
  }
  // 빛줄기 속 먼지
  sc.add.particles(0, 0, "vx_soft", { x: { min: 0, max: W }, y: { min: 60, max: gy - 10 }, speedX: { min: -5, max: 5 }, speedY: { min: -5, max: 3 }, lifespan: 5000, frequency: 160, alpha: { start: 0, end: 0.2 }, scale: { min: 0.2, max: 0.5 }, tint: [0xffe8b8], blendMode: ADD }).setDepth(9);
  // 사람들
  for (const [k, x, up, flip, dep] of PEOPLE) {
    if (!sc.textures.exists(k)) continue;
    up || sc.add.ellipse(x, gy + 1, 22, 5, 0x0a0604, 0.45).setDepth(dep - 0.1);
    const s = sc.add.sprite(x, gy + 1 - up, k, 0).setOrigin(0.5, 1).setDepth(dep).setFlipX(flip);
    s.play({ key: k + "_idle", startFrame: Math.floor(Math.random() * 4) });
  }
  const A = GP.HALL_AT;
  const list = [["hallExit", "거점", A.door, 112], ["guildDesk", "접수대", A.desk, 152], ["guildBoard", "의뢰 게시판", A.board, 122], ["guildAppraise", "감정대", A.appraise, 152]];
  for (const [, name, x, y] of list) R.ct(sc, x, y, name, "small", "#ffe8c0", { stroke: "#1a0e06", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(9);
  // 화면 가장자리 어둡게 (비네트)
  if (!sc.textures.exists("gh_vig")) {
    const c = document.createElement("canvas");
    (c.width = R.ot), (c.height = R.xt);
    const x = c.getContext("2d"), gr = x.createRadialGradient(R.ot / 2, R.xt * 0.55, R.xt * 0.35, R.ot / 2, R.xt * 0.55, R.ot * 0.62);
    gr.addColorStop(0, "rgba(6,3,2,0)"), gr.addColorStop(1, "rgba(6,3,2,0.42)");
    (x.fillStyle = gr), x.fillRect(0, 0, R.ot, R.xt);
    sc.textures.addCanvas("gh_vig", c);
  }
  sc.add.image(0, 0, "gh_vig").setOrigin(0).setScrollFactor(0).setDepth(45);
  const pshadow = sc.add.ellipse(-100, gy + 1, 22, 5, 0x0a0604, 0.45).setDepth(19.9);
  return { hall: 1, facilities: list.map(([id, name, x]) => ({ id, name, x, labelY: 150 })), layers: [], floor: [], pshadow, gy };
}
