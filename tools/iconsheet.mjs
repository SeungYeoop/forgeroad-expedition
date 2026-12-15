// 아이템 아이콘 판: 종류별로 모든 아이템을 티어 칸 위에 크게 · tiers = 같은 아이템 T1~T9 비교
//   node tools/iconsheet.mjs out.png <weapon|armor|skill|magic|rune|loot|tiers|lootN> [배율=3]
//   dev 서버(5173) + 디버깅 크롬(9333)
import fs from "node:fs";
const out = process.argv[2] ?? "shots/icons.png", kind = process.argv[3] ?? "weapon", Z = Number(process.argv[4] ?? 3);
const url = process.env.TEST_URL || "http://localhost:5173/";
const created = await (await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id)); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 400)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 600) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable");
  for (let i = 0; i < 240 && !(await ev("!!(window.__game && window.__game.textures.exists('alb_slot_t1') && window.__game.textures.exists('fa_W01'))")); i++) await sleep(500); // 아이콘은 타이틀 뒤에 구워진다 (bootIconsLate)
  await sleep(1500);
  const res = await ev(`(async () => {
    // 게임이 불러온 그 모듈(고친 파일은 ?t= 꼬리가 붙는다)을 써야 같은 표를 본다
    const imp = (p) => import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.split("?")[0].endsWith(p)) ?? p);
    const IT = await imp("/src/forge/items.js"), LT = await imp("/src/forge/loot.js"), ICN = await imp("/src/forge/glue/icons.js"), BAL = await imp("/src/forge/balance.js");
    const ICON = await imp("/src/forge/icons.js");
    const g = window.__game, sc = g.scene.getScenes(true)[0], T = g.textures, Z = ${Z}, KIND = ${JSON.stringify(kind)};
    let list = [];
    if (KIND.startsWith("goods")) {
      await import("/src/forge/goods.js");
      const q = KIND.split(":")[1];
      const bases = [...new Set(Object.keys(LT.LOOT).filter((k) => k.startsWith("gd.")).map((k) => k.split(".").slice(0, -1).join(".")))].filter((b) => !q || q.split(",").some((w) => b.includes(w)));
      for (const b of bases) for (let t = 1; t <= 9; t++) list.push({ it: LT.makeLoot(b + "." + t, 1), t, name: t === 1 ? LT.LOOT[b + "." + t].name : "" });
    } else if (KIND.startsWith("loot")) {
      const q = KIND.startsWith("lootq:") ? KIND.slice(6).split(",") : null;
      const ids = Object.keys(LT.LOOT).filter((k) => !LT.LOOT[k].pouch && (!q || q.some((w) => LT.LOOT[k].name.endsWith(w))));
      const page = q ? 0 : Number(KIND.slice(4) || 0), per = q ? 60 : 300;
      list = ids.slice(page * per, page * per + per).map((lid) => ({ it: LT.makeLoot(lid, 1), t: LT.lootTier(lid), name: LT.LOOT[lid].name }));
    } else if (KIND.startsWith("fuse:")) {
      // 융합 아이콘: fuse:ssbook · fuse:aabook [:쪽] — 쪽마다 120개
      const DF = await imp("/src/forge/fusion/defs.js"), [, beh, pg = "0"] = KIND.split(":");
      const keys = Object.keys(DF.FUSE_DEFS).filter((k) => DF.FUSE_DEFS[k].beh === beh).slice(+pg * 120, +pg * 120 + 120);
      for (const k of keys) { const [a, b] = k.split("+"), r = IT.fuse1(IT.makeBase(a, 4), IT.makeBase(b, 4)); r.item && list.push({ it: r.item, t: 4, name: DF.FUSE_DEFS[k].name }); }
    } else if (KIND.startsWith("tiers")) {
      for (const bid of (KIND.split(":")[1] ?? "W01,W02,W05,W07,W11,W14,A01,A02,A04,A06,A08,A10").split(",")) for (let t = 1; t <= 9; t++) list.push({ it: IT.makeBase(bid, t), t, name: t === 1 ? IT.BASE[bid].name : "" });
    } else {
      list = Object.keys(IT.BASE).filter((k) => IT.BASE[k].kind === KIND).map((k) => ({ it: IT.makeBase(k, 4), t: 4, name: IT.BASE[k].name }));
    }
    const cols = KIND.startsWith("fuse") ? 12 : KIND.startsWith("tiers") || KIND.startsWith("goods") ? 9 : KIND.startsWith("loot") ? 20 : 8, cw = 26 * Z + 8, ch = 26 * Z + (KIND.startsWith("loot") ? 18 : 22);
    const cv = document.createElement("canvas");
    cv.width = cols * cw + 8; cv.height = Math.ceil(list.length / cols) * ch + 8;
    const c = cv.getContext("2d");
    c.imageSmoothingEnabled = !1;
    c.fillStyle = "#1a1c22"; c.fillRect(0, 0, cv.width, cv.height);
    c.font = "11px sans-serif"; c.textAlign = "center";
    list.forEach((e, i) => {
      const x = 8 + (i % cols) * cw, y = 8 + Math.floor(i / cols) * ch;
      const sk = "alb_slot_t" + Math.max(1, e.t);
      T.exists(sk) && c.drawImage(T.get(sk).getSourceImage(), x, y, 26 * Z, 26 * Z);
      const key = ICN.albIcon(sc, e.it), src = T.get(key).getSourceImage();
      const s = Math.min(22 / src.width, 22 / src.height) * Z;
      c.drawImage(src, x + 13 * Z - (src.width * s) / 2, y + 13 * Z - (src.height * s) / 2, src.width * s, src.height * s);
      c.fillStyle = "#d8d0c0"; c.fillText((e.name || "").slice(0, 9), x + 13 * Z, y + 26 * Z + 13);
    });
    return { url: cv.toDataURL("image/png"), n: list.length };
  })()`);
  if (typeof res === "string") throw new Error(res);
  fs.writeFileSync(out, Buffer.from(res.url.split(",")[1], "base64"));
  console.log(JSON.stringify({ out, n: res.n, errors }));
} finally {
  ws.close();
  await fetch(`http://127.0.0.1:${process.env.CDP ?? 9333}/json/close/${created.id}`).catch(() => {});
}
