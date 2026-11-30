// 사람형 적 (2026-11-30): 승급 시험관 6명 · 무법자 4명 — 내 무기와 회피를 쓰는 1대1 상대
//   그림: 게임 속 사람(char.js)의 몸을 그대로 쓰고 자세와 무기만 새로 (64×48, 발 = 맨 아래 줄)
//   행동: bkit 틀 (읽기 → 고르기 → 예고 → 타격 → 빈틈). 방패 막기 · 창 간격 · 쌍검 구르기 · 도끼 내려찍기 · 마법 검
import { register, SPECS } from "./core.js";
import { read, choose, armor, delay, ready, cool } from "./bkit.js";
import { charFrame, charOutline } from "../char.js";

const DT = 1 / 60;
let HT = null;
export const bindHumans = (ht) => (HT = ht);
const HAND = { down: [1, 7], low: [3, 6], fwd: [6, 2], back: [-4, 5], up: [2, -6], reach: [7, -1], cast: [7, -3] };
const FW = 72, FH = 52, OX = 20, OY = 20;
const STEEL = [0xf0ece4, 0xc4c0b8, 0x8a8680, 0x4e4a48], WOODC = [0xb8834e, 0x8a5a32, 0x5a3a20], GOLDC = [0xffe08a, 0xd0a040, 0x80601c];

// ── 자세표: [팔, 뒷팔, 몸 기울기, 내림, 뒷발, 앞발, 무기 각도(도, 0=앞 -90=위)] ──
const P = (arm, barm, lean, dy, bl, fl, ang, o = {}) => ({ arm, barm, lean, dy, bl, fl, ang, cape: o.cape ?? 1 + Math.abs(lean), ...o });
const ANIM = {
  idle: [8, 6], move: [6, 11], alert: [3, 8, !1], taunt: [6, 7, !1],
  wind: [4, 12, !1], atk: [4, 18, !1], wind2: [3, 13, !1], atk2: [4, 18, !1], wind3: [4, 11, !1], atk3: [4, 16, !1],
  heavyW: [6, 9, !1], heavy: [4, 15, !1], stuck: [4, 5, !1], lungeW: [4, 9, !1], lunge: [3, 12, !1], rec: [3, 11, !1],
  roll: [5, 15, !1], block: [4, 6], bash: [4, 16, !1], cast: [6, 11, !1], leapW: [4, 9, !1], leap: [3, 10, !1], hop: [4, 13, !1],
  hurt: [2, 14, !1], stagger: [4, 5, !1], down: [5, 5, !1], tired: [4, 5],
};
const mixN = (a, b, t) => a + (b - a) * t;
function pose(nm, k, n, two) {
  const t = k / Math.max(1, n - 1), ph = (k / n) * Math.PI * 2, br = Math.round(Math.sin(ph) * 0.6 + 0.4);
  switch (nm) {
    case "idle": return P("low", "fwd", 0, br, [-3, 0], [3, 0], -28 + Math.sin(ph) * 3, { cape: 1 + (k % 3) });
    case "move": return [P("low", "fwd", 1, 0, [-3, 0], [3, 1], -20), P("low", "fwd", 1, -1, [-2, 1], [2, 0], -18), P("low", "fwd", 1, 0, [0, 2], [0, 0], -16), P("low", "fwd", 1, 0, [3, 1], [-3, 0], -20), P("low", "fwd", 1, -1, [2, 0], [-2, 1], -22), P("low", "fwd", 1, 0, [0, 0], [0, 2], -20)][k];
    case "alert": return P(k ? "up" : "low", "down", -k * 0.5, k === 1 ? -1 : 0, [-3, 0], [3, 0], -30 - k * 30);
    case "taunt": return P(k % 2 ? "reach" : "fwd", "down", k % 2 ? 0 : -1, 0, [-3, 0], [3, 0], k % 2 ? 0 : -20);
    case "wind": return P(k < 1 ? "low" : "back", "fwd", -Math.round(mixN(0, 2, t)), k > 1 ? 1 : 0, [-4, 0], [3, 0], mixN(-30, -215, t));
    case "atk": return [P("fwd", "back", 2, 1, [-4, 0], [4, 0], -60), P("reach", "back", 3, 1, [-5, 0], [5, 0], 0, { tr: 1 }), P("reach", "back", 3, 1, [-5, 0], [5, 0], 22), P("low", "back", 2, 1, [-4, 0], [4, 0], 42)][k];
    case "wind2": return P(k ? "up" : "low", "back", -1, 0, [-3, 0], [3, 0], mixN(20, -130, t));
    case "atk2": return [P("up", "back", 1, 0, [-4, 0], [4, 0], -100), P("reach", "back", 3, 1, [-5, 0], [5, 0], -10, { tr: 1 }), P("fwd", "back", 3, 2, [-5, 0], [5, 0], 55), P("low", "back", 2, 1, [-4, 0], [4, 0], 70)][k];
    case "wind3": return P("back", "reach", -2, Math.round(mixN(0, 2, t)), [-5, 0], [4, 0], mixN(-100, -185, t));
    case "atk3": return [P("low", "up", 2, 2, [-5, 0], [4, 0], 150), P("reach", "back", 3, 1, [-6, 0], [6, 0], 10, { tr: 1 }), P("up", "back", 2, 0, [-5, 0], [5, 0], -60, { tr: 1 }), P("up", "back", 0, 0, [-4, 0], [4, 0], -100)][k];
    case "heavyW": return P(k < 2 ? "low" : "up", k < 2 ? "low" : "up", -Math.min(3, k), k > 3 ? 1 : 0, [-4, 0], [3, 0], mixN(-20, -150, Math.min(1, t * 1.3)) + (k > 3 ? ((k % 2) - 0.5) * 6 : 0));
    case "heavy": return [P("up", "up", 1, 0, [-4, 0], [4, 0], -80, { tr: 1 }), P("reach", "reach", 3, 2, [-6, 0], [5, 0], 10, { tr: 1 }), P("fwd", "fwd", 3, 4, [-6, 0], [5, 0], 62, { squash: 1 }), P("fwd", "fwd", 3, 4, [-6, 0], [5, 0], 64, { squash: 1 })][k];
    case "stuck": return P("fwd", "fwd", 2 + (k % 2), 4 - (k === 3 ? 1 : 0), [-6, 0], [4, 0], 64, { squash: 1 });
    case "lungeW": return P("back", "reach", -Math.round(mixN(1, 3, t)), Math.round(mixN(1, 3, t)), [-6, 0], [2, 0], two ? -4 : mixN(-20, -4, t), { pull: t * 7 });
    case "lunge": return P("reach", "back", 4, 2, [-8, 0], [7, 0], 0, { tr: 1, push: 4 });
    case "rec": return P(["low", "low", "down"][k], "down", 2 - k, 1, [-4, 0], [4, 0], [50, 30, 0][k]);
    case "roll": return [P("down", "down", 4, 4, [-3, 2], [3, 2], 30, { squash: 1 }), P("down", "down", 3, 7, [-2, 4], [2, 4], 60, { squash: 2 }), P("down", "down", 0, 8, [-1, 4], [1, 4], 120, { squash: 2 }), P("down", "down", 2, 7, [-2, 4], [3, 3], 30, { squash: 2 }), P("low", "down", 1, 2, [-3, 0], [3, 0], 0)][k];
    case "block": return P("back", "reach", -1, 2 + (k % 2 ? 0 : 0), [-4, 0], [3, 0], -100, { guard: 1 });
    case "bash": return [P("back", "fwd", -1, 1, [-5, 0], [2, 0], -110, { guard: 1 }), P("back", "reach", 4, 1, [-7, 0], [6, 0], -120, { guard: 2, tr: 2 }), P("back", "reach", 4, 1, [-7, 0], [6, 0], -120, { guard: 2 }), P("low", "fwd", 2, 1, [-4, 0], [4, 0], -60, { guard: 1 })][k];
    case "cast": return P(k < 3 ? "up" : "cast", "up", k < 3 ? -1 : 2, k < 3 ? -1 : 1, [-3, 0], [3, 0], k < 3 ? -100 : -20, { orb: k < 4 ? 1 + k : 0 });
    case "leapW": return P("up", "up", 2, Math.round(mixN(2, 6, t)), [-4, 1], [3, 1], -130, { squash: t > 0.5 ? 1 : 0 });
    case "leap": return [P("up", "up", -1, -2, [-3, 5], [2, 3], -140), P("up", "up", 1, -1, [-4, 4], [3, 4], -110), P("reach", "reach", 3, 0, [-5, 2], [4, 2], -30, { tr: 1 })][k];
    case "hop": return [P("low", "down", 1, 3, [-3, 0], [3, 0], -20), P("low", "up", -2, -2, [-2, 3], [4, 3], -40), P("low", "up", -2, -1, [-2, 2], [4, 2], -40), P("low", "fwd", 0, 2, [-4, 0], [3, 0], -25)][k];
    case "hurt": return P("back", "up", -2 + k, 1, [-1, 0], [2, 1], -150 + k * 30, { cape: 4 });
    case "stagger": return P("back", "up", [-3, -3, -2, -1][k], [1, 2, 2, 1][k], [-4, 0], [4, k === 1 ? 2 : 0], -190 + k * 20, { cape: 4 });
    case "down": return k === 0 ? P("back", "up", -3, 2, [-3, 2], [4, 3], -170) : k < 3 ? P("down", "back", -3, 7, [2, 1], [6, 2], 40, { squash: 2 }) : P("low", "down", k === 3 ? 3 : 1, k === 3 ? 5 : 2, [-4, 0], [3, 0], 20, { squash: k === 3 ? 1 : 0 });
    case "tired": return P("down", "low", 3, 3 + (k % 2), [-4, 0], [4, 0], 70, { cape: 1 });
  }
  return P("low", "down", 0, 0, [-2, 0], [2, 0], 0);
}
function draw(W, look, weapon) {
  return (nm, k, n) => {
    const b = new HT(32, 32), A = pose(nm, k, n, weapon === "spear");
    charFrame(b, A, { hair: "brown", beard: 1, ...look }, "npc");
    charOutline(b);
    b.rimLight?.(0xffe8c8, 0.18);
    const out = new Uint32Array(FW * FH);
    const put = (x, y, c, a = 255) => { x = Math.round(x), y = Math.round(y); x >= 0 && y >= 0 && x < FW && y < FH && (out[y * FW + x] = ((a << 24) | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0); };
    const hx = OX + 19 + A.lean + HAND[A.arm][0] + (A.push ?? 0) - (A.pull ?? 0), hy = OY + 16 + A.dy + HAND[A.arm][1], bx = OX + 13 + A.lean + HAND[A.barm][0], by = OY + 16 + A.dy + HAND[A.barm][1];
    const th = (A.ang * Math.PI) / 180, ux = Math.cos(th), uy = Math.sin(th), nx = -uy, ny = ux;
    const seg = (x, y, from, to, half, col) => { for (let s = from; s <= to; s += 0.5) for (let q = -half; q <= half; q += 0.5) put(x + ux * s + nx * q, y + uy * s + ny * q, col(s, q)); };
    const blade = (x, y, len, half = 1) => { seg(x, y, -3, -1, 0.5, () => WOODC[2]); seg(x, y, -0.5, 0.5, 2.4, () => GOLDC[1]); seg(x, y, 1, len, half, (s, q) => (s > len - 1.5 && Math.abs(q) > 0.4 ? STEEL[3] : q < 0 ? STEEL[0] : q > 0.4 ? STEEL[2] : STEEL[1])); };
    const weap = (front) => {
      if (weapon === "sword" || weapon === "magic") { if (front) { blade(hx, hy, 16, 1); if (weapon === "magic") for (let s = 2; s < 16; s += 2) put(hx + ux * s + nx * ((s >> 1) % 2 ? 1.6 : -1.6), hy + uy * s + ny * ((s >> 1) % 2 ? 1.6 : -1.6), 0x7ad0ff); } }
      else if (weapon === "shield") { front && blade(hx, hy, 14, 1); }
      else if (weapon === "dual") front ? blade(hx, hy, 11, 0.8) : ((x0) => blade(x0, by, 10, 0.8))(bx);
      else if (weapon === "spear") { if (front) { seg(hx, hy, -13, 18, 0.6, (s, q) => (q < 0 ? WOODC[0] : WOODC[1])); seg(hx, hy, 18, 25, 0, () => STEEL[1]); for (let s = 18; s <= 26; s += 0.5) { const w = s < 21 ? (s - 18) * 0.8 : (26 - s) * 0.5; for (let q = -w; q <= w; q += 0.5) put(hx + ux * s + nx * q, hy + uy * s + ny * q, q < 0 ? STEEL[0] : STEEL[2]); } } }
      else if (weapon === "axe") { if (front) { seg(hx, hy, -6, 18, 0.8, (s, q) => (q < 0 ? WOODC[0] : WOODC[2])); for (let s = 11; s <= 19; s += 0.5) { const w = 6 - Math.abs(s - 15) * 0.35; for (let q = 0.5; q <= w; q += 0.5) put(hx + ux * s + nx * q, hy + uy * s + ny * q, q > w - 1.2 ? STEEL[0] : q > 3 ? STEEL[1] : STEEL[3]); for (let q = -0.5; q >= -w * 0.45; q -= 0.5) put(hx + ux * s + nx * q, hy + uy * s + ny * q, STEEL[2]); } } }
    };
    const shieldD = () => { const r = A.guard ? 8 : 6.5, sx = A.guard === 2 ? bx + 9 : A.guard ? bx + 5 : bx + 1, sy = A.guard ? OY + 19 + A.dy : by - 1, rx = A.guard ? 5 : 4; for (let j = -r; j <= r; j++) for (let i = -rx; i <= rx; i++) { const d = Math.hypot(i / rx, j / r); if (d > 1.02) continue; put(sx + i, sy + j, d > 0.86 ? STEEL[i + j < 0 ? 1 : 3] : d < 0.22 ? STEEL[0] : (i > 0) !== (j > 0) ? look.shield?.[0] ?? 0x2c4a7a : look.shield?.[1] ?? 0xc8b890); } };
    weap(!1);
    weapon === "shield" && !A.guard && shieldD();
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = b.buf[y * 32 + x]; if (v >>> 24) out[(y + OY) * FW + x + OX] = v; }
    weap(!0);
    weapon === "shield" && A.guard && shieldD();
    // 손 덧그리기 (무기 위에)
    nm !== "roll" && !A.lying && (put(hx, hy, 0xd8a880), put(hx - 1, hy, 0xc09068), put(hx, hy + 1, 0xb08058));
    if (A.orb) { const col = look.orb ?? 0x7ad0ff; for (let j = -A.orb; j <= A.orb; j++) for (let i = -A.orb; i <= A.orb; i++) Math.hypot(i, j) <= A.orb && put(bx + 4 + i, by - 5 + j, Math.hypot(i, j) < A.orb * 0.5 ? 0xffffff : col); }
    return { W: FW, H: FH, rgba: () => out };
  };
}
// ── 행동 ──
function brainOf(S) {
  return function* (e, A) {
    const M = e.fz.mem;
    const puff = (n = 3) => A.burst("dust", -6, -1, n, 0xc8c0a0);
    const spd = () => (M.rage ? 1.25 : 1) * (S.tempo ?? 1);
    e.invulnerable = () => (M.iv ?? 0) > e.life;
    function* swing(anim, fps, dash, fw, fh, mult, knock, fx, o = {}) {
      A.once(anim, fps * spd()), armor(e, 0.28);
      e.body.vx = e.facing * dash;
      puff(2), A.sound(o.snd ?? "swing", o.vol ?? 0.6);
      let hit = !1;
      for (let t = 0; t < (o.win ?? 0.17); t += DT) { !hit && A.melee(fw, fh, mult, { knock, el: o.el, st: o.st }) && ((hit = !0), A.burst("spark", 18, -14, 6, 0xfff0c0)); yield 0; }
      fx === "heavy" ? A.fxHeavy(16, -14, o.sc ?? 0.7, o.tint ?? 0xf0f0e0) : A.fxSlash(16, -14, o.sc ?? 0.7, o.tint ?? 0xf0f0e0);
      A.stop(0.6);
      return hit;
    }
    function* combo(c, n) {
      A.face(), A.stop(1), A.tele(0.28);
      yield A.once("wind", 13 * spd());
      if (c.pDash || A.chance(0.22)) yield* delay(e, A, "wind", 0.2);
      const r = S.reach;
      yield* swing("atk", 18, 220, r, 24, 0.62, 0.8, "slash");
      for (let i = 1; i < n; i++) {
        A.face();
        const h = i % 2;
        i === n - 1 && n > 2 && A.sound("bigTell", 0.4);
        yield A.once(h ? "wind2" : "wind3", (h ? 14 : 12) * spd());
        // 끝에 가서 한 박자 끌기 (같은 박자로 구르는 사람을 잡는다)
        i === n - 1 && A.chance(0.3) && (yield* delay(e, A, h ? "wind2" : "wind3", 0.18));
        yield* swing(h ? "atk2" : "atk3", 18, 180, r + 4, 26, i === n - 1 ? 0.85 : 0.6, i === n - 1 ? 1.3 : 0.9, h ? "heavy" : "slash");
      }
      A.stop(0.8);
      yield A.once("rec", 11) * (n >= 3 ? 1.6 : 1) + 0.1;
      cool(e, "combo", 0.6, 1.2);
    }
    function* heavy(c) {
      A.face(), A.stop(1), A.tele(0.6), A.sound("bigTell", 0.8);
      yield A.once("heavyW", 9 * spd());
      if (c.pDash || A.chance(0.3)) yield* delay(e, A, "heavyW", 0.26);
      A.face();
      yield* swing("heavy", 15, 260, S.reach + 12, 34, 1.5, 1.7, "heavy", { sc: 1.1, win: 0.22, vol: 0.9, snd: "swing" });
      A.sound("thud", 0.8), A.shake(3);
      e.host.fx.burst("chunk", e.cx + e.facing * 24, e.body.y - 2, 8, 0x8a7a60);
      yield A.once("stuck", 5) * 0.9;
      yield A.once("rec", 11) * 0.6;
      cool(e, "heavy", 3, 4.5);
    }
    function* lunge(c) {
      A.face(), A.stop(1), A.tele(0.45), A.sound("bigTell", 0.6);
      yield A.once("lungeW", 9 * spd());
      if (c.pDash || A.chance(0.2)) yield* delay(e, A, "lungeW", 0.2);
      A.face();
      const n = S.thrusts ?? 1;
      for (let i = 0; i < n; i++) {
        A.once("lunge", 12), armor(e, 0.4);
        e.body.vx = e.facing * (i ? 200 : 430);
        puff(5), A.sound("dash", 0.6);
        let hit = !1;
        for (let t = 0; t < 0.24; t += DT) { !hit && A.melee(S.reach + 14, 16, i === n - 1 ? 1.2 : 0.7, { knock: 1.2 }) && ((hit = !0), A.burst("spark", 24, -14, 8, 0xfff0c0)); yield 0; }
        A.stop(0.85);
        if (i < n - 1) (yield 0.1), A.face(), A.once("lungeW", 16), yield 0.16;
      }
      yield A.once("rec", 10) * 1.6;
      cool(e, "lunge", 2.4, 3.6);
    }
    // 구르기: 무적으로 파고들어 등 뒤로 (through) 또는 빠지기
    function* roll(through) {
      A.face();
      const dir = through ? e.facing : -e.facing;
      e.facing = dir;
      A.once("roll", 15), (M.iv = e.life + 0.3), A.sound("dash", 0.5), puff(4);
      for (let t = 0; t < 0.32; t += DT) { e.body.vx = dir * (through ? 340 : 280); yield 0; }
      A.stop(0.9), A.face();
      cool(e, "roll", 1.6, 2.8);
      if (through) { const c = read(e, A); if (c.d < 70) yield* combo(c, 2); }
    }
    function* guard() {
      A.face(), A.stop(1), A.play("block"), (M.block = 1), (M.hits = 0);
      const T = 0.7 + Math.random() * 0.7;
      for (let t = 0; t < T; t += DT) { A.face(), A.play("block"); const d = Math.abs(A.dx); d > 60 ? A.walk(Math.sign(A.dx), e.speed * 0.35) : A.stop(0.4), A.face(), A.play("block"); if (M.hits >= 2) break; yield 0; }
      M.block = 0;
      cool(e, "guard", 1.4, 2.4);
      // 막아 낸 뒤 방패로 밀치고 벤다
      if (Math.abs(A.dx) < 62 && (M.hits > 0 || A.chance(0.6))) {
        A.face();
        yield 0.1;
        yield* swing("bash", 16, 320, 24, 26, 0.5, 1.8, "heavy", { st: { type: "stun", chance: 1, dur: 0.35 }, snd: "block", sc: 0.8 });
        if (A.chance(0.6)) yield* combo(read(e, A), 2);
      }
    }
    function* cast() {
      const ice = A.chance(0.5), n = M.rage ? 5 : 3;
      A.face(), A.stop(1), A.tele(0.45), A.sound("magic", 0.6);
      yield A.once("cast", 11 * spd()) * 0.6;
      A.face();
      for (let i = 0; i < n; i++) {
        const p = A.p, ox = e.cx + e.facing * 14, oy = e.body.y - 22, a = Math.atan2(p.body.y - 14 - oy, p.cx - ox) + (i - (n - 1) / 2) * (ice ? 0.16 : 0.05);
        A.shoot({ sprite: ice ? "p_icicle" : "p_fire", speed: ice ? 260 : 220, life: 2, radius: 5 }, ox, oy, a, 0.5, { el: ice ? "ice" : "fire", st: ice ? { type: "chill", chance: 1, dur: 1.2, power: 0.3 } : { type: "burn", chance: 1, dur: 2, power: 0.12 } });
        ice || (yield 0.14);
      }
      yield A.once("rec", 11) * 1.2;
      cool(e, "cast", 2.6, 4);
    }
    function* leap() {
      A.face(), A.stop(1), A.tele(0.5), A.sound("bigTell", 0.8);
      yield A.once("leapW", 9 * spd());
      if (!A.ground) return void cool(e, "leap", 1);
      const dx = A.dx + (A.p.body.vx ?? 0) * 0.3;
      A.face(Math.sign(dx) || e.facing);
      e.body.vy = -360, (e.body.vx = Math.max(-360, Math.min(360, dx / 0.6)));
      A.once("leap", 6), armor(e, 1), A.sound("jump", 0.6);
      yield 0.06;
      for (let t = 0; t < 1.6 && !(A.ground && t > 0.12); t += DT) yield 0;
      A.stop(1), A.sound("thud", 1), A.shake(5), puff(10);
      A.melee(44, 30, 1.4, { knock: 1.6, up: 4 }), A.melee(30, 30, 1.2, { knock: 1.4, back: -30 });
      // 양쪽으로 번지는 땅울림 (뛰어서 피한다)
      for (const d of [-1, 1]) for (let i = 1; i <= 4; i++) e.host.time.delayedCall(i * 70, () => { if (e.dead) return; const x = e.cx + d * i * 26; e.host.fx.burst("chunk", x, e.body.y - 2, 4, 0x8a7a60); const p = e.host.player; !p.dead && Math.abs(p.cx - x) < 16 && Math.abs(p.body.y - e.body.y) < 10 && e.hit?.(0.6, !0, "phys", void 0, 1); });
      yield A.once("stuck", 5) * 1.1;
      yield A.once("rec", 11) * 0.6;
      cool(e, "leap", 4, 6);
    }
    function* hopBack() {
      const dir = -Math.sign(A.dx) || 1;
      A.once("hop"), armor(e, 0.2);
      if (A.ground) (e.body.vy = -210), (e.body.vx = dir * 230);
      e.facing = -dir;
      yield 0.06;
      for (let t = 0; !A.ground && t < 1.4; t += DT) yield 0;
      A.face(), cool(e, "hop", 1.4, 2.4);
    }
    // 반 걸음씩 간 보기
    function* stalk() {
      const T = 0.35 + Math.random() * 0.55;
      let side = A.chance(0.5) ? 1 : -1;
      for (let t = 0; t < T; t += DT) {
        const c = read(e, A), to = Math.sign(A.dx) || 1;
        if (c.pAtk && c.d < S.keep) break;
        A.play("move");
        c.d > S.keep + 26 ? A.walk(to, e.speed * 0.8) : c.d < S.keep - 18 ? (A.walk(-to, e.speed * 0.6), A.face()) : (A.walk(side * to, e.speed * 0.3), A.face());
        Math.random() < 0.02 && (side = -side);
        yield 0;
      }
    }
    for (;;) {
      if (!e.aggro) { A.play("idle"), A.stop(0.3); yield 0; continue; }
      if (!M.seen) { M.seen = 1; A.face(), A.stop(1); yield A.once(A.chance(0.5) ? "alert" : "taunt") + 0.2; continue; }
      if (!M.rage && e.hp < e.maxHp * 0.4) { M.rage = 1; A.face(), A.stop(1), armor(e, 0.8); A.sound("gobYell", 0.5); A.burst("rise", 0, -14, 10, S.col ?? 0xffa060); yield A.once("taunt", 9); continue; }
      const c = read(e, A);
      if (c.d > 170) { A.play("move"), A.walk(Math.sign(A.dx), e.speed * (c.d > 240 ? 1.25 : 1)); if (S.moves.includes("cast") && ready(e, "cast") && c.d < 320) yield* cast(); else if (S.moves.includes("leap") && ready(e, "leap") && c.d < 250) yield* leap(); yield 0; continue; }
      // 내가 휘두르는 중이면 피하거나 막는다
      if (c.pAtk && c.d < 60) {
        if (S.moves.includes("guard") && ready(e, "guard") && A.chance(0.6)) { yield* guard(); continue; }
        if (S.moves.includes("roll") && ready(e, "roll") && A.chance(S.rollP ?? 0.4)) { yield* roll(A.chance(0.65)); continue; }
        if (ready(e, "hop") && A.chance(0.22)) { yield* hopBack(); continue; }
      }
      const near = c.d < S.reach + 30, O = [];
      const add = (k, w) => S.moves.includes(k) && ready(e, k) && O.push([k, w]);
      near ? (add("combo", 3), add("heavy", 1.4), add("guard", 0.8), add("roll", 0.5)) : (add("lunge", 2.2), add("heavy", 0.6), add("cast", 1.3));
      add("leap", c.d > 70 ? 1.2 : 0.4), add("lunge", 0.7);
      O.push(["stalk", near ? 0.5 : 1.2]);
      c.pBack && near && O.push(["combo", 2]);
      let tot = 0;
      for (const o of O) (o[1] *= o[0] === M.last ? 0.35 : o[0] === M.last2 ? 0.7 : 1), (tot += o[1]);
      let r = Math.random() * tot, pick = O[0][0];
      for (const [k, w] of O) if ((r -= w) <= 0) { pick = k; break; }
      (M.last2 = M.last), (M.last = pick);
      if (pick === "combo") yield* combo(c, S.combo[0] + Math.floor(Math.random() * (S.combo[1] - S.combo[0] + 1)) + (M.rage ? 1 : 0));
      else if (pick === "heavy") yield* heavy(c);
      else if (pick === "lunge") yield* lunge(c);
      else if (pick === "guard") yield* guard();
      else if (pick === "roll") yield* roll(!0);
      else if (pick === "cast") yield* cast();
      else if (pick === "leap") yield* leap();
      else yield* stalk();
      if (M.rage && S.tire && ++M.n % 4 === 0) { A.play("tired"), A.stop(1); yield 1.2; }
      M.n = M.n ?? 0;
      yield 0.02;
    }
  };
}
void choose;
const STY = {
  shield: { w: "shield", reach: 24, keep: 52, combo: [2, 3], moves: ["combo", "guard", "lunge", "heavy"], col: 0x7aa0e0 },
  spear: { w: "spear", reach: 44, keep: 82, combo: [1, 2], moves: ["combo", "lunge", "roll"], thrusts: 2, rollP: 0.25, col: 0x8ad06a },
  dual: { w: "dual", reach: 20, keep: 46, combo: [3, 4], moves: ["combo", "roll", "lunge"], tempo: 1.2, rollP: 0.6, col: 0xe0a0ff },
  axe: { w: "axe", reach: 32, keep: 58, combo: [1, 2], moves: ["combo", "heavy", "leap"], tempo: 0.92, tire: 1, col: 0xff7a4a },
  magic: { w: "magic", reach: 28, keep: 80, combo: [2, 3], moves: ["combo", "cast", "roll", "lunge"], rollP: 0.5, col: 0x7ad0ff },
  master: { w: "sword", reach: 30, keep: 62, combo: [2, 4], moves: ["combo", "heavy", "lunge", "roll", "leap", "cast"], tempo: 1.12, thrusts: 2, rollP: 0.5, col: 0xffe08a },
};
// [id, 이름, 방식, 옷, 체력, 공격]
export const PEOPLE = [
  ["hm_e", "방패잡이 올라프", "shield", { body: 0x5a6270, trim: 0xb0a888, dark: 0x2c3038, helm: "helm", hair: "blond", beard: 2, shoulder: "plate", cape: 0x2c4468, shield: [0x2c4a7a, 0xc8b890] }, 60, 11],
  ["hm_d", "창잡이 시그룬", "spear", { body: 0x4a6a3c, trim: 0xd0b060, dark: 0x38301e, helm: "none", hair: "red", beard: 0, braid: !0, cape: 0x2e4426 }, 62, 12],
  ["hm_c", "쌍검 베르트", "dual", { body: 0x4a3a5a, trim: 0x9a8ab0, dark: 0x221c2a, helm: "hood", hair: "black", beard: 1, cape: 0x2a2036 }, 64, 12],
  ["hm_b", "큰 도끼 하콘", "axe", { body: 0x7a3826, trim: 0x3a2418, dark: 0x40301e, helm: "horns", hair: "red", beard: 2, shoulder: "fur", cape: 0x5a4a34 }, 78, 14],
  ["hm_a", "마법 검사 이솔데", "magic", { body: 0x2e4a7a, trim: 0xc0d8ff, dark: 0x1e2438, helm: "none", hair: "grey", beard: 0, braid: !0, cape: 0x22305a, orb: 0x7ad0ff }, 66, 13],
  ["hm_s", "길드장 그림발드", "master", { body: 0x38343c, trim: 0xe0b84a, dark: 0x1e1c20, helm: "none", hair: "grey", beard: 2, shoulder: "plate", cape: 0x6a1e1e }, 84, 14],
  ["hm_o1", "무법자 잿빛 로크", "dual", { body: 0x3a3a3a, trim: 0x8a2a22, dark: 0x1a1a1a, helm: "hood", hair: "black", beard: 1, cape: 0x241c1c }, 58, 12],
  ["hm_o2", "무법자 쇠턱 브란", "axe", { body: 0x5a4430, trim: 0x8a8078, dark: 0x2a2016, helm: "bandana", hair: "black", beard: 2, shoulder: "fur", cape: 0x3a2a1c }, 70, 13],
  ["hm_o3", "무법자 외눈 토르비", "spear", { body: 0x6a5a4a, trim: 0x3a2a20, dark: 0x2a241e, helm: "bandana", hair: "blond", beard: 1, cape: 0x3c3024 }, 60, 12],
  ["hm_o4", "무법자 검은 에이나르", "magic", { body: 0x2a2030, trim: 0xb06ae0, dark: 0x141018, helm: "hood", hair: "grey", beard: 2, cape: 0x1a1422, orb: 0xc07aff }, 62, 13],
];
// 엔진 정의 (main.js frRegisterWorld가 읽는다)
export const HUMANS = PEOPLE.map(([id, name, , , hp, atk], i) => ({ id, name, tpl: "kobold", sprite: "kobold", hp, atk, region: 2, type: "사람", tint: 0xffffff, scale: 0, drop: "", ord: i }));
for (const [id, , sty, look] of PEOPLE) {
  const S = STY[sty];
  register(id, {
    fw: FW, fh: FH, w: 14, h: 28, speed: sty === "dual" ? 135 : sty === "axe" ? 95 : 115, sight: 420, heavy: sty === "axe" ? 0.5 : 0.25,
    anims: ANIM,
    px: draw(0, look, S.w),
    brain: brainOf(S),
    // 방패: 앞에서 오는 공격을 막는다
    blocks: (e, C) => { const M = e.fz?.mem; if (!M?.block || (C.dir && Math.sign(C.dir) === e.facing)) return !1; M.hits = (M.hits ?? 0) + 1; return !0; },
  });
}
export const isHuman = (id) => /^hm_/.test(id);
export const specOf = (id) => SPECS[id];
