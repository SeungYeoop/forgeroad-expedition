// 몬스터 그림에서 색 뽑기 → src/forge/icons/foepal.js (전리품 아이콘이 그 몬스터의 색 · 무늬를 따른다)
//   node --import ./tools/json-hook.mjs tools/foepal.mjs
//   몬스터마다 대기 그림 첫 장의 칸을 색상(12칸) · 무채색(어둠 · 회색 · 흰빛)으로 나눠 많이 쓴 순서대로:
//   m = 몸 색 · s = 둘째 색 · a = 눈에 띄는 색(눈 · 빛 · 무늬) · d = 가장 짙은 색(외곽 쪽) · p = 무늬 정도(0 민무늬 ~ 1 얼룩 많음)
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const root = new URL("../src/forge/", import.meta.url).href;
const { MODELS } = await import(root + "foes/models.js");
const { renderSheet } = await import(root + "foes/sheet.js");
const { LOOT } = await import(root + "loot.js");
const mids = [...new Set(Object.values(LOOT).filter((v) => !v.pouch).map((v) => v.mid))];
const hsl = (c) => {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const out = {}, miss = [];
for (const mid of mids) {
  const M = MODELS[mid];
  if (!M) { miss.push(mid); continue; }
  let s;
  try { s = renderSheet(M, mid); } catch (e) { miss.push(mid + ":" + String(e).slice(0, 60)); continue; }
  const f = s.fi.idle?.[0] ?? 0, ox = (f % s.cols) * s.fw, oy = Math.floor(f / s.cols) * s.fh;
  const bins = new Map();
  let total = 0, edges = 0, darkest = null, dl = 9;
  const px = [];
  for (let y = 0; y < s.fh; y++) for (let x = 0; x < s.fw; x++) {
    const v = s.buf[(oy + y) * s.W + ox + x];
    if ((v >>> 24) < 128) { px.push(-1); continue; }
    const c = ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
    px.push(c);
    const [h, sat, l] = hsl(c);
    if (l < 0.13) { l < dl && ((dl = l), (darkest = c)); continue; }
    total++;
    const key = sat < 0.16 ? (l < 0.35 ? "k" : l < 0.72 ? "g" : "w") : "h" + Math.round(h / 30) % 12;
    const b = bins.get(key) ?? { n: 0, cols: [], sat: 0, l: 0 };
    b.n++, b.cols.push([l, c]), (b.sat += sat), (b.l += l);
    bins.set(key, b);
  }
  // 무늬 정도: 이웃 칸과 색상 칸이 다른 비율
  for (let y = 0; y < s.fh; y++) for (let x = 1; x < s.fw; x++) {
    const a = px[y * s.fw + x], b = px[y * s.fw + x - 1];
    if (a < 0 || b < 0) continue;
    const ha = hsl(a), hb = hsl(b);
    Math.abs(ha[0] - hb[0]) > 40 && ha[1] > 0.16 && hb[1] > 0.16 && edges++;
  }
  const rep = (b) => { b.cols.sort((p, q) => p[0] - q[0]); return b.cols[Math.floor(b.cols.length * 0.6)][1]; };
  const list = [...bins.entries()].map(([k, b]) => ({ k, n: b.n, c: rep(b), sat: b.sat / b.n, l: b.l / b.n })).sort((a, b) => b.n - a.n);
  if (!list.length) { miss.push(mid + ":empty"); continue; }
  const m = list[0], s2 = list.find((e) => e !== m && e.n > total * 0.06) ?? m;
  const acc = list.filter((e) => e !== m && e !== s2 && e.n >= Math.max(2, total * 0.006)).sort((a, b) => b.sat * (0.5 + b.l) - a.sat * (0.5 + a.l))[0] ?? s2;
  out[mid] = { m: m.c, s: s2.c, a: acc.c, d: darkest ?? 0x100c10, p: +Math.min(1, edges / Math.max(1, total) * 6).toFixed(2) };
}
const hex = (c) => "0x" + c.toString(16).padStart(6, "0");
const lines = Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: { m: ${hex(v.m)}, s: ${hex(v.s)}, a: ${hex(v.a)}, d: ${hex(v.d)}, p: ${v.p} },`);
const file = fileURLToPath(new URL("../src/forge/icons/foepal.js", import.meta.url));
fs.writeFileSync(file, `// 몬스터 색 표 (tools/foepal.mjs가 몬스터 그림에서 뽑아 만든다 — 손으로 고치지 않는다)\n//   m 몸 · s 둘째 · a 눈에 띄는 색 · d 가장 짙은 색 · p 무늬 정도\nexport const FOEPAL = {\n${lines.join("\n")}\n};\n`);
console.log(Object.keys(out).length, "monsters ·", miss.length, "missing:", miss.slice(0, 20).join(" "));
