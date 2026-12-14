// 터치 조작 검사: 실제 터치 이벤트(CDP)로 이동 · 점프 · 공격 · HUD 칸 · 창 열기/닫기 · 목록 쓸기 · 길게 누르기
const ok = [], bad = [];
const check = (name, v) => (v ? ok : bad).push(name);
export default async (T) => {
  const ctr = async (sel) => T.ev(`const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,vis:r.width>0};`);
  const hold = async (sel, ms) => { const c = await ctr(sel); await T.touch("touchStart", [{ x: c.x, y: c.y, id: 7 }]); await T.wait(ms); await T.touch("touchEnd", []); };
  await T.wait(9000);
  // 타이틀: 터치로 메뉴 고르기 건너뛰고 바로 거점
  await T.ev(`window.__save.data.tutorialDone=!0;window.__game.scene.getScene("Title").scene.start("Hub");`);
  await T.wait(6000);
  check("거점: 조작층 보임", (await T.ev(`return document.getElementById("tc").className`)).includes("play"));
  await T.shot("10_hub");
  // 조이스틱 오른쪽으로 1초
  const x0 = await T.ev(`return window.__hub.player.cx`);
  const z = await T.ev(`const r=document.querySelector("#tc .zone").getBoundingClientRect();return {x:r.left+r.width*0.4,y:r.bottom-r.height*0.3}`);
  await T.touch("touchStart", [{ x: z.x, y: z.y, id: 1 }]);
  for (let i = 1; i <= 6; i++) (await T.wait(40), await T.touch("touchMove", [{ x: z.x + i * 10, y: z.y, id: 1 }]));
  // 누른 채 점프 (두 손가락)
  const jb = await ctr("[data-id=jump]");
  await T.wait(600);
  const y0 = await T.ev(`return window.__hub.player.body.y`);
  await T.touch("touchStart", [{ x: z.x + 60, y: z.y, id: 1 }, { x: jb.x, y: jb.y, id: 2 }]);
  await T.wait(250);
  const y1 = await T.ev(`return window.__hub.player.body.y`);
  await T.touch("touchEnd", [{ x: z.x + 60, y: z.y, id: 1 }]);
  await T.wait(300);
  await T.touch("touchEnd", []);
  const x1 = await T.ev(`return window.__hub.player.cx`);
  check(`거점: 조이스틱 이동 (${Math.round(x0)}→${Math.round(x1)})`, x1 > x0 + 10);
  check(`거점: 점프 (${Math.round(y0)}→${Math.round(y1)})`, y1 < y0 - 3);
  // 설정 창: 터치면 "조작: 바꾸기" 자리에 터치 설정 줄
  const rows = await T.ev(`const h=window.__hub;h.openSettings();const P=h.panelOpen;return P?.rows?.map(r=>r.label()).slice(0,5).join(" | ")`);
  check("설정: 터치 줄 (" + rows + ")", /터치 단추 크기/.test(rows) && !/조작: 바꾸기/.test(rows));
  await T.shot("19_settings");
  await T.ev(`window.__hub.panelOpen?.close?.()`);
  await T.wait(400);
  // 탐험으로
  await T.ev(`window.__hub.scene.start("Run");`);
  await T.wait(20000);
  for (let i = 0; i < 20 && !(await T.ev(`return !!window.__game.scene.getScene("Hud")?.frMiniBg?.visible && !window.__run.frLoad`)); i++) await T.wait(1000);
  check("전체 화면 대상 = 문서 전체", await T.ev(`return window.__game.scale.fullscreenTarget===document.documentElement`));
  check("기술 단추 상태", await T.ev(`return [...document.querySelectorAll("#tc .b.sk")].every(e=>e.classList.contains("lock")||e.classList.contains("empty")||e.style.getPropertyValue("--ico").includes("url"))`));
  check("탐험: 조작층 run", (await T.ev(`return document.getElementById("tc").className`)).includes("run"));
  await T.shot("11_run");
  // HUD 키 글자 숨김
  check("탐험: HUD 키 글자 숨김", await T.ev(`const h=window.__game.scene.getScene("Hud");return !h.frUse.some(o=>o.key.visible)&&!h.frKeyBadges.some(o=>o.visible)`));
  // 공격 버튼 누르고 있기 → 공격 중
  const atkC = await ctr("#tc .b.atk");
  await T.touch("touchStart", [{ x: atkC.x, y: atkC.y, id: 3 }]);
  await T.wait(300);
  const atk = await T.ev(`return !!window.__run.inp.attackHeld || window.__keys.isDown("attack")`);
  await T.touch("touchEnd", []);
  check("탐험: 공격 버튼", atk);
  // 적 하나 → 대상 꺾쇠 · 공격 끌기 = 조준 화살
  await T.ev(`const r=window.__run,p=r.player,ids=Object.keys(window.__FG.FOES?.DEFS??{});const e=r.spawnEnemy("gm_slime",p.cx+70,p.body.y,{});e&&(e.aggro=!1);return !!e`).catch(() => {});
  await T.wait(600);
  check("적 근처 → 대상 꺾쇠", await T.ev(`return document.querySelector("#tc .tgt").classList.contains("on")`));
  await T.shot("16_target");
  await T.touch("touchStart", [{ x: atkC.x, y: atkC.y, id: 8 }]);
  for (let i = 1; i <= 6; i++) (await T.wait(30), await T.touch("touchMove", [{ x: atkC.x - i * 14, y: atkC.y - i * 6, id: 8 }]));
  await T.wait(150);
  const aimOn = await T.ev(`return document.getElementById("tc").classList.contains("aiming") && !!window.__touch.aimDir`);
  await T.shot("17_aim");
  await T.touch("touchEnd", []);
  await T.wait(100);
  check("공격 끌기 → 조준 화살", aimOn);
  check("손 떼면 조준 끝", await T.ev(`return !document.getElementById("tc").classList.contains("aiming") && !window.__touch.aimDir`));
  // 기술 끌어서 ✕ 자리에 놓기 → 취소
  const s1 = await ctr("[data-id=s1]"), xzc = await T.ev(`const r=document.querySelector("#tc .xz").getBoundingClientRect();return {w:r.width}`);
  await T.touch("touchStart", [{ x: s1.x, y: s1.y, id: 9 }]);
  for (let i = 1; i <= 5; i++) (await T.wait(30), await T.touch("touchMove", [{ x: s1.x - i * 10, y: s1.y - i * 10, id: 9 }]));
  const xr = await T.ev(`const r=document.querySelector("#tc .xz").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}`);
  check("기술 끌기 → ✕ 자리 보임", xr.w > 0 && xzc.w === 0);
  for (let i = 1; i <= 6; i++) (await T.wait(30), await T.touch("touchMove", [{ x: s1.x + ((xr.x - s1.x) * i) / 6, y: s1.y + ((xr.y - s1.y) * i) / 6, id: 9 }]));
  check("✕ 위 → 빨갛게", await T.ev(`return document.querySelector("#tc .xz").classList.contains("hot")`));
  await T.shot("18_cancel");
  await T.touch("touchEnd", []);
  await T.wait(100);

  check("✕에 놓으면 취소", await T.ev(`return !window.__touch.aimDir && !document.getElementById("tc").classList.contains("xon")`));
  // 미니맵 탭 → 지도
  const mm = await T.ev(`const h=window.__game.scene.getScene("Hud"),b=h.frMiniBg.getBounds(),r=window.__game.canvas.getBoundingClientRect();return {x:r.left+(b.x+12)*r.width/640,y:r.top+(b.y+12)*r.height/360}`);
  console.log("미니맵", JSON.stringify(mm), await T.ev(`const h=window.__game.scene.getScene("Hud");const e=document.elementFromPoint(${mm.x},${mm.y});return [e?.tagName,e?.className,h.frMiniBg.visible,h.frMiniBg.active,JSON.stringify(h.frMiniBg.getBounds())].join(" ")`));
  await T.tap(mm.x, mm.y);
  await T.wait(700);
  check("탐험: 미니맵 탭 → 지도", await T.ev(`return !!window.__game.scene.getScene("Hud").frMap`));
  check("지도: 조작층 modal", (await T.ev(`return document.getElementById("tc").className`)).includes("modal"));
  // 집기 (확대)
  const zi0 = await T.ev(`return window.__game.scene.getScene("Hud")._wmView?.V?.z ?? JSON.stringify(window.__game.scene.getScene("Hud")._wmView?.V)`);
  const cx = T.vp.W / 2, cy = T.vp.H / 2;
  await T.touch("touchStart", [{ x: cx - 30, y: cy, id: 4 }, { x: cx + 30, y: cy, id: 5 }]);
  for (let i = 1; i <= 8; i++) (await T.wait(30), await T.touch("touchMove", [{ x: cx - 30 - i * 15, y: cy, id: 4 }, { x: cx + 30 + i * 15, y: cy, id: 5 }]));
  await T.touch("touchEnd", []);
  await T.wait(300);
  const zi1 = await T.ev(`return window.__game.scene.getScene("Hud")._wmView?.V?.z ?? JSON.stringify(window.__game.scene.getScene("Hud")._wmView?.V)`);
  check(`지도: 두 손가락 확대 (${zi0} → ${zi1})`, zi0 !== zi1);
  await T.shot("12_map");
  await hold("#tc .b.modalonly", 80);
  await T.wait(600);
  check("지도: ✕ 닫기", await T.ev(`return !window.__game.scene.getScene("Hud").frMap`));
  // 가방 버튼
  await hold("[data-id=bag]", 80);
  await T.wait(800);
  const bagOpen = await T.ev(`return !!window.__game.scene.getScene("Hud").frBag`);
  check("가방 버튼 → 가방", bagOpen);
  await T.shot("13_bag");
  // 가방 칸 탭 → 고정(설명)
  await T.ev(`window.__FG.giveItem?.(window.__run, "potion_hp1", 5)`).catch(() => {});
  await hold("#tc .b.modalonly", 80);
  await T.wait(600);
  check("가방: ✕ 닫기", await T.ev(`return !window.__game.scene.getScene("Hud").frBag`));
  // 일시정지
  await hold("[data-id=pause]", 80);
  await T.wait(800);
  await T.shot("14_pause");
  const paused = await T.ev(`return window.__game.scene.isPaused("Run")`);
  check("Ⅱ → 일시정지", paused);
  await hold("#tc .b.modalonly", 80);
  await T.wait(800);
  check("일시정지 ✕ → 돌아옴", !(await T.ev(`return window.__game.scene.isPaused("Run")`)));
  console.log("통과:\n  " + ok.join("\n  "));
  if (bad.length) throw new Error("실패:\n  " + bad.join("\n  "));
};
