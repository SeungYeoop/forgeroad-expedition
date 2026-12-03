// 동작 고르기 검사 (퀄리티 계획 1-4): 가짜 주인공 상태를 만들어 hero.js pick()이 고르는 동작 이름을 확인한다
//   node tools/motionpick.mjs   → 상태마다 기대 동작과 실제 동작, 무기 숨김(stow), 망토 상태
import { setPoses, computeHands, pick, HeroAnim, ANIM } from "../src/forge/hero.js";
const As = Array.from({ length: 24 }, () => ({ dy: 0, lean: 0, bl: [-1, 0], fl: [1, 0], arm: "down", barm: "down", cape: 0 }));
setPoses(As);
computeHands();
const mk = (o = {}) => {
  const p = { hanim: new HeroAnim(), body: { x: 100, y: 200, vx: 0, vy: 0, onGround: !0, ...(o.body ?? {}) }, facing: 1, host: { enemies: [], fx: null, fr: o.fr ?? {} }, _inp: o.inp ?? {}, ...o };
  p.body = { x: 100, y: 200, vx: 0, vy: 0, onGround: !0, ...(o.body ?? {}) };
  return p;
};
const nameOf = (p, f) => Object.entries(ANIM).find(([, a]) => a.f.includes(f))?.[0];
const cases = [
  ["대기", {}, "idle"],
  ["작은 피격(앞에서)", { hurtT: 0.2, hurtBig: !1, hurtFwd: !1, hurtN: 1 }, "hurtS"],
  ["작은 피격(뒤에서)", { hurtT: 0.2, hurtBig: !1, hurtFwd: !0, hurtN: 1 }, "hurtSF"],
  ["큰 피격(앞에서)", { hurtT: 0.2, hurtBig: !0, hurtFwd: !1, hurtN: 1 }, "hurtB"],
  ["큰 피격(뒤에서)", { hurtT: 0.2, hurtBig: !0, hurtFwd: !0, hurtN: 1 }, "hurtBF"],
  ["막기 들기", { fr: { guard: { raise: 0.25, kick: 0 } } }, "block"],
  ["막기 맞음", { fr: { guard: { raise: 1, kick: 0.8 } } }, "block"],
  ["죽음", { dead: !0 }, "death"],
  ["헤엄", { body: { inWater: !0, onGround: !1, vx: 120 } }, "swim", !0],
  ["물속 정지", { body: { inWater: !0, onGround: !1, vx: 0, vy: 10 } }, "tread", !0],
  ["사다리", { climb: 1, body: { onGround: !1, vy: -120 } }, "ladder", !0],
  ["줄 매달림", { zip: {}, body: { onGround: !1, vx: 200 } }, "hang", !0],
  ["그네", { swing: {}, body: { onGround: !1 } }, "hang", !0],
  ["시전 준비", { fr: { windup: { t: 0.1, w: 0.5, col: 0xff8040 } } }, "castp"],
  ["시전 발사", { castT: 0.2 }, "castr"],
  ["귀환", { host: { enemies: [], frRecall: {}, fr: {} } }, "recall", !0],
  ["상자 열기", { chestT: 0.15 }, "chest", !0],
  ["상호작용", { interactT: 0.21 }, "interact"],
];
let fail = 0;
for (const [label, o, want, stow] of cases) {
  const p = mk(o);
  o.host && (p.host = { fx: null, ...o.host });
  let f = 0;
  for (let i = 0; i < 3; i++) f = pick(p, 0.016, null);
  const got = nameOf(p, f) ?? p.hanim.name;
  const ok = got === want && !!p.stow === !!stow;
  ok || fail++;
  console.log((ok ? "통과 " : "실패 ") + label.padEnd(12), "→", got, p.stow ? "(무기 숨김)" : "", "망토", p.cloth?.state, p.faceLight ? "얼굴빛 " + p.faceLight.a.toFixed(2) : "");
}
// 사다리에서 멈추면 장이 멈춘다
{
  const p = mk({ climb: 1, body: { onGround: !1, vy: 0 } });
  const fs = new Set();
  for (let i = 0; i < 40; i++) fs.add(pick(p, 0.016, null));
  const ok = fs.size === 1;
  ok || fail++;
  console.log((ok ? "통과 " : "실패 ") + "사다리 멈춤".padEnd(12), "→ 장", fs.size, "개");
}
// 죽음은 끝 장에서 멈춘다
{
  const p = mk({ dead: !0 });
  p.hanim.set("death", !0);
  let f = 0;
  for (let i = 0; i < 80; i++) f = pick(p, 0.016, null);
  const ok = f === ANIM.death.f[ANIM.death.f.length - 1];
  ok || fail++;
  console.log((ok ? "통과 " : "실패 ") + "죽음 끝 장".padEnd(12), "→", f);
}
console.log(JSON.stringify({ fail }));
process.exit(fail ? 1 : 0);
