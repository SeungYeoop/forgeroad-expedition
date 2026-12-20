// 하는 일: 완벽한 막기 · 완벽한 회피의 이펙트 (글자 없음). 그림은 픽셀로 한 번만 만들어 다시 쓴다
//   막기: 금빛 방패 호가 앞으로 튀어 나가고 네 갈래 섬광 · 충격 고리 · 앞으로 튀는 파편
//   회피: 지나온 자리에 달빛 잔상 셋 · 몸을 감아 도는 초승달 바람 · 흩어지는 빛줄기
// 쓰는 곳: glue/combat.js(guardPerfect) · glue/foes.js(dodgeHit)
import * as FXP from "./fxp.js";
const ADD = 1;

function tex(sc, key, w, h, f) {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  const g = c.getContext("2d");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = f(x + 0.5, y + 0.5);
    v && ((g.fillStyle = `rgba(${v[0]},${v[1]},${v[2]},${v[3] ?? 1})`), g.fillRect(x, y, 1, 1));
  }
  sc.textures.addCanvas(key, c);
  return key;
}
// 초승달 호: 바깥 원에서 어긋난 안쪽 원을 뺀다 (오른쪽이 볼록)
const arc = (cols) => (x, y) => {
  const r = Math.hypot(x - 6, y - 26), q = Math.hypot(x + 4, y - 26);
  if (r > 25 || q < 25.5) return null;
  const t = (25 - r) / Math.max(1, 25 - r + (q - 25.5));
  return t < 0.22 ? cols[0] : t < 0.55 ? cols[1] : t < 0.82 ? cols[2] : (x + y) & 1 ? cols[2] : null;
};
// 네 갈래 섬광
const flare = (x, y) => {
  const a = Math.abs(x - 24.5), b = Math.abs(y - 24.5), k = a * b, d = a + b;
  return d > 24 ? null : k < 1.2 || d < 3.5 ? [255, 255, 246] : k < 7 && d < 18 ? [255, 232, 150] : k < 15 && d < 11 ? [240, 178, 74] : null;
};
const shard = (x, y) => (Math.abs(y - 2.5) <= (x < 4 ? x * 0.55 : (12 - x) * 0.28) ? (y < 2.5 ? [255, 250, 220] : [240, 190, 90]) : null);
const line = (x) => [235, 246, 255, x / 18];

const put = (sc, key, x, y, o = {}) => {
  const s = sc.add.image(Math.round(x), Math.round(y), key).setDepth(o.d ?? 41).setAlpha(o.a ?? 1).setScale(o.s ?? 1, o.sy ?? o.s ?? 1).setAngle(o.ang ?? 0);
  o.add && s.setBlendMode(ADD);
  o.flip && s.setFlipX(!0);
  o.tint != null && s.setTint(o.tint);
  return s;
};
// 게임이 잠깐 멈추거나 느려져도 이펙트는 제 속도로 (장면 트윈)
const go = (sc, s, duration, to, ease = "Cubic.easeOut", delay = 0) => sc.tweens.add({ targets: s, duration, ease, delay, ...to, onComplete: () => s.destroy() });

export function perfectGuard(sc, p) {
  const f = p.facing, x = p.cx + f * 13, y = p.cy - 1;
  tex(sc, "pg_arc", 33, 52, arc([[255, 253, 232], [255, 222, 120], [214, 138, 44]]));
  tex(sc, "pg_flare", 49, 49, flare);
  tex(sc, "pg_shard", 12, 5, shard);
  // 방패 호 둘: 하나는 제자리에서 번쩍, 하나는 앞으로 밀려 나간다
  go(sc, put(sc, "pg_arc", x + f * 2, y, { flip: f < 0, s: 0.7 }), 260, { scaleX: 1.1, scaleY: 1.1, alpha: 0 }, "Quad.easeOut");
  go(sc, put(sc, "pg_arc", x + f * 4, y, { flip: f < 0, s: 0.8, add: 1, a: 0.9 }), 340, { x: x + f * 34, scaleX: 1.25, scaleY: 1.6, alpha: 0 });
  // 구운 pixelfx 섬광 · 고리 · 불티. 아직 안 왔으면 아래의 예전 그림
  if (FXP.play(sc, "core", "guard", x + f * 3, y + 24, { depth: 43, flip: f < 0 })) {
    p.body.onGround && sc.fx.burst("dust", p.cx - f * 6, p.body.y - 1, 6, 0xd8c8a0);
    return void sc.cameras.main.shake(90, 0.0035);
  }
  const fl = put(sc, "pg_flare", x + f * 3, y, { d: 43, s: 0.4, ang: 8 });
  sc.tweens.add({ targets: fl, scale: 1.35, angle: 0, duration: 70, ease: "Quad.easeOut", onComplete: () => go(sc, fl, 190, { scaleX: 1.9, scaleY: 0.05, alpha: 0.2 }, "Quad.easeIn") });
  go(sc, put(sc, "vx_ring", x, y, { add: 1, tint: 0xffe6a0, s: 0.2, d: 40 }), 300, { scale: 1.35, alpha: 0 });
  go(sc, put(sc, "vx_glow", x, y, { add: 1, tint: 0xffd070, s: 1.1, d: 39, a: 0.85 }), 260, { scale: 1.8, alpha: 0 });
  // 파편: 앞쪽 부채꼴로 튀고 떨어진다
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.1 + (Math.random() - 0.5) * 0.2, r = 30 + Math.random() * 26, dx = Math.cos(a) * r * f, dy = Math.sin(a) * r;
    go(sc, put(sc, "pg_shard", x + dx * 0.15, y + dy * 0.15, { d: 42, ang: (Math.atan2(dy, dx) * 180) / Math.PI, s: i % 3 ? 0.8 : 1.2 }), 260 + Math.random() * 160, { x: x + dx, y: y + dy + 7, scaleX: 0.3, scaleY: 0.4, alpha: 0.2 });
  }
  // 발밑 먼지 두 갈래
  p.body.onGround && sc.fx.burst("dust", p.cx - f * 6, p.body.y - 1, 6, 0xd8c8a0);
  sc.cameras.main.shake(90, 0.0035);
}

export function perfectDodge(sc, p) {
  const f = p.facing, x = p.cx, y = p.cy, sp = p.sprite;
  tex(sc, "pd_arc", 33, 52, arc([[246, 252, 255], [160, 206, 255], [84, 120, 224]]));
  tex(sc, "pd_line", 18, 1, line);
  // 지나온 자리의 달빛 잔상 (몸과 같은 장 · 뒤로 갈수록 늦게 옅어진다)
  if (sp?.texture?.key && sp.visible !== !1) for (let i = 0; i < 3; i++) {
    const g = sc.add.image(sp.x - f * (9 + i * 12), sp.y, sp.texture.key, sp.frame.name).setOrigin(sp.originX, sp.originY).setScale(sp.scaleX, sp.scaleY).setFlipX(sp.flipX).setDepth((sp.depth ?? 20) - 0.1 - i * 0.01);
    g.setTintFill([0xd8ecff, 0x8fb8ff, 0x6a7cf0][i]).setAlpha(0.72 - i * 0.16);
    go(sc, g, 360 + i * 90, { x: g.x - f * (4 + i * 5), alpha: 0 }, "Quad.easeIn");
  }
  // 몸을 감아 도는 초승달 둘
  const a1 = put(sc, "pd_arc", x, y, { d: 41, s: 0.65, ang: f > 0 ? 150 : 30 }), a2 = put(sc, "pd_arc", x, y, { d: 18, s: 0.8, add: 1, a: 0.8, ang: f > 0 ? -20 : 200 });
  go(sc, a1, 330, { angle: a1.angle + f * 170, scaleX: 1.05, scaleY: 0.95, alpha: 0 });
  go(sc, a2, 400, { angle: a2.angle + f * 150, scaleX: 1.3, scaleY: 1.1, alpha: 0 });
  // 퍼지는 고리 · 은은한 빛
  go(sc, put(sc, "vx_ring", x, y, { add: 1, tint: 0xb8d8ff, s: 0.25, sy: 0.18 }), 380, { scaleX: 1.25, scaleY: 0.9, alpha: 0 });
  go(sc, put(sc, "vx_glow", x, y, { add: 1, tint: 0x9cc4ff, s: 1, a: 0.8, d: 18 }), 320, { scale: 1.9, alpha: 0 });
  // 뒤로 흩어지는 빛줄기
  for (let i = 0; i < 7; i++) {
    const yy = y - 15 + i * 5 + Math.random() * 3, w = 0.7 + Math.random() * 1.1;
    go(sc, put(sc, "pd_line", x - f * (4 + Math.random() * 10), yy, { d: 40, flip: f < 0, s: w, sy: i % 3 ? 1 : 2, a: 0.9 }), 240 + Math.random() * 180, { x: x - f * (36 + Math.random() * 34), scaleX: 0.2, alpha: 0 });
  }
}
