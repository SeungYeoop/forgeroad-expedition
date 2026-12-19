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
  // 스크롤 막대 · 글쇠: 그 자리로 (부드럽게 to · 바로 set)
  S.set = (v) => ((S.target = null), (S.vel = 0), (S.v = v), apply());
  S.to = (v) => ((S.vel = 0), (S.target = clamp(v)));
  return S;
}

// 목록 그림 묶기: base줄이 맨 위인 것처럼 그려 둔 물체들(objs)을 box 안만 보이게 가리고, 굴린 만큼(v - base) 옮긴다
//   box {x, y, w, h} · o: rowPx 한 줄 높이 · hits 놓는 자리 네모들 · thumb {o 손잡이, y0, span, max}
//   돌려주는 것: shift(v) · mask. 가리개는 objs의 첫 물체가 사라질 때 같이 지운다
export function bindList(scene, objs, box, base, o) {
  const g = scene.make.graphics({ add: !1 }).setScrollFactor(0);
  g.fillStyle(0xffffff).fillRect(box.x, box.y, box.w, box.h);
  const mask = g.createGeometryMask();
  for (const q of objs) q.setMask?.(mask), (q.__gy = q.y);
  for (const r of o.hits ?? []) r.__gy = r.y;
  objs[0]?.once("destroy", () => g.destroy());
  const shift = (v) => {
    const d = Math.round((v - base) * o.rowPx), y1 = box.y + box.h;
    for (const q of objs) {
      if (!q.active) continue;
      q.y = q.__gy - d;
      if (!q.input) continue;
      const cy = q.y + (0.5 - q.originY) * q.displayHeight; // 가려진 줄은 눌리지 않게
      q.input.enabled = cy > box.y + 3 && cy < y1 - 3;
    }
    for (const r of o.hits ?? []) r.y = r.__gy - d;
    const t = o.thumb;
    t?.o.active && (t.o.y = Math.round(t.y0 + (t.span * v) / Math.max(1e-6, t.max)));
  };
  return { shift, mask };
}
