// glue.js 나누기 전 손질 (동작 같음): 엔진 참조 R을 "저장" 절로 옮기고 setR로 넣는다
//   node tools/refactor/prep-glue.mjs <glue.js 경로>
import fs from "node:fs";
const f = process.argv[2];
const L = fs.readFileSync(f, "utf8").split("\n");
const at = (pred, what) => { const i = L.findIndex(pred); if (i < 0 || L.findIndex((l, j) => j > i && pred(l)) >= 0) throw new Error("못 찾음/여러 개: " + what); return i; };
// 1) let R + HERO_R 두 줄 빼기
const r = at((l) => l.startsWith("let R = null;"), "let R");
if (!L[r + 1].startsWith("export const HERO_R = () => R;")) throw new Error("HERO_R 줄 위치");
const rLine = L[r];
L.splice(r, 2);
// 2) "저장" 절 머리 앞에 넣기
const h = at((l) => l.startsWith("// ── ") && l.includes("저장") && l.length > 40 && !l.includes("탐험"), "저장 절");
L.splice(h, 0, rLine, "export const setR = (r) => (R = r);", "export const HERO_R = () => R;", "");
// 3) bind 안 R = refs → setR(refs)
const b = at((l) => l.startsWith("export function bind(refs) {"), "bind");
if (L[b + 1].trim() !== "R = refs;") throw new Error("bind 첫 줄");
L[b + 1] = "  setR(refs);";
fs.writeFileSync(f, L.join("\n"));
console.log("ok");
