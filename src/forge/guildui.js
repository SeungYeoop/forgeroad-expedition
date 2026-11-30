// 길드 창 (2026-11-30): 의뢰 게시판 · 접수대 · 장부 — 자리마다 진짜 장면
//   게시판: 종이를 눌러 떼어 들고, 맡으면 뜯겨 아래 가죽 걸이에 말려 꽂힌다
//   접수대: 등록부에 깃펜으로 이름 → 나무 명패. 끝난 의뢰서에 도장을 찍으면 동전이 나온다. 장부를 누르면 내 쪽이 펼쳐진다
//   감정대(납품)는 가방과 함께 쓰므로 glue.js albAppraiseWin이 그린다 (그림은 guildart.js)
import * as GU from "./guild.js";
import * as GA from "./guildart.js";
import * as ALB from "./albkit.js";
import * as GF from "./guildface.js";
import * as GS from "./guildsheet.js";
import * as LT from "./loot.js";
import { preloadRegion, isBuilt, ensure } from "./foes/core.js";

let R_ = null, K_ = null;
export const R = () => R_, K = () => K_;
export function bindGuild(r, k) {
  (R_ = r), (K_ = k);
}
export const INK = "#4a2b16", INK2 = "#6a4a2c", RED = "#8a1a0e", INKN = 0x4a2b16;
const ADD = () => R_.zt.BlendModes.ADD;
export const yt = (n) => Math.round(n).toLocaleString();
export const st = () => GU.state(K_.sd());
export const save = () => R_.it.write();
const hsh = (a, b = 0) => { let x = (a * 374761393 + b * 668265263) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// ── 창 틀: 가방 UI 장면 위에 그린다. 뒤는 어둡게 덮어 클릭을 막는다 ──
class Win {
  constructor(sc, draw, onClose) {
    (this.sc = sc), (this.draw = draw), (this.onClose = onClose), (this.objs = []), (this.closed = !1), (this.sel = null), (this.busy = 0);
    this.esc = () => (this.busy ? 0 : this.sel ? ((this.sel = null), this.play("click"), this.render()) : this.close());
    sc.input.keyboard.on("keydown-ESC", this.esc);
    this.kill = () => this.close();
    sc.events.once("shutdown", this.kill);
    K_.withBagUI(sc, (ui) => this.closed || ((this.h = ui), ui.input.mouse?.disableContextMenu(), ALB.makeArt(ui), this.play("open"), this.render()));
  }
  play(k, v) {
    R_.j.play(k, v);
  }
  add(o) {
    this.objs.push(o);
    return o;
  }
  img(x, y, key, d = 91) {
    return this.add(this.h.add.image(x, y, key).setOrigin(0).setDepth(d));
  }
  t(x, y, s, style = "tiny", col = INK, o = {}, d = 95) {
    return this.add(R_.ct(this.h, x, y, s, style, col, { ...(o.dark ? ALB.darkStyle : ALB.inkStyle), ...o }).setDepth(d));
  }
  glow(x, y, col, s, a, d = 92, pulse = 0) {
    const g = this.add(this.h.add.image(x, y, "vx_glow").setTint(col).setBlendMode(ADD()).setDepth(d).setScale(s).setAlpha(a));
    pulse && this.h.tweens.add({ targets: g, alpha: a * 0.55, scale: s * 0.93, duration: pulse, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
    return g;
  }
  flame(x, y, d = 93) {
    this.glow(x, y, 0xffa040, 2.2, 0.34, d - 0.2, 480);
    const f = this.add(this.h.add.particles(x, y, "vx_px", { speedY: { min: -26, max: -12 }, speedX: { min: -3, max: 3 }, x: { min: -1.5, max: 1.5 }, lifespan: 380, frequency: 45, scale: { start: 1.7, end: 0.2 }, tint: [0xfff0b0, 0xffc050, 0xff8020], blendMode: ADD() }).setDepth(d));
    return f;
  }
  pill(x, y, w, label, fn, style = "navy", d = 112) {
    const b = this.img(x, y, ALB.pillKey(this.h, w, 17, style), d).setInteractive({ useHandCursor: !0 });
    this.t(x + w / 2, y + 4, label, "tiny", style === "red" ? "#ffe27a" : ALB.C.gold, { dark: 1 }, d + 0.5).setOrigin(0.5, 0);
    b.on("pointerover", () => b.setTexture(ALB.pillKey(this.h, w, 17, style, 1)));
    b.on("pointerout", () => b.setTexture(ALB.pillKey(this.h, w, 17, style, 0)));
    b.on("pointerdown", () => this.busy || fn());
    return b;
  }
  closeBtn(x, y, d = 96) {
    const c = this.img(x, y, "alb_close", d).setInteractive({ useHandCursor: !0 });
    c.on("pointerover", () => c.setTexture("alb_close_hov")), c.on("pointerout", () => c.setTexture("alb_close")), c.on("pointerdown", () => this.busy || this.close());
  }
  clear() {
    for (const o of this.objs) (this.h.tweens.killTweensOf(o), o.active && o.destroy());
    this.objs = [];
  }
  render() {
    if (this.closed || !this.h) return;
    this.clear();
    const dim = this.add(this.h.add.rectangle(0, 0, R_.ot, R_.xt, 0x0a0604, 0.6).setOrigin(0).setDepth(90).setInteractive());
    void dim;
    this.draw(this);
  }
  close() {
    if (this.closed) return;
    this.closed = !0;
    this.sc.input?.keyboard?.off("keydown-ESC", this.esc);
    this.sc.events.off("shutdown", this.kill);
    clearInterval(this.poll);
    if (this.h) this.clear();
    this.play("close");
    this.onClose?.();
  }
  nav() {}
  confirm() {}
  secondary() {}
}
// 장면 둘레: 비네트 · 조각 장식틀 · 떠도는 먼지
export const makeWin = (sc, draw, cl) => new Win(sc, draw, cl);
export { frame as frameOf2 };
const frame = (W, x, y, w, h) => {
  W.img(x, y, GA.vigKey(W.h, w, h), 92.05);
  W.img(x - GA.FRM, y - GA.FRM, GA.ornateKey(W.h, w, h), 95.8);
  W.add(W.h.add.particles(0, 0, "vx_soft", { x: { min: x + 20, max: x + w - 20 }, y: { min: y + 20, max: y + h * 0.7 }, speedX: { min: -4, max: 4 }, speedY: { min: -4, max: 3 }, lifespan: 4200, frequency: 260, alpha: { start: 0, end: 0.22 }, scale: { min: 0.12, max: 0.3 }, tint: [0xffe8b8], blendMode: ADD() }).setDepth(95.5));
};
// 작은 그림 (실제 게임 그림 그대로): 접수대 위 의뢰서
const smallPic = (W, q, x, y, w, hh, d) => W.add(W.h.add.image(x, y, GS.picKey(W.h, q, 0, w, hh)).setDepth(d));
function wantFoes(W, ids) {
  for (const id of ids) id && /^hm_/.test(id) && ensure(W.h, id);
  const need = [...new Set(ids)].filter((id) => id && !/^hm_/.test(id) && !isBuilt(W.h, id));
  if (!need.length) return;
  preloadRegion(W.h, -1, need);
  clearInterval(W.poll);
  let n = 0;
  W.poll = setInterval(() => {
    if (W.closed || ++n > 40) return clearInterval(W.poll);
    const left = need.filter((id) => !isBuilt(W.h, id));
    if (left.length < need.length && !W.busy) (need.splice(0, need.length, ...left), W.render());
    left.length || clearInterval(W.poll);
  }, 350);
}
const lootIcon = (W, lid) => LT.lootIcon(W.h, lid);
const due = (q) => (q.due == null ? "없음" : `출정 ${q.due}번`);

// ══ 의뢰 게시판 ══
export function openBoard(sc, onClose) {
  const g = st();
  g.board.length || (GU.refreshBoard(g), save());
  return new Win(sc, drawBoard, onClose);
}
function drawBoard(W) {
  const h = W.h, g = st(), B = GA.BD, OX = Math.round((R_.ot - B.W) / 2), OY = Math.round((R_.xt - B.H) / 2);
  W.img(OX, OY, GA.boardKey(h), 91);
  frame(W, OX, OY, B.W, B.H);
  W.closeBtn(OX + B.W - 16, OY + 4);
  for (const [x, y] of B.lamps) {
    W.add(h.add.image(OX + x, OY + y - 10, GA.wallLampKey(h)).setOrigin(0.5, 0).setDepth(92));
    W.glow(OX + x, OY + y + 10, 0xffb050, 3, 0.4, 92.2, 620);
  }
  wantFoes(W, g.board.filter((q) => GU.kindOf(q) !== "deliver" && q.mid).map((q) => q.mid));
  // 종이들: 자리마다 크기가 다르고, 의뢰인마다 종이와 배치가 다르다
  const BX = OX + 30, BY = OY + 54;
  for (const q of g.board) {
    const [cx, cy, w, hh] = GS.cellOf(q.slot ?? 0, g.sorties, q.id);
    W.sel?.id === q.id || boardSheet(W, q, BX + cx, BY + cy, w, hh);
  }
  // 가죽 걸이: 맡은 의뢰
  const n = GU.slotsOf(g), rx0 = OX + B.W / 2 - ((n - 1) * 78) / 2;
  for (let i = 0; i < n; i++) {
    const q = g.mine[i], x = rx0 + i * 78, y = OY + 283;
    if (q) {
      const r = W.add(h.add.image(x, y, GA.rollKey(h, q.id)).setDepth(92).setInteractive({ useHandCursor: !0 }));
      GU.isReady(q) && W.glow(x, y, 0xffe08a, 1.6, 0.4, 92.3, 600);
      r.on("pointerover", () => r.setY(y - 2)), r.on("pointerout", () => r.setY(y));
      r.on("pointerdown", () => W.busy || ((W.sel = { id: q.id, mine: 1 }), W.play("click"), W.render()));
      W.t(x, y + 11, GU.title(q), "tiny", "#e8c890", { dark: 1, align: "center", lineSpacing: -1, wordWrap: { width: 76 } }).setOrigin(0.5, 0);
    }
    W.add(h.add.image(x, y - 4, GA.loopKey(h)).setDepth(92.5).setAlpha(q ? 1 : 0.75));
  }
  if (W.sel) bigSheet(W, OX, OY);
}
const fit = (t, w) => {
  let s = t.text;
  while (t.width > w && s.length > 2) (s = s.slice(0, -1)), t.setText(s + "…");
  return t;
};
const WC = new Map();
function wrapCount(h, str, width, font) {
  const k = `${font}|${Math.round(width)}|${str}`;
  if (WC.has(k)) return WC.get(k);
  const t = R_.ct(h, -999, -999, str, font, "#000", { wordWrap: { width } }), n = t.getWrappedText(str).length;
  t.destroy(), WC.set(k, n);
  return n;
}
// 배치가 쓰는 붓: 컨테이너(또는 창)에 글 · 그림 · 값 · 인장을 놓는다
function brush(W, put, w, h) {
  const H = W.h;
  return {
    s: H, w, h,
    text(x, y, str, o = {}) {
      const t = R_.ct(H, x, y, String(str), o.font ?? "tiny", o.col, { ...(o.col === "#f4dcb0" || o.col === "#d8a868" ? ALB.darkStyle : ALB.inkStyle), align: o.align ?? "left", ...(o.bold ? { fontStyle: "bold" } : {}), ...(o.wrap ? { wordWrap: { width: o.width }, lineSpacing: -1 } : {}) }).setOrigin(o.o ?? 0, 0);
      put(t);
      return t.height;
    },
    // 낱말 단위로 나눈 줄 수
    lines(str, width, font = "tiny") {
      return wrapCount(H, str, width, font);
    },
    widest(str) {
      const w0 = str.split(" ").reduce((a, b) => (b.length > a.length ? b : a), ""), k = `w|${w0}`;
      if (!WC.has(k)) { const t = R_.ct(H, -999, -999, w0, "tiny", "#000"); WC.set(k, t.width), t.destroy(); }
      return WC.get(k);
    },
    img: (x, y, key) => put(H.add.image(x, y, key).setOrigin(0)),
    gold(x, y, col, font = "tiny") {
      put(H.add.image(x, y, "icon_gold").setScale(font === "body" ? 1.2 : 0.8));
      const t = R_.ct(H, x + (font === "body" ? 9 : 7), y, yt(this.q.gold), font, col, col === "#f4dcb0" ? ALB.darkStyle : ALB.inkStyle).setOrigin(0, 0.5);
      put(t);
    },
    line: (x0, y, x1, col) => put(H.add.rectangle(x0, y, x1 - x0, 1, col, 0.7).setOrigin(0)),
    bar: (x, y, bw, bh, col, al) => put(H.add.rectangle(x, y, bw, bh, col, al).setOrigin(0)),
    frame: (x, y, bw, bh, col) => put(H.add.rectangle(x, y, bw, bh).setOrigin(0).setStrokeStyle(1, col)),
    seal(x, y, r) {
      put(H.add.image(x, y, GA.sealKey(H, GU.CLIENTS[this.q.client]?.seal ?? 0xa02a1a, r)));
    },
  };
}
export { brush as _brush };
function boardSheet(W, q, x, y, w, hh) {
  const h = W.h, d = 92.5, C = W.add(h.add.container(x, y).setDepth(d)), st = GS.STYLE[q.client] ?? 0;
  const put = (o) => (C.add(o), o); // 낱개 정리는 컨테이너가 맡는다
  put(h.add.image(-GS.PADX, -GS.PADY, GS.paperKey(h, st, w, hh, q.id % 6)).setOrigin(0));
  const A = brush(W, put, w, hh);
  A.q = q;
  GS.layout(A, q);
  const z = put(h.add.zone(0, 0, w, hh).setOrigin(0).setInteractive({ useHandCursor: !0 }));
  z.on("pointerover", () => W.busy || (h.tweens.killTweensOf(C), h.tweens.add({ targets: C, y: y - 3, duration: 90 }), C.setDepth(d + 1)));
  z.on("pointerout", () => (h.tweens.killTweensOf(C), h.tweens.add({ targets: C, y, duration: 120 }), C.setDepth(d)));
  z.on("pointerdown", () => W.busy || ((W.sel = { id: q.id }), W.play("click"), W.render()));
}
// 떼어 든 큰 의뢰서
function bigSheet(W, OX, OY) {
  const h = W.h, g = st(), mine = !!W.sel.mine, q = (mine ? g.mine : g.board).find((z) => z.id === W.sel.id);
  if (!q) return void (W.sel = null);
  const w = 218, hh = 286, x = Math.round(R_.ot / 2 - w / 2), y = Math.round(R_.xt / 2 - hh / 2) - 6, D = 108;
  const veil = W.add(h.add.rectangle(0, 0, R_.ot, R_.xt, 0x080402, 0.5).setOrigin(0).setDepth(D - 1).setInteractive());
  veil.on("pointerdown", () => W.busy || ((W.sel = null), W.play("click"), W.render()));
  const n0 = W.objs.length, sty = GS.STYLE[q.client] ?? 0, [I1, I2] = GS.inkOf(q), L = GS.BIGL[sty], dk = sty === 2;
  W.img(x - GS.PADX, y - GS.PADY, GS.paperKey(h, sty, w, hh, q.id % 6), D);
  W.add(h.add.zone(x, y, w, hh).setOrigin(0).setDepth(D + 0.1).setInteractive());
  const T = (a, b, str, ft, col = I1, o = {}) => W.t(x + a, y + b, str, ft, col, { ...(dk ? { dark: 1 } : {}), ...o }, D + 1);
  const cl = GU.CLIENTS[q.client], ox = sty === 3 ? 8 : 0;
  // 머리: 이름 · 의뢰인 (등급은 의뢰인마다 다른 자리)
  const tt = T(w / 2 + ox, 22, GU.title(q), "body", I1, { stroke: I1, strokeThickness: 0.6 }).setOrigin(0.5, 0);
  let cy0 = 39;
  if (tt.width > w - 104) (tt.setFontSize(10).setAlign("center").setWordWrapWidth(w - 100).setY(y + 17), (cy0 = Math.max(39, 17 + tt.height)));
  T(w / 2 + ox, cy0, cl?.name ?? "", "tiny", I2).setOrigin(0.5, 0);
  W.add(h.add.image(x + (sty % 2 ? w - 30 : 30), y + 34, GA.stampKey(h, parseInt(I2.slice(1), 16), 31)).setDepth(D + 1).setAlpha(0.9));
  T(sty % 2 ? w - 29.5 : 30.5, 25, GU.RANKS[q.rank], "big", I2, { fontStyle: "bold" }).setOrigin(0.5, 0);
  const [px, py, pw, ph] = L.pic;
  W.img(x + px, y + py, GS.picKey(h, q, sty, pw, ph), D + 1);
  GU.kindOf(q) !== "deliver" && q.mid && wantFoes(W, [q.mid]);
  const story = T(L.say[0], L.say[1], GU.fillText(q), L.narrow ? "tiny" : "small", I1, { wordWrap: { width: L.say[2], useAdvancedWrap: !0 }, lineSpacing: 3 });
  const rows = [["구역", q.zname], [mine ? "진행" : "수량", mine ? `${q.have} / ${q.n}` : GU.goal(q)], ["기한", due(q)], ["명성", `+${q.fame}`]];
  q.item && rows.push(["덤", { equip: "장비", stone: `융합석 ${q.stone ?? 1}`, magic: "마법", trophy: "영웅 전리품" }[q.item]]);
  q.habits?.length && rows.unshift(["버릇", GU.HABITS[q.habits[0]]]);
  const rs = rows.length > 5 ? 12 : 13, ry = rows.length > 5 ? 178 : rows.length > 4 ? 186 : 194;
  // 사연이 길어 아래 줄에 닿으면 작은 글씨로
  L.low || (story.y + story.height > y + ry - 2 && story.setFontSize(8).setLineSpacing(1));
  const rx = sty === 4 ? 108 : 26 + ox / 2;
  rows.forEach(([a, b], i) => (T(rx, ry + i * rs - (L.low ? 66 : 0), a, "tiny", I2), T(rx + 36, ry + i * rs - (L.low ? 66 : 0), b, "tiny", I1)));
  W.add(h.add.image(x + 138, y + 213, "icon_gold").setScale(1.3).setDepth(D + 1));
  T(148, 206, yt(q.gold), "body", I1);
  W.add(h.add.image(x + (sty === 6 ? w / 2 : sty === 1 ? w - 76 : w - 38), y + (sty === 6 ? hh + 10 : hh - 38), GA.sealKey(h, cl?.seal ?? 0xa02a1a, 13)).setDepth(D + 1));
  W.msg && T(26, 244, W.msg, "tiny", dk ? "#ffb090" : RED, { wordWrap: { width: w - 86, useAdvancedWrap: !0 } });
  W.msg = null;
  const parts = () => W.objs.slice(n0);
  if (mine)
    W.pill(x + 22, y + hh - 32, 66, "포기", () => {
      const loss = GU.giveUp(g, q.id);
      save(), W.play("error", 0.5);
      flyAway(W, parts(), () => ((W.sel = null), loss && K_.notice?.(W.sc, `명성 -${loss}`), W.render()));
    }, "red");
  else
    W.pill(x + 22, y + hh - 32, 78, "맡는다", () => {
      const r = GU.accept(g, q.id);
      if (!r.q) return void ((W.msg = r.err), W.play("error"), W.render());
      save();
      tear(W, parts(), x, y, w, hh, q, OX, OY);
    });
}
// 뜯기: 못에서 홱 당겨지고(종이 조각이 튄다) → 작아지며 가죽 걸이로
function tear(W, objs, x, y, w, hh, q, OX, OY) {
  const h = W.h, g = st();
  W.busy = 1;
  W.play("dash", 0.6), W.play("click", 1);
  const px = x + w / 2, py = y + 8;
  h.add.particles(px, py, "vx_px", { speed: { min: 30, max: 90 }, angle: { min: 200, max: 340 }, gravityY: 240, lifespan: 700, quantity: 12, emitting: !1, scale: { min: 1, max: 2 }, tint: [0xf2e4bf, 0xd6bf8c, 0xe8d6ac] }).setDepth(120).explode(12);
  const n = GU.slotsOf(g), i = g.mine.indexOf(q), tx = OX + GA.BD.W / 2 - ((n - 1) * 78) / 2 + i * 78, ty = OY + 283;
  const cx = x + w / 2, cy = y + hh / 2;
  h.tweens.add({ targets: objs, y: "+=10", duration: 110, ease: "Back.easeOut" });
  h.time.delayedCall(130, () => {
    const roll = h.add.image(cx, cy, GA.rollKey(h, q.id)).setDepth(121).setScale(3, 0.2).setAlpha(0);
    for (const o of objs) o.active && h.tweens.add({ targets: o, alpha: 0, y: cy, duration: 170, ease: "Cubic.easeIn" });
    h.tweens.add({ targets: roll, alpha: 1, scaleX: 2, scaleY: 2, duration: 190, delay: 60, onComplete: () => {
      W.play("thud", 0.3);
      h.tweens.add({ targets: roll, x: tx, y: ty, scaleX: 1, scaleY: 1, duration: 300, ease: "Cubic.easeInOut", onComplete: () => (roll.destroy(), W.play("buy"), (W.busy = 0), (W.sel = null), W.render()) });
    } });
  });
}
function flyAway(W, objs, done) {
  W.busy = 1;
  W.h.tweens.add({ targets: objs, y: "+=60", alpha: 0, duration: 260, ease: "Cubic.easeIn" });
  W.h.time.delayedCall(280, () => ((W.busy = 0), done()));
}

// ══ 접수대 ══
export function openDesk(sc, onClose) {
  return new Win(sc, drawDesk, onClose);
}
const SAY0 = ["“오늘도 무사히 다녀오셨군요.”", "“새 의뢰는 게시판에 붙여 두었어요.”", "“명패는 잃어버리지 마세요. 다시 새기려면 사흘은 걸려요.”"];
function drawDesk(W) {
  const h = W.h, g = st(), D = GA.DK, OX = Math.round((R_.ot - D.W) / 2), OY = Math.round((R_.xt - D.H) / 2), P = ([x, y]) => [OX + x, OY + y];
  W.book && !g.reg && (W.book = 0);
  W.img(OX, OY, GA.deskWallKey(h), 91);
  for (const p of D.lamps) {
    const [x, y] = P(p);
    W.add(h.add.image(x, y - 4, GA.wallLampKey(h)).setOrigin(0.5, 0).setDepth(91.3));
    W.glow(x, y + 16, 0xffb050, 3, 0.4, 91.35, 560 + p[0]);
  }
  // 접수원 (계산대 뒤)
  const [cx, cy] = P(D.clerk);
  W.glow(cx, cy - 50, 0xffc880, 5, 0.22, 91.4, 1400);
  const clerk = W.add(GF.place(h, GF.clerkKey(h), cx, cy, 91.5));
  for (const fl of [0, 1]) W.img(fl ? OX + D.W - 46 : OX, OY, GA.drapeKey(h, 118, fl), 91.6);
  W.clerk = clerk;
  W.img(OX, OY + D.counterY, GA.deskCounterKey(h), 91.7);
  frame(W, OX, OY, D.W, D.H);
  W.closeBtn(OX + D.W - 16, OY + 4);
  // 초 두 자루
  for (const x of [128, 366]) {
    W.add(h.add.image(OX + x - 10, OY + D.counterY - 32, GA.candleKey(h)).setOrigin(0).setDepth(91.9));
    W.flame(OX + x, OY + D.counterY - 25, 92.1);
  }
  // 장부 (누르면 펼쳐진다)
  const [lx, ly] = P(D.ledger);
  const led = W.img(lx, ly, GA.ledgerKey(h), 92).setInteractive({ useHandCursor: !!g.reg });
  W.add(h.add.ellipse(lx + 58, ly + 80, 118, 9, 0x0a0604, 0.35).setDepth(91.8));
  led.on("pointerover", () => g.reg && led.setY(ly - 2)), led.on("pointerout", () => led.setY(ly));
  led.on("pointerdown", () => !W.busy && g.reg && ((W.sel = { book: 1 }), W.play("click"), W.render()));
  // 깃펜
  const qx = lx + 98, qy = ly + 40;
  const quill = W.add(h.add.image(qx + 6, qy + 10, GA.quillKey(h)).setOrigin(0.3, 1).setDepth(92.6));
  // 손종 · 도장 · 명패
  const [bx, by] = P(D.bell);
  const bell = W.add(h.add.image(bx, by + 16, K_.bellKey(h)).setOrigin(0.5, 1).setScale(1.3).setDepth(92.4).setInteractive({ useHandCursor: !0 }));
  bell.on("pointerdown", () => {
    if (W.busy) return;
    W.play("block", 1.2);
    h.tweens.add({ targets: bell, angle: { from: -16, to: 16 }, duration: 80, yoyo: !0, repeat: 2, onComplete: () => bell.active && bell.setAngle(0) });
    h.tweens.add({ targets: clerk, y: cy - 4, duration: 110, yoyo: !0 });
    W.say = SAY0[Math.floor(Math.random() * SAY0.length)], sayText.active && sayText.setText(W.say);
  });
  if (g.reg) {
    W.add(h.add.image(OX + 424, OY + 226, GA.plateKey(h, GU.PLATE_COL[g.rank], g.rank)).setDepth(92.3));
    W.t(OX + 424, OY + 228, GU.RANKS[g.rank], "body", g.rank >= 6 ? "#ffd0d8" : "#2a1a10", { fontStyle: "bold" }, 92.5).setOrigin(0.5, 0.5);
  }
  // 말 (앞판에 놓인 종이)
  const ready = g.mine.filter((q) => GU.isReady(q) && GU.kindOf(q) !== "deliver");
  const say = W.say ?? (!g.reg ? "“처음 뵙는 분이네요. 등록부에 이름을 적어 주세요.”" : g.pick ? "“첫 의뢰를 마치셨네요. 길드 창고에서 하나 골라 가세요.”" : ready.length ? "“확인했습니다. 도장을 찍어 드릴게요.”" : GU.canRise(g) && g.duelWon !== g.rank && g.duelCd <= 0 ? "“명성이 찼어요. 결투장에서 시험관이 기다려요.”" : g.duelWon === g.rank ? "“이기셨다면서요. 결투장에서 두루마리를 고르세요.”" : g.mine.length ? ["“기한을 잊지 마세요.”", "“다치지 말고 오세요.”", "“좋은 의뢰는 따로 빼 두었어요.”", "“당신이 오면 홀이 조용해져요.”"][GU.trustLv(g, "clerk")] : "“의뢰는 저쪽 게시판에서 골라 오세요.”");
  W.img(OX + 70, OY + 280, ALB.parchKey(h, D.W - 140, 34, { seed: 53, tone: -0.03 }), 93);
  const sayText = W.t(OX + D.W / 2, OY + 291, say, "small", ALB.C.ink).setOrigin(0.5, 0);
  // ── 깔개 위 ──
  if (!g.reg) drawRegister(W, OX, OY, quill);
  else if (g.pick) drawPick(W, OX, OY);
  else drawPapers(W, OX, OY, ready);
  W.sel?.book && drawBook(W);
}
// 등록: 빈 등록 서류 → 깃펜을 누르면(서류를 눌러도) 이름을 적고 나무 명패를 받는다
function drawRegister(W, OX, OY, quill) {
  const h = W.h, x = OX + 178, y = OY + 162, w = 172, hh = 98;
  const im = W.img(x, y, GA.sheetKey(h, w, hh, 2), 92.2).setInteractive({ useHandCursor: !0 });
  W.t(x + w / 2, y + 14, "모험가 등록부", "body", INK, {}, 92.4).setOrigin(0.5, 0);
  for (const o of ALB.groove(h, x + 18, y + 32, w - 36, 92.4)) W.add(o);
  [["이름", 42], ["등급", 60]].forEach(([s, yy]) => W.t(x + 20, y + yy, s, "tiny", INK2, {}, 92.4));
  const ln = W.add(h.add.graphics().setDepth(92.4));
  ln.lineStyle(1, 0x8a6a3a, 0.8).lineBetween(x + 50, y + 53, x + w - 22, y + 53).lineBetween(x + 50, y + 71, x + w - 22, y + 71);
  W.add(h.add.image(x + w - 30, y + hh - 18, GA.sealKey(h, 0x2c4058, 9)).setDepth(92.4).setAlpha(0.25));
  h.tweens.add({ targets: quill, y: quill.y - 5, duration: 420, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  W.glow(quill.x + 4, quill.y - 18, 0xfff0c0, 1.4, 0.35, 92.5, 500);
  quill.setInteractive({ useHandCursor: !0 });
  const go = () => {
    if (W.busy) return;
    W.busy = 1;
    h.tweens.killTweensOf(quill);
    quill.setDepth(96);
    const name = W.t(x + 54, y + 41, "", "small", "#2a1a3a", {}, 92.6), rk = W.t(x + 54, y + 59, "", "small", "#2a1a3a", {}, 92.6);
    const A = "방랑 대장장이", Bt = "F급", seq = [];
    for (let i = 1; i <= A.length; i++) seq.push(() => name.setText(A.slice(0, i)));
    for (let i = 1; i <= Bt.length; i++) seq.push(() => rk.setText(Bt.slice(0, i)));
    h.tweens.add({ targets: quill, x: x + 52, y: y + 52, duration: 260, ease: "Cubic.easeOut" });
    seq.forEach((f, i) => h.time.delayedCall(300 + i * 75, () => {
      if (W.closed) return;
      f(), W.play("click", 0.35);
      const tt = i < A.length ? name : rk;
      quill.setPosition(tt.x + tt.width + 2, tt.y + 12 + (i % 2) * 2);
    }));
    h.time.delayedCall(300 + seq.length * 75 + 150, () => {
      if (W.closed) return;
      W.play("thud", 0.8), h.cameras.main.shake(70, 0.002);
      W.add(h.add.image(x + w - 30, y + hh - 18, GA.sealKey(h, 0x2c4058, 12)).setDepth(92.7));
      // 명패가 깔개 위로 미끄러져 온다
      const pl = W.add(h.add.image(W.clerk.x, W.clerk.y - 30, GA.plateKey(h, GU.PLATE_COL[0], 0)).setDepth(97).setScale(0.6));
      h.tweens.add({ targets: pl, x: OX + 424, y: OY + 226, scale: 1, angle: { from: -50, to: 0 }, duration: 620, delay: 250, ease: "Cubic.easeOut", onComplete: () => {
        W.play("block", 0.9);
        const g = st();
        (g.reg = 1), g.board.length || GU.refreshBoard(g), GU.log(g, "길드에 이름을 올림"), save();
        (W.busy = 0), (W.say = "“F급 나무 명패예요. 의뢰는 저쪽 게시판에서 골라 오세요.”"), W.render();
      } });
    });
  };
  im.on("pointerdown", go), quill.on("pointerdown", go);
}
// 첫 무기: 벨벳 위 셋 중 하나
function drawPick(W, OX, OY) {
  const h = W.h;
  GU.FIRST_WEAPONS.forEach((id, i) => {
    const it = K_.mkItem(id), x = OX + 190 + i * 74, y = OY + 208;
    W.add(h.add.ellipse(x, y + 24, 52, 12, 0x0a0604, 0.45).setDepth(92.1));
    const g = W.glow(x, y, 0xffd890, 1.9, 0.16, 92.2);
    const s = W.add(h.add.image(x, y, ALB.slotKey("alb", !1, it)).setScale(1.5).setDepth(92.3).setInteractive({ useHandCursor: !0 }));
    const ic = W.add(h.add.image(x, y, K_.albIcon(W.sc, it)).setScale(1.5).setDepth(92.5));
    W.t(x, y + 26, it.name, "small", "#f0d8a8", { dark: 1 }).setOrigin(0.5, 0);
    s.on("pointerover", () => (g.setAlpha(0.45), ic.setY(y - 2))), s.on("pointerout", () => (g.setAlpha(0.16), ic.setY(y)));
    s.on("pointerdown", () => {
      if (W.busy) return;
      W.busy = 1;
      W.play("buy"), W.play("block", 0.6);
      const fl = W.glow(x, y, 0xfff0c0, 2, 0.8, 97);
      h.tweens.add({ targets: fl, scale: 5, alpha: 0, duration: 420 });
      h.tweens.add({ targets: ic, y: y - 26, scale: 2.1, duration: 320, ease: "Back.easeOut" });
      h.time.delayedCall(620, () => {
        const g2 = st();
        (g2.pick = 0), K_.giveItem(it), save();
        (W.busy = 0), (W.say = `“${it.name}. 날은 무뎌도 쓸 만할 거예요.”`), W.render();
      });
    });
  });
}
// 맡은 의뢰서 (깔개 위 3×2)
function drawPapers(W, OX, OY, ready) {
  const h = W.h, g = st(), [sx, sy] = [OX + GA.DK.stamp[0], OY + GA.DK.stamp[1]];
  const stamp = W.add(h.add.image(sx, sy, GA.handStampKey(h)).setOrigin(0.5, 1).setDepth(92.6));
  ready.length && h.tweens.add({ targets: stamp, y: sy - 5, duration: 420, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  const two = g.mine.length > 3, PW = 76, PH = two ? 54 : 102;
  g.mine.slice(0, 6).forEach((q, i) => {
    const x = OX + 264 - (Math.min(3, g.mine.length) * 78 - 2) / 2 + (i % 3) * 78, y = OY + 157 + Math.floor(i / 3) * 55, w = PW, hh = PH, rd = GU.isReady(q), sty = GS.STYLE[q.client] ?? 0;
    const im = W.img(x - GS.PADX, y - GS.PADY, GS.paperKey(h, sty, w, hh, sty === 4 ? 1 : q.id % 6), 92.2).setInteractive({ useHandCursor: !0 });
    rd && GU.kindOf(q) !== "deliver" && W.glow(x + w / 2, y + hh / 2, 0xffe08a, 2.6, 0.3, 92.25, 600);
    const A = brush(W, (o) => W.add(o.setDepth(92.4)), w, hh), ab = {};
    for (const k of Object.keys(A)) ab[k] = A[k];
    ab.text = (tx, ty, st, o) => A.text(x + tx, y + ty, st, o), ab.img = (ix, iy, key) => A.img(x + ix, y + iy, key);
    GS.deskLayout(ab, q, { prog: `${q.have} / ${q.n}`, done: rd, due: q.due != null && !rd ? `${q.due}번` : "", late: q.due <= 1 });
    im.on("pointerover", () => im.setTint(0xfff4d8)), im.on("pointerout", () => im.clearTint());
    im.on("pointerdown", () => {
      if (W.busy) return;
      if (rd && GU.kindOf(q) !== "deliver") return void stampPaper(W, stamp, q, x + w / 2, y + hh / 2);
      { const k = GU.kindOf(q); W.say = k === "deliver" ? "“납품은 저쪽 감정대에서 받아요.”" : k === "hunt" ? `“${q.n - q.have}마리 남았네요. ${q.zname} 쪽이에요.”` : k === "urgent" ? `“${q.zname}이에요. 서둘러 주세요.”` : `“${q.zname} 어딘가예요. 조심하세요.”`; }
      W.play("click"), W.render();
    });
  });
  wantFoes(W, g.mine.filter((q) => GU.kindOf(q) !== "deliver" && q.mid).map((q) => q.mid));
}
// 도장: 들어 올렸다 쾅 → 밀랍 자국 → 접수원이 동전을 밀어 준다
function stampPaper(W, stamp, q, x, y) {
  const h = W.h;
  W.busy = 1;
  h.tweens.killTweensOf(stamp);
  stamp.setDepth(120);
  h.tweens.add({ targets: stamp, x, y: y - 26, scale: 1.4, duration: 230, ease: "Cubic.easeOut", onComplete: () => h.tweens.add({ targets: stamp, y: y + 12, scale: 1.05, duration: 80, ease: "Cubic.easeIn", onComplete: () => {
    W.play("thud", 1), W.play("block", 0.4), h.cameras.main.shake(90, 0.003);
    const seal = W.add(h.add.image(x, y, GA.sealKey(h, 0xa02a1a, 12)).setDepth(93));
    h.add.particles(x, y, "vx_px", { speed: { min: 20, max: 70 }, lifespan: 320, quantity: 10, emitting: !1, tint: [0xc84a3a, 0x8a1a10] }).setDepth(119).explode(10);
    h.tweens.add({ targets: stamp, y: y - 20, duration: 160 });
    const r = GU.complete(st(), q.id);
    const gifts = r.next ? [] : K_.rewardKeys(r.q).map((k) => K_.mkItem(k)).filter(Boolean);
    gifts.forEach((it) => K_.giveItem(it));
    h.time.delayedCall(260, () => {
      W.play("coinBig");
      r.gold && coins(W, W.clerk.x, W.clerk.y - 20, seal.x, seal.y, r.gold);
      r.gold && K_.gold(r.gold), save();
      // 덤: 물건이 계산대 위로 밀려 나온다
      gifts.forEach((it, gi) => { const ic = h.add.image(W.clerk.x, W.clerk.y - 20, K_.albIcon(W.sc, it)).setDepth(123); h.tweens.add({ targets: ic, x: OX0(W) + 250 + gi * 34, y: y + 46, scale: 1.4, duration: 420, ease: "Back.easeOut" }); h.time.delayedCall(820, () => h.tweens.add({ targets: ic, alpha: 0, y: "+=14", duration: 180, onComplete: () => ic.destroy() })); });
    });
    h.time.delayedCall(1150, () => ((W.busy = 0), (W.say = r.next ? "“다음 부탁이 적혀 있네요. 읽어 보세요.”" : `“${yt(r.gold)} 골드와 명성 ${r.fame}${gifts.length ? `, 그리고 ${gifts[0].name}` : ""}. 수고하셨어요.”`), W.render()));
  } }) });
}
const OX0 = () => Math.round((R_.ot - GA.DK.W) / 2);
export function coins(W, x0, y0, x1, y1, gold) {
  const h = W.h, n = Math.min(16, 4 + Math.floor(gold / 25));
  for (let i = 0; i < n; i++) {
    const c = h.add.image(x0 + (Math.random() - 0.5) * 16, y0, "icon_gold").setDepth(122);
    h.tweens.add({ targets: c, x: x1 + (Math.random() - 0.5) * 40, duration: 320 + i * 20, ease: "Linear" });
    h.tweens.add({ targets: c, y: y0 - 18 - Math.random() * 14, duration: 150, ease: "Cubic.easeOut", onComplete: () => h.tweens.add({ targets: c, y: y1 + 14 + Math.random() * 14, duration: 170 + i * 20, ease: "Bounce.easeOut" }) });
    h.time.delayedCall(760 + i * 14, () => h.tweens.add({ targets: c, alpha: 0, y: "+=8", duration: 160, onComplete: () => c.destroy() }));
  }
}
// ── 장부 (내 쪽): 왼쪽 명패와 이력, 오른쪽 손글씨 기록 ──
function drawBook(W) {
  const h = W.h, g = st(), B = GA.LG, x = Math.round((R_.ot - B.W) / 2), y = Math.round((R_.xt - B.H) / 2), D = 108;
  const veil = W.add(h.add.rectangle(0, 0, R_.ot, R_.xt, 0x080402, 0.55).setOrigin(0).setDepth(D - 1).setInteractive());
  veil.on("pointerdown", () => ((W.sel = null), W.play("click"), W.render()));
  W.img(x, y, GA.bookKey(h), D).setInteractive();
  const T = (a, b, s, sty = "small", col = INK, o = {}) => W.t(x + a, y + b, s, sty, col, o, D + 1);
  W.add(h.add.image(x + 62, y + 78, GA.plateKey(h, GU.PLATE_COL[g.rank], g.rank, 2)).setDepth(D + 1));
  T(62, 88, GU.RANKS[g.rank], "title", g.rank >= 6 ? "#ffd0d8" : "#2a1a10", { fontStyle: "bold" }).setOrigin(0.5, 0.5);
  T(108, 36, "방랑 대장장이", "body");
  T(108, 54, GU.nickOf(g) ?? `${GU.PLATE[g.rank]} 명패`, "small", INK2);
  for (const o of ALB.groove(h, x + 106, y + 72, 92, D + 1)) W.add(o);
  [["명성", yt(g.fame)], ["마친 의뢰", `${g.done}건`], ["출정", `${g.sorties}번`]].forEach(([a, b], i) => (T(108, 80 + i * 15, a, "tiny", INK2), T(198, 79 + i * 15, b, "small").setOrigin(1, 0)));
  const need = GU.nextNeed(g);
  if (need) {
    W.img(x + 26, y + 142, ALB.gaugeKey(h, 172, Math.min(1, g.fame / need)), D + 1);
    T(26, 152, `${GU.RANKS[g.rank + 1]}급`, "tiny", INK2), T(198, 152, `${yt(g.fame)} / ${yt(need)}`, "tiny", INK2).setOrigin(1, 0);
  }
  for (const o of ALB.groove(h, x + 24, y + 172, 176, D + 1)) W.add(o);
  T(26, 180, "맡은 의뢰", "tiny", INK2);
  T(198, 180, `${g.mine.length} / ${GU.slotsOf(g)}`, "tiny", INK2).setOrigin(1, 0);
  g.mine.slice(0, 4).forEach((q, i) => ((() => { const t = T(26, 194 + i * 15, GU.title(q), "small"); t.width > 138 && t.setFontSize(8).setY(y + 196 + i * 15); })(), T(198, 194 + i * 15, `${q.have}/${q.n}`, "small", GU.isReady(q) ? "#2a6a2a" : INK2).setOrigin(1, 0)));
  // 오른쪽: 기록 (줄 친 종이에 손글씨)
  const gl = W.add(h.add.graphics().setDepth(D + 0.5));
  gl.lineStyle(1, 0x9a7a48, 0.35);
  for (let i = 0; i < 13; i++) gl.lineBetween(x + 238, y + 44 + i * 17, x + 406, y + 44 + i * 17);
  let row = 0;
  for (const l of g.log) {
    const n = wrapCount(h, l.s, 150, "tiny");
    if (row + n > 13) break;
    T(238, 32 + row * 17, `${l.n}`, "tiny", "#9a6a4a");
    const words = W.t(x + 256, y + 31 + row * 17, l.s, "tiny", INK, { wordWrap: { width: 150 }, lineSpacing: 7 }, D + 1);
    void words;
    row += n;
  }
}
