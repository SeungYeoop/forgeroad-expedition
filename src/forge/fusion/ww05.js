// 무기+무기 융합 2판 · 창 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 장창 · 고덴닥 · 글레이브 · 팔창 · 아틀아틀 · 창 쇠뇌 · 월아산 · 삼지 뇌창 · 군기창 · 쇄창 · 불꽃 투창 · 회오리 창
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { blade, SUB } = GT1;
// 잎 모양 창날 (가운데 등줄 밝음) — 길이 L, 가장 넓은 반폭 w
const leaf = (g, x0, y, L, w, m) => {
  for (let i = 0; i < L; i++) {
    const r = Math.round(Math.sin(((i + 1) / (L + 1)) * Math.PI * 0.85 + 0.15) * w * (1 - i / (L * 1.25)));
    for (let dy = -r; dy <= r; dy++) put(g, x0 + i, y + dy, m?.[dy === 0 ? "W" : dy < 0 ? "2" : "3"] ?? (dy === 0 ? (i % 4 === 1 ? "W" : "1") : Math.abs(dy) === r ? "4" : dy < 0 ? "2" : "3"));
  }
  put(g, x0 + L, y, m?.W ?? "W");
};
// 쇠 소켓 (창날을 자루에 박는 통) + 가죽 끈
const socket = (g, x, y, n = 5) => { for (let i = 0; i < n; i++) put(g, x + i, y - 1, i === n - 1 ? "3" : "2"), put(g, x + i, y, i % 2 ? "3" : "1"), put(g, x + i, y + 1, "4"); };

function pike() {
  const g = blank(104, 9), y = 4;
  // 키 두 배 길이 장창: 쇠 물미 · 긴 자루 · 자루에 박힌 쇠 띠(랑겟) 둘 · 작은 잎날
  stamp(g, 0, y - 1, ["43", "45", "43"]);
  shaft(g, 2, y, 82), wrap(g, 30, y, 9);
  for (let x = 70; x < 86; x++) put(g, x, y - 1, x % 3 ? "3" : "2"), put(g, x, y + 1, "4");
  socket(g, 84, y, 4), leaf(g, 88, y, 15, 3);
  return done(g, [34, y]);
}
function goedendag() {
  const g = blank(68, 15), y = 7;
  // 손잡이에서 끝으로 굵어지는 곤봉 자루 + 쇠 띠 둘 + 끝 송곳
  for (let x = 0; x < 52; x++) {
    const r = x < 22 ? 1 : x < 36 ? 1 + Math.floor((x - 22) / 5) : 4;
    for (let dy = -r; dy <= r; dy++) put(g, x, y + dy, Math.abs(dy) === r ? (dy < 0 ? "e" : "d") : dy < 0 ? (x % 6 === 2 ? "e" : "f") : (x % 5 === 1 ? "c" : "d"));
  }
  wrap(g, 2, y, 10);
  for (const bx of [38, 46]) for (let dy = -5; dy <= 5; dy++) put(g, bx, y + dy, dy < 0 ? "x" : "y"), put(g, bx + 1, y + dy, "z");
  for (const [sx, sy] of [[42, y - 5], [42, y + 5], [50, y - 5], [50, y + 5]]) put(g, sx, sy, "3");
  socket(g, 52, y, 2), leaf(g, 54, y, 12, 1);
  return done(g, [7, y]);
}
function glaive() {
  const g = blank(88, 22), y = 15;
  shaft(g, 0, y, 60), wrap(g, 10, y, 9), socket(g, 58, y, 4);
  // 위로 휘는 외날 긴 칼날 (등은 어둡고 날은 밝음) + 등의 작은 가시
  for (let i = 0; i < 28; i++) {
    const yy = y - Math.round((i * i) / 70), w = Math.max(1, 4 - Math.floor(i / 8));
    for (let k = 0; k < w; k++) put(g, 62 + i, yy - k, k === w - 1 ? (i % 5 === 2 ? "W" : "1") : k === 0 ? "4" : "2");
    put(g, 62 + i, yy + 1, i < 24 ? "5" : ".");
  }
  stamp(g, 66, y + 1, ["34", ".45", "..5"]);
  return done(g, [14, y]);
}
function armSpear(fist) {
  const g = blank(50, 18), y = 9;
  stamp(g, 0, 3, fist.rows);
  // 팔뚝 위 청동 발사통 (용수철 고리) + 통에서 나온 창 자루와 잎날
  for (let x = 2; x < 24; x++) put(g, x, y - 7, x % 4 ? "x" : "z"), put(g, x, y - 6, x % 6 === 3 ? "1" : "y"), put(g, x, y - 5, "z");
  for (const bx of [6, 14]) put(g, bx, y - 4, "y"), put(g, bx, y - 3, "z");
  for (let x = 24; x < 36; x++) put(g, x, y - 6, x % 3 ? "e" : "f");
  socket(g, 34, y - 6, 2), leaf(g, 36, y - 6, 12, 2);
  return done(g, [6, y]);
}
function atlatl() {
  const g = blank(72, 13), y = 8;
  // 손가락 고리 둘 달린 던짐대 · 끝 갈고리에 건 깃 단 긴 다트 · 뼈 촉
  stamp(g, 0, y - 1, [".bab", "a..b", ".bab"]);
  for (let x = 4; x < 28; x++) put(g, x, y, x % 5 === 2 ? "e" : "f"), put(g, x, y + 1, "d");
  stamp(g, 27, y - 3, ["y.", "zy", ".z"]);
  for (let x = 10; x < 64; x++) put(g, x, y - 2, x % 9 === 4 ? "f" : "e");
  stamp(g, 9, y - 5, ["R..r", ".Rr.", "..R.", ".Rr.", "R..r"]);
  stamp(g, 64, y - 3, ["kl..", "kkkm", "kl.."]);
  return done(g, [2, y]);
}
function spearXbow(xb) {
  const g = blank(62, 26), y = 14;
  stamp(g, 0, y - 8, xb.rows);
  // 시위에 건 짧은 창 (볼트 대신) — 자루가 쇠뇌 앞으로 길게 튀어나온다
  for (let x = 3; x < 50; x++) put(g, x, y - 9, x % 6 === 2 ? "f" : "e");
  stamp(g, 3, y - 11, ["R.", "rR", ".."]), socket(g, 48, y - 9, 2), leaf(g, 50, y - 9, 10, 1);
  return done(g, [7, y]);
}
function moonSpade() {
  const g = blank(100, 21), y = 10;
  // 양 끝 무기: 앞은 뿔이 앞으로 뻗은 초승달날, 뒤는 넓적한 삽날
  shaft(g, 12, y, 76), wrap(g, 40, y, 8), wrap(g, 58, y, 6);
  for (let dy = -9; dy <= 9; dy++) { const x = 89 + Math.round((dy * dy) / 9); put(g, x, y + dy, Math.abs(dy) > 7 ? "W" : "1"), put(g, x - 1, y + dy, "2"), Math.abs(dy) < 8 && put(g, x - 2, y + dy, "4"); }
  socket(g, 86, y, 2);
  // 뒤 삽날: 목에서 넓어졌다 둥글게 닫히는 넓적 날 (가운데 등줄 · 끝 날 밝음)
  for (let i = 0; i < 11; i++) {
    const r = Math.round(i < 3 ? 1 + i : i < 8 ? 5 : 5 - (i - 7) * 1.4);
    for (let dy = -r; dy <= r; dy++) put(g, 11 - i, y + dy, i === 10 || Math.abs(dy) === r ? (i > 7 ? "W" : "4") : dy === 0 ? "1" : dy < 0 ? "2" : "3");
  }
  stamp(g, 10, y - 1, ["y", "z", "y"]);
  return done(g, [44, y]);
}
function tridentBolt() {
  const g = blank(86, 17), y = 8;
  shaft(g, 0, y, 64);
  for (let x = 6; x < 18; x++) put(g, x, y - 1, x % 2 ? "P" : "p"), put(g, x, y, x % 2 ? "j" : "p"), put(g, x, y + 1, "j");
  // 보랏빛 쇠 가로대 + 세 갈래 (가운데가 가장 김) · 갈래 끝 별빛
  for (let dy = -7; dy <= 7; dy++) put(g, 64, y + dy, Math.abs(dy) === 7 ? "j" : "p"), put(g, 65, y + dy, "P");
  for (const [dy, L] of [[-6, 14], [0, 19], [6, 14]]) { for (let i = 0; i < L; i++) put(g, 66 + i, y + dy, i === L - 1 ? "B" : i % 5 === 2 ? "P" : "p"); put(g, 66 + L, y + dy, "v"); }
  for (const [x, yy] of [[70, y - 3], [76, y + 3], [82, y - 2]]) put(g, x, yy, "B");
  return done(g, [10, y]);
}
function bannerSpear() {
  const g = blank(74, 30), y = 25;
  shaft(g, 0, y, 60), wrap(g, 8, y, 8), socket(g, 58, y, 3), leaf(g, 61, y, 12, 2);
  // 자루 위에 매단 붉은 군기 (금빛 테 · 늑대 문양 · 제비꼬리 끝)
  for (let x = 36; x < 58; x++) for (let yy = y - 22; yy < y - 1; yy++) {
    const tail = x > 52 && Math.abs(yy - (y - 12)) < x - 52;
    if (tail) continue;
    const edge = yy === y - 22 || yy === y - 2 || x === 36;
    put(g, x, yy, edge ? (x % 2 ? "x" : "y") : (x + yy) % 7 === 0 ? "q" : yy < y - 15 ? "R" : "r");
  }
  stamp(g, 42, y - 18, ["k...k", "kk.kk", "kkkkk", ".kmk.", "..k..", ".k.k."]);
  for (let yy = y - 22; yy < y - 1; yy += 4) put(g, 35, yy, "z");
  return done(g, [12, y]);
}
function chainSpear() {
  const g = blank(40, 22), y = 6;
  // 감아 쥔 쇠사슬 타래 (고리 번갈아) · 사슬 끝 무거운 창날
  for (let a = 0; a < 36; a++) { const q = (a / 36) * Math.PI * 2 * 1.3, r = 4 - a * 0.05; put(g, 5 + Math.round(Math.cos(q) * r), y + Math.round(Math.sin(q) * r), a % 2 ? "3" : "4"); }
  line(g, 8, y + 2, 18, y + 11, (i) => (i % 2 ? "2" : "4")), line(g, 18, y + 11, 24, y + 13, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 24, y + 11, chainSpearHead().rows);
  return done(g, [5, y]);
}
function chainSpearHead() { return { rows: ["..1....", "4122W..", "3111111W", "4122W..", "..1...."], ax: 0, ay: 2 }; }
function flameJavelin() {
  const g = blank(78, 13), y = 6;
  // 그을린 가는 투창 자루 + 달아오른 긴 쇳물 날 + 날을 핥는 불티
  for (let x = 0; x < 58; x++) put(g, x, y, x % 4 === 1 ? "f" : "d"), put(g, x, y + 1, x % 5 ? "c" : "n");
  wrap(g, 22, y, 7);
  blade(g, 58, y, 18, 5, { tip: 8, sub: SUB.molten });
  for (const [x, yy] of [[60, y - 4], [64, y - 5], [68, y - 4], [62, y + 4], [70, y + 3], [56, y - 3]]) put(g, x, yy, yy < y ? "O" : "o");
  return done(g, [26, y]);
}
function galeSpear() {
  const g = blank(84, 15), y = 7;
  shaft(g, 0, y, 64), wrap(g, 12, y, 8), socket(g, 62, y, 3);
  leaf(g, 65, y, 16, 3, { W: "T", 2: "t", 3: "h" });
  // 자루를 나선으로 감아 오르는 바람 띠 두 가닥
  for (let x = 24; x < 64; x++) { const a = x / 3.2; put(g, x, y + Math.round(Math.sin(a) * 3), Math.cos(a) > 0 ? "T" : "t"); x % 2 && put(g, x, y - Math.round(Math.sin(a) * 3), "h"); }
  return done(g, [16, y]);
}

export function row05(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W05+W05", "장창", "pole", ["thrust.0", "thrust.1", "thrust.2"], "pikeWall", pike, {
    desc: "키 두 배 길이의 자루 끝에 작은 잎날을 단 장창. 가슴 높이로 곧게 찌르고 → 한 발 더 디디며 위로 찌르고 → 끝까지 뻗어 멀리 찌른다. 특수 「창벽」: 1.2초 동안 창을 낮게 버티고 서서 창끝 앞으로 다가오는 적을 멈춰 세우며 잇달아 찌르고, 끝에 크게 밀어낸다 (버티는 동안 앞에서 오는 공격에 밀리지 않는다)",
  });
  F("W05+W07", "고덴닥", "pole", ["two.2", "thrust.0", "two.0"], "goedendag", goedendag, {
    desc: "끝으로 갈수록 굵어지는 곤봉에 쇠 띠를 두르고 끝에 송곳을 박은 무기. 머리 위에서 내려찍고 → 곧게 찌르고 → 크게 옆으로 휘두른다. 특수 「좋은 아침」: 곤봉으로 앞 적을 내리쳐 기절시키고 (가벼운 적은 땅에 처박힌다), 바로 송곳으로 깊게 꿰찔러 크게 밀어낸다",
  });
  F("W05+W08", "글레이브", "pole", ["reap.0", "halb.2", "reap.1"], "figureEight", glaive, {
    desc: "자루 끝에 위로 휘는 긴 외날 칼과 등 가시를 단 장대 칼. 걸어서 크게 베고 → 머리 위에서 내려찍고 → 반대로 걸어 올려 벤다. 특수 「팔자 베기」: 몸 앞에서 칼날을 8자로 두 바퀴 돌려 위아래로 네 번 베고, 끝에 앞으로 길게 찔러 꿰뚫는다",
  });
  F("W05+W10", "팔창", "claw", ["quick.0", "fin.lunge", "quick.1"], "springSpear", () => armSpear(PT.fist), {
    desc: "팔뚝에 청동 발사통을 차고 통 앞으로 짧은 창을 내민 주먹 무기. 짧게 내지르고 → 몸을 던져 깊게 찌르고 → 다시 내지른다. 특수 「창 사출」: 용수철로 창을 멀리 쏘아 줄지은 적을 꿰뚫고, 줄로 되감으며 꿴 가벼운 적을 내 앞까지 끌어온 뒤 주먹으로 쳐 날린다",
  });
  F("W05+W11", "아틀아틀", "1h", ["thrust.0", "fin.shot", "thrust.1"], "atlatlVolley", atlatl, {
    shot: "bolt",
    desc: "손가락 고리 달린 던짐대 끝 갈고리에 깃 단 긴 다트를 건 무기. 다트로 곧게 찌르고 → 물러서며 던짐대로 다트를 던지고 (무거운 다트가 줄지은 적을 꿰뚫는다) → 한 발 더 디디며 위로 찌른다. 특수 「투창 세례」: 던짐대로 다트 세 개를 차례로 높이 던져 앞 적들 머리 위로 내리꽂고 (맞은 적은 땅에 박혀 멈칫한다), 마지막 하나는 가장 크게 꽂힌다",
  });
  F("W05+W12", "창 쇠뇌", "bow", ["bow.3", "bow.0", "bow.3"], "spearBolt", () => spearXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "볼트 대신 짧은 창을 시위에 거는 큰 쇠뇌. 어깨에 대고 쏘고 → 무릎 꿇고 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「창 박기」: 창을 쏘아 처음 맞은 적을 꿰뚫어 뒤 벽이나 땅에 박아 두고 (1.5초 동안 움직이지 못한다), 박힌 창이 다시 뽑히며 한 번 더 친다",
  });
  F("W05+W13", "월아산", "pole", ["halb.0", "fin.twirl", "halb.2"], "moonSpade", moonSpade, {
    desc: "앞 끝에 뿔이 앞으로 뻗은 초승달날, 뒤 끝에 넓적한 삽날을 단 양끝 장대. 멀리 찌르고 → 머리 위로 돌려 내려치고 → 머리 위에서 내려찍는다. 특수 「달 삽」: 초승달날로 앞 적을 걸어 밀어붙인 뒤, 몸을 돌려 삽날로 앞 땅을 퍼 올려 돌덩이를 흩뿌려 앞 적들을 친다",
  });
  F("W05+W14", "삼지 뇌창", "pole", ["thrust.0", "fin.cast", "thrust.2"], "tridentBolt", tridentBolt, {
    el: "arcane", shot: "arcane",
    desc: "보랏빛 가로대에 세 갈래 창끝을 세운 삼지창. 곧게 찌르고 → 끝에서 마력탄을 쏘고 → 끝까지 뻗어 멀리 찌른다. 특수 「삼지 낙뢰」: 창을 하늘로 치켜들면 앞 세 곳에 차례로 보랏빛 벼락이 내리꽂히고, 셋째 벼락 뒤 세 자리가 빛줄기로 이어져 그 위 적을 한 번 더 친다",
  });
  F("W05+W15", "군기창", "pole", ["thrust.0", "fin.pages", "thrust.1"], "warBanner", bannerSpear, {
    el: "arcane", shot: "pages",
    desc: "자루에 늑대 문양 붉은 군기를 매단 창. 곧게 찌르고 → 책장을 부채꼴로 날리고 → 한 발 더 디디며 위로 찌른다. 특수 「군기 꽂기」: 군기를 앞 땅에 꽂으면 3초 동안 깃발이 펄럭일 때마다 둘레 적을 치고 느리게 하며, 끝에 깃발이 터지듯 빛나며 크게 밀어낸다",
  });
  F("W05+W16", "쇄창", "1h", ["kusari.3", "kusari.0", "kusari.2"], "pinChain", chainSpear, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".444.", "42324", ".444."], ax: 4, ay: 1 }, hoff: 0, head: chainSpearHead(), rope: "chain", lenK: 1.1 },
    desc: "쇠사슬 끝에 무거운 창날을 단 사슬 창. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 창날로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「꿰어 날기」: 창날을 던져 앞 적을 땅에 꿰어 박고 (잠시 기절), 사슬을 당겨 내 몸을 그 적에게 날려 두 발로 짓밟는다",
  });
  F("W05+B01", "불꽃 투창", "pole", ["thrust.0", "thrust.1", "fin.lunge"], "flameJavelin", flameJavelin, {
    el: "fire",
    desc: "그을린 가는 자루 끝에 쇳물처럼 달아오른 긴 날을 단 투창. 곧게 찌르고 → 한 발 더 디디며 위로 찌르고 → 몸을 던져 깊게 찌른다. 특수 「불꽃 투창」: 투창을 높이 던져 앞 땅에 꽂으면 꽂힌 자리에서 불기둥이 솟고, 땅을 따라 앞뒤로 불길이 번져 그 위 적을 태운다 (투창은 손으로 되돌아온다)",
  });
  F("W05+B10", "회오리 창", "pole", ["thrust.0", "fin.twirl", "thrust.2"], "spiralSpear", galeSpear, {
    el: "wind",
    desc: "자루를 나선으로 감아 오르는 바람 띠와 폭풍빛 잎날을 단 창. 곧게 찌르고 → 머리 위로 돌려 내려치고 → 끝까지 뻗어 멀리 찌른다. 특수 「회오리 창」: 창을 머리 위로 돌려 회오리를 일으켜 앞으로 천천히 밀어 보내면 지나는 가벼운 적이 휘말려 떠오르며 잇달아 맞고, 끝에 창을 던지듯 찔러 회오리째 꿰뚫는다",
  });
  return R;
}
