// 소모품 쓰기 (3단계 3-4, 2026-12-11): 칸 넷 = 가방 소모품 묶음 앞 넷 · 마시기 · 음식(하나만) · 던지기(폭탄 · 독병 · 연막) · 놓기(곰덫) · 종류별 다시 쓰기 대기
import { TOUCH } from "../touch.js";
import { R, sd } from "./base.js";
import * as BAL from "../balance.js";
import * as LT from "../loot.js";
import * as GD from "../goods.js";

const goodOfIt = (it) => (it?.lid ? LT.LOOT[it.lid]?.good : null);
export const isUsable = (it) => { const g = goodOfIt(it); return !!g && g.cat === "use" && g.kind !== "charm"; };
// 칸 넷 (12/13): 가방에서 끌어다 놓은 소모품 (저장 fr.useSel = 칸마다 lid). 가방에 남은 수를 합쳐 보여 준다 · 다 쓰면 그림만 흐리게 남는다
//   처음(useSel 없음)에는 예전처럼 가방 차례대로 서로 다른 소모품 넷으로 채워 둔다
function selOf(sc) {
  const d = sd();
  if (!Array.isArray(d.useSel)) {
    const s = [];
    for (const it of sc?.fr?.bag ?? []) isUsable(it) && !s.includes(it.lid) && s.length < 4 && s.push(it.lid);
    d.useSel = [0, 1, 2, 3].map((i) => s[i] ?? null);
  }
  return d.useSel;
}
export function useSlots(sc) {
  const bag = sc.fr?.bag ?? [], sel = selOf(sc);
  return sel.map((lid) => {
    const g = lid ? LT.LOOT[lid]?.good : null;
    if (!g) return null;
    const n = bag.reduce((s, it) => s + (it?.lid === lid ? it.count ?? 1 : 0), 0);
    return { lid, n, g, key: g.use };
  });
}
// 칸 i에 소모품 넣기 (다른 칸에 같은 것이 있으면 맞바꾼다) · lid = null이면 비우기
export function setUseSlot(sc, i, lid) {
  const sel = selOf(sc), j = lid ? sel.indexOf(lid) : -1;
  j >= 0 && j !== i && (sel[j] = sel[i]);
  sel[i] = lid ?? null;
  R.sound.play("click");
}
// 화면 좌표(HUD 장면 640×360)가 소모품 칸 위인가 → 칸 번호
export function useSlotAt(hud, x, y) {
  const U = hud?.frUse;
  if (!U) return -1;
  // 칸은 화면 가장자리에 옮겨 그려진다(view.js 붙임) → 그린 자리로 잰다
  const at = (o) => globalThis.__anchorPt?.(o, o.x, o.y) ?? { x: o.x, y: o.y, z: 1 };
  return U.findIndex((o) => {
    const p = o.bg.visible && at(o.bg);
    return p && Math.abs(x - p.x) <= 14 * p.z && Math.abs(y - p.y) <= 14 * p.z;
  });
}
const cdOf = (sc) => (sc.frUseCd ??= {});
export const useCd = (sc, key) => cdOf(sc)[key] ?? 0;
export const useCdMax = (g) => (g.kind === "drink" ? BAL.POTION_CD : BAL.USE_CD[g.kind] ?? 1);
// 가방에서 하나 빼기 (뒤 묶음부터)
function takeOne(sc, lid) {
  const bag = sc.fr.bag;
  for (let i = bag.length - 1; i >= 0; i--)
    if (bag[i]?.lid === lid) {
      (bag[i].count = (bag[i].count ?? 1) - 1) <= 0 && bag.splice(i, 1);
      return !0;
    }
  return !1;
}
const V = (k, key, t) => BAL.consumeVal(k, key, t);
const ICON = { atk: "atk", dmgReduce: "shield", speed: "speed", crit: "crit", regen: "regen", foodHp: "hp", foodGather: "gold", foodXp: "xp" };
function buff(p, sc, id, dur, val, name) {
  const ic = ICON[id] ?? "atk";
  p.buff(id, dur, val, sc.textures.exists("icon_b_" + ic) ? ic : "atk", name);
}

// 효과 글 (쓸 때 머리 위 · 아이템 설명창): 이름 대신 무엇이 되는지
const pc = (v) => `${Math.round(v * 100)}%`;
const secs = (s) => (s >= 120 ? `${Math.round(s / 60)}분` : `${s}초`);
export function useEffect(k, t) {
  const C = BAL.CONSUME[k] ?? {}, v = (key) => V(k, key, t);
  switch (k) {
    case "heal": return `체력 +${pc(v("pct"))}`;
    case "regen": return `${secs(C.dur)} 동안 체력 +${pc(v("pct"))}`;
    case "mana": return `마나 +${pc(v("pct"))}`;
    case "cure": return `상태 이상 해제 · ${secs(C.dur)} 면역`;
    case "might": return `공격력 +${pc(v("atk"))} · ${secs(C.dur)}`;
    case "stone": return `받는 피해 −${pc(v("def"))} · ${secs(C.dur)}`;
    case "wind": return `이동 속도 +${pc(v("spd"))} · ${secs(C.dur)}`;
    case "hawk": return `치명타 확률 +${pc(v("crit"))} · ${secs(C.dur)}`;
    case "stew": return `최대 체력 +${pc(v("hp"))} · ${secs(C.dur)}`;
    case "smoked": return `채집 속도 +${pc(v("gather"))} · ${secs(C.dur)}`;
    case "soup": return `경험치 +${pc(v("xp"))} · ${secs(C.dur)}`;
    case "bomb": return "던지면 터져 둘레 적에게 큰 피해";
    case "poison": return `던지면 독안개 · ${secs(C.dur)} 동안 중독`;
    case "smoke": return `던지면 연막 · ${secs(C.dur)} 동안 적이 느려지고 멈칫`;
    case "trap": return `발밑에 놓는 덫 · 밟은 적 ${C.root}초 묶음`;
  }
  return "";
}

// i번째 칸 쓰기
export const useSlot = (sc, i) => useLid(sc, useSlots(sc)[i]?.lid);
// 가방에 든 소모품 하나 쓰기 (HUD 칸 · 터치 설명창 「사용」)
export function useLid(sc, lid) {
  const p = sc.player, g = lid ? LT.LOOT[lid]?.good : null;
  if (!p || p.dead || sc.dying || sc.frLoad || !g || !sc.fr?.bag.some((it) => it?.lid === lid)) return !1;
  const k = g.use, t = g.t, L = { ...LT.LOOT[lid], lid };
  if (useCd(sc, k) > 0) return void R.sound.play("error"), !1;
  const ok = APPLY[g.kind]?.(sc, p, k, t, L);
  if (ok === !1) return !1;
  takeOne(sc, lid);
  cdOf(sc)[k] = useCdMax(g);
  return !0;
}

const APPLY = {
  drink(sc, p, k, t, L) {
    const S = R.sound;
    if (k === "heal") p.heal(Math.round(p.maxHp * V(k, "pct", t)), !0);
    else if (k === "regen") { const d = BAL.CONSUME.regen.dur; buff(p, sc, "regen", d, V(k, "pct", t) / d, L.name); }
    else if (k === "mana") { const fr = sc.fr; fr && (fr.mana = Math.min(fr.maxMana, fr.mana + fr.maxMana * V(k, "pct", t))); }
    else if (k === "cure") (p.statuses.clear(), (p.statuses.immune = BAL.CONSUME.cure.dur));
    else if (k === "might") buff(p, sc, "atk", BAL.CONSUME.might.dur, V(k, "atk", t), L.name);
    else if (k === "stone") buff(p, sc, "dmgReduce", BAL.CONSUME.stone.dur, V(k, "def", t), L.name);
    else if (k === "wind") buff(p, sc, "speed", BAL.CONSUME.wind.dur, V(k, "spd", t), L.name);
    else if (k === "hawk") buff(p, sc, "crit", BAL.CONSUME.hawk.dur, V(k, "crit", t), L.name);
    S.play(k === "heal" || k === "regen" ? "heal" : "buff");
    sc.fx?.burst("rise", p.cx, p.cy, 10, GD.USE[k]?.col ?? 0xffffff);
    floatText(sc, p, useEffect(k, t), GD.USE[k]?.col);
  },
  food(sc, p, k, t, L) {
    // 음식은 하나만: 먹으면 다른 음식 효과는 사라진다 (알비온식)
    for (const id of ["foodHp", "foodGather", "foodXp"]) p.buffs.delete(id);
    const d = BAL.CONSUME[k].dur, id = k === "stew" ? "foodHp" : k === "smoked" ? "foodGather" : "foodXp", key = k === "stew" ? "hp" : k === "smoked" ? "gather" : "xp";
    buff(p, sc, id, d, V(k, key, t), L.name);
    k === "stew" && p.heal(Math.round(p.maxHp * V(k, key, t)), !1);
    R.sound.play("blub");
    floatText(sc, p, useEffect(k, t), GD.USE[k]?.col);
  },
  throw(sc, p, k, t, L) {
    const f = p.facing || 1, x0 = p.cx + f * 8, y0 = p.body.y - 26;
    const gy = sc.surfaceYAt?.(p.cx + f * 86);
    const x1 = p.cx + f * 86, y1 = Number.isFinite(gy) ? Math.min(gy, p.body.y + 60) : p.body.y - 4;
    const img = sc.add.image(x0, y0, LT.lootIcon(sc, L.lid)).setScale(0.6).setDepth(30);
    R.sound.play("swing");
    sc.tweens.addCounter({
      from: 0, to: 1, duration: 420,
      onUpdate: (tw) => { const u = tw.getValue(); img.setPosition(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 34).setRotation(u * 9 * f); },
      onComplete: () => (img.destroy(), burstAt(sc, k, t, x1, y1 - 6)),
    });
  },
  place(sc, p, k, t, L) {
    if (!p.body.onGround) return !1;
    const x = p.cx + (p.facing || 1) * 14, y = p.body.y;
    const img = sc.add.image(x, y - 4, LT.lootIcon(sc, L.lid)).setScale(0.75).setDepth(6);
    (sc.frTraps ??= []).push({ x, y, t, img, life: BAL.CONSUME.trap.life });
    R.sound.play("block");
  },
};
function floatText(sc, p, s, col) {
  const css = "#" + ((col ?? 0xffffff) | 0x404040).toString(16).padStart(6, "0");
  const tx = R.mkText(sc, p.cx, p.body.y - 44, s, "tiny", css, { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
  sc.tweens.add({ targets: tx, y: tx.y - 16, alpha: 0, duration: 1100, onComplete: () => tx.destroy() });
}
const near = (sc, x, y, r) => sc.targets().filter((e) => e.kind !== "object" && Math.hypot((e.cx ?? e.x) - x, (e.cy ?? e.y) - y) < r);
function burstAt(sc, k, t, x, y) {
  const C = BAL.CONSUME[k], hp = BAL.hpOf(t);
  if (k === "bomb") {
    R.sound.play("explosion");
    sc.fx?.anim("explode", x, y, { scale: 1.2 });
    sc.fx?.burst("chunk", x, y, 14, 0x5a4a3a), sc.fx?.burst("spark", x, y, 18, 0xffa040);
    sc.cameras.main.shake(140, 0.006);
    for (const e of near(sc, x, y, C.r)) sc.hitTarget(e, { dmg: hp * C.dmg, source: "proc", noCrit: !0, dir: Math.sign((e.cx ?? e.x) - x) || 1 });
  } else if (k === "poison") {
    R.sound.play("splat");
    cloud(sc, x, y, C.r, 0x7ac03a, 1.6);
    for (const e of near(sc, x, y, C.r)) e.statuses?.apply({ type: "poison", chance: 1, dur: C.dur, power: (hp * C.dps) / 1 }, 1);
  } else if (k === "smoke") {
    R.sound.play("thud");
    cloud(sc, x, y, C.r, 0xb0b0b8, C.dur);
    // 연기 속 몬스터는 앞이 안 보여 굼뜨다 (느려짐 + 잠깐 멈칫)
    for (const e of near(sc, x, y, C.r)) e.statuses?.apply({ type: "chill", chance: 1, dur: C.dur, power: 0.6 }, 1), e.statuses?.apply({ type: "stun", chance: 1, dur: 0.6, power: 0 }, 1);
  }
}
// 연기 · 독안개: 부드러운 점 여러 개가 퍼졌다 사라진다
function cloud(sc, x, y, r, col, dur) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, d = r * (0.25 + Math.random() * 0.55);
    const c = sc.add.image(x, y, "vx_soft").setTint(col).setAlpha(0.55).setScale(0.3).setDepth(29);
    sc.tweens.add({ targets: c, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.45 - 6, scale: 0.9 + Math.random() * 0.5, duration: 500, ease: "Cubic.easeOut" });
    sc.tweens.add({ targets: c, alpha: 0, delay: dur * 1000 * 0.6, duration: dur * 1000 * 0.4 + 200, onComplete: () => c.destroy() });
  }
}

// 매 프레임: 대기 시간 · 음식 효과 → 채집/경험치 손잡이 · 체력 넘침 정리 · 곰덫
export function consumeTick(sc, dt) {
  const cd = sc.frUseCd;
  if (cd) for (const k in cd) cd[k] > 0 && (cd[k] = Math.max(0, cd[k] - dt));
  const p = sc.player;
  if (!p) return;
  const st = p.statuses;
  st?.immune > 0 && ((st.immune -= dt), st.map.clear());
  sc.frBuff = { gather: p.buffVal("foodGather"), xp: p.buffVal("foodXp") };
  p.hp > p.maxHp && (p.hp = p.maxHp);
  const T = sc.frTraps;
  if (!T?.length) return;
  for (let i = T.length - 1; i >= 0; i--) {
    const q = T[i];
    q.life -= dt;
    const hit = q.life > 0 && near(sc, q.x, q.y - 8, 16)[0];
    if (hit) {
      const C = BAL.CONSUME.trap;
      R.sound.play("block");
      sc.hitTarget(hit, { dmg: BAL.hpOf(q.t) * C.dmg, source: "proc", noCrit: !0, dir: 1 });
      hit.statuses?.apply({ type: "stun", chance: 1, dur: C.root, power: 0 }, 1);
      sc.fx?.burst("spark", q.x, q.y - 4, 8, 0xc8c8d0);
    }
    if (hit || q.life <= 0) (q.img.destroy(), T.splice(i, 1));
  }
}

// ── HUD: 체력 판 오른쪽 소모품 칸 넷 (키 글자 · 그림 · 수 · 대기 그늘) ──
export function useBarCreate(hud, K) {
  const H = R.GAME_H, ct = R.mkText;
  buffIcons(hud);
  hud.frUse = [0, 1, 2, 3].map((i) => {
    // 체력 판(오른쪽 끝 x204) 오른쪽에 22px 칸 넷 · 키 글자는 칸 위에 따로 (칸과 겹치지 않게)
    const cx = 222 + i * 29, cy = H - 23;
    const o = {
      bg: hud.add.image(cx, cy, "ui_slot").setScale(26 / 28).setDepth(2),
      icon: hud.add.image(cx, cy, "__DEFAULT").setDepth(3).setVisible(!1),
      cd: hud.add.rectangle(cx - 10, cy - 10, 20, 20, 0x000000, 0.62).setOrigin(0).setDepth(4).setVisible(!1),
      n: ct(hud, cx + 11, cy + 12, "", "tiny", "#ffffff", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(1, 1).setDepth(6),
      badge: hud.add.image(cx, cy - 21, "ui_keybadge").setDepth(8).setVisible(!1),
      key: ct(hud, cx, cy - 20, K.keyName("use" + (i + 1)), "tiny", "#f4ecd8", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5).setDepth(9),
      sig: "",
    };
    // 화면 끝 붙이기(view.js): 체력 판과 한 묶음(칸 2 = 왼쪽·아래) — 오른쪽 칸이 가운데로 갈라지지 않게
    for (const k of ["bg", "icon", "cd", "n", "badge", "key"]) o[k].__anc = 2;
    K.onPress(hud, "use" + (i + 1), () => hud.run && !hud.frBag && !hud.frMap && !hud.frDestiny && !hud.modalOpen && useSlot(hud.run, i));
    // 가방이 열려 있을 때 칸을 우클릭하면 비운다
    o.bg.setInteractive().on("pointerdown", (ptr) => hud.frBag && hud.run && ptr.rightButtonDown() && selOf(hud.run)[i] && setUseSlot(hud.run, i, null));
    return o;
  });
  const off = K.onChange?.(() => hud.frUse?.forEach((o, i) => o.key.active && o.key.setText(K.keyName("use" + (i + 1)))));
  off && hud.events.once("shutdown", off);
}
export function useBarUpdate(hud) {
  const sc = hud.run;
  if (!hud.frUse || !sc?.fr) return;
  const L = useSlots(sc), hide = !!((sc.frLoad && !sc.frLoad.closing) || sc.dying);
  hud.frUse.forEach((o, i) => {
    const s = L[i];
    for (const k of ["bg", "key"]) o[k].setVisible(!hide && !(k === "key" && TOUCH.active)).setAlpha(s?.n > 0 ? 1 : 0.45); // 터치면 키 글자 없이 칸을 누른다
    const sig = s ? `${s.lid}|${s.n}` : "";
    if (o.sig !== sig) {
      o.sig = sig;
      s ? o.icon.setTexture(LT.lootIcon(sc, s.lid)).setScale(0.86).setAlpha(s.n > 0 ? 1 : 0.35) : 0;
      o.n.setText(s && s.n > 1 ? String(s.n) : "");
    }
    o.icon.setVisible(!hide && !!s);
    o.n.setVisible(!hide);
    const f = s ? useCd(sc, s.key) / useCdMax(s.g) : 0;
    o.cd.setVisible(!hide && f > 0).setSize(20, 20 * f);
  });
}

// 음식 버프 그림 (10×10, 엔진 버프 그림과 같은 틀: 어두운 바탕 + 그림)
const BI = {
  // 스튜: 김 나는 그릇
  hp: [0x5a2a1a, ["..........", "..c..c....", "...c..c...", "..........", "kkkkkkkkk.", "kOOOOOOOk.", ".kooooook.", ".kooooook.", "..kkkkk...", ".........."]],
  // 훈제 생선: 곡괭이(채집 빠르기)
  gold: [0x3a3020, ["..........", ".kkkkk....", "kIIIIIk...", "....kWk...", "....kWk...", "...kWk....", "...kWk....", "..kWk.....", "..kwk.....", "..........."]],
  // 약초 수프: 별(경험치)
  xp: [0x1a3a4a, ["....k.....", "...kYk....", "...kYk....", "kkkkYkkkk.", "kYYYYYYYk.", ".kYYYYYk..", "..kYYYk...", ".kYYkYYk..", ".kYk.kYk..", ".kk...kk.."]],
};
const BC = { k: 0x140e18, c: 0xe8e8f0, O: 0xd88a3a, o: 0xa85a2a, I: 0xc8ccd4, W: 0xb48c5a, w: 0x7a5636, Y: 0xffe070 };
export function buffIcons(sc) {
  for (const [k, [bg, rows]] of Object.entries(BI)) {
    if (sc.textures.exists("icon_b_" + k)) continue;
    const cv = document.createElement("canvas");
    (cv.width = 10), (cv.height = 10);
    const c = cv.getContext("2d");
    c.fillStyle = "#" + bg.toString(16).padStart(6, "0");
    c.fillRect(0, 0, 10, 10);
    rows.forEach((r, y) => [...r].forEach((ch, x) => BC[ch] != null && ((c.fillStyle = "#" + BC[ch].toString(16).padStart(6, "0")), c.fillRect(x, y, 1, 1))));
    sc.textures.addCanvas("icon_b_" + k, cv);
  }
}
