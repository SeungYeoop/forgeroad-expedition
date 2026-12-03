// 무기 계열 장 시트 (퀄리티 계획 1-5~1-7): 계열 장마다 몸 + 무기(손에 쥔 자리·각도)를 회색 바탕에 4배로
//   node tools/atksheet.mjs [그림.png] [무기,…=sword,dual,gauntlet] [갑옷=steel] [배율=4]
//   줄 = 무기 하나의 장 묶음(콤보 1~3타 각 6장 · 점프 · 대시 2 · 모으기 4 · 놓음 2 · 특수 6)
//   손 검사: 장마다 손 좌표에서 1칸 안에 몸·앞팔 그림이 있는지(쥔 손이 허공에 있지 않은지) → handMiss
import fs from "node:fs";
const url = process.env.TEST_URL || "http://localhost:5173/";
const [out = "shots/hero/atk.png", wl = "sword,dual,gauntlet", armor = "steel", scale = "4"] = process.argv.slice(2);
fs.mkdirSync(out.replace(/[^/\\]+$/, ""), { recursive: true });
const created = await (await fetch("http://127.0.0.1:9333/json/new?" + encodeURIComponent(url), { method: "PUT" })).json();
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map(), errors = [];
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) (pend.get(d.id)?.(d), pend.delete(d.id));
  else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
};
const send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; return r?.exceptionDetails ? "ERR " + r.exceptionDetails.exception?.description?.slice(0, 400) : r?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await send("Runtime.enable");
  await send("Page.bringToFront");
  for (let i = 0; i < 160 && !(await ev("!!(window.__game && window.__FG && window.__FG.HERO_R && window.__FG.HERO_R() && window.__FG.HERO.POSES.length)")); i++) await sleep(500);
  await sleep(6000);
  await ev('window.__game.scene.stop("Title"); window.__game.scene.start("Run")');
  for (let i = 0; i < 240; i++) { await sleep(500); if (await ev("!!(window.__run && window.__run.player && window.__run.player.weapons && !window.__run.frLoad)")) break; }
  await sleep(1500);
  const r = await ev(`(async () => {
    const sc = window.__run, p = sc.player, W = p.weapons, H = window.__FG.HERO, R0 = window.__FG.HERO_R(), S = ${Number(scale)};
    const AT = await import("/src/forge/heroatk.js");
    p.stats.armorId = ${JSON.stringify(armor)}; p.applyStats?.(p.stats);
    H.ensureHero(sc, R0, ${JSON.stringify(armor)});
    const wids = ${JSON.stringify(wl)}.split(",");
    const rows = [];
    for (const wid of wids) {
      W.ids = [wid, null]; W.slot = 0; W.load();
      const fam = H.FAM_OF[wid], F = H.FAM_F[fam];
      if (!F) continue;
      for (let i = 0; i < 400 && !H.famReady(p, fam); i++) { H.bakeTick(50); await new Promise((r) => setTimeout(r, 0)); }
      const w1 = { img: W.ws.texture.getSourceImage(), fr: W.ws.frame, ox: W.ws.originX, oy: W.ws.originY };
      const two = wid === "dual" || wid === "gauntlet";
      const w2 = two ? { img: W.ws2.texture.getSourceImage(), fr: W.ws2.frame, ox: W.ws2.originX, oy: W.ws2.originY } : null;
      // 무기가 쓰는 타만 (HIT_PICK: 낫 = 2·3타, 석궁 = 4타, 활 = 1~3타)
      const pk = AT.HIT_PICK[wid], use = pk ? [...new Set(Array.isArray(pk) ? pk : pk.list)] : [0, 1, 2];
      const groups = [...use.map((k) => [(k + 1) + "타", F.hits[k]]), ["점프·대시", [F.jump, ...F.dash]], ["모으기·놓음", [...F.charge, ...F.release]], ["특수", F.special]].filter((g) => g[1].length);
      rows.push({ wid, fam, w1, w2, groups });
    }
    const cw = 64, ch = 64, LW = 70;
    const nRows = rows.reduce((n, R) => n + R.groups.length, 0);
    const c = document.createElement("canvas"); c.width = (LW + 6 * cw) * S; c.height = (nRows * ch + 4) * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#2c3038"; x.fillRect(0, 0, c.width, c.height);
    const body = R0 && sc.textures.get("hero_" + ${JSON.stringify(armor)} + "_body"), arm = sc.textures.get("hero_" + ${JSON.stringify(armor)} + "_arm");
    const blit = (tex, f, ox, oy) => { const F = tex.get(f); x.drawImage(F.source.image, F.cutX, F.cutY, F.cutWidth, F.cutHeight, ox * S, oy * S, F.cutWidth * S, F.cutHeight * S); };
    const weapon = (w, hx, hy, a, sx, ox, oy) => {
      x.save(); x.translate((ox + hx + 0.5) * S, (oy + hy + 0.5) * S); x.rotate(a); x.scale(sx, 1);
      x.drawImage(w.img, w.fr.cutX, w.fr.cutY, w.fr.cutWidth, w.fr.cutHeight, -w.ox * w.fr.cutWidth * S, -w.oy * w.fr.cutHeight * S, w.fr.cutWidth * S, w.fr.cutHeight * S);
      x.restore();
    };
    // 손 검사용: 몸·앞팔 버퍼 알파
    const alphaAt = (tex, f) => { const F = tex.get(f), cv = document.createElement("canvas"); cv.width = 48; cv.height = 48; const g = cv.getContext("2d"); g.drawImage(F.source.image, F.cutX, F.cutY, 48, 48, 0, 0, 48, 48); return g.getImageData(0, 0, 48, 48).data; };
    const near = (A, B, h) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = h[0] + dx, Y = h[1] + dy; if (X < 0 || Y < 0 || X > 47 || Y > 47) continue; const k = (Y * 48 + X) * 4 + 3; if (A[k] > 0 || B[k] > 0) return !0; } return !1; };
    let row = 0, miss = [], frames = 0;
    for (const R of rows) for (const [label, list] of R.groups) {
      const oy = row * ch + 2;
      x.fillStyle = "#e8e8e8"; x.font = (6 * S) + "px monospace"; x.fillText(R.wid, 3 * S, (oy + 24) * S); x.fillText(label, 3 * S, (oy + 34) * S);
      list.forEach((fi, k) => {
        const ox = LW + k * cw + 8, P = H.POSES[fi], w = P.w ?? {}, hf = H.HANDS[fi], hb = H.HANDS_B[fi];
        x.fillStyle = "#454b58"; x.fillRect((ox - 8) * S, (oy - 2) * S, (cw - 2) * S, (ch - 2) * S);
        x.fillStyle = "#5a6070"; x.fillRect((ox - 8) * S, (oy + 48) * S, (cw - 2) * S, S);
        const sx = w.sx ?? 1, gk = R.wid === "gauntlet" ? 0.4 : 1;
        R.w2 && weapon(R.w2, hb[0], hb[1], (w.a2 ?? 0) * gk, 1, ox, oy);
        w.back && weapon(R.w1, hf[0], hf[1], (w.a ?? 0) * gk, sx, ox, oy);
        blit(body, fi, ox, oy);
        w.back || weapon(R.w1, hf[0], hf[1], (w.a ?? 0) * gk, sx, ox, oy);
        blit(arm, fi, ox, oy);
        frames++;
        const A = alphaAt(body, fi), B = alphaAt(arm, fi);
        near(A, B, hf) || miss.push(R.wid + " " + label + " " + k + " 앞손"), R.w2 && !near(A, B, hb) && miss.push(R.wid + " " + label + " " + k + " 뒷손");
        // 두 손 쥐기: 뒷손이 자루 위(앞손 + g·방향)에서 1.5칸 안
        const g = AT.GRIP2[R.fam];
        if (g !== void 0) { const ex = hf[0] + g * sx * Math.cos(w.a ?? 0), ey = hf[1] + g * Math.sin(w.a ?? 0), d = Math.hypot(hb[0] - ex, hb[1] - ey); d > 1.5 && miss.push(R.wid + " " + label + " " + k + " 뒷손 자루에서 " + d.toFixed(1)); }
      });
      row++;
    }
    return { png: c.toDataURL("image/png"), frames, miss };
  })()`);
  if (typeof r === "string") throw new Error(r);
  fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  console.log(JSON.stringify({ out, frames: r.frames, handMiss: r.miss.length, miss: r.miss.slice(0, 20) }));
} finally {
  console.log(JSON.stringify({ errors }));
  ws.close();
  await fetch("http://127.0.0.1:9333/json/close/" + created.id).catch(() => {});
}
