// 테스트 모드 (타이틀 「테스트 모드」): 지금 저장을 복사한 놀이터에서 탐험 — 스탯 · 적 · 아이템을 마음대로 (진짜 저장에는 남지 않음)
//   들어가기: enterTestMode(타이틀 장면) → 저장 놀이터(save.enterSandbox) → 탐험 장면 → 시험 구역 → 오른쪽 도구 창(HTML)
import * as IT from "../items.js";
import { BESTIARY } from "../bestiary.js";
import { R } from "./base.js";
import { applyLoadout } from "./runstate.js";
import { travel } from "./zonesys.js";

const ZONE0 = "g1_0"; // 처음 가는 구역 (그래스메어 — 넓은 들판)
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
    travel(sc, ZONE0, "L");
    const w2 = setInterval(() => {
      if (sc.frLoad || sc.zoneBusy) return;
      clearInterval(w2);
      clearFoes(sc);
      openPanel();
    }, 250);
  }, 250);
}
const run = () => (window.__testMode ? window.__run : null);
function clearFoes(sc) {
  for (const e of [...(sc.enemies ?? [])]) e.kind !== "boss" && e.remove?.();
  sc.enemies = (sc.enemies ?? []).filter((e) => e.kind === "boss");
}
// 매 프레임 (도구 창이 떠 있는 동안): 무적 · 쿨타임 · 마나
function tick() {
  const sc = run(), p = sc?.player;
  if (!p) return;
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
function openPanel() {
  closePanel();
  const el = (tag, css, html) => { const e = document.createElement(tag); css && (e.style.cssText = css); html != null && (e.innerHTML = html); return e; };
  panel = el("div", "position:fixed;top:8px;right:8px;width:250px;max-height:calc(100vh - 16px);overflow:auto;z-index:50;background:rgba(14,12,24,.92);border:1px solid #4a4c7a;border-radius:6px;color:#e4e8ff;font:12px/1.4 sans-serif;padding:8px;user-select:none");
  panel.addEventListener("keydown", (e) => e.stopPropagation(), !0);
  const head = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:6px", "<b style='color:#ffd88a'>테스트 모드</b>");
  const fold = el("button", btnCss(), "접기"), body = el("div");
  fold.onclick = () => ((body.style.display = body.style.display === "none" ? "" : "none"), (fold.textContent = body.style.display ? "펴기" : "접기"));
  head.append(fold);
  panel.append(head, body);
  const sec = (name) => { const s = el("div", "border-top:1px solid #34365a;padding-top:6px;margin-top:6px"); s.append(el("div", "color:#a0a8d8;margin-bottom:4px", name)); body.append(s); return s; };
  const chk = (s, label, key, on) => { const l = el("label", "display:block;cursor:pointer"); const c = el("input"); c.type = "checkbox"; c.checked = T[key]; c.onchange = () => ((T[key] = c.checked), on?.()); l.append(c, " " + label); s.append(l); };
  const sel = (opts, w = "100%") => { const s = el("select", `width:${w};background:#1c1a2e;color:#e4e8ff;border:1px solid #4a4c7a;margin:2px 0`); for (const [v, t] of opts) { const o = el("option"); o.value = v; o.textContent = t; s.append(o); } return s; };
  const btn = (s, label, f) => { const b = el("button", btnCss(), label); b.onclick = f; s.append(b); return b; };
  const msg = el("div", "color:#9ad0a0;min-height:16px;margin-top:4px");

  // 스탯
  const s1 = sec("스탯");
  chk(s1, "무적 (체력 늘 가득)", "god");
  chk(s1, "쿨타임 없음", "nocd");
  chk(s1, "마나 무한", "mana");
  const atk = sel([[1, "공격력 ×1"], [3, "공격력 ×3"], [10, "공격력 ×10"], [100, "공격력 ×100"], [0.3, "공격력 ×0.3"]]);
  atk.onchange = () => ((T.atk = +atk.value), applyAtk());
  s1.append(atk);
  btn(s1, "체력 회복", () => { const p = run()?.player; p && (p.hp = p.maxHp); });

  // 적
  const s2 = sec("적 소환");
  const foes = [];
  for (const [zid, Z] of Object.entries(BESTIARY)) for (const [band, list] of Object.entries(Z.bands)) for (const m of list) foes.push([m.id, `${Z.name} · ${m.name}${m.elite ? " (정예)" : ""}`]);
  const foeSel = sel(foes), nSel = sel([[1, "1마리"], [3, "3마리"], [5, "5마리"]], "48%"), hpSel = sel([[1, "체력 ×1"], [10, "체력 ×10"], [100, "체력 ×100"], [0.1, "체력 ×0.1"]], "48%");
  hpSel.onchange = () => (T.hp = +hpSel.value);
  s2.append(foeSel, nSel, " ", hpSel);
  chk(s2, "가만히 서 있게", "still");
  btn(s2, "소환", () => spawn(foeSel.value, +nSel.value));
  btn(s2, "적 모두 지우기", () => run() && clearFoes(run()));

  // 아이템
  const s3 = sec("아이템 (둘 고르면 융합)");
  const kindKo = { weapon: "무기", skill: "스킬", magic: "마법", armor: "방어구", rune: "각인" };
  const items = Object.values(IT.BASE).filter((b) => kindKo[b.kind]).map((b) => [b.id, `${kindKo[b.kind]} · ${b.name}`]);
  const aSel = sel(items), bSel = sel([["", "(혼자)"], ...items]), gSel = sel([1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => [g, `등급 ${g}`]), "48%");
  s3.append(aSel, bSel, gSel);
  const out = (r) => (msg.textContent = r);
  btn(s3, "가방에", () => out(giveItem(aSel.value, bSel.value, +gSel.value, !1)));
  btn(s3, "바로 장착", () => out(giveItem(aSel.value, bSel.value, +gSel.value, !0)));
  s3.append(msg);

  // 구역
  const s4 = sec("구역 이동");
  const zSel = sel(Object.entries(BESTIARY).map(([id, Z]) => [id, Z.name]));
  s4.append(zSel);
  btn(s4, "가기", () => goZone(zSel.value));

  const s5 = sec("");
  btn(s5, "테스트 모드 나가기", leave);
  document.body.append(panel);
  loop = setInterval(tick, 50);
}
const btnCss = () => "background:#2e2c50;color:#e4e8ff;border:1px solid #6a6ca0;border-radius:3px;padding:2px 8px;margin:2px 4px 2px 0;cursor:pointer;font:12px sans-serif";
