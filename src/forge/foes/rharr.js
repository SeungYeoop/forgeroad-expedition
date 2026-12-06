// ④ 그래스메어 보스 · 늙은 엄니 하르 (그림 pharr.js) — 품질 계획 6-3
//   방: 안쪽 양옆에 낮은 돌담 둘(올라설 수 있다). 돌진하다 돌담에 박으면 금이 가고, 세 번째에 무너져 방이 넓어진다
//   1단계 (체력 100~55%)
//     돌진       : 앞발로 땅을 세 번 긁음(0.9) → 일직선 (빠름). 벽·돌담에 박으면 2초 박힘(피해 1.5배) — 피하기: 뛰어넘기 · 구르기 · 돌담 위
//     흙 뒤집기  : 고개를 땅에 박음(0.75) → 코로 흙을 퍼 올려 앞쪽 다섯 곳에 흙덩이 — 피하기: 물러나기(260px 밖) · 등 뒤로
//     창 뿌리기  : 갈기가 곤두서고 몸을 떪(0.8) → 등의 부러진 창 조각이 양옆으로 튐 — 피하기: 몸에 바짝 붙기 (조각은 머리 위로 넘어감)
//     뒷발       : 등 뒤에 붙으면 엉덩이를 듦(0.65) → 뒷발 차기 — 피하기: 앞으로 돌아가기
//   2단계 (55% 아래): 남은 돌담이 무너지고 들풀에 불이 붙는다
//     불붙은 들판: 7~9초마다 두 곳에서 연기(1.0) → 불길 3.5초 · 돌진이 지나간 자리에 불씨 · 돌진을 두 번 잇는다(되돌아 돌진 예고 0.65)
//     짓밟기     : 앞발을 높이 듦(0.7) → 앞 90px 땅울림 + 불꽃 — 피하기: 뛰기
//   무릎: 일정 피해마다 무릎 꿇고 2.5초 (bossroom.js) · 박힘·무릎 중에는 공격하지 않는다
import { register } from "./core.js";
import { pxHarr } from "./pharr.js";
import { DT, ready, cool, BURN, hop } from "./bkit.js";
import { BOSS_OF } from "../bossroom.js";

const ID = "gb_harr";
const W_HP = 3, W_W = 30, W_H = 46; // 돌담: 박힘 수 · 폭 · 높이
const room = (e) => e.host._br;
const phase = (e) => room(e)?.phase ?? 0;

// ── 돌담 그림: 마른 돌담(크고 작은 들돌을 흙 없이 쌓음) · 위에 이끼 · 금(0~2) · 무너진 돌무더기(3) ──
function wallTex(sc, st) {
  const key = `br_harrwall_${st}`;
  if (sc.textures.exists(key)) return key;
  const w = W_W + 6, h = W_H + 4, c = document.createElement("canvas");
  c.width = w, c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const hs = (a, b, s = 0) => { let v = (a * 374761393 + b * 668265263 + s * 2246822519) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const put = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; d[k] = (col >> 16) & 255, d[k + 1] = (col >> 8) & 255, d[k + 2] = col & 255, d[k + 3] = 255; };
  const STONE = [0x1c1a18, 0x34302a, 0x4a443c, 0x625a4e, 0x7c7262, 0x968a76, 0xb0a48c];
  const MOS = [0x16240e, 0x223a14, 0x34521c, 0x4a6a26];
  const ID_ = new Int16Array(w * h).fill(-1);
  // 돌 배치: 아래는 큰 돌, 위로 갈수록 작게. 무너짐(3)은 낮은 더미
  const top = st >= 3 ? h - 16 : 3, stones = [];
  let y = h - 1, row = 0;
  while (y > top) {
    const sh = st >= 3 ? 5 + Math.floor(hs(row, 1) * 3) : Math.max(6, 11 - row) + Math.floor(hs(row, 2) * 3);
    let x = 3 - Math.floor(hs(row, 3) * 6);
    while (x < w - 3) {
      const sw = 7 + Math.floor(hs(x, row, 4) * 9);
      stones.push({ x0: x, x1: Math.min(w - 3, x + sw), y0: Math.max(top, y - sh), y1: y, t: hs(x, row, 5) });
      x += sw + 1;
    }
    y -= sh + 1, row++;
  }
  // 무너짐: 더미 모양 (가운데가 높게)
  stones.forEach((s, i) => {
    const rx = (s.x1 - s.x0) / 2, ry = (s.y1 - s.y0) / 2, cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
    for (let yy = s.y0; yy <= s.y1; yy++)
      for (let xx = s.x0; xx <= s.x1; xx++) {
        const u = (xx - cx) / (rx + 0.5), v = (yy - cy) / (ry + 0.5);
        if (u * u * 0.6 + v * v * 0.6 + u * u * v * v * 0.9 > 0.95) continue; // 둥근 모서리
        if (st >= 3 && yy < h - 4 - (1 - Math.abs(xx - w / 2) / (w / 2)) * 12) continue;
        ID_[yy * w + xx] = i;
      }
  });
  for (let yy = 0; yy < h; yy++)
    for (let xx = 0; xx < w; xx++) {
      const i = ID_[yy * w + xx];
      if (i < 0) continue;
      const s = stones[i], up = ID_[(yy - 1) * w + xx] !== i, lf = ID_[yy * w + xx - 1] !== i, dn = ID_[(yy + 1) * w + xx] !== i, rt = ID_[yy * w + xx + 1] !== i;
      let lv = 3 + (s.t > 0.6 ? 1 : s.t < 0.25 ? -1 : 0);
      up || lf ? (lv += 2) : dn || rt ? (lv -= 2) : 0;
      hs(xx, yy, 7) > 0.85 && (lv -= 1);
      put(xx, yy, STONE[Math.max(0, Math.min(6, lv))]);
    }
  // 이끼: 맨 위 돌 윗면 + 틈새로 흘러내림
  for (let xx = 0; xx < w; xx++) {
    let yy = 0;
    while (yy < h && ID_[yy * w + xx] < 0) yy++;
    if (yy >= h) continue;
    const n = 1 + Math.floor(hs(xx, 9) * 3);
    for (let k = 0; k < n; k++) put(xx, yy + k, MOS[Math.min(3, 3 - k + (hs(xx, k) > 0.6 ? -1 : 0))]);
    hs(xx, 11) > 0.8 && put(xx, yy - 1, MOS[2]);
  }
  // 금: 단계마다 하나씩 (지그재그로 돌을 가로지름)
  for (let k = 0; k < Math.min(st, 2); k++) {
    let cx = 10 + k * 12 + Math.floor(hs(k, 3) * 6), cy = 6 + k * 8;
    for (let s = 0; s < 30 && cy < h - 2; s++) {
      put(cx, cy, 0x0c0a08), hs(cx, cy, k) > 0.5 && put(cx + 1, cy, 0x24201c);
      cy++, (cx += hs(s, k, 13) > 0.6 ? 1 : hs(s, k, 14) > 0.6 ? -1 : 0);
    }
  }
  // 바깥 외곽선 (가장 어두운 돌색)
  const o = new Uint8Array(w * h);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) d[(yy * w + xx) * 4 + 3] && (o[yy * w + xx] = 1);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (!o[yy * w + xx] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => o[(yy + b) * w + xx + a] && xx + a >= 0 && xx + a < w)) put(xx, yy, 0x0c0b0a);
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

// 방 손잡이: 돌담 만들기 · 매 프레임 충돌 · 무너뜨리기
function walls(sc, S) {
  if (S.walls) return S.walls;
  const b = S.rm.b;
  S.walls = [b.x0 + 110, b.x1 - 110].map((x) => ({ x, hp: W_HP, spr: sc.add.image(0, 0, wallTex(sc, 0)).setOrigin(0.5, 1).setDepth(9) }));
  return S.walls;
}
function hitWall(sc, S, w) {
  if (w.hp <= 0) return;
  w.hp--;
  const ox = S.ox ?? 0, x = ox + w.x, y = S.rm.b.y;
  sc.fx.burst("chunk", x, y - 24, 8, 0x7c7262);
  sc.fx.burst("dust", x, y - 6, 10, 0xb0a48c);
  sc.cameras.main.shake(220, 0.007);
  w.spr.setTexture(wallTex(sc, W_HP - w.hp >= 3 ? 3 : W_HP - w.hp));
  if (w.hp <= 0) crumble(sc, S, w);
}
function crumble(sc, S, w) {
  w.hp = 0;
  const ox = S.ox ?? 0, x = ox + w.x, y = S.rm.b.y;
  w.spr.setTexture(wallTex(sc, 3));
  sc.fx.burst("chunk", x, y - 20, 16, 0x625a4e);
  sc.fx.burst("dust", x, y - 10, 18, 0xb0a48c);
  sc.cameras.main.shake(320, 0.01);
}
const BOSS = {
  id: ID,
  name: "늙은 엄니 하르",
  phases: [0.55],
  spawnIn: 230, // 오른쪽 돌담 안쪽에서 나온다
  hp: 30, // 보통 몬스터의 몇 배 (봇 측정으로 맞춤: balance.js BOSS_TUNE)
  // 매 프레임 (방이 있는 동안): 돌담 그림 · 충돌
  tick(sc, S) {
    const W = sc.world, ws = walls(sc, S), b = S.rm.b, ox = S.ox ?? 0, gx = S.rm.gx;
    for (const w of ws) {
      w.spr.setPosition(Math.round(ox + w.x), b.y + 2);
      w.hp > 0 && W && (W.dyn ??= []).push({ on: 1, x0: gx + w.x - W_W / 2, x1: gx + w.x + W_W / 2, y0: b.y - W_H, y1: b.y });
    }
  },
  // 단계 1: 남은 돌담이 무너지고 들풀에 불이 붙는다
  phase(sc, e, n, S) {
    if (n !== 1) return;
    for (const w of walls(sc, S)) w.hp > 0 && crumble(sc, S, w);
    const b = S.rm.b, ox = S.ox ?? 0;
    for (let k = 0; k < 6; k++) sc.time.delayedCall(150 * k, () => sc.fx.burst("dust", ox + b.x0 + 80 + Math.random() * (b.x1 - b.x0 - 160), b.y - 4, 6, 0x3a2a20));
  },
  intro(sc, e) {
    e.fz && (e.fz.mem.intro = 1);
  },
  teardown(sc, S) {
    for (const w of S.walls ?? []) w.spr.destroy();
    S.walls = null;
  },
};
BOSS_OF.g1_0 = BOSS;

register(ID, {
  ...pxHarr,
  speed: 62, sight: 900, heavy: 1,
  damage(e, dmg) {
    return e.fz?.mem.stuck ? dmg * 1.5 : dmg;
  },
  // 들어감 · 단계 전환 동안: 제자리에서 울부짖음
  *brain(e, A) {
    const M = e.fz.mem, host = e.host, W = host.world;
    const dust = (n = 1, x = -30, col = 0x8a7058) => A.burst("dust", x, -2, n, col);
    const P2 = () => phase(e) >= 1;
    const S = () => room(e);
    // 들어감 / 전환: 울부짖음만
    if (host.bossIntro) {
      A.stop(1), A.face();
      yield A.once("roar");
      A.sound("bossRoar", 0.7), A.shake(3);
      while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
    }
    // 불씨: 지나간 자리
    const ember = (x) => P2() && A.zone(x, e.body.y, 36, 1.8, 0.15, { el: "fire" });
    // ── 돌진 ──
    function* charge(o = {}) {
      M.used = M.used ?? [];
      M.used.push(o.turn ? "charge2" : "charge");
      A.face(), A.stop(1);
      const tele = o.tele ?? (P2() ? 0.75 : 0.9);
      A.tele(tele);
      A.sound("snort", 0.8);
      if (o.turn) yield A.once("skid") + Math.max(0, tele - 0.4);
      else for (let k = 0; k < 3; k++) (A.once("scrape", 20), dust(3, 30), A.sound("dig", 0.4), yield tele / 3);
      const dir = e.facing, x0 = e.cx, sp = P2() ? 430 : 370;
      A.play("charge");
      A.sound("dash", 0.8);
      let hit = !1, wall = null, lastE = e.cx;
      for (let t = 0; t < 1.9; t += DT) {
        e.body.vx = dir * sp;
        !hit && A.melee(46, 56, 1.35, { knock: 1.3, back: -20 }) && ((hit = !0), A.shake(3), A.sound("heavyHit", 0.8));
        Math.random() < 0.5 && dust(1, -40);
        Math.abs(e.cx - lastE) > 150 && (ember(e.cx - dir * 30), (lastE = e.cx));
        // 돌담 · 방 벽
        const ws = S()?.walls ?? [], ox = S()?.ox ?? 0;
        wall = ws.find((w) => w.hp > 0 && Math.abs(ox + w.x - (e.cx + dir * 48)) < 20);
        if (wall || (A.ground && W.wallAhead(e.body, dir))) break;
        // 지나쳤다
        if ((e.cx - A.p.cx) * dir > 150 && (e.cx - x0) * dir > 200) break;
        yield 0;
      }
      const into = wall || W.wallAhead(e.body, dir);
      if (into) {
        // 박힘: 머리를 벽에 박고 버둥거림
        e.body.vx = -dir * 60;
        A.shake(5), A.sound("thud", 1), A.burst("chunk", 50, -30, 10, 0x7c7262);
        wall && S() && hitWall(host, S(), wall);
        M.stuck = 1;
        A.play("stuck");
        for (let t = 0; t < (P2() ? 1.6 : 2.1); t += DT) (A.stop(0.2), Math.random() < 0.2 && dust(1, 40), yield 0);
        yield A.once("pull");
        M.stuck = 0;
        A.face();
        return "wall";
      }
      // 미끄러져 멈춤
      A.play("skid");
      for (let t = 0; t < 0.4; t += DT) (A.stop(0.12), Math.random() < 0.6 && dust(1, 30), yield 0);
      return "pass";
    }
    // ── 흙 뒤집기 ──
    function* dig() {
      M.used.push("dig");
      A.face(), A.stop(1);
      A.tele(0.75);
      A.sound("dig", 0.6);
      yield A.once("digW");
      A.once("dig");
      yield 0.12;
      A.sound("swing", 0.7);
      // 흙덩이는 앞 90~260px에만 떨어진다: 몸에 바짝 붙거나(등 뒤 포함) 멀리 떨어지면 안전
      const ox = e.cx + e.facing * 70, oy = e.body.y - 20, g = 620;
      const ds = [96, 136, 176, 216, 254].map((d) => d + (Math.random() - 0.5) * 12);
      for (const d of ds) {
        const tx = e.cx + e.facing * d, T = 0.55 + d / 900;
        // 수명 = 날아가는 시간: 땅에 닿는 순간 사라진다 (꽂혀 남은 덩이에 맞지 않게)
        A.shoot({ sprite: "p_rock", speed: 0, gravity: g, life: T + 0.04, radius: 7 }, ox, oy, 0, 0.75, {
          opts: { vx: (tx - ox) / T, vy: (e.body.y - 6 - oy - 0.5 * g * T * T) / T, scale: 1.3, tint: 0x6a4a30, onDone: (pr) => (host.fx.burst("dust", pr.x, pr.y, 5, 0x6a5038), P2() && A.zone(pr.x, e.body.y, 24, 1.2, 0.12, { el: "fire" })) },
        });
      }
      dust(8, 60, 0x6a5038);
      yield 0.5;
      A.play("idle");
      yield P2() ? 0.45 : 0.7;
    }
    // ── 창 뿌리기 ──
    function* shake() {
      M.used.push("shake");
      A.stop(1);
      A.tele(0.8);
      A.sound("growl", 0.7);
      yield A.once("shakeW");
      A.play("shake");
      A.sound("rattle", 0.8);
      const n = P2() ? 10 : 8, g = 700;
      for (let k = 0; k < n; k++) {
        const side = k % 2 ? 1 : -1, d = 135 + ((k >> 1) / (n / 2 - 1)) * 150 + (Math.random() - 0.5) * 16;
        const ox = e.cx + side * 36, oy = e.body.y - 100, T = 0.62; // 등 위로 높이 털어 올려 품 안은 안전
        const tx = e.cx + side * d;
        A.shoot({ sprite: "p_arrow", speed: 0, gravity: g, life: T + 0.04, radius: 6 }, ox, oy, 0, 0.7, {
          opts: { vx: (tx - ox) / T, vy: (e.body.y - 4 - oy - 0.5 * g * T * T) / T, scale: 1.1, tint: 0x9a7848, onDone: (pr) => host.fx.burst("chunk", pr.x, pr.y, 3, 0x8a6a40) },
        });
        yield 0.05;
      }
      // 조각이 다 떨어질 때까지 떨기를 이어 간다 (멈추면 나가도 된다는 신호)
      yield 1.0;
      A.play("idle");
      yield P2() ? 0.4 : 0.6;
    }
    // ── 뒷발 ──
    function* kick() {
      M.used.push("kick");
      A.stop(1);
      e.facing = -Math.sign(A.dx) || e.facing; // 엉덩이가 플레이어 쪽
      A.tele(0.7);
      A.sound("snort", 0.6);
      A.once("kickW");
      yield 0.7;
      A.once("kick");
      yield 0.08;
      e.facing = -e.facing;
      const hit = A.melee(62, 50, 1.2, { knock: 1.6 });
      e.facing = -e.facing;
      hit && (A.shake(3), A.sound("heavyHit", 0.7));
      dust(4, -50);
      yield 0.5;
      A.face();
    }
    // ── 짓밟기 (2단계) ──
    function* stomp() {
      M.used.push("stomp");
      A.face(), A.stop(1);
      A.tele(0.7);
      A.sound("growl", 0.6);
      A.once("stomp", 6);
      yield 0.7;
      A.shake(4), A.sound("thud", 1);
      A.melee(100, 24, 1.2, { knock: 1, back: 10 });
      dust(10, 60, 0x6a5038);
      A.burst("spark", 60, -4, 8, 0xffa040);
      yield 0.6;
    }
    // ── 불붙은 들판 (2단계): 연기 예고 → 불길 ──
    function fireField() {
      const s = S();
      if (!s) return;
      const b = s.rm.b, ox = s.ox ?? 0, px = A.p.cx;
      const xs = [px + (Math.random() - 0.5) * 60, ox + b.x0 + 80 + Math.random() * (b.x1 - b.x0 - 160)];
      for (const x of xs) {
        // 예고 기록 (연기가 오른 자리: 1초 뒤 3.5초 불길) — 측정 봇이 읽는다
        const t0 = host.time.now / 1000;
        (host._bossWarn ??= []).push({ x, w: 70, t0: t0 + 1, t1: t0 + 4.5 });
        host._bossWarn = host._bossWarn.filter((q) => q.t1 > t0);
        for (let k = 0; k < 4; k++) host.time.delayedCall(k * 250, () => host.fx.burst("dust", x + (Math.random() - 0.5) * 40, b.y - 4, 4, 0x4a3a30));
        host.time.delayedCall(1000, () => !e.dead && A.zone(x, b.y, 64, 3.5, 0.25, { el: "fire" }));
      }
    }
    M.used = M.used ?? [];
    cool(e, "charge", 0.5, 1.2), cool(e, "dig", 2, 3), cool(e, "shake", 3, 5), cool(e, "fire", 3, 4);
    for (;;) {
      if (host.bossIntro) {
        A.stop(1);
        yield A.once("roar");
        while (host.bossIntro) (A.play("idle"), A.stop(1), yield 0);
        continue;
      }
      if (!A.ground) {
        yield 0;
        continue;
      }
      e.aggro = !0;
      if (P2() && ready(e, "fire")) (fireField(), cool(e, "fire", 9, 11));
      const d = Math.abs(A.dx), behind = A.dx * e.facing < 0;
      // 등 뒤에 0.4초 넘게 붙어 있음 → 뒷발 (등 뒤는 다른 공격을 피하는 자리라, 오래 머물 때만)
      M.behindT = behind && d < 80 ? (M.behindT ?? 0) + 1 / 60 : 0;
      if (M.behindT > 0.4 && ready(e, "kick")) {
        yield* kick();
        cool(e, "kick", 3.5, 5);
        continue;
      }
      A.face();
      const pick = (() => {
        const opt = [];
        ready(e, "charge") && d > 110 && opt.push(["charge", d > 220 ? 3 : 1.6]);
        ready(e, "dig") && d < 230 && opt.push(["dig", d > 60 ? 2.2 : 1]);
        ready(e, "shake") && d < 170 && opt.push(["shake", d < 90 ? 2.4 : 1.2]);
        P2() && ready(e, "stomp") && d < 110 && opt.push(["stomp", 2.4]);
        if (!opt.length) return null;
        let r = Math.random() * opt.reduce((s, o) => s + o[1], 0);
        for (const o of opt) if ((r -= o[1]) <= 0) return o[0];
        return opt[0][0];
      })();
      if (pick === "charge") {
        const r = yield* charge();
        if (r === "pass" && P2()) yield* charge({ turn: 1, tele: 0.65 });
        cool(e, "charge", P2() ? 2.6 : 3.2, P2() ? 3.6 : 4.4);
      } else if (pick === "dig") (yield* dig(), cool(e, "dig", 3.5, 5));
      else if (pick === "shake") (yield* shake(), cool(e, "shake", 5, 7));
      else if (pick === "stomp") (yield* stomp(), cool(e, "stomp", 3.5, 5));
      else {
        // 다가가거나 숨 고르기
        if (d > 90) (A.play("move"), A.walk(Math.sign(A.dx) || 1, e.speed * (P2() ? 1.25 : 1)));
        else (A.play("idle"), A.stop(0.3));
        yield 0;
        continue;
      }
      // 공격 사이 숨: 노려봄
      A.play("idle");
      yield P2() ? 0.35 : 0.55;
    }
  },
});
void hop;
