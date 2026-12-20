// 창 바깥 빈 곳인가 (12/20 · 터치): 열려 있는 창의 조각이 하나도 없는 자리를 누르면 창을 닫는다 (touch.js)
import { anchorPt } from "./view.js";

const PAD = 5; // 창 끝을 살짝 벗어나 누른 것은 안쪽으로 본다
// 화면 전체를 덮는 어둠 · 누름막은 창이 아니다 (그림으로 된 전체 화면 장면은 창이다)
const cover = (o, w, h) => w >= 600 && h >= 330 && /^(Rectangle|Zone|Graphics)$/.test(o.type);

function covers(o, g) {
  if (!o.visible || !(o.alpha > 0.04)) return !1;
  if (o.__anc != null && o.__anc !== 4) return !1; // 화면 끝에 붙은 HUD 조각
  if (o.type === "Container") return o.list.some((q) => covers(q, g));
  let b = null;
  if (o.type === "Graphics") {
    const e = o.__ext; // view.js가 적어 둔 칠한 자리
    if (!e) return !1;
    const m = o.getWorldTransformMatrix(), p = m.transformPoint(e[0], e[1]), q = m.transformPoint(e[2], e[3]);
    b = { x: p.x, y: p.y, right: q.x, bottom: q.y, width: q.x - p.x, height: q.y - p.y };
  } else b = o.getBounds?.();
  if (!b || cover(o, b.width, b.height)) return !1;
  const p = anchorPt(o, b.x, b.y), q = anchorPt(o, b.right, b.bottom);
  return g.x >= p.x - PAD && g.x <= q.x + PAD && g.y >= p.y - PAD && g.y <= q.y + PAD;
}

// 지금 열린 창을 그리는 장면과, 그 안에서 창 조각을 고르는 기준
function uiOf(sm) {
  const bag = sm.getScene("FrBagUI");
  if (bag?.frBag) return [bag, () => !0];
  if (sm.isActive("Run") || sm.isPaused("Run")) return [sm.getScene("Hud"), () => !0];
  const k = sm.isActive("Hub") ? "Hub" : sm.isActive("Title") ? "Title" : "";
  return k && [sm.getScene(k), (o) => o.scrollFactorX === 0 && o.depth >= 198];
}

// g = 게임 좌표 (가운데 카메라 기준)
export function outside(sm, g) {
  const u = g && uiOf(sm);
  if (!u?.[0]?.children) return !1;
  const L = u[0].children.list.filter(u[1]);
  return L.length > 0 && !L.some((o) => covers(o, g));
}
