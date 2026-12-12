// 엔진 참조(R) · 저장 도우미 · 색·유틸
import * as IT from "../items.js";
import * as BAL from "../balance.js";

export let R = null;

 // 엔진 참조 (main.js가 bind로 넘김)
export const setR = (r) => (R = r);

export const HERO_R = () => R;

// ── 저장 ─────────────────────────────────────────────
export const STARTER = {
  weapon: BAL.SHOP_WEAPONS, // 기본 무기 16종 전부 (12/03)
  armor: BAL.SHOP_ARMOR, // 기본 갑옷 20종 전부 (12/03)
  skill: [["S01", 50], ["S02", 120], ["S04", 120], ["S15", 140], ["S05", 160]],
  magic: [["M01", 50], ["M05", 140], ["M09", 140], ["M13", 140], ["M17", 140], ["M21", 140], ["M25", 160], ["M29", 160]],
};

export function saveDefaults() {
  // 맨몸으로 시작 (2026-11-30): 무기·갑옷·기술·마법 없이 (맨주먹 · 맨몸)
  return { owned: [], equip: { weapon: null, s1: null, s2: null, magic: null, armor: null } };
}

export const sd = () => {
  const d = R.save.data;
  IT.bindDestiny(d);
  (!d.fr || !Array.isArray(d.fr.owned)) && (d.fr = saveDefaults());
  d.fr.equip = { ...saveDefaults().equip, ...(d.fr.equip ?? {}) };
  return d.fr;
};

// ── 색·유틸 ─────────────────────────────────────────
export const elColor = (e) => (e ? IT.ELEMS[e]?.color ?? 0xffffff : 0xffffff);

export const elCss = (e) => (e ? IT.ELEMS[e]?.css ?? "#ffffff" : "#ffffff");

export const dispEl = (e) => (e ? IT.partsOf(e)[0] : "phys");

export const mixc = (a, b, t) => {
  const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

export const rnd = (a, b) => a + Math.random() * (b - a);
// 설정 「원소 속성 글자」(빙결 · 기절 · 반응 이름 …) — 기본 끔, 설정 창에서 켬
export const elTxtOn = () => R?.save?.data?.settings?.elText === !0;

export const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const dist2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
