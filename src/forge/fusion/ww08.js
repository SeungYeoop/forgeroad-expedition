// 무기+무기 융합 2판 · 대낫 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 쌍날 대낫 · 갈퀴손 · 초승 낫활 · 덫낫 쇠뇌 · 궤도 낫 · 영혼 낫 · 명부 낫 · 쇄겸 대낫 · 들불 대낫 · 돌개 대낫
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { SUB } = GT1;
// 낫날: 자루 끝 (xe, y)에서 위로 솟아 자루 쪽으로 휘어 내려오는 호 (반지름 R · 각 a1까지)
//   안쪽(오목한 쪽)이 날 — 안쪽 끝 칸 밝게, 바깥 등은 어둡게 · 끝으로 갈수록 가늘어짐 · flip=-1이면 아래로 · mx=-1이면 오른쪽으로 휨
const sickle = (g, xe, y, R, a1, w0, m, flip = 1, mx = 1) => {
  const cx = xe - mx * R, n = Math.round(R * a1 * 1.4);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * a1, w = Math.max(1, Math.round(w0 * (1 - (i / n) ** 1.4))), px = cx + mx * R * Math.cos(a), py = y - flip * R * Math.sin(a);
    for (let k = 0; k < w; k++) { const c = k === w - 1 ? (i % 5 === 2 ? "W" : "1") : k === 0 ? "4" : "2"; put(g, Math.round(px - mx * Math.cos(a) * k), Math.round(py + flip * Math.sin(a) * k), m?.[c] ?? c); }
  }
};
const collar = (g, x, y) => stamp(g, x, y - 2, ["yz", "zy", "yz", "zy", "yz"]);

function twinScythe() {
  const g = blank(86, 40), y = 20;
  shaft(g, 10, y, 66), wrap(g, 30, y, 8), wrap(g, 48, y, 8);
  // 양 끝 낫날 (앞은 위로, 뒤는 아래로) · 끝마다 청동 깃
  collar(g, 74, y), sickle(g, 76, y, 18, 2.2, 5);
  collar(g, 10, y), sickle(g, 10, y, 16, 2.2, 4, null, -1, -1);
  return done(g, [42, y]);
}
function reaperClaw(fist) {
  const g = blank(32, 24), y = 12;
  stamp(g, 0, 6, fist.rows);
  // 손등 청동 덧판에서 뻗어 아래로 굽은 낫 갈퀴 셋 (등은 어둡고 안쪽 날은 밝게, 끝은 한 칸)
  for (let x = 5; x < 15; x++) put(g, x, y - 5, x % 3 ? "y" : "x");
  for (const [bx, by, L] of [[14, y - 4, 13], [15, y - 1, 15], [14, y + 2, 12]]) {
    for (let i = 0; i < L; i++) {
      const u = i / (L - 1), xx = bx + Math.round(Math.sin(u * 1.7) * (L - 3)), yy = by + Math.round((1 - Math.cos(u * 1.7)) * 5);
      put(g, xx, yy - 1, "3"), put(g, xx, yy, u > 0.9 ? "W" : "1"), u < 0.7 && put(g, xx, yy + 1, "2");
    }
  }
  return done(g, [6, y]);
}
function crescentBow(bow) {
  const g = blank(30, 48);
  stamp(g, 6, 2, bow.rows);
  // 활대 바깥 양 끝에 굽은 낫날 (위는 위로, 아래는 아래로 휘어 걸림)
  // 위 끝 (10,4)에서 솟아 앞으로 휘는 날 · 아래 끝 (10,40)에서 처져 앞으로 휘는 날
  sickle(g, 10, 4, 8, 1.9, 3, null, 1, -1), sickle(g, 10, 40, 8, 1.9, 3, null, -1, -1);
  const H = 45;
  return done(g, [17, Math.floor(H / 2)]);
}
function trapXbow(xb) {
  const g = blank(44, 28), y = 16;
  stamp(g, 0, y - 8, xb.rows);
  // 시위에 건 짧은 볼트 끝 접힌 낫날 (박히면 펼쳐지는 덫)
  stamp(g, 25, y - 4, ["..1W", ".12.", "12..", "3333W", "12..", ".12.", "..1W"]);
  return done(g, [7, y]);
}
function orbitScythe() {
  const g = blank(48, 40), y = 20;
  // 짧은 자루 · 손잡이 위 둥근 고리 · 고리 둘레에 맞물린 낫날 둘 (돌면 궤도를 그림)
  shaft(g, 0, y, 22), wrap(g, 2, y, 8);
  const cx = 32, r = 7;
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2; put(g, cx + Math.round(Math.cos(q) * r), y + Math.round(Math.sin(q) * r), a % 4 ? "y" : "z"); }
  for (let x = 20; x < cx - r + 1; x++) put(g, x, y, "y");
  sickle(g, cx + r, y - 1, 11, 2.0, 4), sickle(g, cx - r, y + 1, 11, 2.0, 4, null, -1, -1);
  return done(g, [6, y]);
}
function soulScythe() {
  const g = blank(84, 34), y = 26;
  for (let x = 0; x < 64; x++) put(g, x, y - 1, x % 5 === 2 ? "j" : "p"), put(g, x, y, x % 7 === 3 ? "P" : "j"), put(g, x, y + 1, "j");
  wrap(g, 12, y, 9);
  // 자루를 감은 영혼 빛 띠 · 보랏빛 낫날 · 날 끝에 매달린 영혼 불
  for (let x = 22; x < 60; x += 6) put(g, x, y - 2, "B"), put(g, x + 3, y + 2, "v");
  collar(g, 62, y), sickle(g, 64, y, 20, 2.3, 5, SUB.violet);
  stamp(g, 46, y - 16, [".B.", "BvB", ".j."]);
  return done(g, [16, y]);
}
function ledgerScythe() {
  const g = blank(80, 34), y = 24;
  shaft(g, 0, y, 60), wrap(g, 8, y, 9);
  // 자루에 사슬로 매단 검은 명부 · 넓은 낫날
  line(g, 36, y + 2, 38, y + 6, (i) => (i % 2 ? "3" : "4"));
  stamp(g, 34, y + 6, ["4444444", "4kklkk4", "4klmlk4", "4kklkk4", "4444444"]);
  collar(g, 58, y), sickle(g, 60, y, 18, 2.2, 6);
  return done(g, [12, y]);
}
function reapHead() { return { rows: ["..........W", "........11", "......122", "zy..1223", "yz1223", "zy43.."], ax: 1, ay: 4 }; }
function chainScythe() {
  const g = blank(42, 28), y = 6;
  for (let x = 0; x < 10; x++) put(g, x, y - 1, x % 2 ? "e" : "f"), put(g, x, y, "d"), put(g, x, y + 1, "c");
  stamp(g, 10, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  line(g, 12, y + 1, 20, y + 12, (i) => (i % 2 ? "2" : "4")), line(g, 20, y + 12, 28, y + 14, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 27, y + 10, reapHead().rows);
  return done(g, [4, y]);
}
function wildfireScythe() {
  const g = blank(82, 34), y = 25;
  for (let x = 0; x < 62; x++) put(g, x, y - 1, x % 6 === 2 ? "c" : "d"), put(g, x, y, x % 9 === 4 ? "n" : "c"), put(g, x, y + 1, "d");
  wrap(g, 10, y, 9);
  collar(g, 60, y), sickle(g, 62, y, 19, 2.2, 5, { W: "O", 1: "O", 2: "o", 3: "o", 4: "n" });
  // 날 등을 따라 일렁이는 불길
  for (let i = 0; i < 9; i++) { const a = (i / 8) * 2.0, px = 43 + 21 * Math.cos(a), py = y - 21 * Math.sin(a); put(g, Math.round(px + Math.cos(a) * 2), Math.round(py - Math.sin(a) * 2), i % 2 ? "O" : "o"); }
  return done(g, [14, y]);
}
function galeScythe() {
  const g = blank(82, 34), y = 25;
  for (let x = 0; x < 62; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 3 ? "t" : "h"), put(g, x, y + 1, "h");
  wrap(g, 10, y, 9);
  collar(g, 60, y), sickle(g, 62, y, 19, 2.2, 5, SUB.storm);
  for (const yy of [y - 6, y + 4]) for (let x = 24; x < 54; x++) put(g, x, yy + Math.round(Math.sin(x / 3) * 1.5), x % 4 ? "." : "t");
  return done(g, [14, y]);
}

export function row08(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W08+W08", "쌍날 대낫", "pole", ["reap.0", "reap.1", "fin.twirl"], "reaperWaltz", twinScythe, {
    desc: "긴 자루 양 끝에 낫날을 앞은 위로, 뒤는 아래로 단 대낫. 머리 위에서 내려 걸어 당기고 → 발목 높이로 몸을 돌며 휩쓸고 → 장대를 머리 위로 돌려 내려친다. 특수 「수확의 춤」: 몸 둘레로 쌍날을 두 바퀴 돌리며 둘레 적을 안쪽으로 끌어 모으고, 크게 가로로 거둬 벤다 — 체력이 4분의 1 아래인 적은 두 배로 벤다",
  });
  F("W08+W10", "갈퀴손", "claw", ["quick.0", "quick.1", "fin.upper"], "harvestClaw", () => reaperClaw(PT.fist), {
    desc: "손가락마다 아래로 굽은 낫 갈퀴 넷을 단 장갑. 짧게 할퀴고 → 반대로 할퀴고 → 아래에서 쳐올린다. 특수 「움켜 갈기」: 앞 적을 갈퀴로 움켜잡아 들어 올린 채 다섯 번 긁어 피를 흘리게 하고, 땅에 내던진다 (무거운 적은 들지 못하고 그 자리에서 긁는다)",
  });
  F("W08+W11", "초승 낫활", "bow", ["bow.0", "bow.2", "bow.1"], "crescentReturn", () => crescentBow(PT.bow), {
    kind: "shot", base: "W11", shot: "arrow3",
    desc: "활대 양 끝에 굽은 낫날을 단 활. 재빨리 쏘고 → 무릎 꿇고 강하게 쏘고 → 반걸음 물러나 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「초승 회귀」: 활에서 낫날 하나를 떼어 초승달처럼 돌려 던지면 앞으로 크게 호를 그리며 날아가 적을 베고, 되돌아오며 한 번 더 벤다",
  });
  F("W08+W12", "덫낫 쇠뇌", "bow", ["bow.3", "bow.0", "bow.0"], "sickleTrap", () => trapXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "볼트 끝에 접힌 낫날을 단 쇠뇌. 어깨에 대고 쏘고 → 재빨리 두 번 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「낫 덫」: 앞 땅 세 곳에 낫 덫 볼트를 박아 두면 6초 동안 덫을 밟은 적의 다리를 베어 묶어 두고 (1초) 덫은 부서진다",
  });
  F("W08+W13", "궤도 낫", "1h", ["reap.0", "fin.spin", "reap.1"], "sickleOrbit", orbitScythe, {
    desc: "짧은 자루 끝 둥근 고리에 낫날 둘을 맞물린 무기. 머리 위에서 내려 걸어 당기고 → 몸을 한 바퀴 돌려 베고 → 발목 높이로 몸을 돌며 휩쓴다. 특수 「낫 궤도」: 낫날 둘을 고리에서 풀어 내 몸 둘레를 3초 동안 돌게 하며 닿는 적을 잇달아 벤다 (도는 동안 나는 마음대로 움직인다)",
  });
  F("W08+W14", "영혼 낫", "pole", ["reap.0", "fin.cast", "reap.1"], "soulHarvest", soulScythe, {
    el: "arcane", shot: "arcane",
    desc: "보랏빛 낫날 끝에 영혼 불을 매단 대낫. 머리 위에서 내려 걸어 당기고 → 끝에서 마력탄을 쏘고 → 발목 높이로 몸을 돌며 휩쓴다. 특수 「영혼 수확」: 크게 거둬 베면 베인 적마다 영혼이 빠져나와 앞 허공 한 점에 모이고, 모인 영혼 수만큼 커진 보랏빛 구슬이 터진다",
  });
  F("W08+W15", "명부 낫", "pole", ["reap.1", "fin.pages", "reap.0"], "ledgerBind", ledgerScythe, {
    el: "arcane", shot: "pages",
    desc: "자루에 사슬로 검은 명부를 매단 넓은 낫. 발목 높이로 몸을 돌며 휩쓸고 → 책장을 부채꼴로 날리고 → 머리 위에서 내려 걸어 당긴다. 특수 「명부 묶기」: 명부를 펼치면 책장이 앞 적들을 감아 내 앞 한곳으로 끌어 모아 묶고 (1초), 묶인 무더기를 한 번에 크게 거둬 벤다",
  });
  F("W08+W16", "쇄겸 대낫", "1h", ["kusari.3", "kusari.0", "kusari.2"], "reapLasso", chainScythe, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".fe.", "fdcd", ".dc."], ax: 3, ay: 1 }, hoff: 0, head: reapHead(), rope: "chain", lenK: 1.0 },
    desc: "나무 자루에 쇠사슬로 넓은 낫날을 단 사슬낫. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 낫으로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「거둬 감기」: 낫을 적 너머로 던져 등 뒤에 걸고, 감아 들이며 걸린 적을 내 앞까지 끌어오는 동안 지나는 길의 적도 함께 벤다 — 끝에 내 손에서 크게 거둬 벤다",
  });
  F("W08+B01", "들불 대낫", "pole", ["reap.0", "reap.1", "fin.spin"], "wildfireReap", wildfireScythe, {
    el: "fire",
    desc: "등을 따라 불길이 일렁이는 쇳물빛 대낫. 머리 위에서 내려 걸어 당기고 → 발목 높이로 몸을 돌며 휩쓸고 → 몸을 한 바퀴 돌려 벤다. 특수 「들불」: 땅을 낮게 앞뒤로 크게 거둬 베면 날이 지난 땅에 불길이 번져 4초 동안 타오르며 그 위의 적을 태운다",
  });
  F("W08+B10", "돌개 대낫", "pole", ["reap.1", "fin.twirl", "reap.0"], "galeReap", galeScythe, {
    el: "wind",
    desc: "바람 줄이 감도는 폭풍빛 대낫. 발목 높이로 몸을 돌며 휩쓸고 → 장대를 머리 위로 돌려 내려치고 → 머리 위에서 내려 걸어 당긴다. 특수 「돌개 거두기」: 대낫을 머리 위로 휘돌려 돌개바람을 일으켜 둘레 적을 빨아들이며 1초 동안 잇달아 베고, 끝에 돌개바람째 위로 날려 보낸다",
  });
  return R;
}
