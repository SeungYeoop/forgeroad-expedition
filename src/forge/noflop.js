// 하는 일: 게임 안에서 오류가 하나 나도 화면이 영영 멈추지 않게 한다 — 그 조각만 건너뛰고 다음 장면(프레임)으로 넘어간다
const SEEN = new Map();
export function oops(where, e) {
  const k = where + "|" + (e?.message ?? e), n = (SEEN.get(k) ?? 0) + 1;
  SEEN.set(k, n);
  n <= 3 && console.error("[건너뜀] " + where, e);
}
// 한 조각만 지킨다: 오류면 fail()
export function safely(where, fn, fail) {
  try { return fn(); } catch (e) { oops(where, e); try { fail?.(); } catch (x) { oops(where + " 정리", x); } }
}
// Phaser는 한 프레임에서 오류가 나면 다음 프레임을 부르지 않는다 → 장면 갱신 · 그리기 · 프레임 전체를 따로 지킨다
export function installNoFlop(P, game) {
  const SP = P.Scenes.Systems.prototype, EV = P.Scenes.Events;
  SP.step = function (t, d) {
    const e = this.events, k = this.settings.key;
    try { e.emit(EV.PRE_UPDATE, t, d); } catch (x) { oops(k + " 준비", x); }
    try { e.emit(EV.UPDATE, t, d); } catch (x) { oops(k + " 예약·움직임", x); }
    try { this.sceneUpdate.call(this.scene, t, d); } catch (x) { oops(k + " 갱신", x); }
    try { e.emit(EV.POST_UPDATE, t, d); } catch (x) { oops(k + " 마무리", x); }
  };
  const render = SP.render;
  SP.render = function (r) { try { render.call(this, r); } catch (x) { oops(this.settings.key + " 그리기", x); } };
  const step = game.step;
  game.step = function (t, d) {
    try { step.call(this, t, d); } catch (x) { this.scene && (this.scene.isProcessing = !1); oops("프레임", x); }
  };
}
