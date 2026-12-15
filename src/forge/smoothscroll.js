// 목록 부드럽게 굴리기: 위치(줄 단위 소수) · 휠 목표로 미끄러지기 · 손가락 끌기 · 놓으면 관성
//   onRow(i) = 정수 줄이 바뀔 때만 (목록을 다시 그린다) · onFrac(f) = 매 프레임 남은 소수만큼 옮겨 그린다
export function makeScroller(scene, o) {
  const S = { v: o.v ?? 0, i: null, target: null, vel: 0, held: !1, max: o.max ?? 0, rowPx: o.rowPx ?? 20, onRow: o.onRow, onFrac: o.onFrac, dead: !1 };
  const clamp = (v) => Math.max(0, Math.min(S.max, v));
  const apply = () => {
    S.v = clamp(S.v);
    const i = Math.floor(S.v + 1e-6), f = S.v - i;
    if (i !== S.i) ((S.i = i), S.onRow?.(i));
    S.onFrac?.(f);
  };
  const tick = (t, dms) => {
    if (S.dead || S.held) return;
    const dt = Math.min(0.05, dms / 1000);
    let moved = !1;
    if (S.target != null) {
      const d = S.target - S.v;
      if (Math.abs(d) < 0.01) (S.v = S.target), (S.target = null);
      else S.v += d * Math.min(1, dt * 14);
      moved = !0;
    } else if (Math.abs(S.vel) > 0.05) {
      S.v += S.vel * dt;
      S.vel *= Math.pow(0.04, dt); // 관성: 1초에 4%만 남게
      (S.v <= 0 || S.v >= S.max) && (S.vel = 0);
      moved = !0;
    } else S.vel = 0; // 멈춘 자리 그대로 (줄에 맞추지 않는다)
    moved && apply();
  };
  scene.events.on("update", tick);
  scene.events.once("shutdown", () => (S.dead = !0));
  S.kill = () => ((S.dead = !0), scene.events.off("update", tick));
  S.setMax = (m) => ((S.max = Math.max(0, m)), (S.v = clamp(S.v)), S.target != null && (S.target = clamp(S.target)));
  // 휠 · 화살 단추: 목표로 미끄러진다
  S.by = (d) => ((S.vel = 0), (S.target = clamp((S.target ?? S.v) + d)));
  // 손가락: 게임 좌표 픽셀만큼 (위로 끌면 아래 줄로)
  S.drag = (phase, dy = 0) => {
    if (phase === "start") return void ((S.held = !0), (S.target = null), (S.vel = 0), (S.t = performance.now()));
    if (phase === "move") {
      const now = performance.now(), dv = -dy / S.rowPx, dt = Math.max(0.008, (now - S.t) / 1000);
      S.t = now;
      S.vel = S.vel * 0.6 + (dv / dt) * 0.4;
      S.v += dv;
      return void apply();
    }
    S.held = !1;
    Math.abs(S.vel) < 0.8 && (S.vel = 0);
  };
  S.apply = apply;
  return S;
}
