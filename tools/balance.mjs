// 구역별 난이도·보상 표 (balance.js 확인):  node --import ./tools/json-hook.mjs tools/balance.mjs
//   실체력 = 방어까지 친 체력 · 타수/초 = 그 단계 티어 장검(기본 능력치 성장 가정) · 값 = 처치 한 번의 전리품 평균 · 벌이 = 탐험 한 번(보통 60 · 정예 4 · 상자 4/4/3/1)
import fs from "node:fs";
import { BESTIARY } from "../src/forge/bestiary.js";
import { BY_ID } from "../src/forge/zones.js";
import * as LT from "../src/forge/loot.js";
import * as IT from "../src/forge/items.js";
import * as BAL from "../src/forge/balance.js";
const rd = (p) => fs.readFileSync(new URL("../src/" + p, import.meta.url), "utf8");
const src = rd("engine/data/monsters.js"), tpl = {}, spec = {}, se = {};
for (const m of src.matchAll(/id: "(\w+)",\s+name: "[^"]*",([\s\S]{0,700}?)gold: ([\d.]+)/g)) { const n = (k) => +(m[2].match(new RegExp("\b" + k + ": ([\d.]+)"))?.[1] ?? 0); /\bai:/.test(m[2]) && (tpl[m[1]] ??= { atk: n("atk"), def: n("def") }); }
for (const f of fs.readdirSync(new URL("../src/forge/foes/", import.meta.url))) if (/^r\w+\.js$/.test(f)) for (const b of rd("forge/foes/" + f).split(/register\("/).slice(1)) { const h = b.slice(0, 900), n = (k) => h.match(new RegExp("\b" + k + ": ([\d.]+)"))?.[1]; spec[b.slice(0, b.indexOf('"'))] = { hp: +(n("hpMul") ?? 1), atk: +(n("atkMul") ?? 1), def: n("def") }; }
for (const Z of Object.values(BESTIARY)) for (const m of Object.values(Z.bands).flat()) { const t = tpl[m.tpl], s = spec[m.id] ?? { hp: 1, atk: 1 }; if (!t) throw "원형 " + m.tpl; se[m.id] = { hp: Math.round(m.hp * s.hp), atk: Math.round(Math.max(4, Math.round(t.atk * 0.55)) * s.atk), def: s.def != null ? +s.def : Math.round(t.def * 0.5) }; }
const PW = [0, 1, 1.4, 2.2, 3.05, 4.35, 6.1]; // 단계 티어 장비 + 레벨·융합·패시브까지 친 화력
const EHP = [0, 111, 135, 165, 205, 255, 320]; // 같은 조건의 버티는 양
const wOf = (m) => (m.w ?? 1) * ((m.pack[0] + m.pack[1]) / 2);
const ev = (id) => LT.lootOf(id).reduce((s, l) => s + Math.min(0.95, LT.DROP_P[LT.LOOT[l].rar] * (LT.LOOT[l].elite ? 3 : 1)) * LT.LOOT[l].value, 0);
const rows = [];
for (const [zid, Z] of Object.entries(BESTIARY)) {
  const t = BAL.tierOf(zid), all = Object.values(Z.bands).flat();
  const avg = (e, f) => { let a = 0, w = 0; for (const m of all) if (!!m.e === e) { const k = e ? 1 : wOf(m); (a += f(m) * k), (w += k); } return a / w; };
  const eh = (m) => { const f = BAL.foe(m.id, se, zid); return f.hp * (1 + f.def / 100); };
  const nh = avg(!1, eh), na = avg(!1, (m) => BAL.foe(m.id, se, zid).atk), nv = avg(!1, (m) => ev(m.id)), xh = avg(!0, eh) * 2.6, xa = avg(!0, (m) => BAL.foe(m.id, se, zid).atk) * 1.35, xv = avg(!0, (m) => ev(m.id));
  const dps = 28.3 * PW[t], V = BAL.valueOf(BAL.stageOf(zid, "mid"));
  rows.push({ t, s: BAL.stageOf(zid), zid, name: Z.name, "보통체력": nh, "타수": (nh / dps / 0.4), "보통공": na, "버팀타": EHP[t] / na, "보통값": nv, "정예체력": xh, "정예초": xh / dps, "정예공": xa, "정예버팀": EHP[t] / xa, "정예값": xv, "값비": xv / nv, "벌이": 60 * nv + 4 * xv + V * (20 + 40 + 66 + 55), "다음장비": 140 * IT.GRADE_PRICE[Math.min(6, t + 1)] });
}
rows.sort((a, b) => a.s - b.s);
console.table(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(1) : v]))));
