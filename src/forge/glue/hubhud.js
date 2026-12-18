// 거점 터치 HUD: 탐험과 같은 초상 · 체력판 · 소모품 칸 · 작은 지도 (칸 11 · 12 · 13 · 6에 붙여 touch.js가 같은 자리 · 크기로 옮긴다)
import { TOUCH } from "../touch.js";
import * as LT from "../loot.js";
import { R } from "./base.js";
import { useSlots } from "./consume.js";
import { progOf } from "./combat.js";
import { hubBagOpen } from "./bag.js";
import { MINI_W, MINI_H, miniFrameKey, miniShadeKey } from "./hud.js";
import { hubMini } from "./hubmini.js";

const D = 150; // 거점 화면 UI 깊이 (view.js Hub 붙임 범위 98~200)
const tag = (o, a, d = 0) => (o.setScrollFactor(0).setDepth(D + d), (o.__anc = a), (o.__ap = null), o);

export function hubHudCreate(sc) {
  if (!TOUCH.active || sc.frHubHud) return;
  const ct = R.mkText, p = sc.player, all = [];
  const A = (o, a, d) => (all.push(tag(o, a, d)), o);
  // 초상 (칸 11)
  A(sc.add.image(27, 28, "ui_medal"), 11, 2);
  const face = A(sc.add.sprite(27, 60, `player_${p?.stats?.armorId ?? "bare"}`, 0).setOrigin(0.5, 1).setScale(1.8), 11, 3);
  const mk = sc.make.graphics({ add: !1 }).fillCircle(27, 28, 18);
  face.setMask(mk.createGeometryMask());
  A(sc.add.nineslice(9, 49, "ui_hud_gold", void 0, 36, 13, 6, 6, 6, 6).setOrigin(0), 11, 5);
  const lv = A(ct(sc, 27, 50, "", "small", "#9fe0ff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 0), 11, 8);
  // 체력판 (칸 12) — 탐험 HUD(ui.js remakeHud · hudTopLayout 터치 폭)와 같은 그림
  A(sc.add.nineslice(48, 4, "ui_hud_panel", void 0, 146, 30, 6, 6, 6, 6).setOrigin(0), 12, -1);
  A(sc.add.nineslice(52, 7, "ui_bar", void 0, 138, 12, 4, 4, 4, 4).setOrigin(0), 12, 4);
  const hp = A(sc.add.rectangle(54, 9, 134, 8, 0xc8323e).setOrigin(0), 12, 6);
  A(sc.add.rectangle(54, 9, 134, 2, 0xffffff, 0.28).setOrigin(0), 12, 7);
  A(sc.add.rectangle(54, 15, 134, 2, 0x000000, 0.3).setOrigin(0), 12, 7);
  const hpT = A(ct(sc, 121, 8, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 0), 12, 8);
  A(sc.add.rectangle(52, 21, 116, 5, 0x141018, 0.85).setOrigin(0).setStrokeStyle(1, 0x050308), 12, 4);
  const mana = A(sc.add.rectangle(53, 22, 114, 3, 0x4a8cff).setOrigin(0), 12, 5);
  const manaT = A(ct(sc, 190, 17, "", "tiny", "#8ab8ff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(1, 0), 12, 8);
  A(sc.add.rectangle(52, 28, 138, 3, 0x1a1420, 0.85).setOrigin(0).setStrokeStyle(1, 0x050308), 12, 4);
  const xp = A(sc.add.rectangle(53, 28, 0, 3, 0x7ad0ff).setOrigin(0), 12, 5);
  // 소모품 칸 넷 (칸 13)
  const uses = [0, 1, 2, 3].map((i) => {
    const cx = 66 + i * 29, cy = 48;
    return {
      bg: A(sc.add.image(cx, cy, "ui_slot").setScale(26 / 28), 13, 2),
      icon: A(sc.add.image(cx, cy, "__DEFAULT").setVisible(!1), 13, 3),
      n: A(ct(sc, cx + 11, cy + 12, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(1, 1), 13, 6),
      sig: null,
    };
  });
  // 작은 지도 (칸 6): 거점 전체 — 땅 · 시설 문 · 양끝 출구 · 나
  const fx = 0, fy = 0, mx = fx + 5, my = fy + 5;
  const frame = A(sc.add.image(fx, fy, miniFrameKey(sc)).setOrigin(0).setAlpha(0.96), 6, -1);
  const M = hubMini(sc);
  A(sc.add.image(mx, my, M.back).setOrigin(0), 6, 0);
  const land = A(sc.add.image(mx, my, M.front).setOrigin(0), 6, 1);
  A(sc.add.image(mx, my, miniShadeKey(sc)).setOrigin(0), 6, 1.5);
  const G = A(sc.add.graphics(), 6, 2);
  sc.frMiniFrame = frame;
  // 나를 따라 흐른다: 그림을 왼쪽으로 밀고 창만큼만 보인다 (한 점 단위)
  const toM = (x, y) => {
    const sx = Math.round(Math.max(0, Math.min(M.W - MINI_W, x / M.z - MINI_W / 2)));
    if (land.__sx !== sx) (land.__sx = sx), land.setCrop(sx, 0, MINI_W, MINI_H), (land.x = mx - sx), land.__ap && (land.__ap[0] = land.x);
    return [mx + x / M.z - sx, my + M.gy + (y - M.floor) / M.z];
  };
  sc.frHubHud = { all, face, lv, xp, hp, hpT, mana, manaT, uses, G, toM, ring: 0, t: 0 };
  sc.events.once("shutdown", () => (sc.frHubHud = null, sc.frMiniFrame = null));
}

export function hubHudTick(sc) {
  const H = sc.frHubHud;
  if (!H) return;
  const hide = !!(sc.panelOpen || sc.frDestiny || sc.leaving || hubBagOpen(sc));
  if (H.hid !== hide) for (const o of ((H.hid = hide), H.all)) o.setVisible(!hide); // 소모품 그림은 아래에서 다시 정한다
  if (hide) return;
  const p = sc.player, fr = sc.fr;
  // 레벨 · 경험치: 저장된 진행 (탐험에서 올린 그대로)
  const P = progOf(), lt = `Lv ${P.level}`;
  H.lv.text !== lt && H.lv.setText(lt);
  H.xp.width = 136 * Math.max(0, Math.min(1, P.xp / R.xpForLevel(P.level)));
  if (p) {
    H.hp.width = Math.max(0, 134 * (p.hp / Math.max(1, p.maxHp)));
    const t = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    H.hpT.text !== t && H.hpT.setText(t);
    const k = `player_${p.stats?.armorId ?? "bare"}`;
    H.face.texture.key !== k && sc.textures.exists(k) && H.face.setTexture(k, 0);
  }
  if (fr) {
    H.mana.width = Math.max(0, 114 * ((fr.mana ?? 0) / Math.max(1, fr.maxMana ?? 1)));
    const t = `${Math.floor(fr.mana ?? 0)}`;
    H.manaT.text !== t && H.manaT.setText(t);
    const L = useSlots(sc);
    H.uses.forEach((o, i) => {
      const u = L[i], sig = u ? `${u.lid}|${u.n}` : "";
      o.bg.setAlpha(u?.n > 0 ? 1 : 0.45);
      if (o.sig !== sig) {
        o.sig = sig;
        u && o.icon.setTexture(LT.lootIcon(sc, u.lid)).setScale(0.86).setAlpha(u.n > 0 ? 1 : 0.35);
        o.n.setText(u && u.n > 1 ? String(u.n) : "");
      }
      o.icon.setVisible(!!u);
    });
  }
  // 나: 바라보는 쪽 화살촉 + 퍼지는 고리 (탐험 작은 지도와 같다)
  if (!p || sc.time.now - H.t < 66) return;
  H.t = sc.time.now;
  const G = H.G.clear(), [px, py] = H.toM(p.x, p.body?.bottom ?? p.y), X = Math.round(px), Y = Math.round(py) - 4;
  const f = (p.facing ?? p.dir ?? (p.sprite?.flipX ? -1 : 1)) < 0 ? -1 : 1;
  H.ring = (H.ring + 1) % 24;
  if (H.ring < 14) G.lineStyle(1, 0xbfe4ff, 0.55 * (1 - H.ring / 14)).strokeCircle(X + 0.5, Y + 0.5, 2 + H.ring * 0.4);
  G.fillStyle(0x0a080e, 1).fillTriangle(X - 5 * f, Y - 6, X - 5 * f, Y + 6, X + 6 * f, Y);
  G.fillStyle(0xffffff, 1).fillTriangle(X - 3 * f, Y - 3, X - 3 * f, Y + 3, X + 4 * f, Y);
}
