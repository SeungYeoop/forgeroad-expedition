// 그림 코드 지문: 들머리 파일에서 상대 경로 import를 끝까지 따라가며 내용을 모은 해시 (줄바꿈 차이는 무시 — 윈도우와 배포 서버가 같은 값)
//   미리 구운 그림(public/baked)이 지금 코드와 맞는지 볼 때 쓴다: tools/bake.mjs가 적고 vite.config.js가 견준다
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// 그림과 상관없는 모듈은 안 센다 (수치 · 소리 · 도감 글을 고쳤다고 다시 구울 필요는 없다 · core.js는 색 섞기 도우미만 그림이 쓴다)
const SKIP = /(?:balance|bestiary|sndgame|audsamp|settle|rush|loot|materials|foes\/core)\.js$|\.json$/;

export function artHash(entries, full = false) {
  const seen = new Map();
  const walk = (f) => {
    if (seen.has(f) || (!full && SKIP.test(f.replace(/\\/g, "/")))) return;
    const t = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
    seen.set(f, t);
    for (const m of t.matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)) walk(resolve(dirname(f), m[1]));
  };
  entries.forEach((e) => walk(resolve(e)));
  const h = createHash("sha1");
  for (const t of [...seen.values()].map((v) => createHash("sha1").update(v).digest("hex")).sort()) h.update(t);
  return h.digest("hex").slice(0, 12);
}
// 구역 색 · 구역 목록은 안 센다: 게임이 재료 지문(baked.js keyOf)으로 따로 맞춰 본다
export const ENTRIES = {
  foe: ["src/forge/foes/models.js", "src/forge/foes/sheet.js"],
  map: ["src/forge/worldmap_gen.js"],
  bg: ["src/forge/bgjob.js"],
  cover: ["src/forge/coverart.js"],
  plan: ["src/forge/natgen.js", "src/forge/zones.js", "src/forge/planfile.js", "src/engine/consts.js"],
};
// 구역 설계는 틀리면 땅이 어긋나므로 딸린 파일을 하나도 빼지 않고 센다 (수치만 고쳐도 다시 굽는다 — 1분이면 된다)
export const hashOf = (kind, root = ".") => artHash(ENTRIES[kind].map((p) => resolve(root, p)), kind === "plan");
