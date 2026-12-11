// 채집 (3단계 3-1, 2026-12-11): 맵 노드를 F로 꾹 눌러 캐기 · 가방 속 도구(가장 높은 티어) · 다 캐면 남는 모습 · 구역에 다시 들어오면 다시 생김 · 짐승 가죽 벗기기
import { R } from "./base.js";
import * as GD from "../goods.js";
import * as LT from "../loot.js";
import * as BAL from "../balance.js";
import * as ZN from "../zones.js";
import { drawNode } from "../icons/nodeart.js";
import { gain, dropItem } from "./loot.js";

const RO = BAL.TIER_ROMAN;
// 노드 이름 (맵 위 표시)
const nodeName = (fam, t) => {
  const n = GD.FAM[fam].names[t - 1];
  return fam === "ore" ? `${n} 광맥` : fam === "stone" ? `${n} 바위` : fam === "wood" ? (/(나무|목|수)$/.test(n) ? n : n + "나무") : fam === "fiber" ? `${n} 무더기` : fam === "gem" ? `${n} 강화석 결정` : fam === "fish" ? `${n} 떼` : n;
};
// 캘 때 나는 소리 · 튀는 조각
const HIT = { ore: ["breakHit", "chunk"], stone: ["breakHit", "chunk"], gem: ["ice", "glow"], wood: ["thud", "chunk"], fiber: ["swing", "dust"], herb: ["swing", "dust"], fish: ["splat", "dust"] };

export function nodeTex(sc, fam, t, gone) {
  const key = `nd_${fam}_${t}${gone ? "_x" : ""}`;
  if (sc.textures.exists(key)) return key;
  const F = GD.FAM[fam], art = drawNode(fam, t, F.col[t - 1], GD.FAM.ore.col[t - 1], GD.FAM.wood.col[t - 1], gone, t * 31 + fam.length);
  const cv = sc.textures.createCanvas(key, art.W, art.H), c = cv.getContext(), img = c.createImageData(art.W, art.H), d = new Uint32Array(img.data.buffer);
  for (let i = 0; i < art.d.length; i++) art.d[i] >= 0 && (d[i] = ((255 << 24) | ((art.d[i] & 255) << 16) | (art.d[i] & 0xff00) | ((art.d[i] >> 16) & 255)) >>> 0);
  c.putImageData(img, 0, 0);
  cv.refresh();
  return key;
}

// 구역에 머무는 동안 캔 횟수 (다른 구역에 다녀오면 다시 생긴다)
function useMap(sc, zid) {
  const U = (sc.frNodeUse ??= { zid: null, m: new Map() });
  U.zid !== zid && ((U.zid = zid), U.m.clear());
  return U.m;
}

// 맵 위 노드 물체 (상자와 같은 틀: x · y · prompt · interact · update · sprites)
export function nodeObj(evm, chunk, n, x) {
  const sc = evm.s, y = n.py ?? n.y, fam = n.fam, t = n.t, F = GD.FAM[fam], tool = F.tool;
  const z = ZN.zoneAtChunk(chunk), U = useMap(sc, z?.id), key = `${n.x}:${n.y}`;
  U.has(key) || U.set(key, n.n);
  const left = () => U.get(key) ?? 0;
  const fish = fam === "fish", sy = fish ? y + 3 : y + 1;
  const spr = sc.add.image(x, sy, nodeTex(sc, fam, t, left() <= 0)).setOrigin(0.5, 1).setDepth(fish ? 22.6 : 5.6);
  const bar = sc.add.graphics().setDepth(40);
  const ADD = R.Phaser.BlendModes.ADD, glow = fam === "gem" ? sc.add.image(x, y - 14, "vx_glow").setTint(F.col[t - 1]).setBlendMode(ADD).setDepth(5.5).setAlpha(0.4) : null;
  const v = { chunk, x, y, sprites: [spr, bar, ...(glow ? [glow] : [])], alive: !0, node: n };
  const name = `${nodeName(fam, t)} ${RO[t]}`;
  const setPrompt = () => (v.prompt = left() > 0 ? name : void 0);
  setPrompt();
  let ch = null, tt = Math.random() * 6;
  const toolT = () => GD.bestTool(sc.fr?.bag, tool);
  const stop = () => (bar.clear(), (ch = null), spr.setPosition(x, sy), setPrompt());
  const start = () => {
    const p = sc.player, tl = toolT();
    if (!GD.canGather(tl, t)) {
      R.sound.play("error", 0.5);
      sc.fx.text(x, y - 30, `${RO[t - BAL.GATHER.needTool]} ${GD.TOOL[tool]} 필요`, "#ffb0a0");
      return;
    }
    ch = { t: 0, dur: GD.gatherTime(tl, t, sc.frBuff?.gather ?? 0), px: p.cx, hp: p.hp, tick: 0, tl };
    v.prompt = void 0;
  };
  v.interact = () => (left() > 0 && !ch ? start() : void 0);
  v.update = (dt) => {
    tt += dt;
    glow && glow.setAlpha(left() > 0 ? 0.3 + 0.15 * Math.sin(tt * 2.2) : 0);
    if (fish && left() > 0) spr.setAlpha(0.55 + 0.35 * Math.sin(tt * 3)), spr.setScale(1 + 0.06 * Math.sin(tt * 1.7), 1);
    if (!ch) return;
    const p = sc.player;
    if (!p || p.dead || !sc.frPickHeld || Math.abs(p.cx - ch.px) > 6 || Math.abs(p.cx - x) > 46 || p.hp < ch.hp) return void (stop(), R.sound.play("error", 0.3));
    ch.t += dt;
    p.chestT = 0.15;
    const f = Math.min(1, ch.t / ch.dur), W = 30, col = BAL.TIER_COL[t];
    bar.clear();
    bar.fillStyle(0x0a0808, 0.85).fillRect(x - W / 2 - 1, y - 44, W + 2, 5);
    bar.fillStyle(col, 1).fillRect(x - W / 2, y - 43, W * f, 3);
    bar.fillStyle(0xffffff, 0.4).fillRect(x - W / 2, y - 43, W * f, 1);
    if ((ch.tick -= dt) <= 0) {
      ch.tick = 0.34;
      const [snd, part] = HIT[fam];
      R.sound.play(snd, 0.35);
      sc.fx.burst(part, x + (Math.random() - 0.5) * 12, y - 6 - Math.random() * (fam === "wood" ? 20 : 8), 3, fam === "fish" ? 0xc8e8f0 : F.col[t - 1]);
      fish || spr.setPosition(x + (Math.random() - 0.5) * 1.6, sy);
    }
    if (ch.t < ch.dur) return;
    // 한 번 캐기: 1개 + 도구 여분마다 하나 더 나올 확률
    const extra = Math.max(0, ch.tl - (t - BAL.GATHER.needTool));
    const n1 = 1 + (Math.random() < BAL.GATHER.bonusP * extra ? 1 : 0);
    U.set(key, left() - 1);
    gain(sc, LT.makeLoot(GD.rawId(fam, t), n1));
    sc.fx.text(x, y - 34, `+${n1} ${LT.LOOT[GD.rawId(fam, t)].name}`, BAL.TIER_CSS[t]);
    sc.fr.gathered = (sc.fr.gathered ?? 0) + n1;
    const hold = sc.frPickHeld;
    stop();
    if (left() <= 0) {
      spr.setTexture(nodeTex(sc, fam, t, 1)).setAlpha(1).setScale(1);
      sc.fx.burst(HIT[fam][1], x, y - 8, 10, F.col[t - 1]);
      R.sound.play(fam === "wood" ? "thud" : "breakHit", 0.6);
      return setPrompt();
    }
    hold && start(); // 꾹 누르고 있으면 이어서 캔다
  };
  return v;
}

// 짐승형 몬스터 (전리품에 가죽 · 털이 있는 몬스터)에서 날가죽 — 가방에 가죽칼이 있을 때
const BEAST = new Map();
const isBeast = (mid) => (BEAST.has(mid) || BEAST.set(mid, LT.lootOf(mid).some((l) => /가죽|털|모피/.test(LT.LOOT[l]?.name ?? ""))), BEAST.get(mid));
export function skinDrop(sc, T, x, y) {
  const mid = T?.def?.id;
  if (!mid || !isBeast(mid) || !sc.fr) return;
  const z = ZN.BY_ID[LT.LOOT[LT.lootOf(mid)[0]]?.zid], t = BAL.tierClamp(BAL.tierOf(z?.id ?? "") + (T.isElite ? 1 : 0));
  if (!GD.canGather(GD.bestTool(sc.fr.bag, "knife"), t) || GD.bestTool(sc.fr.bag, "knife") <= 0) return;
  if (Math.random() > BAL.GATHER.hideP) return;
  dropItem(sc, x, y, LT.makeLoot(GD.rawId("hide", t), T.isElite ? 2 : 1));
}
