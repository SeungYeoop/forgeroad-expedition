// 하는 일: 미리 구운 그림(public/baked — tools/bake.mjs가 만든다)을 찾고 받아서 그림으로 푼다.
//   폰에서 몬스터 · 배경 · 세계 지도를 직접 구우면 들어가자마자 몇십 초 동안 모든 코어가 꽉 찬다 → 파일로 받는다
//   없거나 못 받으면 null — 부르는 쪽이 예전처럼 일꾼에게 굽게 한다
//   구역 설계(plan)만 webp가 아니라 gzip — natworker.js가 직접 받는다
// 쓰는 곳: foes/core.js(몬스터 시트) · engine/art/backgrounds.js(구역 배경) · worldmap.js(세계 지도)
/* global __BAKED__ */
// __BAKED__ = { foe: { 몬스터: 지문 }, bg: { 배경 지문: 파일 지문 }, map: { … } } (vite.config.js — 그림 코드와 안 맞는 묶음은 빈 것)
const MAN = typeof __BAKED__ === "undefined" ? {} : __BAKED__;
export const bakedUrl = (kind, id) => (MAN[kind]?.[id] ? `baked/${kind}/${id}-${MAN[kind][id]}.${kind === "plan" ? "bin" : "webp"}` : null);
export const bakedInfo = (kind) => MAN[kind + "Info"];
// 재료(팔레트 등) 지문: 구울 때와 재료가 다르면 이름이 달라 안 맞는다
export function keyOf(o) {
  const t = JSON.stringify(o);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
const once = (url, pri) => fetch(url, { priority: pri }).then((r) => (r.ok ? r.blob() : Promise.reject(r.status)));
// 파일 → ImageBitmap (푸는 일은 브라우저가 뒤에서). 실패하면 한 번 더, 그래도 안 되면 null
export function bakedImage(kind, id, hot = !0) {
  const url = bakedUrl(kind, id);
  if (!url || typeof createImageBitmap === "undefined") return Promise.resolve(null);
  const pri = hot ? "high" : "low";
  return once(url, pri).catch(() => once(url, pri)).then((b) => createImageBitmap(b)).catch(() => null);
}
// 그림에서 (0, y)부터 w × h를 새 캔버스로
export function slice(im, y, w, h) {
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h);
  c.getContext("2d").drawImage(im, 0, y, w, h, 0, 0, w, h);
  return c;
}
