// ④ 보스 방 (4-1): 문 · 잠금 · 귀환 막기
//   방 모양은 natgen.js bossRoom이 판다 (P.boss: 구역 px). 여기서는 게임 안에서 문을 다룬다.
//   - 문: 방 양쪽 입구에 쇠살문. 열려 있을 때는 천장 바위 속에 숨어 있다 (지형 뒤 깊이)
//   - 잠금: 보스가 살아 있는 구역에서 방 안으로 들어서면 두 문이 떨어져 닫힌다 → 보스가 쓰러지면 올라간다
//   - 잠긴 동안: 문은 움직이는 장치 충돌 사각형(world.dyn)으로 막고, 귀환은 안 된다 (glue recall이 sc.bossLock을 본다)
//   보스 정의(BOSS_OF)는 4-3부터 구역마다 채운다. 정의가 없는 방은 잠기지 않는다 (개발: window.__bossLock = 1 이면 잠금만 시험)
// ④ 4-2 흐름: 들어감(처음 2.2초 · 다음 0.6초, 카메라가 보스로, 이름 한 줄) → 싸움(위 가운데 체력바 · 단계 눈금 · 늦게 따라오는 잃은 몫)
//   → 단계 전환 1.2초(보스·주인공 무적, 방이 바뀜) → 마지막 타 0.5초 느려짐 · 음악 끊김 → 고유 죽음 → 죽은 자리에 보스 상자(글 없음)
//   버팀: 막대는 안 보이고, 일정 피해마다 무릎 꿇고 2.5초 빈틈. 숫자는 balance.js BOSS_FLOW
//   저장: 탐험 기록 run.bossIds → 탐험이 끝날 때 보스별 처치 수(bossKills)에만 더한다. 한 탐험에 한 번(fr.bossDone)
import * as SND from "./sndgame.js";
let R = null, K = {};
export const bindBossRoom = (r, k = {}) => ((R = r), (K = k));
// 구역 id → { id(몬스터 id), name, phases:[남은 체력 몫…], hp(보통 몬스터의 몇 배), atk, intro?(sc,e,S), phase?(sc,e,n,S), death?(sc,e,S), tick?(sc,S,dt), teardown?(sc,S), music? }
export const BOSS_OF = {};
// 시험: window.__bossTest = "gm_ogre" 이면 정의가 없는 방에도 그 몬스터가 보스로 나온다
const DEV = !!import.meta.env?.DEV; // 시험 스위치는 개발 서버에서만
const defOf = (zid) => BOSS_OF[zid] ?? (DEV && typeof window !== "undefined" && window.__bossTest ? { id: window.__bossTest, name: "시험 상대", phases: [0.6, 0.3], test: 1 } : null);
const DOOR_W = 20;

// 쇠살문 그림: 세로 쇠막대 셋 + 가로 띠 + 리벳 + 아래 뾰족 끝 · 녹과 때 (사실적인 낡은 쇠)
function doorTex(sc, h) {
  const key = `br_door_${h}`;
  if (sc.textures.exists(key)) return key;
  const w = DOOR_W, c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const hs = (a, b) => { let v = (a * 374761393 + b * 668265263) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const put = (x, y, c, a = 255) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = (y * w + x) * 4;
    d[k] = (c >> 16) & 255, d[k + 1] = (c >> 8) & 255, d[k + 2] = c & 255, d[k + 3] = a;
  };
  const mix = (a, b, t) => {
    const ch = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255], A = ch(a), B = ch(b);
    return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t);
  };
  // 쇠 램프 (밝음 → 어둠)
  const IR = [0xa4a8ae, 0x767a82, 0x52565e, 0x363940, 0x1e2026];
  const RUST = [0x8a5a3a, 0x6a4028, 0x4a2c1c];
  const metal = (x, y, lv) => {
    // 위로 갈수록 그을음, 군데군데 녹
    const soot = Math.max(0, 1 - y / (h * 0.5)) * 0.35;
    let c = IR[Math.min(4, lv)];
    const r = hs(x * 3 + 1, y * 7 + 2);
    if (r > 0.9) c = mix(c, RUST[Math.floor(hs(x, y) * 3)], 0.7);
    else if (r < 0.06) c = mix(c, IR[Math.max(0, lv - 1)], 0.6);
    return mix(c, 0x101014, soot);
  };
  const bars = [2, 8, 14], spike = 7, bandY = [];
  for (let y = h - spike - 10; y > 6; y -= 18 + Math.floor(hs(y, 5) * 6)) bandY.push(y);
  // 세로 막대 (3px: 밝은 왼쪽 · 가운데 · 어두운 오른쪽 + 바깥 어두운 테)
  for (const bx of bars) {
    for (let y = 0; y < h; y++) {
      const tip = y - (h - spike); // 0..spike: 뾰족 끝
      if (tip >= 0) {
        const half = Math.max(0, 1.5 - (tip / spike) * 1.5);
        if (half < 0.4 && tip > spike - 1) continue;
        put(bx + 1, y, metal(bx + 1, y, 1));
        half > 0.9 && (put(bx, y, metal(bx, y, 0)), put(bx + 2, y, metal(bx + 2, y, 3)));
        continue;
      }
      put(bx - 1, y, IR[4], 230);
      put(bx, y, metal(bx, y, 0));
      put(bx + 1, y, metal(bx + 1, y, 2));
      put(bx + 2, y, metal(bx + 2, y, 3));
      put(bx + 3, y, IR[4], 230);
    }
  }
  // 가로 띠 (3px) + 교차점 리벳
  for (const by of bandY) {
    for (let x = 0; x < w; x++) {
      put(x, by - 1, IR[4], 230);
      put(x, by, metal(x, by, 1));
      put(x, by + 1, metal(x, by + 1, 2));
      put(x, by + 2, metal(x, by + 2, 3));
      put(x, by + 3, IR[4], 220);
    }
    for (const bx of bars) (put(bx, by, IR[0]), put(bx + 1, by, IR[1]), put(bx + 1, by + 1, IR[3]), put(bx, by + 1, IR[2]));
  }
  // 녹물 자국: 리벳 아래로 흘러내린 줄
  for (const by of bandY) for (const bx of bars) if (hs(bx, by) > 0.55) for (let y = by + 4, n = 3 + Math.floor(hs(by, bx) * 8); y < by + 4 + n && y < h - spike; y++) put(bx + 1, y, mix(metal(bx + 1, y, 2), RUST[1], 0.55));
  g.putImageData(img, 0, 0);
  sc.textures.addCanvas(key, c);
  return key;
}

// 구역의 방 (전역 px)
function roomOf(s) {
  const b = s.P.boss, gx = s.gx0;
  const dh = (b.ch ?? 120) + 56; // 문 높이: 입구 높이 + 바위에 묻히는 몫
  return { gx, x0: gx + b.x0, x1: gx + b.x1, y: b.y, top: b.top, dh, b };
}
function teardown(sc) {
  const S = sc._br;
  if (!S) return;
  for (const d of S.doors) d.spr.destroy();
  // 싸움 중에 방을 떠나면(구역이 바뀜 · 장면이 바뀜) 보스는 사라지고 다음에 체력이 다 찬 채로 다시 나온다
  S.boss && !S.boss.dead && !S.boss.removed && S.boss.remove();
  (S.def ?? defOf(S.zid))?.teardown?.(sc, S);
  hudOff(S);
  S.mode !== "done" && S.mode !== "wait" && (sc.bossIntro = !1, sc.timeScale = 1);
  sc._br = null;
  sc.bossLock = null;
}
function build(sc, s) {
  const rm = roomOf(s), key = doorTex(sc, rm.dh);
  const doors = (rm.b.doors ?? [rm.b.x0 - 28, rm.b.x1 + 28]).map((x) => ({
    x, // 구역 px (가운데)
    spr: sc.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(-0.6),
    open: 1, // 1 = 천장 속, 0 = 닫힘
  }));
  return { key: s.key, zid: s.z.id, scene: sc, rm, doors, locked: !1, t: 0, mode: "wait", boss: null, def: null, phase: 0 };
}
// 문 닫기·열기
export function lock(sc) {
  const S = sc._br;
  if (!S || S.locked) return;
  S.locked = !0;
  sc.bossLock = { zone: S.key };
  // 방 안에 들어와 있던 다른 적은 치운다 (보스와 둘만 남는다) · 보스 방 장치(gb_*: 종 · 거울 · 실 매듭 …)는 남긴다
  const b = S.rm.b, ox = S.ox ?? 0;
  for (const e of sc.enemies ?? []) !e.dead && !e.isBoss && !/^gb_/.test(e.def?.id ?? "") && e.cx > ox + b.x0 - 20 && e.cx < ox + b.x1 + 20 && Math.abs(e.body.y - b.y) < b.h + 40 && e.remove();
  sc.enemies && (sc.enemies = sc.enemies.filter((e) => !e.removed));
  for (const d of S.doors) sc.tweens.add({ targets: d, open: 0, duration: 320, ease: "Quad.easeIn", onComplete: () => (sc.cameras.main.shake(140, 0.004), R?.sound.play("thud")) });
  R?.sound.play("block");
  const D = defOf(S.zid);
  // 그림을 아직 뒤에서 굽는 중이면 문만 닫고 기다린다 (다 구워지면 update가 start)
  D && (K.pending?.(D.id) ? ((S.mode = "load"), (S.loadD = D)) : start(sc, S, D));
}
export function unlock(sc) {
  const S = sc._br;
  if (!S || !S.locked) return;
  S.locked = !1;
  sc.bossLock = null;
  for (const d of S.doors) sc.tweens.add({ targets: d, open: 1, duration: 1400, ease: "Sine.easeInOut" });
  R?.sound.play("block");
}

// s = { key, P, ox(구역 왼쪽 끝 화면 x), gx0(구역 왼쪽 끝 전역 px), z }
export function update(sc, dt, s) {
  if (!s || !s.P?.boss) return void (sc._br && teardown(sc));
  if (!sc._br || sc._br.key !== s.key || sc._br.scene !== sc) (teardown(sc), (sc._br = build(sc, s)));
  const S = sc._br, b = s.P.boss, p = sc.player, W = sc.world;
  S.ox = s.ox;
  const px = p.body.x - s.ox, py = p.body.y;
  S.inside = px > b.x0 + 24 && px < b.x1 - 24 && py > b.top - 40 && py <= b.y + 4;
  // 잠금: 보스가 있는 방(또는 시험)에서, 방에 들어서면
  const alive = defOf(s.z.id) ? !bossDone(sc, s.z.id) : DEV && !!window.__bossLock;
  !S.locked && alive && S.inside && !p.dead && lock(sc);
  // 문 그림 + 충돌
  for (const d of S.doors) {
    const yC = b.y, yO = b.y - S.rm.dh - 8; // 닫힘: 바닥에 닿음 · 열림: 천장 바위 속
    d.spr.setPosition(Math.round(s.ox + d.x), Math.round(yC + (yO - yC) * d.open));
    if (d.open < 0.6 && W) (W.dyn ??= []).push({ on: 1, x0: s.gx0 + d.x - DOOR_W / 2, x1: s.gx0 + d.x + DOOR_W / 2, y0: b.y - S.rm.dh, y1: b.y });
  }
  // 보스마다 방 손잡이 (돌담 등) · 구역에 들어오자마자 보스와 딸린 것(gb_maw → gb_mawbrazier …) 그림을 뒤에서 미리 굽는다
  const D = S.def ?? defOf(S.zid);
  D?.tick?.(sc, S, dt);
  D && !S.pre && ((S.pre = 1), K.preload?.(sc, D.id));
  S.mode === "load" && !K.pending?.(S.loadD.id) && start(sc, S, S.loadD);
  S.mode !== "wait" && S.mode !== "done" && S.mode !== "load" && flow(sc, S, dt);
}

// ── 흐름 ──────────────────────────────────────────────
const BF = () => K.bal?.() ?? {};
const realNow = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
// 처치한 적이 있으면 짧은 들어감
const killedBefore = (id) => (R?.save?.data?.bossKills?.[id] ?? 0) > 0;
function start(sc, S, D) {
  const b = S.rm.b, ox = S.ox ?? 0, F = BF();
  K.ensure?.(sc, D.id); // 그림이 아직 없으면 지금 굽는다 (없으면 엔진이 다른 몬스터로 바꿔 부른다)
  // 보스는 입구 반대쪽 끝에 (방이 왼쪽 끝이면 b.dir < 0: 입구가 오른쪽)
  const fl = (b.dir ?? 1) < 0, e = sc.spawnEnemy(D.id, Math.round(fl ? ox + b.x0 + (D.spawnIn ?? 200) : ox + b.x1 - (D.spawnIn ?? 200)), b.y - 2, { boss: S.zid, noGold: !0 });
  // 못 불렀으면 문을 다시 연다 (갇히지 않게)
  if (!e || e.def.id !== D.id) return void (e && e.remove(), unlock(sc));
  e.isBoss = !0;
  e.facing = fl ? 1 : -1;
  e.heavy = 1; // 밀리지 않는다
  K.stats?.(sc, e, S.zid, D);
  S.boss = e;
  S.def = D;
  S.phase = 0;
  S.hp0 = e.hp;
  S.acc = 0; // 무릎 꿇기까지 쌓인 피해
  S.lag = 1;
  S.lagHold = 0;
  const T = killedBefore(D.id) ? F.intro ?? 0.6 : F.introFirst ?? 2.2;
  intro(sc, S, T);
  D.intro?.(sc, e, S);
  music(sc, S);
}
function intro(sc, S, T) {
  S.mode = "intro";
  S.t = T;
  S.T = T;
  sc.bossIntro = !0; // 적 생각이 멈춘다
  const p = sc.player;
  p && ((p.stunT = Math.max(p.stunT ?? 0, T)), (p.iframes = Math.max(p.iframes ?? 0, T + 0.2)), (p.body.vx = 0));
  hudOn(sc, S);
}
function music(sc, S) {
  const h = sc.currentRegion?.();
  if (!h?.music || !R?.sound) return;
  const n = S.phase;
  R.sound.playMusic(`boss_${S.zid}_${n}`, { ...h.music, ...(S.def.music ?? {}), tempo: h.music.tempo + 14 + n * 8, boss: !0, wave: n ? "sawtooth" : "square", seed: 7 + n, region: h.look ?? h.src ?? h.id });
}
function flow(sc, S, dt) {
  const e = S.boss, F = BF(), p = sc.player;
  if (!e) return;
  S.t -= dt;
  if (S.mode === "intro") {
    S.t <= 0 && ((S.mode = "fight"), (sc.bossIntro = !1));
  } else if (S.mode === "trans") {
    // 전환: 보스는 그 단계 체력 아래로 내려가지 않고, 주인공도 무적
    e.hp = Math.max(e.hp, S.hpFloor);
    p && (p.iframes = Math.max(p.iframes ?? 0, 0.1));
    S.t <= 0 && ((S.mode = "fight"), (sc.bossIntro = !1));
  } else if (S.mode === "fight") {
    if (e.dead) return void final(sc, S);
    // 단계 넘김
    const th = S.def.phases?.[S.phase];
    if (th !== void 0 && e.hp <= e.maxHp * th) {
      S.phase++;
      S.hpFloor = e.hp = Math.max(1, Math.round(e.maxHp * th));
      S.mode = "trans";
      S.t = F.trans ?? 1.2;
      sc.bossIntro = !0;
      e.stunT = 0;
      e._brk = null;
      // 하던 생각은 버리고 전환 동작부터 (생각 루프가 들어감/전환을 본다)
      if (e.fz) { for (const t of e.fz.temp) t.active && t.destroy(); (e.fz.temp = []), (e.fz.gen = null), (e.fz.wait = 0), (e.fz.teleT = 0); }
      p && (p.iframes = Math.max(p.iframes ?? 0, S.t + 0.2));
      sc.cameras.main.shake(260, 0.006);
      SND.bossPhase(e);
      S.def.phase?.(sc, e, S.phase, S);
      music(sc, S);
    } else {
      // 버팀: 일정 피해마다 무릎 꿇음
      S.acc += Math.max(0, S.hp0 - e.hp);
      if (S.acc >= e.maxHp * (F.kneelEvery ?? 0.12) && !(e.stunT > 0)) {
        S.acc = 0;
        const kt = F.kneelT ?? 2.5, sp = K.spec?.(e);
        e.stunT = kt;
        e._brk = { t0: sc.time.now, dur: kt * 1000, kind: sp?.anims?.kneel ? "kneel" : "down" };
        e.fz && (e.fz.mem.afterBrk = 1);
        sc.fx?.shake?.(3);
        sc.fx?.burst?.("dust", e.cx, e.body.y - 2, 10, 0xc8c0a0);
        R?.sound.play("breakHit", 1.15);
      }
    }
  } else if (S.mode === "slow") {
    // 마지막 타: 실제 시간으로 잰다 (장면 시간은 느려져 있다)
    if (realNow() >= S.slowEnd) ((sc.timeScale = 1), (S.mode = "dying"), (S.t = F.dieT ?? 3.2));
  } else if (S.mode === "dying") {
    S.t <= 0 && reward(sc, S);
  }
  S.mode === "fight" && perch(sc, S, dt);
  S.hp0 = e.hp;
  hudDraw(sc, S, dt);
}
// 날먹 막기 (2026-12-11): 높은 자리(발판·담·기둥 위)에 서서 보스에게 안 맞고 오래 버티면 그 자리로 천장 돌이 떨어진다
//   예고(먼지가 떨어짐) 뒤 떨어지므로 비키면 안 맞는다. 맞거나 바닥으로 내려오면 시계가 줄어든다. 숫자는 BOSS_FLOW perch*
function perch(sc, S, dt) {
  const p = sc.player, b = S.rm.b, F = BF(), ox = S.ox ?? 0, e = S.boss;
  if (!p || p.dead || !e) return;
  // 높음 = 보스 발보다 높이 섰을 때 (다리 위에서 싸우는 오른 · 나는 보스는 걸리지 않는다). 물이 찬 동안(늪할멈 · 노크)은 올라가는 게 정답이라 뺀다
  const wet = (S.bog?.wl ?? 0) > 0.3 || S.nok?.tide === "high";
  const high = !wet && p.body.onGround && Math.min(b.y, e.body.y) - p.body.y > (F.perchH ?? 40) && p.x > ox + b.x0 && p.x < ox + b.x1;
  p.hp < (S.php ?? p.hp) && (S.perchT = 0);
  S.php = p.hp;
  S.perchT = high ? (S.perchT ?? 0) + dt : Math.max(0, (S.perchT ?? 0) - dt * 2);
  if (!S.rock && S.perchT > (F.perchT ?? 4)) {
    S.perchT = 0;
    S.rock = { x: p.x, y: p.body.y, t: F.perchWarn ?? 0.9, k: 0 };
    R?.sound.play("thud", 0.6);
  }
  const r = S.rock;
  if (!r) return;
  r.t -= dt;
  // 예고: 그 자리 위에서 흙먼지 · 잔돌이 떨어진다
  (r.k -= dt) <= 0 && ((r.k = 0.08), sc.fx?.burst?.("dust", r.x + (Math.random() - 0.5) * 20, r.y - 150 - Math.random() * 40, 2, 0x968a7a));
  if (r.t > 0) return;
  S.rock = null;
  sc.fx?.burst?.("chunk", r.x, r.y - 6, 10, 0x7a6f62);
  sc.fx?.burst?.("dust", r.x, r.y - 4, 12, 0x968a7a);
  sc.cameras.main.shake(160, 0.006);
  R?.sound.play("thud");
  Math.abs(p.x - r.x) < 22 && Math.abs(p.body.y - r.y) < 48 && p.hurt({ dmg: Math.max(4, Math.round(p.maxHp * (F.perchDmg ?? 0.2))), element: "phys", dir: p.x < r.x ? -1 : 1, knock: 1 });
}
function final(sc, S) {
  const e = S.boss, F = BF();
  S.mode = "slow";
  S.slowEnd = realNow() + (F.slowT ?? 0.5);
  S.dx = e.cx;
  S.dy = e.body.y;
  sc.timeScale = F.slow ?? 0.3;
  R?.sound?.stopMusic?.();
  sc.bossIntro = !1;
  S.def.death?.(sc, e, S);
}
function reward(sc, S) {
  const e = S.boss, F = BF();
  S.mode = "done";
  // 보스 상자: 죽은 자리 바닥에 (글 없음)
  const ox = S.ox ?? 0, b = S.rm.b;
  const x = Math.max(ox + b.x0 + 40, Math.min(ox + b.x1 - 40, S.dx)), y = b.y;
  const ev = sc.evm;
  if (ev?.chest) {
    const o = ev.chest(`boss:${S.zid}:${Date.now()}`, Math.round(x), y, F.chestTier ?? 2);
    o.chunk = Math.floor((x - (sc.world?.lx?.(0) ?? 0)) / 512);
    ev.objs.push(o);
    sc.fx?.anim?.("ring", x, y - 10, { scale: 1.6, tint: 0xffe0a0, blend: !0 });
  }
  K.onKill?.(sc, e);
  sc.run && (sc.run.bosses = (sc.run.bosses ?? 0) + 1, (sc.run.bossIds ??= []).push(S.def.id));
  sc.fr && (sc.fr.bossDone ??= []).push(S.zid);
  hudOff(S, !0);
  unlock(sc);
  // 구역 음악으로
  sc.time.delayedCall(1800, () => {
    const h = sc.currentRegion?.();
    !sc.dying && h?.music && R?.sound.playMusic(`region_${h.id}`, { ...h.music, region: h.look ?? h.src ?? h.id });
  });
}
export const bossDone = (sc, zid) => !!sc.fr?.bossDone?.includes(zid);

// ── 카메라: 들어감 · 죽음 = 보스로, 싸움 = 주인공 쪽 70% + 보스 쪽 30% (방 안으로 가둠) ──
export function cam(sc) {
  const S = sc._br, e = S?.boss;
  if (!S || !e || S.mode === "wait" || S.mode === "done") return null;
  const p = sc.player, b = S.rm.b, ox = S.ox ?? 0;
  const ex = S.mode === "slow" || S.mode === "dying" ? S.dx : e.cx, ey = (S.mode === "slow" || S.mode === "dying" ? S.dy : e.body.y) - 20;
  const W = R?.GAME_W ?? 640;
  let x, y;
  if (S.mode === "intro" || S.mode === "slow" || S.mode === "dying") (x = ex), (y = ey);
  else {
    // 싸움: 둘 다 보이게 가운데. 너무 멀면 주인공을 화면 안쪽에 두고 보스 쪽으로 최대한
    const gap = ex - p.x, far = Math.abs(gap) > W - 140;
    x = far ? p.x + Math.sign(gap) * (W / 2 - 70) : p.x + gap * 0.5;
    y = p.body.y + (ey - p.body.y) * 0.25;
    // 높이 뜬 보스(새 등): 머리가 화면 위 체력바 아래에 들게 올리되, 주인공 발은 아래 끝 44px 안에
    const H = R?.GAME_H ?? 360;
    const top = e.body.y - Math.max(e.body.h ?? 60, (e.sprite?.displayHeight ?? 0) * 0.8);
    y = Math.max(p.body.y - H / 2 + 44, Math.min(y, top - 44 + H / 2));
  }
  // 방 양 끝 밖이 덜 보이게
  x = Math.max(ox + b.x0 - 60 + W / 2, Math.min(ox + b.x1 + 60 - W / 2, x));
  return { x, y };
}

// ── 체력바: 화면 위 가운데 (2026-12-11 아래에서 옮김). 이름 · 단계 눈금 · 늦게 따라오는 잃은 몫 ──
const BAR = { cx: 320, y: 24, w: 300, h: 6 };
function hudOn(sc, S) {
  const hud = sc.hud?.();
  if (!hud || S.hud) return;
  const g = hud.add.graphics().setDepth(30).setAlpha(0);
  const nm = R.mkText(hud, BAR.cx, BAR.y - 3, S.def.name, "small", "#efd9b6", { stroke: "#140e18", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(31).setAlpha(0);
  // 이름 한 줄: 들어감 동안 화면 가운데 위에 (처음일 때만 길게)
  const big = R.mkText(hud, (R.GAME_W ?? 640) / 2, 92, S.def.name, "big", "#f2dcc0", { stroke: "#140a08", strokeThickness: 5 }).setOrigin(0.5).setDepth(46).setAlpha(0);
  const hold = Math.max(0, S.T * 1000 - 700);
  hud.tweens.add({ targets: big, alpha: 1, duration: 300, hold, yoyo: !0, onComplete: () => big.destroy() });
  S.hud = { hud, g, nm, big, a: 0 };
}
function hudOff(S, fade) {
  const H = S.hud;
  if (!H) return;
  S.hud = null;
  const kill = () => (H.g.destroy(), H.nm.destroy(), H.big.active && H.big.destroy());
  if (fade && H.hud.tweens) H.hud.tweens.add({ targets: [H.g, H.nm], alpha: 0, duration: 600, onComplete: kill });
  else kill();
}
function hudDraw(sc, S, dt) {
  const H = S.hud, e = S.boss;
  if (!H || !e) return;
  H.a = Math.min(1, H.a + dt * 2.5);
  H.g.setAlpha(H.a);
  H.nm.setAlpha(H.a);
  const f = Math.max(0, e.dead ? 0 : e.hp / e.maxHp);
  // 잃은 몫: 맞고 0.45초 뒤부터 천천히 따라 내려온다
  if (f < S.lag) (S.lagHold > 0 ? (S.lagHold -= dt) : (S.lag = Math.max(f, S.lag - dt * 0.3)));
  else S.lag = f;
  f < S.lagF && (S.lagHold = 0.45);
  S.lagF = f;
  const { cx, y, w, h } = BAR, x0 = Math.round(cx - w / 2), g = H.g;
  g.clear();
  // 테: 어두운 바깥 · 낡은 놋쇠 선 · 안쪽 그늘
  g.fillStyle(0x0e0a10, 0.9).fillRect(x0 - 3, y - 3, w + 6, h + 6);
  g.fillStyle(0x7a6440, 1).fillRect(x0 - 2, y - 2, w + 4, 1).fillRect(x0 - 2, y + h + 1, w + 4, 1).fillRect(x0 - 2, y - 2, 1, h + 4).fillRect(x0 + w + 1, y - 2, 1, h + 4);
  g.fillStyle(0xb09060, 1).fillRect(x0 - 2, y - 2, 1, 1).fillRect(x0 + w + 1, y - 2, 1, 1).fillRect(x0 - 2, y + h + 1, 1, 1).fillRect(x0 + w + 1, y + h + 1, 1, 1);
  g.fillStyle(0x24161a, 1).fillRect(x0, y, w, h);
  // 늦게 따라오는 몫 (바랜 살구빛)
  const lw = Math.round(w * S.lag), hw = Math.round(w * f);
  lw > hw && g.fillStyle(0xd2b48a, 1).fillRect(x0 + hw, y, lw - hw, h);
  // 체력: 짙은 피빛 + 위 밝은 줄 + 아래 그늘
  if (hw > 0) {
    g.fillStyle(0x8e2424, 1).fillRect(x0, y, hw, h);
    g.fillStyle(0xb8443a, 1).fillRect(x0, y, hw, 1);
    g.fillStyle(0xa23430, 1).fillRect(x0, y + 1, hw, 1);
    g.fillStyle(0x5a1416, 1).fillRect(x0, y + h - 1, hw, 1);
  }
  // 단계 눈금: 남은 단계 자리만 (넘긴 눈금은 흐리게)
  (S.def.phases ?? []).forEach((t, i) => {
    const tx = x0 + Math.round(w * t), done = i < S.phase;
    g.fillStyle(done ? 0x5a4a38 : 0xe8d4a8, 1).fillRect(tx, y - 3, 1, h + 6);
    g.fillStyle(0x0e0a10, 1).fillRect(tx + 1, y, 1, h);
  });
}
// 개발 시험 손잡이 (tools/bossflow.mjs: 페이지에서 따로 불러온 모듈은 다른 사본이라 이걸 쓴다)
// 다시 싸우기 (시험): 방을 지우고 이번 탐험의 처치 기록도 지운다
export function reset(sc) {
  teardown(sc);
  sc.fr?.bossDone && (sc.fr.bossDone = []);
}
typeof window !== "undefined" && (window.__BR = { lock, unlock, cam, reset, BOSS_OF });
