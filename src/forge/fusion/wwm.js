// 무기+무기 형태 + 마법 (2차 융합, 12/14): 형태의 동작 유형 10가지 × 마법 32개 규칙을 형태의 매 타 · 매 발 · 특수에 얹는다
//   규칙은 속성마다 한 파일 (fusion/wwm/*.js) · 계획 docs/plan/wwm-1214.md · 수치 balance.js WWM
//   고리: flexwpn famStrike(타) · formShots(형태의 발사) · glue fzShot(쏘는 형태의 바탕 발) · specials.get(특수)
import { WWM } from "../balance.js";
import * as U from "./wmkit.js";
import { mkA } from "../spells.js";
import { makeK } from "../glue/cast.js";
import { elSoft } from "./run.js";
import { FIRE } from "./wwm/fire.js";
import { ICE } from "./wwm/ice.js";
import { LIGHTNING } from "./wwm/lightning.js";
import { WIND } from "./wwm/wind.js";
import { EARTH } from "./wwm/earth.js";
import { POISON } from "./wwm/poison.js";
import { LIGHT } from "./wwm/light.js";
import { DARK } from "./wwm/dark.js";

export const RULES = { ...FIRE, ...ICE, ...LIGHTNING, ...WIND, ...EARTH, ...POISON, ...LIGHT, ...DARK };

// ── 동작 유형: 형태의 타 부품 → 유형 ──
export const TYPE_KO = { cut: "베기", thrust: "찌르기", slam: "내려찍기", rise: "올려치기", hook: "걸어 당기기", sweep: "휘돌리기", lash: "후려치기", throw: "던지기", shot: "쏘기", sp: "특수" };
const T = {};
const put = (type, list) => list.forEach((k) => (T[k] = type));
put("cut", ["one.0", "one.2", "quick.1", "two.0", "two.1", "snake.0", "snake.1", "fin.cross"]);
put("thrust", ["quick.0", "thrust.0", "thrust.1", "halb.0", "fin.lunge"]);
put("slam", ["two.2", "thrust.2", "axe.0", "axe.2", "halb.2", "meteor.1", "fin.leap", "fin.twirl"]);
put("rise", ["one.1", "quick.2", "axe.1", "fin.upper"]);
put("hook", ["reap.0", "halb.1", "kusari.3"]);
put("sweep", ["reap.1", "kusari.2", "meteor.0", "fin.spin"]);
put("lash", ["snake.2", "kusari.0", "kusari.1", "whip.0", "whip.1", "whip.2"]);
put("throw", ["fin.throw", "meteor.2"]);
put("shot", ["bow.0", "bow.1", "bow.2", "bow.3", "staff.0", "staff.1", "staff.2", "fin.shot", "fin.cast", "fin.pages"]);
export const typeOf = (prim) => T[prim] ?? (prim?.startsWith("bow.") || prim?.startsWith("staff.") ? "shot" : "cut");
// 형태가 쓰는 유형들 (설명창: 순서대로 · 겹치면 한 번)
export const typesOfForm = (F) => [...new Set((F?.hits ?? []).map(typeOf).concat(F?.kind === "shot" ? ["shot"] : []))];

// ── 아이템 ──
export const isMagicId = (id) => /^M\d\d$/.test(id ?? "");
export const ruleOf = (m) => RULES[m] ?? null;
export function wwmName(formName, m) {
  const R = RULES[m];
  return R ? `${R.pre} ${formName}` : formName;
}

// ── 실행 ──
// 도구(A): 마법 속성으로 · 무기 아이템 기준 피해 (fusion/run.js toolOf와 같은 방식, 상태는 ws._wwm)
function tool(ws) {
  const it = ws.def.frItem, m = ws.def.wwm, z = (ws._wwm ??= { st: {} });
  const el = RULES[m]?.el ?? it?.el ?? null, f = ws.p.facing;
  if (!z.A || performance.now() - z.At > 800 || z.Ait !== it || z.Ad !== f || z.Am !== m) (z.A = elSoft(mkA(makeK(ws.p.host, it, { mult: WWM.mult, el }, !1)))), (z.At = performance.now()), (z.Ait = it), (z.Ad = f), (z.Am = m);
  z.K ??= { ws, p: ws.p, sc: ws.p.host, st: z.st };
  z.K.ws = ws, (z.K.p = ws.p), (z.K.sc = ws.p.host);
  return [z.A, z.K];
}
const ok = (ws) => ws?.def?.wwm && RULES[ws.def.wwm] && ws.p?.host?.add;
const safe = (f) => { try { f(); } catch (e) { console.error("[wwm]", e); } };

// 타격 순간: 그 타의 유형 규칙 (쏘는 유형은 발사 고리에서)
export function wwmStrike(ws, C, prim) {
  if (!ok(ws) || !prim) return;
  const type = typeOf(prim);
  if (type === "shot") return;
  const R = RULES[ws.def.wwm][type];
  if (!R) return;
  safe(() => {
    const [A, K] = tool(ws), p = ws.p, d = C?.dir ?? p.facing, E = C?.step ?? ws.def.combo[0], reach = E.range ?? 40;
    const x = p.cx + d * reach * 0.8, y = p.cy + (E.offsetY ?? 0) - 4;
    const [x0, x1, y0, y1] = U.swingBox(K, C);
    K.st.props?.length && U.strikeProps(A, K, x0, x1, y0, y1, d, C); // 빙벽 · 바위 같은 놓인 물체를 치면 부서지거나 날아간다
    const c = { type, prim, C, d, reach, x, y, gy: A.gy(x, p.body.y - 8), px: p.cx, py: p.cy, ang: d > 0 ? 0 : Math.PI, ts: A.K.trect(Math.min(x0, x1), Math.max(x0, x1), y0, y1), last: U.lastHit(C, K), m: WWM.m[type] ?? WWM.m.cut };
    R[1](A, K, c);
  });
}

// 발사: 한 번에 나간 투사체들 — 가운데 한 발에 마법을 싣는다 (나머지는 속성 꼬리만)
export function wwmShots(ws, C, list) {
  if (!ok(ws) || !list?.length) return;
  const R = RULES[ws.def.wwm].shot;
  if (!R) return;
  safe(() => {
    const [A, K] = tool(ws), el = RULES[ws.def.wwm].el, S = R[1], mid = list[(list.length - 1) >> 1];
    for (const pr of list) {
      if (!pr?.active) continue;
      if (pr !== mid) { U.ride(A, K, pr, { el, trail: el }); continue; }
      const c = { type: "shot", C, d: Math.sign(pr.vx) || ws.p.facing, m: WWM.m.shot, n: list.length };
      S.start?.(A, K, pr, c);
      U.ride(A, K, pr, { el, key: S.key?.(A), face: !0, hide: !!S.hide, trail: S.trail ?? el, once: S.once,
        frame: S.frame && ((Rd, dt) => S.frame(A, K, Rd, dt, c)),
        hit: S.hit && ((t, x, y, Rd) => S.hit(A, K, t, x, y, c, Rd)),
        end: S.end && ((x, y, Rd) => S.end(A, K, x, y, c, Rd)) });
    }
  });
}

// 특수: 바탕 특수 그대로 + 시작 · 단계가 바뀔 때마다 · 끝에 마법
const SPC = new WeakMap(); // 바탕 특수 → 마법 → 감싼 특수
export function wwmSpecial(def, base) {
  const m = def?.wwm, S = m && RULES[m]?.sp?.[1];
  if (!S || !base) return base;
  const M = SPC.get(base) ?? new Map();
  SPC.set(base, M);
  if (M.has(m)) return M.get(m);
  const ctx = (X, c) => { const ws = X.W; if (!ok(ws)) return null; const [A, K] = tool(ws), p = ws.p; return [A, K, { d: c.dir ?? p.facing, px: p.cx, py: p.cy, gy: A.gy(p.cx, p.body.y - 8), m: WWM.m.sp, c }]; };
  const run = (X, c, fn) => safe(() => { const q = ctx(X, c); q && fn(...q); });
  const out = {
    ...base,
    start(X, c, I) { base.start(X, c, I); c._wph = c.ph; c._wn = 0; S.start && run(X, c, (A, K, q) => S.start(A, K, q)); },
    tick(X, c, dt, I) {
      base.tick(X, c, dt, I);
      if (c.ph !== c._wph) { c._wph = c.ph; c._wn = (c._wn ?? 0) + 1; S.ph && run(X, c, (A, K, q) => S.ph(A, K, q, c._wn)); }
      S.tick && run(X, c, (A, K, q) => S.tick(A, K, q, dt));
    },
    end(X, c) { base.end?.(X, c); S.end && run(X, c, (A, K, q) => S.end(A, K, q, c._wn ?? 0)); },
  };
  M.set(m, out);
  return out;
}
