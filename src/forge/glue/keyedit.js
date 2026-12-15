// 조작 바꾸기 창 (2026-12-10): 행동마다 주 키 · 보조 키 칸. 칸을 누르고 새 키를 누르면 바뀐다 (겹치면 맞바꿈)
//   거점 설정 창 · 탐험 일시정지 설정 둘 다 이 창을 위에 띄운다. 열려 있는 동안 다른 키·클릭은 막는다
import * as ALB from "../albkit.js";
import * as K from "../keys.js";
import { R } from "./base.js";
import { APRI, APRI2, darkHead, darkPill } from "./inventory.js";

const D = 300; // 그리는 깊이 (설정 창 · 일시정지 위)
const RH = 15, CW = 50; // 줄 높이 · 키 칸 너비

export function openKeyEditor(sc, onClose) {
  if (sc._keyEd) return sc._keyEd;
  const objs = [], add = (o) => (o.setScrollFactor?.(0), objs.push(o), o);
  const W = R.GAME_W, Hh = R.GAME_H, PW = 448, PH = 300, px = Math.round((W - PW) / 2), py = Math.round((Hh - PH) / 2);
  let stopCap = null, waiting = null;
  const ed = { close: null, render: null };
  sc._keyEd = ed;
  // 열려 있는 동안: 키는 이 창만 (ESC = 닫기). 키 받는 중에는 keys.capture가 먼저 받는다
  const block = (e) => {
    if (K.capturing()) return;
    e.stopImmediatePropagation(), e.preventDefault();
    e.type === "keydown" && e.code === "Escape" && close();
  };
  window.addEventListener("keydown", block, !0), window.addEventListener("keyup", block, !0);
  const close = () => {
    if (ed.closed) return;
    ed.closed = !0;
    stopCap?.();
    window.removeEventListener("keydown", block, !0), window.removeEventListener("keyup", block, !0);
    for (const o of objs) o.destroy();
    sc._keyEd = null;
    R.sound?.play?.("click");
    onClose?.();
  };
  sc.events.once("shutdown", close);
  ed.close = close;
  // 뒤를 덮는 판 (아래 창을 못 누르게)
  add(sc.add.rectangle(-480, -320, W + 960, Hh + 640, 0x060508, 0.6).setOrigin(0).setDepth(D).setInteractive());
  darkHead(sc, add, { x: px, y: py, w: PW, h: PH, title: "조작" }, D + 1);
  const cl = add(sc.add.image(px + PW - 18, py + 8, "alb_close").setOrigin(0).setDepth(D + 6).setInteractive({ useHandCursor: !0 }));
  cl.on("pointerover", () => cl.setTexture("alb_close_hov"));
  cl.on("pointerout", () => cl.setTexture("alb_close"));
  cl.on("pointerdown", () => close());
  // 두 단: 왼쪽 이동 · 전투 / 오른쪽 행동 · 창
  const L = K.ACTIONS.filter((a) => a.group === "이동" || a.group === "전투"), Rr = K.ACTIONS.filter((a) => !L.includes(a));
  const colW = (PW - 36) / 2;
  const dyn = [];
  const chip = (x, y, id, slot) => {
    const bg = add(sc.add.rectangle(x, y, CW, RH - 3, 0x060607, 0.75).setOrigin(0).setDepth(D + 3).setStrokeStyle(1, 0x5a5048).setInteractive({ useHandCursor: !0 }));
    const t = add(R.mkText(sc, x + CW / 2, y + 2, "", "tiny", "#f4e6d0", ALB.darkStyle).setOrigin(0.5, 0).setDepth(D + 4));
    const me = { id, slot, bg, t };
    bg.on("pointerover", () => waiting !== me && bg.setStrokeStyle(1, 0xf0c860));
    bg.on("pointerout", () => waiting !== me && bg.setStrokeStyle(1, 0x5a5048));
    bg.on("pointerdown", (p) => {
      if (waiting) return;
      if (p.rightButtonDown()) return K.clearSlot(id, slot), R.sound?.play?.("click"), paint();
      R.sound?.play?.("click");
      waiting = me;
      paint();
      stopCap = K.capture((code) => {
        stopCap = null;
        waiting = null;
        code && K.assign(id, slot, code) && R.sound?.play?.("coin");
        paint();
      });
    });
    dyn.push(me);
  };
  const col = (list, x0, y0) => {
    let y = y0, grp = null;
    for (const a of list) {
      if (a.group !== grp) {
        grp = a.group;
        add(R.mkText(sc, x0, y + 1, grp, "tiny", APRI2, ALB.darkStyle).setDepth(D + 2));
        y += RH - 2;
      }
      add(sc.add.rectangle(x0 - 3, y - 1, colW + 2, RH - 1, 0xffffff, 0.03).setOrigin(0).setDepth(D + 2));
      add(R.mkText(sc, x0 + 2, y + 2, a.name, "tiny", APRI, ALB.darkStyle).setDepth(D + 3));
      chip(x0 + colW - CW * 2 - 6, y, a.id, 0);
      chip(x0 + colW - CW - 2, y, a.id, 1);
      y += RH;
    }
    return y;
  };
  col(L, px + 16, py + 36);
  const yR = col(Rr, px + 22 + colW, py + 36);
  // 고정 키 (바꿀 수 없음)
  add(R.mkText(sc, px + 22 + colW, yR + 4, "고정", "tiny", APRI2, ALB.darkStyle).setDepth(D + 2));
  [["메뉴 · 닫기", "Esc"], ["발판 내려가기", null]].forEach(([nm, k], i) => {
    const y = yR + 4 + (RH - 2) + i * RH, x0 = px + 22 + colW;
    add(R.mkText(sc, x0 + 2, y + 2, nm, "tiny", APRI2, ALB.darkStyle).setDepth(D + 3));
    const t = add(R.mkText(sc, x0 + colW - 6, y + 2, "", "tiny", "#bcb0a0", ALB.darkStyle).setOrigin(1, 0).setDepth(D + 3));
    dyn.push({ fixed: t, text: () => k ?? `${K.keyName("down")} + ${K.keyName("jump")}` });
  });
  // 기본값으로 · 닫기
  const by = py + PH - 26;
  darkPill(sc, add, px + PW / 2 - 150, by, 130, "기본값으로", () => (stopCap?.(), K.resetAll(), R.sound?.play?.("coin"), paint()), { depth: D + 3 });
  darkPill(sc, add, px + PW / 2 + 20, by, 130, "닫기", () => close(), { depth: D + 3 });
  // 칸 글 다시 쓰기 (기다리는 칸은 깜박이는 점)
  let blink = 0;
  function paint() {
    if (ed.closed) return;
    for (const c of dyn) {
      if (c.fixed) { c.fixed.setText(c.text()); continue; }
      const w = waiting === c, code = K.binding(c.id)[c.slot];
      c.t.setText(w ? (blink ? "· · ·" : "") : code ? K.codeName(code) : "—").setColor(w ? "#ffe08a" : code ? "#f4e6d0" : "#6a625a");
      c.bg.setStrokeStyle(1, w ? 0xf0c860 : 0x5a5048).setFillStyle(w ? 0x2a2010 : 0x060607, 0.75);
    }
  }
  ed.render = paint;
  const tm = sc.time.addEvent({ delay: 380, loop: !0, callback: () => waiting && ((blink ^= 1), paint()) });
  objs.push({ destroy: () => tm.remove() });
  paint();
  return ed;
}
