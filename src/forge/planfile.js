// 하는 일: 구역 설계(natgen packPlan 결과)를 파일로 싸고 푼다 — [글 길이 u32][JSON][밀도장 바이트]를 gzip으로
//   숫자 배열(Int16 · Float32 · Float64)은 JSON 안에 base64로 넣는다 (값 그대로)
// 쓰는 곳: tools/bake.mjs(싸기) · natworker.js(풀기)
const TA = { Int8Array, Int16Array, Float32Array, Float64Array };
const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = (t, s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new TA[t](u.buffer); };

// 싸기: o = 설계 조건(씨앗 · 위아래 출구) — 풀 때 같은 조건인지 본다
export function packFile(data, o) {
  const { d, ...rest } = data;
  const js = new TextEncoder().encode(JSON.stringify({ o, t: d.constructor.name, rest }, (k, v) => (ArrayBuffer.isView(v) ? { $ta: v.constructor.name, b: b64(v) } : v)));
  const out = new Uint8Array(4 + js.length + d.byteLength);
  new DataView(out.buffer).setUint32(0, js.length, !0);
  out.set(js, 4), out.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), 4 + js.length);
  return out;
}
export function readFile(u8, o) {
  const n = new DataView(u8.buffer, u8.byteOffset).getUint32(0, !0);
  const J = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n)), (k, v) => (v && v.$ta ? un64(v.$ta, v.b) : v));
  for (const k of ["seed", "up", "down", "Ft"]) if (J.o[k] !== o[k]) return null;
  return { d: new TA[J.t](u8.slice(4 + n).buffer), ...J.rest };
}
export const gunzip = async (res) => new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
