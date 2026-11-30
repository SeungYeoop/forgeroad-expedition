// 의뢰서 글 검사: 모든 몬스터 · 전리품 이름 × 의뢰인 7 × 자리 10(+접수대 2) — 종이 밖으로 나감 / 글끼리 겹침 / 줄임표 / 그림 자리 없음
//   node tools/guildfit.mjs [이름수]   (서버를 새로 띄운 뒤 · 크롬 9333). 이름은 긴 차례로 고른다
const N = Number(process.argv[2] ?? 60);
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(process.env.TEST_URL || "http://localhost:5173/"), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
ws.onmessage = (ev) => { const d = JSON.parse(ev.data); d.id && (pend.get(d.id)?.(d), pend.delete(d.id)); };
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 500) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  for (let i = 0; i < 160 && !(await ev("!!window.__game")); i++) await sleep(500);
  await sleep(4000);
  await ev('window.__game.scene.stop("Title"), window.__game.scene.start("Hub", { hall: 1 })');
  await sleep(4000);
  console.log(await ev(`(async () => {
    const m = await import("/src/forge/glue.js"), GS = await import("/src/forge/guildsheet.js"), UI = await import("/src/forge/guildui.js"), LT = await import("/src/forge/loot.js"), BE = await import("/src/forge/bestiary.js");
    const h = window.__hub, G = m._GU, C = Object.keys(G.CLIENTS);
    const zoneOf = {};
    const mons = Object.entries(BE.BESTIARY).flatMap(([zid, Z]) => Object.values(Z.bands).flat().map((x) => ({ kind: "hunt", mid: x.id, mon: x.name, zid, zname: Z.name })));
    const loots = Object.values(LT.LOOT).filter((L) => L.mid).map((L) => ({ kind: "deliver", lid: L.lid, mid: L.mid, mon: L.monster, zid: L.zid, zname: L.zname }));
    const ln = (q) => (q.kind === "deliver" ? LT.LOOT[q.lid].name : q.mon || q.zname);
    const top = (a) => { a.sort((x, y) => ln(y).length - ln(x).length); const step = Math.max(1, Math.floor(a.length / (${N} / 2))); return [...a.slice(0, ${N}), ...a.filter((_, i) => i % step === 0)]; };
    const zl = Object.entries(BE.BESTIARY).map(([zid, Z]) => [zid, Z.name]).sort((x, y) => y[1].length - x[1].length).slice(0, 5);
    const extra = zl.flatMap(([zid, zname]) => [{ kind: "retrieve", who: "토르스텐", mon: "" }, { kind: "survey", mon: "" }, { kind: "urgent", mon: "", n: 18 }, { kind: "outlaw", mid: "hm_o3", mon: "외눈 토르비", who: "외눈 토르비" }].map((q) => ({ ...q, zid, zname })));
    const bt = top(mons).slice(0, 12).map((q) => ({ ...q, kind: "bounty", who: "잠들지 않는 " + q.mon }));
    const qs = [...top(mons), ...top(loots)];
    const bad = {}; let total = 0, nbad = 0;
    const W = { h };
    const check = (q, w, hh, run, where) => {
      const objs = [], A = UI._brush(W, (o) => (objs.push(o), o), w, hh);
      A.q = q;
      let small = 0; const oi = A.img;
      A.img = (x, y, key) => { return oi(x, y, "vx_px"); };
      try { run(A); } catch (e) { bad["EXC " + e.message] = 1; }
      total++;
      const tx = objs.filter((o) => o.type === "Text").map((o) => ({ s: o.text, x0: o.x - o.originX * o.width, y0: o.y - o.originY * o.height + 1, x1: o.x + (1 - o.originX) * o.width, y1: o.y + (1 - o.originY) * o.height - 2 }));
      const say = (why) => { nbad++; const k = where + " " + why.split(":")[0]; (bad[k] = bad[k] ?? { n: 0, ex: why }).n++; };
      for (const t of tx) { (t.x0 < 2 || t.x1 > w - 1 || t.y0 < 1 || t.y1 > hh + 1) && say("밖: " + t.s.replace(/\\n/g, "/") + " [" + [t.x0, t.y0, t.x1, t.y1].map(Math.round) + "] " + w + "x" + hh); /…/.test(t.s) && say("줄임표: " + t.s); }
      for (let i = 0; i < tx.length; i++) for (let j = i + 1; j < tx.length; j++) { const a = tx[i], b = tx[j], ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); ox > 1.5 && oy > 1.5 && say("겹침: " + a.s + " × " + b.s + " (" + Math.round(ox) + "," + Math.round(oy) + ") " + w + "x" + hh); }
      for (const o of objs) o.destroy();
    };
    const orig = {};
    for (const base of [...qs, ...extra, ...bt]) for (const c of C) {
      const kind = base.kind, n = base.n ?? (kind === "hunt" ? 12 : kind === "deliver" ? 13 : 1), q = { ...base, id: 3 + (ln(base).length % 2), client: c, text: (G.CLIENTS[c][kind] ?? ["{w}. 길드를 등지고 동료를 찌른 자다. {z}에 숨어 있다."])[0], rank: 4, spot: 0.5, n, have: 0, gold: 3126, fame: 60, due: 5 };
      for (let s = 0; s < 10; s++) { const [, , w, hh] = GS.cellOf(s, 0, 1); check(q, w, hh, (A) => GS.layout(A, q), c + " " + w + "x" + hh); }
      check(q, 76, 102, (A) => GS.deskLayout(A, q, { prog: "12 / 13", due: "5번" }), c + " 접수대큰");
      check(q, 76, 54, (A) => GS.deskLayout(A, q, { prog: "12 / 13", due: "5번" }), c + " 접수대작은");
    }
    return "검사 " + total + " · 문제 " + nbad + "\\n" + Object.entries(bad).sort((a, b) => (b[1].n ?? 0) - (a[1].n ?? 0)).slice(0, 40).map(([k, v]) => k + " ×" + v.n + "  예) " + v.ex).join("\\n");
  })()`));
} finally {
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
