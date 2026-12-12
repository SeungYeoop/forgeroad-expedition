// 테스트 모드 (타이틀 「테스트 모드」): 지금 저장을 복사한 놀이터에서 탐험 — 스탯 · 적 · 아이템을 마음대로 (진짜 저장에는 남지 않음)
//   들어가기: enterTestMode(타이틀 장면) → 저장 놀이터(save.enterSandbox) → 탐험 장면이 시험장(zones.js d_arena: 끝까지 평평한 바닥)에서 시작 → 오른쪽 도구 창(HTML)
//   시험장 배경: 검은 우주 · 별 · 은하수 · 큰 달 (spaceSky — 바닥 뒤 · 원래 배경 앞)
import * as IT from "../items.js";
import { BESTIARY, ZONE_BOSSES } from "../bestiary.js";
import { R } from "./base.js";
import { applyLoadout } from "./runstate.js";
import { bossSrc, travel, zoneOfPlayer } from "./zonesys.js";

let panel = null, loop = null;
const T = { god: !0, atk: 1, nocd: !1, mana: !1, still: !0, hp: 1 };

export function enterTestMode(title) {
  const save = R.save;
  save.enterSandbox();
  const d = save.data;
  d.fr && (d.fr.snap = null);
  d.activeRun = null;
  window.__devUnlock = 1;
  window.__testMode = 1;
  title.scene.start("Run");
  const t0 = Date.now();
  const wait = setInterval(() => {
    const sc = window.__run;
    if (Date.now() - t0 > 60000) return void clearInterval(wait);
    if (!(sc && sc.player && sc.world && !sc.frLoad && sc.hud?.())) return;
    clearInterval(wait);
    clearFoes(sc);
    openPanel();
  }, 250);
}
const run = () => (window.__testMode ? window.__run : null);
function clearFoes(sc) {
  for (const e of [...(sc.enemies ?? [])]) e.remove?.();
  sc.enemies = [];
}
// 매 프레임 (도구 창이 떠 있는 동안): 무적 · 쿨타임 · 마나
function tick() {
  const sc = run(), p = sc?.player;
  if (!p) return;
  spaceSky(sc, !!zoneOfPlayer(sc)?.arena && !sc.frLoad);
  T.god && ((p.iframes = Math.max(p.iframes ?? 0, 0.2)), (p.hp = p.maxHp));
  T.nocd && p.skills?.cds && p.skills.cds.fill(0);
  T.mana && p.maxMana && (p.mana = p.maxMana);
  for (const e of sc.enemies ?? []) e.__tmStill && ((e.aggro = !1), e.body && (e.body.vx = 0));
}
function applyAtk() {
  const sc = run(), p = sc?.player;
  if (!p) return;
  applyLoadout(sc);
  p.stats && (p.stats.atk *= T.atk);
}
// ── 도구 ──
function spawn(id, n) {
  const sc = run(), p = sc?.player;
  if (!p) return;
  for (let i = 0; i < n; i++) {
    const x = p.cx + p.facing * (70 + i * 30);
    const z = sc.spawnEnemy(id, x, p.body.y - 8, { force: 1 });
    if (!z) continue;
    z.maxHp = z.hp = Math.round(z.maxHp * T.hp);
    T.still && ((z.aggro = !1), (z.__tmStill = 1));
  }
}
// 구역 보스: 그 보스의 구역으로 옮겨 가 보스 방 안(입구 쪽)에 선다 → 원래 흐름대로 문이 닫히고 보스가 나온다 (이미 잡은 보스도 다시)
//   보스는 저마다 제 방의 벽 · 바닥 · 장치를 써서 움직이므로 방 밖에 따로 부르지 않는다
function spawnBoss(i) {
  const sc = run(), B = ZONE_BOSSES[i];
  if (!sc?.player || !B) return "";
  sc.fr.bossDone = (sc.fr.bossDone ?? []).filter((z) => z !== B.zone);
  const go = () => {
    const s = bossSrc(sc), p = sc.player;
    if (!s || s.z.id !== B.zone) return !1;
    const b = s.P.boss, x = s.ox + ((b.dir ?? 1) < 0 ? b.x1 - 70 : b.x0 + 70);
    p.body.x = x, p.body.y = b.y - 2, p.body.vx = p.body.vy = 0, p.facing = (b.dir ?? 1) < 0 ? -1 : 1;
    return !0;
  };
  if (zoneOfPlayer(sc)?.id !== B.zone) travel(sc, B.zone, "L");
  // 도착 마무리가 자리를 다시 잡을 수 있으므로, 문이 닫힐 때까지(방에 갇힐 때까지) 계속 방 안에 세운다
  const t0 = Date.now(), w = setInterval(() => { if (Date.now() - t0 > 90000 || sc._br?.locked) return void clearInterval(w); !sc.frLoad && !sc.zoneBusy && !sc._br?.inside && go(); }, 400);
  return B.name + " — 보스 방으로";
}
function giveItem(a, b, grade, equip) {
  const sc = run();
  if (!sc?.fr || !a) return "재료를 고르세요";
  const it = b ? IT.fuse1(IT.makeBase(a, grade), IT.makeBase(b, grade)).item : IT.makeBase(a, grade);
  if (!it) return "만들 수 없는 조합";
  if (equip) {
    const k = it.kind === "weapon" ? "weapon" : it.kind === "armor" ? "armor" : it.kind === "magic" ? "magic" : it.kind === "skill" ? (sc.fr.equip.s1 ? "s2" : "s1") : null;
    if (!k) return "낄 수 없는 종류";
    sc.fr.equip[k] && sc.fr.bag.push(sc.fr.equip[k]);
    sc.fr.equip[k] = it;
    applyAtk();
  } else sc.fr.bag.push(it);
  return it.name;
}
function goZone(id) {
  const sc = run();
  sc && travel(sc, id, "L");
}
function leave() {
  closePanel();
  window.__testMode = 0;
  window.__devUnlock = 0;
  R.save.exitSandbox();
  const G = window.__game;
  for (const k of ["Run", "Hud", "FrBagUI", "Result"]) G?.scene.isActive(k) && G.scene.stop(k);
  G?.scene.start("Title");
}

// ── 도구 창 (HTML, 화면 오른쪽) ──
function closePanel() {
  panel?.remove();
  panel = null;
  loop && clearInterval(loop);
  loop = null;
}
// 도구 창 모양: 달밤 철판 (게임 글꼴 Galmuri · 깎은 모서리 · 금빛 제목 · 쇠 단추) — 한 번만 넣는다
const CSS = `
.tm{position:fixed;top:8px;right:8px;width:262px;max-height:calc(100vh - 16px);overflow:auto;z-index:50;user-select:none;color:#dfe4ff;font:12px Galmuri9,sans-serif;
 background:linear-gradient(180deg,#1d1b36 0%,#12102a 40%,#0b0a1c 100%);padding:10px 10px 8px;
 clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,0 calc(100% - 8px),0 8px);
 box-shadow:inset 0 0 0 1px #050410,inset 0 0 0 2px #8a90c8,inset 0 0 0 3px #2c2a52,inset 0 0 0 4px #4a4c80;scrollbar-width:thin;scrollbar-color:#4a4c80 #0b0a1c}
.tm *{box-sizing:border-box}
.tm-h{display:flex;align-items:center;gap:8px;padding:2px 2px 8px;border-bottom:1px solid #2c2a52;box-shadow:0 1px 0 #4a4c80}
.tm-moon{width:16px;height:16px;border-radius:50%;box-shadow:inset -5px -2px 0 0 #e8eeff;transform:rotate(-20deg);filter:drop-shadow(0 0 4px #9ab8ff)}
.tm-t{flex:1;font:14px Galmuri11,sans-serif;color:#ffd88a;text-shadow:0 1px 0 #3a1c04,0 0 6px rgba(255,200,110,.35);letter-spacing:1px}
.tm-s{margin-top:9px;padding:7px 7px 6px;background:rgba(6,5,16,.55);box-shadow:inset 0 0 0 1px #24223f}
.tm-l{display:flex;align-items:center;gap:6px;margin:-1px 0 6px;color:#a8b4f0;font:11px Galmuri9,sans-serif;letter-spacing:1px}
.tm-l:before,.tm-l:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,#5a5c98,transparent)}
.tm-l i{width:5px;height:5px;background:#d8c070;transform:rotate(45deg);box-shadow:0 0 4px #ffd88a}
.tm select{width:100%;margin:2px 0;padding:3px 18px 3px 6px;font:11px Galmuri9,sans-serif;color:#e4e8ff;background:#0a0918 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath d='M0 0h8L4 5z' fill='%23a8b4f0'/%3E%3C/svg%3E") no-repeat right 6px center;
 border:1px solid #3a3c6a;border-radius:0;appearance:none;outline:none;box-shadow:inset 0 1px 0 #000}
.tm select:hover{border-color:#7a80c0}.tm select:focus{border-color:#ffd88a}
.tm option{background:#14122a;color:#e4e8ff}
.tm-row{display:flex;gap:4px}.tm-row>*{flex:1}
.tm-c{display:flex;align-items:center;gap:7px;margin:3px 0;cursor:pointer;color:#d8ddf8}
.tm-c input{appearance:none;width:12px;height:12px;margin:0;background:#0a0918;border:1px solid #5a5c98;box-shadow:inset 0 1px 0 #000;cursor:pointer;display:grid;place-items:center}
.tm-c input:checked{border-color:#ffd88a;background:#2a2010}.tm-c input:checked:after{content:"";width:6px;height:6px;background:#ffd88a;box-shadow:0 0 4px #ffb040}
.tm-b{display:inline-block;margin:4px 4px 0 0;padding:4px 10px 5px;cursor:pointer;font:11px Galmuri9,sans-serif;color:#eef0ff;border:0;text-shadow:0 1px 0 #10102a;
 background:linear-gradient(180deg,#9a9ac8 0%,#6a6a98 45%,#3a385e 100%);clip-path:polygon(4px 0,calc(100% - 4px) 0,100% 4px,100% calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,0 calc(100% - 4px),0 4px);
 box-shadow:inset 0 1px 0 #f0f2ff,inset 0 -1px 0 #1a1830,inset 1px 0 0 #b8bce8,inset -1px 0 0 #2a2848}
.tm-b:hover{filter:brightness(1.18)}.tm-b:active{filter:brightness(.85);transform:translateY(1px)}
.tm-b.red{background:linear-gradient(180deg,#f0707a 0%,#b8303e 45%,#5a0c16 100%);box-shadow:inset 0 1px 0 #fff0b8,inset 0 -1px 0 #2a0408,inset 1px 0 0 #ffb0a0,inset -1px 0 0 #4a0810}
.tm-b.moon{background:linear-gradient(180deg,#a0b0f8 0%,#5a5cc0 45%,#28206a 100%);box-shadow:inset 0 1px 0 #ffffff,inset 0 -1px 0 #120c3a,inset 1px 0 0 #c8d8ff,inset -1px 0 0 #241a5c}
.tm-b.wide{display:block;width:100%;margin-right:0;text-align:center}
.tm-b.sm{padding:2px 7px 3px}
.tm-m{min-height:15px;margin-top:5px;color:#a8e8b0;font:11px Galmuri9,sans-serif;text-shadow:0 0 4px rgba(120,230,140,.3)}
`;
function openPanel() {
  closePanel();
  if (!document.getElementById("tm-css")) { const st = document.createElement("style"); st.id = "tm-css"; st.textContent = CSS; document.head.append(st); }
  const el = (tag, cls, html) => { const e = document.createElement(tag); cls && (e.className = cls); html != null && (e.innerHTML = html); return e; };
  panel = el("div", "tm");
  panel.addEventListener("keydown", (e) => e.stopPropagation(), !0);
  const head = el("div", "tm-h"), fold = el("button", "tm-b sm", "접기"), body = el("div");
  head.append(el("div", "tm-moon"), el("div", "tm-t", "테스트 모드"), fold);
  fold.onclick = () => ((body.style.display = body.style.display === "none" ? "" : "none"), (fold.textContent = body.style.display ? "펴기" : "접기"));
  panel.append(head, body);
  const sec = (name) => { const s = el("div", "tm-s"); name && s.append(el("div", "tm-l", `<i></i>${name}<i></i>`)); body.append(s); return s; };
  const chk = (s, label, key, on) => { const l = el("label", "tm-c"), c = el("input"); c.type = "checkbox"; c.checked = T[key]; c.onchange = () => ((T[key] = c.checked), on?.()); l.append(c, label); s.append(l); };
  const sel = (opts) => { const s = el("select"); for (const [v, t] of opts) { const o = el("option"); o.value = v; o.textContent = t; s.append(o); } return s; };
  const row = (s, ...xs) => { const r = el("div", "tm-row"); r.append(...xs); s.append(r); return r; };
  const btn = (s, label, f, cls = "") => { const b = el("button", "tm-b " + cls, label); b.onclick = f; s.append(b); return b; };
  const msg = el("div", "tm-m");

  // 스탯
  const s1 = sec("스탯");
  chk(s1, "무적 (체력 늘 가득)", "god");
  chk(s1, "쿨타임 없음", "nocd");
  chk(s1, "마나 무한", "mana");
  const atk = sel([[1, "공격력 ×1"], [3, "공격력 ×3"], [10, "공격력 ×10"], [100, "공격력 ×100"], [0.3, "공격력 ×0.3"]]);
  atk.onchange = () => ((T.atk = +atk.value), applyAtk());
  s1.append(atk);
  btn(s1, "체력 회복", () => { const p = run()?.player; p && (p.hp = p.maxHp); });

  // 적 · 보스
  const s2 = sec("적 소환");
  const foes = [];
  for (const Z of Object.values(BESTIARY)) for (const list of Object.values(Z.bands)) for (const m of list) foes.push([m.id, `${Z.name} · ${m.name}${m.elite ? " (정예)" : ""}`]);
  const foeSel = sel(foes), nSel = sel([[1, "1마리"], [3, "3마리"], [5, "5마리"]]), hpSel = sel([[1, "체력 ×1"], [10, "체력 ×10"], [100, "체력 ×100"], [0.1, "체력 ×0.1"]]);
  hpSel.onchange = () => (T.hp = +hpSel.value);
  s2.append(foeSel);
  row(s2, nSel, hpSel);
  chk(s2, "가만히 서 있게", "still");
  btn(s2, "소환", () => spawn(foeSel.value, +nSel.value), "red");
  btn(s2, "적 모두 지우기", () => run() && clearFoes(run(), !0));
  const s2b = sec("보스 소환");
  const bossSel = sel(ZONE_BOSSES.map((b, i) => [i, b.name]));
  s2b.append(bossSel);
  btn(s2b, "보스 소환", () => (msg.textContent = spawnBoss(+bossSel.value)), "red wide");

  // 아이템
  const s3 = sec("아이템 · 둘이면 융합");
  const kindKo = { weapon: "무기", skill: "스킬", magic: "마법", armor: "방어구", rune: "각인" };
  const items = Object.values(IT.BASE).filter((b) => kindKo[b.kind]).map((b) => [b.id, `${kindKo[b.kind]} · ${b.name}`]);
  const aSel = sel(items), bSel = sel([["", "(혼자)"], ...items]), gSel = sel([1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => [g, `등급 ${g}`]));
  s3.append(aSel, bSel, gSel);
  const out = (r) => (msg.textContent = r);
  const r3 = row(s3);
  btn(r3, "가방에", () => out(giveItem(aSel.value, bSel.value, +gSel.value, !1)));
  btn(r3, "바로 장착", () => out(giveItem(aSel.value, bSel.value, +gSel.value, !0)), "moon");
  s3.append(msg);

  // 구역
  const s4 = sec("구역 이동");
  const zSel = sel([["d_arena", "시험장"], ...Object.entries(BESTIARY).map(([id, Z]) => [id, Z.name])]);
  s4.append(zSel);
  btn(s4, "가기", () => goZone(zSel.value), "moon");

  btn(sec(""), "테스트 모드 나가기", leave, "red wide");
  document.body.append(panel);
  loop = setInterval(tick, 50);
}

// ── 시험장 하늘: 검은 우주 · 별 · 은하수 · 큰 달 (화면에 고정, 원래 배경을 덮고 바닥 뒤) ──
let sky = null;
function spaceSky(sc, on) {
  if (!on) return void (sky && (sky.destroy(), (sky = null)));
  if (sky?.scene === sc && sky.active) return void twinkle(sc);
  sky?.destroy?.();
  const W = 640, H = 360;
  if (!sc.textures.exists("tm_space")) {
    const cv = sc.textures.createCanvas("tm_space", W, H), g = cv.getContext();
    let h = 1234567;
    const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    g.fillStyle = "#020208", g.fillRect(0, 0, W, H);
    // 은하수: 비스듬한 흐린 띠
    for (let i = 0; i < 2600; i++) { const t = rnd(), x = t * W, y = 40 + t * 140 + (rnd() - 0.5) * 70 * (0.6 + rnd()); g.fillStyle = `rgba(${150 + rnd() * 60 | 0},${150 + rnd() * 60 | 0},255,${0.05 + rnd() * 0.12})`; g.fillRect(x | 0, y | 0, 1, 1); }
    // 별
    for (let i = 0; i < 420; i++) { const x = rnd() * W | 0, y = rnd() * H * 0.85 | 0, b = rnd(); g.fillStyle = b > 0.97 ? "#ffffff" : b > 0.85 ? "#d8e4ff" : `rgba(200,210,255,${0.25 + b * 0.5})`; g.fillRect(x, y, 1, 1); b > 0.985 && (g.fillRect(x - 1, y, 3, 1), g.fillRect(x, y - 1, 1, 3)); }
    // 달 (오른쪽 위): 빛무리 → 몸통 → 바다 무늬 · 구덩이 → 테두리 빛
    const mx = 470, my = 92, R = 46;
    for (let r = R * 2.6; r > R; r -= 2) { g.fillStyle = `rgba(160,190,255,${0.018 * (1 - (r - R) / (R * 1.6))})`; g.beginPath(); g.arc(mx, my, r, 0, Math.PI * 2); g.fill(); }
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y); if (d > R) continue;
      const lit = 0.55 + 0.45 * Math.max(0, (-x * 0.5 - y * 0.6) / R + 0.4), n = Math.sin(x * 0.21 + y * 0.13) * Math.cos(y * 0.17 - x * 0.07);
      let v = 200 * lit + n * 18; (Math.hypot(x + 14, y + 8) < 13 || Math.hypot(x - 10, y - 16) < 9 || Math.hypot(x - 18, y + 12) < 7) && (v -= 38);
      d > R - 2 && (v += 22);
      g.fillStyle = `rgb(${v * 0.86 | 0},${v * 0.9 | 0},${Math.min(255, v * 1.05) | 0})`; g.fillRect(mx + x, my + y, 1, 1);
    }
    cv.refresh();
  }
  sky = sc.add.image(0, 0, "tm_space").setOrigin(0).setScrollFactor(0).setDepth(-0.9);
  sky.tw = [];
  for (let i = 0; i < 14; i++) sky.tw.push(sc.add.rectangle(Math.random() * 640, Math.random() * 300, 1, 1, 0xffffff).setScrollFactor(0).setDepth(-0.89));
  const kill = sky.destroy.bind(sky);
  sky.destroy = () => (sky.tw.forEach((r) => r.destroy()), kill());
}
function twinkle() { for (const r of sky.tw) Math.random() < 0.05 && r.setAlpha(Math.random()); }
