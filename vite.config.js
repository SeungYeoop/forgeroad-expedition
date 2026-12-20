import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { ENTRIES, hashOf } from "./tools/arthash.mjs";

// 맵 갤러리(public/maps 91MB · map-gallery.html)는 개발용(dev 서버 타이틀 메뉴에서만 열림) → 배포판에서 뺀다
const dropDevGallery = {
  name: "drop-dev-gallery",
  apply: "build",
  closeBundle() {
    for (const p of ["maps", "map-gallery.html"]) rmSync(resolve("dist", p), { recursive: true, force: true });
  },
};

// 빌드(또는 dev 서버를 켤 때)마다 바뀌는 값. 배포판에는 version.json으로도 올려서, 켜져 있는 옛 게임이 새 배포를 알아챈다 (forge/appupdate.js)
const BUILD_ID = Date.now().toString(36);
const versionFile = {
  name: "version-file",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ id: BUILD_ID }) });
  },
};

// 소리 묶음 합치기 (forge/audsamp.js): 낱개 1,100개 대신 네 파일로 받는다. 이름에 내용 지문이 있어 오래 기억해도 된다
const SND = "public/snd/", PACK_GROUPS = ["core", "fx", "boss", "spots"], PACK = {}, PACK_DATA = {};
const MAN = JSON.parse(readFileSync("src/forge/sndman.json", "utf8"));
for (const g of PACK_GROUPS) {
  const fs = MAN.groups[g].filter((f) => existsSync(SND + f)), bufs = fs.map((f) => readFileSync(SND + f));
  const head = Buffer.from(JSON.stringify(fs.map((f, i) => [f, bufs[i].length]))), len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const all = Buffer.concat([len, head, ...bufs]);
  PACK[g] = `${g}-${createHash("sha1").update(all).digest("hex").slice(0, 10)}.pack`;
  PACK_DATA[PACK[g]] = all;
}
const sndPack = {
  name: "snd-pack",
  generateBundle() {
    for (const k in PACK_DATA) this.emitFile({ type: "asset", fileName: "snd/" + k, source: PACK_DATA[k] });
  },
  configureServer(s) {
    s.middlewares.use((q, r, next) => {
      const d = PACK_DATA[q.url.split("?")[0].split("/snd/")[1]];
      d ? (r.setHeader("Content-Type", "application/octet-stream"), r.end(d)) : next();
    });
  },
};

// 미리 구운 그림 (tools/bake.mjs · forge/baked.js): 그림 코드가 구울 때와 달라진 묶음은 뺀다 → 그 묶음은 예전처럼 폰에서 굽는다
const BAKED = {}, BMAN = existsSync("src/forge/baked.json") ? JSON.parse(readFileSync("src/forge/baked.json", "utf8")) : {};
const bakedOk = (k) => BMAN[k]?.art === hashOf(k);
for (const k in ENTRIES) {
  if (bakedOk(k)) (BAKED[k] = BMAN[k].map), BMAN[k].info && (BAKED[k + "Info"] = BMAN[k].info);
  else console.warn(`\n[baked] ${k} 만드는 코드가 바뀌었습니다 → npm run bake 를 돌리고 같이 커밋하세요 (지금은 폰에서 직접 굽습니다 = 느림)\n`);
}
const bakedDev = {
  name: "baked-dev",
  configureServer(s) {
    // 서버가 켜진 채 그림을 고치면 옛 파일을 주지 않는다 (404 → 일꾼이 새로 굽는다)
    s.middlewares.use((q, r, next) => {
      const k = /\/baked\/(\w+)\//.exec(q.url)?.[1];
      k && ENTRIES[k] && !bakedOk(k) ? ((r.statusCode = 404), r.end()) : next();
    });
  },
};

export default {
  base: "./",
  // 브라우저에 기억해 둔 그림(테스트 모드 몬스터 썸네일)을 새 코드에서 다시 굽게
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID), __SNDPACK__: JSON.stringify(PACK), __BAKED__: JSON.stringify(BAKED), __FXSHEETS__: readFileSync("src/forge/fxsheets.json", "utf8") },
  server: { port: 5173 },
  plugins: [dropDevGallery, versionFile, sndPack, bakedDev],
  // 게임 + 지형 실험실(여러 시드 비교 디버그 페이지) + 사운드 실험실(음악·효과음 듣기)
  // phaser는 따로 한 덩이: 게임 코드만 바뀐 배포에서는 브라우저가 기억해 둔 것을 그대로 쓴다 (vercel.json: /assets 오래 기억)
  build: {
    rollupOptions: {
      input: { main: "index.html", lab: "terrain-lab.html", sound: "sound-lab.html" },
      output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) },
    },
  },
};
