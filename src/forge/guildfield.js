// 길드: 탐험 중의 일 (2026-11-30) — 쓰러진 모험가 · 비석 · 현상수배 강적 · 무법자 · 던전 주인 · 내 짐 · 소문 상자 · 범람 · 승급 결투
import * as GU from "./guild.js";
import * as LT from "./loot.js";
import * as IT from "./items.js";
import * as ZN from "./zones.js";
import { isHuman } from "./foes/human.js";

let R = null, K = null;
export function bindField(r, k) {
  (R = r), (K = k);
}
const st = () => GU.state(K.sd());
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// ── 자리 고르기: 구역 설계의 설 수 있는 자리 중 u(0~1)번째 (입구 둘레는 빼고, 늘 같은 자리) ──
function spotOf(sc, z, u, deep = 0) {
  const P = K.planOf(sc, z);
  if (!P?.spots?.length) return null;
  const lo = P.WP * 0.2, hi = Math.min(P.WP * 0.88, (P.arenaFrom ?? P.WP) - 300);
  let L = P.spots.filter((p) => p.x > lo && p.x < hi && P.F.solid(p.x, p.y + 3) && !P.F.solid(p.x, p.y - 6) && !P.F.solid(p.x - 14, p.y - 20) && !P.F.solid(p.x + 14, p.y - 20));
  if (deep && L.length > 20) L = L.slice().sort((a, b) => b.y - a.y).slice(0, Math.ceil(L.length * 0.5));
  return L.length ? L[Math.floor(u * L.length) % L.length] : null;
}
const lairOf = (sc, z) => K.planOf(sc, z)?.roomTags?.find((t) => t.lair) ?? null;
// ── 그림 (작은 물체 · 한 번만) ──
function tex(sc, key, w, h, fn) {
  if (sc.textures.exists(key)) return key;
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  const x = c.getContext("2d");
  fn((a, b, col) => ((x.fillStyle = "#" + col.toString(16).padStart(6, "0")), x.fillRect(Math.round(a), Math.round(b), 1, 1)), (a, b, ww, hh, col) => ((x.fillStyle = "#" + col.toString(16).padStart(6, "0")), x.fillRect(a, b, ww, hh)));
  sc.textures.addCanvas(key, c);
  return key;
}
export const fireKey = (sc) => tex(sc, "gf_fire", 40, 40, (p) => { for (let y = 0; y < 34; y++) { const t = y / 34, w = Math.sin(t * 2.6 + 0.3) * 13; for (let x = -w; x <= w; x++) { const d = Math.abs(x) / Math.max(1, w), wb = Math.sin(y * 0.5 + x * 0.4) * 1.6; p(20 + x + wb, 2 + y, d < 0.35 && t > 0.45 ? 0xfff0a0 : d < 0.65 && t > 0.25 ? 0xffb040 : d < 0.88 ? 0xe86a20 : 0x9a2a10); } } for (let x = 4; x < 36; x++) for (let y = 35; y < 40; y++) p(x, y, y === 35 ? 0x6a4a2a : 0x3a2616); });
// 던전 입구: 갈라진 땅 · 무너진 돌테 · 내려가는 계단의 어둠 · 해골 말뚝과 횃불
export const dgateKey = (sc) => tex(sc, "gf_dgate", 96, 74, (p, r) => {
  const H = (a, b) => { let x = (a * 374761393 + b * 668265263) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const ST = [0xa89c88, 0x867c6c, 0x665e52, 0x48423a, 0x2a2622];
  for (let y = 16; y < 74; y++) for (let x = 2; x < 94; x++) { const d = Math.hypot((x - 48) / 46, (y - 74) / 56); if (d > 1 + (H(x >> 2, y >> 2) - 0.5) * 0.14) continue; const bx = Math.floor((x + (Math.floor(y / 8) % 2) * 6) / 12), e = y % 8 === 0 || (x + (Math.floor(y / 8) % 2) * 6) % 12 === 0; p(x, y, e ? ST[4] : ST[Math.min(4, Math.max(0, Math.round(1 + (H(bx, y >> 3) - 0.5) * 2 + (x - 30) / 60 - (y < 30 ? 0.6 : 0))))]); H(x, y) > 0.93 && y < 46 && p(x, y, 0x5a7a3a); }
  for (let y = 26; y < 74; y++) for (let x = 24; x < 72; x++) { const i = x - 48, ok = y > 48 ? Math.abs(i) <= 20 : (i / 20) ** 2 + ((48 - y) / 20) ** 2 <= 1; if (!ok) continue; const edge = y > 48 ? Math.abs(i) > 17 : (i / 17) ** 2 + ((48 - y) / 17) ** 2 > 1; const step = y > 52 && Math.abs(i) < 15 - (y - 52) * 0.1; const s = Math.floor((y - 52) / 5); p(x, y, edge ? (i < 0 ? ST[1] : ST[3]) : step ? ((y - 52) % 5 === 0 ? 0x4a3c2e : s > 2 ? 0x32281e : s > 1 ? 0x241c14 : 0x18120c) : 0x0a0706); }
  for (const [a, b] of [[40, 20], [52, 18], [30, 28], [64, 26]]) for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) (i + j) % 11 && p(a + i, b + j, j === 0 || i === 0 ? ST[0] : j === 6 || i === 8 ? ST[4] : ST[1 + ((a + i) % 2)]);
  for (const x of [12, 82]) { r(x, 34, 3, 40, 0x4a3220), r(x, 34, 1, 40, 0x7a5636); for (let j = -5; j <= 4; j++) for (let i = -4; i <= 4; i++) Math.hypot(i, j) <= 4.6 && p(x + 1 + i, 31 + j, i + j < -2 ? 0xf0e6cc : i + j < 3 ? 0xd0c2a0 : 0x9a8a68); r(x - 1, 31, 2, 2, 0x1a120c), r(x + 2, 31, 2, 2, 0x1a120c); }
  for (let k = 0; k < 24; k++) { const x = 4 + H(k, 1) * 88, y = 66 + H(k, 2) * 7; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) p(x + i, y + j, ST[1 + j]); }
});
// 던전에서 나가는 곳: 돌 문설주 사이로 드는 바깥 빛
export const doutKey = (sc) => tex(sc, "gf_dout", 60, 82, (p) => {
  const ST = [0x9a9080, 0x787062, 0x565046, 0x36322c, 0x1c1a17];
  for (let y = 0; y < 82; y++) for (let x = 0; x < 60; x++) { const i = x - 30, o = y > 30 ? Math.abs(i) <= 29 : (i / 29) ** 2 + ((30 - y) / 30) ** 2 <= 1, n = y > 32 ? Math.abs(i) <= 20 : (i / 20) ** 2 + ((32 - y) / 22) ** 2 <= 1; if (!o) continue; if (!n) { const a = y > 30 ? Math.floor(y / 9) : Math.floor(Math.atan2(y - 30, i) * 5), e = y > 30 ? y % 9 === 0 : Math.abs((Math.atan2(y - 30, i) * 5) % 1) < 0.12; p(x, y, e ? ST[4] : ST[(a * 7 + (i < 0 ? 0 : 1)) & 1 ? (i < 0 ? 1 : 2) : i < 0 ? 0 : 2]); continue; } const t = 1 - Math.hypot(i / 24, (y - 50) / 46), k = Math.max(0, Math.min(1, t)); const c = (a, b) => Math.round(a + (b - a) * k); p(x, y, (c(0x6a, 0xff) << 16) | (c(0x5c, 0xf6) << 8) | c(0x3c, 0xd2)); if (y > 66 && (y - 66) % 5 === 0) p(x, y, 0xb8a070); }
});
export const corpseKey = (sc) => tex(sc, "gf_corpse", 44, 24, (p, r) => {
  // 바위에 기댄 해골 모험가: 찢긴 망토 · 배낭 · 부러진 검 · 쇠 명패
  for (let y = 8; y < 23; y++) for (let x = 2; x < 15; x++) Math.hypot((x - 8) / 7, (y - 16) / 8) <= 1 && p(x, y, (x + y) % 4 ? (x < 7 ? 0x8a6a44 : 0x5e4228) : 0x4a3220);
  r(4, 12, 9, 2, 0x3a2616), r(7, 13, 3, 3, 0xc8a050), r(2, 9, 3, 3, 0xa88458);
  for (let y = 9; y < 23; y++) for (let x = 14; x < 30; x++) x - 14 < 4 + (y - 9) * 0.9 && p(x, y, [0x6a2a26, 0x52201e, 0x3c1616][(x * 3 + y) % 3]);
  for (let j = -4; j <= 3; j++) for (let i = -4; i <= 4; i++) Math.hypot(i, j * 1.05) <= 4.2 && p(19 + i, 7 + j, i + j < -3 ? 0xf4ead0 : i + j < 2 ? 0xd8c8a4 : 0xa08e6a);
  r(17, 7, 2, 2, 0x1c140e), r(20, 7, 2, 2, 0x1c140e), r(17, 11, 5, 1, 0x6a5a40);
  for (let k = 0; k < 4; k++) r(18, 13 + k * 2, 7, 1, 0xd8c8a4);
  for (let k = 0; k < 13; k++) p(25 + k, 20 - k * 0.3, k % 5 === 4 ? 0xa08e6a : 0xe0d2b0), p(25 + k, 21 - k * 0.3, 0x8e7c58);
  for (let k = 0; k < 14; k++) p(30 + k * 0.5, 22 - k, 0xc8c4bc), p(31 + k * 0.5, 22 - k, 0x7a766e);
  r(28, 20, 7, 1, 0xb08830), r(21, 16, 4, 5, 0x8a8a92), r(22, 17, 2, 2, 0xd0d0d8);
});
export const steleKey = (sc) => tex(sc, "gf_stele", 34, 52, (p, r) => {
  for (let y = 2; y < 48; y++) for (let x = 3; x < 31; x++) {
    const top = 2 + Math.abs(x - 17) ** 1.6 * 0.14, l = 4 + (y < 14 ? 1 : 0), rr = 30 - (y > 30 ? 1 : 0);
    if (y < top || x < l || x >= rr) continue;
    const n = ((x * 7349 + y * 9151) ^ (x * y * 31)) & 15, e = x === l || y - top < 1.4, d = x >= rr - 2;
    p(x, y, e ? 0xb8b0a0 : d ? 0x4e4a44 : n < 3 ? 0x6a655c : n > 13 ? 0x9a9488 : 0x827c70);
  }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = 9 + i * 5, y = 9 + j * 4; (i * 3 + j * 5) % 7 !== 2 && (p(x, y, 0x2e2a26), p(x + 1, y, 0x2e2a26), p(x + ((i + j) % 2 ? 0 : 1), y + 1, 0x2e2a26), p(x + 2, y + ((i + j) % 2), 0x3a3630), p(x + 1, y + 2, 0xa8a294)); }
  for (let k = 0; k < 70; k++) { const x = 4 + ((k * 37) % 26), y = 30 + ((k * 53) % 18); (x + y) % 3 && p(x, y, [0x5a7a3a, 0x486630, 0x6a8a44][k % 3]); }
  r(0, 47, 34, 2, 0x6a655c), r(1, 49, 32, 3, 0x4e4a44);
});
const packKey = (sc) => tex(sc, "gf_pack", 26, 22, (p, r) => {
  for (let y = 4; y < 22; y++) for (let x = 2; x < 24; x++) Math.hypot((x - 13) / 11, (y - 14) / 9.4) <= 1 && p(x, y, x < 8 ? 0xa87a4a : x > 18 ? 0x5a3a20 : 0x80562f);
  r(5, 9, 16, 3, 0x4a2e18), r(11, 8, 4, 6, 0xd8b050), r(12, 10, 2, 2, 0x6a4a18);
  for (let x = 6; x < 20; x++) p(x, 13 + ((x * 3) % 2), 0x6a4426);
  r(9, 1, 8, 4, 0xb8a070), r(10, 2, 6, 2, 0xd8c498);
});
// ── 만지는 물체 ── hold > 0 이면 그 자리에서 잠깐 머물러야 한다
function makeObj(sc, chunk, x, y, o) {
  const ADD = R.zt.BlendModes.ADD;
  const spr = sc.add.image(x, y + 1, o.tex).setOrigin(0.5, 1).setDepth(5.5);
  const gl = sc.add.image(x, y - 14, "vx_glow").setTint(o.col).setBlendMode(ADD).setDepth(5.4).setAlpha(0.35).setScale(1.4);
  const bar = sc.add.graphics().setDepth(40);
  const v = { chunk, x, y, sprites: [spr, gl, bar], alive: !0, prompt: o.name };
  let t = 0, ch = -1, fx = 0, hp0 = 0;
  v.update = (dt) => {
    t += dt;
    gl.setAlpha(0.28 + Math.sin(t * 2.4) * 0.12);
    fx -= dt;
    if (fx <= 0 && v.prompt) (fx = 0.5), sc.fx.burst("glow", x + rnd(-10, 10), y - rnd(4, 26), 1, o.col);
    if (ch < 0) return;
    const p = sc.player;
    if (Math.abs(p.cx - x) > 34 || Math.abs(p.body.y - y) > 30 || p.hp < hp0 || p.dead) { (ch = -1), bar.clear(); return; }
    ch += dt;
    const f = Math.min(1, ch / o.hold);
    bar.clear().fillStyle(0x140c08, 0.85).fillRect(x - 21, y - 66, 42, 6).fillStyle(0xe8c070, 1).fillRect(x - 20, y - 65, 40 * f, 4);
    Math.random() < dt * 14 && sc.fx.burst("dust", x + rnd(-8, 8), y - rnd(14, 40), 1, 0xe8dcc0);
    if (f >= 1) (ch = -1), bar.clear(), done();
  };
  const done = () => { o.act(v) !== !1 && ((v.prompt = void 0), o.keep ? spr.setTint(0x9a9a9a) : sc.tweens.add({ targets: spr, alpha: 0, duration: 400 }), gl.setVisible(!1)); };
  v.interact = () => {
    if (!v.prompt) return;
    if (!o.hold) return done();
    ch < 0 && ((ch = 0), (hp0 = sc.player.hp), R.j.play("click", 0.6));
  };
  return v;
}
const say = (sc, s, col = "#ffe8b0") => sc.fx?.text?.(sc.player.cx, sc.player.body.y - 40, s, col);
const doneQ = (sc, q) => {
  R.j.play("levelup", 0.5);
  say(sc, GU.kindOf(q) === "survey" ? "탁본을 떴다" : GU.kindOf(q) === "retrieve" ? `${q.who}의 명패를 거뒀다` : `${GU.title(q)}`, "#9cff8a");
  R.it.write();
};
// ── 조각을 불러올 때: 그 조각에 놓일 것들 ──
export function onChunk(evm, S, T) {
  const sc = evm.s, z = ZN.zoneAtChunk(S.index);
  if (!z || !sc.fr) return;
  if (z.kind === "dungeon") return z.id === "d_duel" ? duelChunk(sc, z, S, T) : dungeonChunk(evm, sc, z, S, T);
  const g = st(), seen = (sc.fr.gs = sc.fr.gs ?? {});
  const here = (p) => p && Math.floor(p.x / 512) === S.index - z.c0;
  const at = (p) => [T + (p.x - (S.index - z.c0) * 512), p.y];
  const put = (o) => (evm.objs.push(o), o);
  for (const q of g.mine) {
    if (q.zid !== z.id || q.have >= q.n) continue;
    const k = GU.kindOf(q);
    if (k === "retrieve" || k === "survey") {
      const p = spotOf(sc, z, q.spot ?? 0.5, k === "survey" ? 1 : 0);
      if (!here(p)) continue;
      const [x, y] = at(p);
      put(k === "retrieve"
        ? makeObj(sc, S.index, x, y, { tex: corpseKey(sc), name: "쓰러진 모험가", col: 0xffd890, hold: 1.2, keep: 1, act: () => { const r = GU.noteFound(g, q.id); r && doneQ(sc, r); } })
        : makeObj(sc, S.index, x, y, { tex: steleKey(sc), name: "옛 비석", col: 0x9ad0ff, hold: 2.2, keep: 1, act: () => { const r = GU.noteFound(g, q.id); r && doneQ(sc, r); } }));
    } else if ((k === "bounty" || k === "outlaw") && !seen[q.id]) {
      const p = spotOf(sc, z, q.spot ?? 0.5);
      if (!here(p)) continue;
      seen[q.id] = 1;
      const [x, y] = at(p);
      spawnHunted(sc, q, x, y, S.index);
    }
  }
  if (g.pack?.zid === z.id && !seen.pack) {
    const p = spotOf(sc, z, g.pack.spot);
    if (here(p)) {
      const [x, y] = at(p);
      put(makeObj(sc, S.index, x, y, { tex: packKey(sc), name: "내 짐", col: 0xff9a7a, hold: 0.8, act: () => takePack(sc, g) }));
    }
  }
  for (const r of g.rumor) {
    if (r.k !== "chest" || r.zid !== z.id || r.done) continue;
    const p = spotOf(sc, z, r.spot, 1);
    if (!here(p)) continue;
    const [x, y] = at(p), o = evm.chest(`gr:${r.zid}:${r.spot}`, x, y, 2, () => (r.done = 1));
    (o.chunk = S.index), evm.objs.push(o);
  }
}
function takePack(sc, g) {
  let n = 0;
  const left = [];
  for (const k of g.pack.items) { const it = K.mkItem(k); it && K.toBag(sc, it) ? n++ : it && left.push(k); }
  if (!n) return say(sc, "가방이 가득 찼습니다", "#ffb0a0"), R.j.play("error", 0.5), !1;
  say(sc, `짐 ${n}개를 되찾았다`, "#9cff8a"), R.j.play("buy");
  left.length ? (g.pack.items = left) : (g.pack = null);
  R.it.write();
  return !left.length;
}
// ── 쫓는 상대 (현상수배 · 무법자) ──
function spawnHunted(sc, q, x, y, chunk) {
  const human = isHuman(q.mid);
  const e = sc.spawnEnemy(q.mid, x, y - 2, { hunted: q.id, homeChunk: chunk, habits: q.habits ?? [], gname: q.who });
  if (!e) return null;
  const mul = human ? 1.5 + q.rank * 0.12 : 2.1 + q.rank * 0.15;
  (e.maxHp = e.hp = Math.round(e.maxHp * mul)), (e.atk *= 1.12 + q.rank * 0.03);
  human || big(e, 1.15);
  return e;
}
function big(e, k) {
  e.sprite.setScale(e.sprite.scaleX * k);
  (e.body.w *= k), (e.body.h *= k);
}
// ── 던전 ──
function dungeonChunk(evm, sc, z, S, T) {
  const g = st(), host = ZN.zoneOfPocket(z), d = GU.dgAt(g, host?.id), P = K.planOf(sc, z), gs = (sc.fr.gs = sc.fr.gs ?? {});
  if (!P) return;
  const rank = d?.rank ?? 2, ci = S.index - z.c0;
  // 보물 방 상자
  (P.roomTags ?? []).filter((t) => t.role === "treasure").forEach((t, i) => {
    const cx = (t.x0 + t.x1) / 2, p = P.spots.filter((q) => q.x >= t.x0 && q.x < t.x1 && q.y >= t.y0 && q.y <= t.y1).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
    if (!p || Math.floor(p.x / 512) !== ci) return;
    const o = evm.chest(`dg:${z.id}:${i}`, T + (p.x - ci * 512), p.y, Math.min(3, rank >= 4 ? 2 : 1));
    (o.chunk = S.index), evm.objs.push(o);
  });
  const L = lairOf(sc, z);
  if (!L || !d || gs.lair) return;
  const x = L.x0 + (L.x1 - L.x0) * 0.6;
  if (Math.floor(x / 512) !== ci) return;
  gs.lair = 1;
  const el = host.reg.layers ? Object.values(host.reg.layers).flatMap((b) => b.elites) : [], mid = el[(z.c0 * 7 + g.sorties) % Math.max(1, el.length)];
  if (!mid) return;
  const e = sc.spawnEnemy(mid, T + (x - ci * 512), L.y1 - 10, { lair: host.id, homeChunk: S.index, habits: rank >= 4 ? shuffle(Object.keys(GU.HABITS)).slice(0, 2) : [pick(Object.keys(GU.HABITS))] });
  if (!e) return;
  const up = d.up ? 1.3 : 1;
  (e.maxHp = e.hp = Math.round(Math.min(e.maxHp * (3 + rank * 0.55), [0, 0, 1500, 2200, 3200, 4600, 6500][rank]) * up)), (e.atk *= (1.1 + rank * 0.05) * (d.up ? 1.2 : 1));
  big(e, 1.35);
}
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
export const sealedIn = (sc) => { const z = K.zoneOf(sc); return z?.kind === "dungeon" && z.id !== "d_duel" && !!GU.dgAt(st(), z.id.slice(2))?.sealed; };
// 던전 입구를 막는가 (막는 까닭 글 | null)
export function gateBlock(zid) {
  const g = st(), d = GU.dgAt(g, zid);
  if (!d) return null;
  return GU.dgCan(g, d) ? null : g.rank < 2 ? "쇠 명패가 있어야 들어간다" : `${GU.RANKS[d.rank - 1]}급부터 들어간다`;
}
// ── 처치 ──
export function onKill(sc, T, zid) {
  const g = st(), fr = sc.fr, o = T.opts ?? {};
  if (sc.frDuel && isHuman(T.def?.id)) return void duelDone(sc, !0);
  // 별칭 재료
  const s = g.st, inc = (k, n = 1) => (s[k] = (s[k] ?? 0) + n);
  fr.equip.weapon || inc("fist");
  (T.isElite || LT.LOOT[LT.lootOf(T.def?.id)[0]]?.elite) && inc("elite");
  // 내기
  const b = g.bet;
  if (b) {
    b.k === "kills" && b.have++;
    b.k === "clean" && (T.isElite || LT.LOOT[LT.lootOf(T.def?.id)[0]]?.elite || o.hunted || o.lair) && T._fh != null && (sc.frLastHurt ?? -1e9) < T._fh && b.have++;
  }
  for (const q of GU.noteKill(g, T.def?.id, zid, o.hunted)) {
    const k = GU.kindOf(q);
    say(sc, k === "hunt" || k === "urgent" ? `${q.mon || q.zname} ${q.have}/${q.n}` : `${q.who}을 쓰러뜨렸다`, q.have >= q.n ? "#9cff8a" : "#ffe8b0");
    q.have >= q.n && R.j.play("levelup", 0.5);
    R.it.touch();
  }
  if (o.hunted) {
    const lids = LT.lootOf(T.def.id), ep = lids[lids.length - 1];
    ep && sc.time.delayedCall(120, () => K.drop(sc, T.cx, T.body.y - 10, LT.makeLoot(ep, 1)));
    sc.fx.stop(0.2), sc.cameras.main.flash(220, 255, 230, 180);
  }
  if (o.lair) lairDown(sc, T, o.lair);
}
function lairDown(sc, T, zid) {
  const g = st(), d0 = GU.dgAt(g, zid), rank = d0?.rank ?? 2, sealed = d0?.sealed;
  GU.dgClear(g, zid);
  R.it.write();
  sc.fx.stop(0.25), sc.cameras.main.flash(320, 255, 230, 180), sc.fx.shake(6);
  R.j.play("bossRoar", 0.6);
  K.notice(sc, { title: `${d0?.zname ?? ""} 던전을 닫았다`, sub: "", css: "#ffe0a0", color: 0xffe0a0 });
  for (let i = 0; i < 1 + (rank >= 5 ? 1 : 0); i++) sc.time.delayedCall(260 + i * 160, () => K.drop(sc, T.cx, T.body.y - 16, LT.makeLoot(`mana.${rank}`, 1)));
  const x = T.cx, y = T.body.y, ch = sc.world.chunkOfLocal?.(x);
  sc.time.delayedCall(900, () => { const o = sc.evm.chest(`lair:${zid}:${g.sorties}`, x + 30, y, rank >= 5 || sealed ? 3 : 2); (o.chunk = ch), sc.evm.objs.push(o), sc.fx.anim("ring", x + 30, y - 10, { scale: 1.6, tint: 0xffe0a0, blend: !0 }); });
}
// ── 버릇 · 등장 알림 ──
export function update(sc, dt) {
  const p = sc.player;
  if (!sc.fr || !p) return;
  for (const e of sc.enemies) {
    const o = e.opts;
    if (!o || e.dead || (!o.hunted && !o.lair)) continue;
    if (e.aggro && !e._gn && Math.abs(e.cx - p.cx) < 300 && Math.abs(e.body.y - p.body.y) < 170) {
      e._gn = 1;
      K.notice(sc, { title: o.gname ?? e.def.name, sub: "", css: "#ffb090", color: 0xff9070 });
      sc.cameras.main.shake(240, 0.005), R.j.play("bossRoar", 0.7);
    }
    e.aggro && (e._au = (e._au ?? 0) - dt) <= 0 && ((e._au = 0.16), sc.fx.burst("rise", e.cx + rnd(-8, 8), e.body.y - 4, 1, o.lair ? 0xff6a3a : 0xc05040));
    for (const h of o.habits ?? []) habit(sc, e, h, dt, p);
  }
  const fl = sc.frDuel;
  fl && duelTick(sc, dt);
}
function habit(sc, e, h, dt, p) {
  const M = (e._hb = e._hb ?? {});
  if (h === "stalk") {
    // 등을 돌리면 빨라지고 아프게 때린다
    const back = Math.sign(p.cx - e.cx) === p.facing && e.aggro;
    if (back !== !!M.back) (M.back = back), (e.speed *= back ? 1.6 : 1 / 1.6), (e.atk *= back ? 1.3 : 1 / 1.3);
    back && Math.random() < dt * 8 && sc.fx.burst("dust", e.cx, e.body.y - 2, 1, 0x6a5a4a);
  } else if (h === "rage") {
    if (!M.rage && e.hp < e.maxHp * 0.45) (M.rage = 1), (e.speed *= 1.3), (e.atk *= 1.2), big(e, 1.1), sc.fx.anim("ring", e.cx, e.cy, { scale: 1.8, tint: 0xff4a2a, blend: !0 }), R.j.play("bossRoar", 0.9), sc.fx.shake(4);
  } else if (h === "call") {
    if (!M.call && e.hp < e.maxHp * 0.6) {
      M.call = 1;
      R.j.play("gobYell", 0.7);
      const L = Object.values(K.zoneOf(sc)?.reg?.layers ?? {}).flatMap((b) => b.enemies).filter((m) => !/mini/.test(m.id));
      for (const d of [-1, 1]) { const m = pick(L); m && sc.time.delayedCall(200, () => { const a = sc.spawnEnemy(m.id, e.cx + d * 46, e.body.y - 4, { summoned: !0 }); a && ((a.aggro = !0), sc.fx.burst("dust", a.cx, a.body.y, 8, 0xc8b8a0)); }); }
    }
  } else if (h === "counter") {
    // 짧은 동안 세 번 넘게 맞으면 몸을 떨다가 사방으로 밀쳐낸다 (떨 때 피한다)
    const n = (e._hitLog ?? []).filter((t) => e.life - t < 1.8).length;
    if (!M.cw && n >= 4 && e.life > (M.cc ?? 0)) (M.cw = 0.55), (M.cc = e.life + 4), R.j.play("bigTell", 0.8);
    if (M.cw > 0) {
      M.cw -= dt;
      e.sprite.x += Math.sin(e.life * 90) * 1.2;
      if (M.cw <= 0) {
        M.cw = 0;
        sc.fx.anim("ring", e.cx, e.cy, { scale: 2.6, tint: 0xffd0a0, blend: !0 }), sc.fx.shake(5), R.j.play("thud", 1);
        Math.hypot(p.cx - e.cx, (p.body.y - e.body.y) * 1.2) < 78 && sc.hurtPlayer({ dmg: e.atk * 0.9, element: "phys", knock: 2, dir: p.cx < e.cx ? -1 : 1, melee: !0, srcX: e.cx, attacker: e });
      }
    }
  } else if (h === "flee") {
    if (!M.flee && e.hp < e.maxHp * 0.42 && e.stunT <= 0) {
      M.flee = 1;
      sc.fx.burst("dust", e.cx, e.cy, 22, 0x8a8a92), R.j.play("dash", 0.8);
      (M.hid = 3.2), e.sprite.setVisible(!1), (e.invulnerable = () => M.hid > 0);
    }
    if (M.hid > 0) {
      M.hid -= dt;
      e.sprite.setVisible(!1), (e.body.vx = 0), (e.fz && (e.fz.wait = 0.3));
      if (M.hid <= 0) {
        // 등 뒤에서 다시 나타난다 (조금 아물어서)
        const nx = p.cx - p.facing * 46, W = sc.world;
        W.solidAtPx?.(nx, p.body.y - 10) || ((e.body.x = nx), (e.body.y = p.body.y - 2));
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.12);
        e.sprite.setVisible(!0), (e.facing = p.facing), sc.fx.burst("dust", e.cx, e.cy, 18, 0x8a8a92), R.j.play("warn", 0.8);
      }
    }
  }
}
// 앞가죽이 단단한 놈 · 약점을 아는 강적
export function dmgMult(sc, T, C) {
  const o = T.opts;
  if (!o) return 1;
  T._fh ??= sc.time.now;
  let m = 1;
  if (o.habits?.includes("hide") && C.source !== "dot" && Math.sign(sc.player.cx - T.body.x) === T.facing) m *= 0.45;
  if (o.hunted && st().mine.find((q) => q.id === o.hunted)?.weak) m *= 1.25;
  return m;
}
// ── 범람: 괴물이 더 나온다 ──
export function floodSpawn(sc, e0) {
  const z = K.zoneOf(sc) ?? ZN.zoneAtChunk(e0.opts?.homeChunk ?? -1), zz = ZN.zoneAtChunk(e0.opts?.homeChunk ?? -1) ?? z;
  if (!zz || zz.kind !== "zone" || !st().flood[zz.id] || Math.random() > 0.42 || e0.opts?.fl) return;
  const a = sc.spawnEnemy(e0.def.id, e0.cx + rnd(-22, 22), e0.body.y - 1, { homeChunk: e0.opts.homeChunk, traits: Math.random() < 0.16 ? [pick(["frenzy", "swift", "armored"])] : [], layer: e0.opts.layer, fl: 1 });
  return a;
}
// ── 승급 결투 ──
let DUEL = null;
export const setDuel = (rank) => (DUEL = rank == null ? null : { rank });
export const duelPending = () => DUEL;
export function duelStart(sc) {
  if (!DUEL) return !1;
  sc.frDuel = { ...DUEL, t: 0, over: 0 };
  DUEL = null;
  return !0;
}
function duelChunk(sc, z, S, T) {
  const D = sc.frDuel, L = lairOf(sc, z);
  if (!D || !L) return;
  const ci = S.index - z.c0;
  // 관중 (두 층 관중석)
  (sc.frCrowd ??= {})[ci] ||= (() => {
    const list = [];
    const man = (i, x, y, dep, tint, flip) => {
      if (Math.floor(x / 512) !== ci) return;
      const k = `adv_${i % 6}`;
      if (!sc.textures.exists(k)) return;
      const s = sc.add.sprite(T + (x - ci * 512), y + 1, k, 0).setOrigin(0.5, 1).setDepth(dep).setFlipX(flip).setTint(tint);
      s.play({ key: k + "_idle", startFrame: i % 4 });
      list.push(s);
    };
    // 옆 관중석 (두 층)
    for (let i = 0; i < 18; i++) { const left = i % 2, up = i % 5 < 2, x = left ? 780 + ((i * 47) % (up ? 120 : 190)) : 1784 - ((i * 47) % (up ? 120 : 190)); man(i, x, 4800 - (up ? 34 : 20) * 8, 5.2, 0xc8bcb0, !left); }
    // 뒤 관중석: 난간 너머로 빽빽이 (두 줄)
    for (let i = 0; i < 46; i++) { const row = i % 2, x = 1030 + i * 11 + (row ? 5 : 0); man(i * 5 + row, x, 4800 - 92 - row * 16, 4.4 - row * 0.1, row ? 0x6a6058 : 0x8e8478, i % 3 === 0); }
    const bx0 = Math.max(1010, ci * 512), bx1 = Math.min(1560, (ci + 1) * 512);
    if (bx1 > bx0) {
      const X = T + (bx0 - ci * 512), w = bx1 - bx0, g2 = sc.add.graphics().setDepth(4.6);
      g2.fillStyle(0x3a2616).fillRect(X, 4800 - 106, w, 22).fillStyle(0x8a5a32).fillRect(X, 4800 - 108, w, 4).fillStyle(0xb8834e).fillRect(X, 4800 - 109, w, 1).fillStyle(0x1c110a).fillRect(X, 4800 - 85, w, 2);
      for (let x = Math.ceil(bx0 / 16) * 16; x < bx1; x += 16) g2.fillStyle(0x5a3a20).fillRect(T + (x - ci * 512), 4800 - 104, 3, 20).fillStyle(0x24160c).fillRect(T + (x - ci * 512) + 3, 4800 - 104, 1, 20);
      for (let x = Math.ceil(bx0 / 96) * 96; x < bx1; x += 96) { const px = T + (x - ci * 512); g2.fillStyle(0x2c4468).fillRect(px - 9, 4800 - 104, 18, 24).fillStyle(0xd8a83a).fillRect(px - 9, 4800 - 104, 18, 1).fillRect(px - 2, 4800 - 98, 4, 4).fillTriangle(px - 9, 4800 - 80, px + 9, 4800 - 80, px, 4800 - 74); g2.fillStyle(0x2c4468).fillTriangle(px - 8, 4800 - 81, px + 8, 4800 - 81, px, 4800 - 76); }
      list.push(g2);
    }
    return list.length ? list : 1;
  })();
  const ex = (L.x0 + L.x1) / 2 + 150;
  if (D.foe || Math.floor(ex / 512) !== ci) return;
  const id = GU.EXAM[D.rank], e = sc.spawnEnemy(id, T + (ex - ci * 512), L.y1 - 10, { homeChunk: S.index, exam: 1 });
  if (!e) return;
  D.foe = e;
  (e.maxHp = e.hp = GU.EXAM_HP[D.rank]), (e.atk = GU.EXAM_ATK[D.rank]), (e.facing = -1);
  K.notice(sc, { title: GU.EXAM_NAME[D.rank], sub: "", css: "#ffe0a0", color: 0xffe0a0 });
}
function duelTick(sc, dt) {
  const D = sc.frDuel;
  D.t += dt;
  const e = D.foe;
  if (e && !e.dead && !e.aggro && D.t > 1.6 && Math.abs(e.cx - sc.player.cx) < 340) e.aggro = !0;
  if (e && !D.over && !e.dead && e.aggro) e._blindFor = 0;
  // 관중이 들썩인다
  if (e?.aggro && Math.random() < dt * 2) { const c = Object.values(sc.frCrowd ?? {}).flat().filter((s) => s?.active && s.texture), s = pick(c); s && sc.tweens.add({ targets: s, y: s.y - 4, duration: 110, yoyo: !0 }); }
}
// 맞아 쓰러질 피해: 결투에서는 죽지 않고 진다 (받을 피해를 돌려준다)
export function duelHurt(sc, p, C) {
  if (!sc.frDuel) return C;
  if (sc.frDuel.over) return 0;
  if (p.hp - Math.max(1, Math.round(C)) > 0) return C;
  duelDone(sc, !1);
  p.hp = Math.max(2, p.hp);
  return 0;
}
export function duelDone(sc, win) {
  const D = sc.frDuel;
  if (!D || D.over) return;
  D.over = 1;
  GU.duelEnd(st(), win), R.it.write();
  sc.player.hurt = () => {};
  if (win) (sc.timeScale = 0.35), sc.time.delayedCall(700, () => (sc.timeScale = 1)), R.j.play("levelup");
  else (sc.player.hurtT = 1.2), (sc.player.body.vx = 0), R.j.play("breakHit", 1), D.foe && ((D.foe.aggro = !1), (D.foe.atk = 0));
  sc.fx.stop(0.2);
  for (const s of Object.values(sc.frCrowd ?? {}).flat()) s?.active && s.texture && sc.tweens.add({ targets: s, y: s.y - 7, duration: 130, yoyo: !0, repeat: win ? 9 : 1, delay: Math.random() * 200 });
  K.notice(sc, { title: win ? "승리" : "패배", sub: "", css: win ? "#ffe08a" : "#c8c0c0", color: win ? 0xffe08a : 0xa0a0a0 });
  sc.time.delayedCall(win ? 2600 : 2000, () => duelLeave(sc));
}
export function duelLeave(sc) {
  if (sc.cleaned) return;
  sc.dying = !0;
  R.j.stopMusic();
  sc.cameras.main.fadeOut(450, 0, 0, 0);
  sc.time.delayedCall(480, () => {
    if (sc.cleaned) return;
    sc.frDuel = null, (sc.frCrowd = null);
    sc.cleanup(), sc.scene.stop("Hud"), sc.scene.start("Hub", { hall: 1, at: "yard" });
  });
}
// ── 마석 (전리품 자료에 더한다) ──
["", "", "D급 마석", "C급 마석", "B급 마석", "A급 마석", "S급 마석"].forEach((name, r) => {
  if (name) LT.LOOT[`mana.${r}`] = { lid: `mana.${r}`, mid: null, zid: null, zname: "던전", monster: "던전 주인", elite: !0, rar: r >= 5 ? "epic" : r >= 3 ? "rare" : "uncommon", name, shape: "crystal", w: 0.8, value: GU.DG_STONE[r], hue: [0, 0, 0x6ac8a0, 0x5a9ae0, 0xa070e0, 0xe07050, 0xf0c050][r], mana: r };
});
export const isMana = (it) => it?.kind === "loot" && LT.LOOT[it.lid]?.mana != null;
// 보고 보상 물건 → 저장 열쇠들
export function rewardKeys(q) {
  if (q.item === "stone") return [`STONE*${q.stone ?? 1}`];
  if (q.item === "magic") { const L = Object.values(IT.BASE).filter((b) => b.kind === "magic" && /^M/.test(b.id)); return [pick(L).id]; }
  if (q.item === "equip") { const L = Object.values(IT.BASE).filter((b) => (b.kind === "weapon" && /^W/.test(b.id)) || (b.kind === "armor" && /^A/.test(b.id))), gr = Math.min(4, 1 + Math.floor(q.rank / 2)); return [gr > 1 ? `${pick(L).id}@${gr}` : pick(L).id]; }
  if (q.item === "trophy") { const l = LT.lootOf(q.mid); return l.length ? [`LT:${l[l.length - 1]}*1`] : []; }
  return [];
}
