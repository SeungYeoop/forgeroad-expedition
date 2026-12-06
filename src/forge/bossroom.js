// ④ 보스 방 (4-1): 문 · 잠금 · 귀환 막기
//   방 모양은 natgen.js bossRoom이 판다 (P.boss: 구역 px). 여기서는 게임 안에서 문을 다룬다.
//   - 문: 방 양쪽 입구에 쇠살문. 열려 있을 때는 천장 바위 속에 숨어 있다 (지형 뒤 깊이)
//   - 잠금: 보스가 살아 있는 구역에서 방 안으로 들어서면 두 문이 떨어져 닫힌다 → 보스가 쓰러지면 올라간다
//   - 잠긴 동안: 문은 움직이는 장치 충돌 사각형(world.dyn)으로 막고, 귀환은 안 된다 (glue recall이 sc.bossLock을 본다)
//   보스 정의(BOSS_OF)는 4-3부터 구역마다 채운다. 정의가 없는 방은 잠기지 않는다 (개발: window.__bossLock = 1 이면 잠금만 시험)
let R = null;
export const bindBossRoom = (r) => (R = r);
export const BOSS_OF = {}; // 구역 id → { spawn(sc, room) } (4-2·4-3에서 채운다)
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
  return { key: s.key, scene: sc, rm, doors, locked: !1, t: 0 };
}
// 문 닫기·열기
export function lock(sc) {
  const S = sc._br;
  if (!S || S.locked) return;
  S.locked = !0;
  sc.bossLock = { zone: S.key };
  // 방 안에 들어와 있던 다른 적은 치운다 (보스와 둘만 남는다)
  const b = S.rm.b, ox = S.ox ?? 0;
  for (const e of sc.enemies ?? []) !e.dead && !e.isBoss && e.cx > ox + b.x0 - 20 && e.cx < ox + b.x1 + 20 && Math.abs(e.body.y - b.y) < b.h + 40 && e.remove();
  sc.enemies && (sc.enemies = sc.enemies.filter((e) => !e.removed));
  for (const d of S.doors) sc.tweens.add({ targets: d, open: 0, duration: 320, ease: "Quad.easeIn", onComplete: () => (sc.cameras.main.shake(140, 0.004), R?.j.play("thud")) });
  R?.j.play("block");
}
export function unlock(sc) {
  const S = sc._br;
  if (!S || !S.locked) return;
  S.locked = !1;
  sc.bossLock = null;
  for (const d of S.doors) sc.tweens.add({ targets: d, open: 1, duration: 1400, ease: "Sine.easeInOut" });
  R?.j.play("block");
}
export const room = (sc) => sc._br?.rm ?? null;
export const inRoom = (sc) => !!sc._br?.inside;

// s = { key, P, ox(구역 왼쪽 끝 화면 x), gx0(구역 왼쪽 끝 전역 px), z }
export function update(sc, dt, s) {
  if (!s || !s.P?.boss) return void (sc._br && teardown(sc));
  if (!sc._br || sc._br.key !== s.key || sc._br.scene !== sc) (teardown(sc), (sc._br = build(sc, s)));
  const S = sc._br, b = s.P.boss, p = sc.player, W = sc.world;
  S.ox = s.ox;
  const px = p.body.x - s.ox, py = p.body.y;
  S.inside = px > b.x0 + 24 && px < b.x1 - 24 && py > b.top - 40 && py <= b.y + 4;
  // 잠금: 보스가 있는 방(또는 시험)에서, 방에 들어서면
  const alive = BOSS_OF[s.z.id] ? !sc.bossDone?.has(s.z.id) : !!window.__bossLock;
  !S.locked && alive && S.inside && !p.dead && lock(sc);
  // 문 그림 + 충돌
  for (const d of S.doors) {
    const yC = b.y, yO = b.y - S.rm.dh - 8; // 닫힘: 바닥에 닿음 · 열림: 천장 바위 속
    d.spr.setPosition(Math.round(s.ox + d.x), Math.round(yC + (yO - yC) * d.open));
    if (d.open < 0.6 && W) (W.dyn ??= []).push({ on: 1, x0: s.gx0 + d.x - DOOR_W / 2, x1: s.gx0 + d.x + DOOR_W / 2, y0: b.y - S.rm.dh, y1: b.y });
  }
}
