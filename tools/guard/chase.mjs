// 터치 공격 → 노린 적에게 걸어가 때리는지 확인 (dev 서버 5173 + 크롬 9333)
import { openTab, KEYS } from "./cdp.mjs";
const T = await openTab({ url: "http://localhost:5173/" });
const ok1 = await T.until("window.__game && window.__game.scene.isActive('Title')", 90000, 500);
await T.ev("window.__save.reset(), window.__game.scene.getScene('Title').scene.restart()");
await T.sleep(2500);
await T.key(...KEYS.Enter);
await T.until("window.__game.scene.isActive('Hub') && window.__hub && window.__hub.player", 60000, 500);
await T.sleep(2000);
await T.ev("window.__hub.startRun()");
const ok2 = await T.until("window.__run && window.__run.player && !window.__run.frLoad && window.__run.world", 120000, 500);
await T.sleep(3000);
await T.ev("window.__TOUCH = window.__touch, window.__touch.active = true");
await T.sleep(300);
// 플레이어에게서 가장 가까운(같은 높이 근처) 적 고르기
const pick = await T.ev(`(()=>{ const r=window.__run, p=r.player; const es=(r.enemies?.getChildren?.()??r.enemies??[]).filter(e=>e&&!e.dead&&e.body);
  es.sort((a,b)=>Math.abs(a.cx-p.cx)-Math.abs(b.cx-p.cx)); es.sort((a,b)=>Math.hypot(a.cx-p.cx,a.cy-p.cy)-Math.hypot(b.cx-p.cx,b.cy-p.cy)); const e=es[0]; if(e){ p.body.x=e.body.x-150; p.body.y=e.body.y-4; p.body.vx=0; p.body.vy=0; e.frozenTest=1; }
  if(!e) return JSON.stringify({n:es.length, px:p.cx, py:p.cy, near:es.slice(0,5).map(e=>[e.cx|0,e.cy|0])}); window.__tgt=e; window.__TOUCH.target=e; return JSON.stringify({n:es.length, px:p.cx, py:p.cy, ex:e.cx, ey:e.cy, hp:e.hp}); })()`);
console.log("선택", pick, await T.ev(`(()=>{const p=window.__run.player,W=p.weapons.def;return JSON.stringify({kind:W.kind,id:W.id,st:W.combo?.[0]?.range,proj:!!W.combo?.[0]?.projectile,ew:window.__tgt?.body?.w, keyAim:1})})()`));
await T.ev("window.__keys.vPress('attack', true)");
await T.sleep(100); console.log("상태", await T.ev(`(()=>{const r=window.__run,p=r.player,i=r.inp;return JSON.stringify({act:window.__TOUCH.active,tg:window.__TOUCH.target===window.__tgt,tcx:window.__TOUCH.target?.cx|0,aimDir:!!window.__TOUCH.aimDir,R:i.right,dead:window.__tgt.dead,rem:window.__tgt.removed,mr:p.weapons.mods?.range,dy:window.__tgt.cy-p.cy,L:i.left,ah:i.attackHeld,ka:window.__keys.keyAim?.(),down:window.__keys.isDown?.("attack",0),cur:!!p.weapons.cur,sp:!!p.weapons.sp})})()`));
const log = [];
for (let i = 0; i < 16; i++) {
  await T.sleep(250);
  log.push(await T.ev(`(()=>{ const p=window.__run.player, e=window.__tgt; return [Math.round(p.cx), e?Math.round(e.cx):0, e?Math.round(e.hp??-1):0, !!p.weapons?.attacking(), e?.dead?1:0].join(" "); })()`));
}
await T.ev("window.__keys.vPress('attack', false)");
console.log("px ex hp 공격중 죽음\n" + log.join("\n"));
console.log(`진입 ${ok1 && ok2} · 오류 ${T.errors.length}`);
for (const e of T.errors.slice(0, 5)) console.log("  " + String(e).slice(0, 200));
await T.close();
process.exit(0);
