// 무기+무기 융합 2판 · 장검 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 바스타드 소드 · 츠바이헨더 · 소드브레이커 · 에스톡 · 나기나타 · 카타르 …
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립 (노드에서 열린다)
import { GT } from "./ww09.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
// 칸 글자 바꾸기 (강철 → 쇳물 · 바람 · 보라)
const SUB = {
  molten: { W: "O", 1: "O", 2: "o", 3: "o", 4: "n", 5: "n" },
  storm: { W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" },
  violet: { W: "P", 1: "P", 2: "p", 3: "p", 4: "j", 5: "j" },
  lacq: { e: "R", f: "r", c: "q", d: "q" },
};
const sub = (c, m) => (m && m[c]) || c;
// 곧은 날: (x0, yc)부터 오른쪽으로 L칸 · 굵기 w(홀수) · 끝 tip칸에서 좁아짐 · 가운데 홈(fuller: 시작 칸 f0부터)
function blade(g, x0, yc, L, w, o = {}) {
  const hw = (w - 1) / 2, tip = o.tip ?? hw * 3, m = o.sub;
  for (let x = 0; x < L; x++) {
    const r = Math.max(0, Math.min(hw, Math.round(((L - 1 - x) / tip) * hw))), wy = o.wave ? Math.round(Math.sin(x / o.wave) * 1.2) : 0, cy = yc + wy + (o.bend ? -Math.round(((x / L) ** 2) * o.bend) : 0);
    for (let dy = -r; dy <= r; dy++) {
      const c = dy === -r ? ((x + 3) % 9 === 4 ? "W" : "1") : dy === r ? (x % 6 === 1 ? "3" : "2") : dy === 0 && o.fuller && x >= (o.f0 ?? 2) && x < L - tip ? (x % 5 === 2 ? "5" : "4") : dy < 0 ? "2" : "3";
      put(g, x0 + x, cy + dy, sub(c, m));
    }
  }
  const ey = yc + (o.wave ? Math.round(Math.sin(L / o.wave) * 1.2) : 0) + (o.bend ? -o.bend : 0);
  put(g, x0 + L, ey, sub("W", m));
}
// 세로 코등이 (청동): 가운데 yc, 반 길이 h
function guard(g, x, yc, h, o = {}) {
  for (let dy = -h; dy <= h; dy++) put(g, x, yc + dy, Math.abs(dy) === h ? "z" : dy < 0 ? "x" : "y"), put(g, x + 1, yc + dy, Math.abs(dy) === h ? "." : dy < 0 ? "y" : "z");
  o.curl && (put(g, x + 2, yc - h, "x"), put(g, x + 2, yc + h, "z"), put(g, x - 1, yc - h - 1, "x"), put(g, x - 1, yc + h + 1, "z"));
}
// 자루 끝 마개 (청동 둥근 머리)
const pommel = (g, x, yc) => stamp(g, x, yc - 2, [".xy", "xyzy", "yzzz", "xyzy", ".zy"]);

// ── 칸 그림 ──
function bastard() {
  const g = blank(60, 13), y = 6;
  pommel(g, 0, y), wrap(g, 4, y, 12);
  guard(g, 16, y, 4, { curl: 1 });
  blade(g, 18, y, 39, 5, { fuller: 1, tip: 9, f0: 3 });
  return done(g, [9, y]);
}
function zwei() {
  const g = blank(70, 17), y = 8;
  stamp(g, 0, y - 3, ["..xy", ".xyzy", "xy1yz", "yz2zz", "xyzyz", ".yzz", "..z."]);
  wrap(g, 5, y, 14);
  guard(g, 19, y, 6, { curl: 1 });
  // 가죽 감은 리카소 + 받이 갈고리 (날 밑 위아래로 튀어나온 짧은 가시)
  wrap(g, 21, y, 6);
  stamp(g, 27, y - 4, ["1.", "21", ".2"]), stamp(g, 27, y + 2, [".3", "34", "4."]);
  blade(g, 27, y, 41, 7, { fuller: 1, tip: 11, f0: 3 });
  return done(g, [11, y]);
}
function swordbreaker() {
  const g = blank(44, 15), y = 8;
  pommel(g, 0, y), wrap(g, 4, y, 7);
  guard(g, 11, y, 4, { curl: 1 });
  blade(g, 13, y, 27, 5, { tip: 8 });
  // 칼등 빗살: 날 위로 이 두 칸 · 틈 한 칸 (적 칼날이 끼는 홈)
  for (let x = 15; x < 33; x++) {
    const k = (x - 15) % 3;
    if (k === 2) { put(g, x, y - 2, "5"); continue; }
    put(g, x, y - 3, k === 0 ? "1" : "2"), put(g, x, y - 4, k === 0 ? "W" : "1");
  }
  return done(g, [7, y]);
}
function estoc() {
  const g = blank(64, 13), y = 6;
  pommel(g, 0, y), wrap(g, 4, y, 8);
  // 굽은 손 보호 고리 (자루 위를 감싸는 청동 활)
  stamp(g, 6, y - 5, ["..xyyyx..", ".x.....y.", "x.......z"]);
  guard(g, 12, y, 3, { curl: 1 });
  // 세모 단면 송곳날: 가운데 등줄 밝음 · 아래 그늘
  for (let x = 0; x < 46; x++) { const r = x < 38 ? 1 : 0; put(g, 14 + x, y, x % 8 === 3 ? "W" : "1"); r && (put(g, 14 + x, y - 1, "2"), put(g, 14 + x, y + 1, x % 5 ? "4" : "5")); }
  put(g, 60, y, "W");
  return done(g, [8, y]);
}
function naginata() {
  const g = blank(74, 16), y = 10;
  // 옻칠한 붉은 자루 (금 띠 셋) · 끝 쇠 고리
  for (let x = 0; x < 50; x++) put(g, x, y - 1, x % 7 === 3 ? "r" : "R"), put(g, x, y, x % 5 === 1 ? "R" : "r"), put(g, x, y + 1, "q");
  for (const bx of [2, 18, 34]) for (const dy of [-1, 0, 1]) put(g, bx, y + dy, dy < 0 ? "x" : dy ? "z" : "y"), put(g, bx + 1, y + dy, dy < 0 ? "y" : "z");
  wrap(g, 9, y, 7);
  stamp(g, 48, y - 2, ["xy", "yzy", "yzz", "yzy", "zz"]);
  // 휜 외날: 위로 굽음 · 날(위 가장자리)이 밝다
  blade(g, 51, y, 20, 5, { bend: 6, tip: 6 });
  return done(g, [12, y]);
}
function falchion() {
  const g = blank(44, 18), y = 7;
  pommel(g, 0, y), wrap(g, 4, y, 6);
  guard(g, 10, y, 3, { curl: 1 });
  // 끝으로 갈수록 넓어지는 외날 (아래 날이 처졌다가 끝에서 위로 꺾여 뾰족)
  for (let x = 0; x < 30; x++) {
    const top = y - 2 + (x > 25 ? Math.round((x - 25) * 0.3) : 0), bot = x < 22 ? y + 2 + Math.round((x / 22) * 5) : y + 7 - Math.round(((x - 21) / 9) * 9);
    for (let yy = top; yy <= bot; yy++) put(g, 12 + x, yy, yy === top ? "4" : yy === top + 1 ? "3" : yy === bot ? (x % 4 ? "1" : "W") : yy === bot - 1 ? "2" : "3");
  }
  put(g, 42, y - 1, "W");
  return done(g, [7, y]);
}
function corbin() {
  const g = blank(70, 24), y = 12;
  shaft(g, 0, y, 50);
  wrap(g, 8, y, 7);
  // 쇠 덧댐 (자루 끝 양쪽 띠)
  for (let x = 42; x < 52; x++) put(g, x, y - 2, "4"), put(g, x, y + 2, "5");
  // 머리: 위로 굽은 까마귀 부리 · 아래 톱니 망치 · 앞 송곳
  stamp(g, 50, y - 10, ["......1", ".....12", "....122", "...1233", "..1234.", ".12334.", "12334..", "2334...", "3444...", "y44....", "yz4....", "yzz...."]);
  stamp(g, 50, y + 1, ["yzz...", "yz44..", "y4444.", "434343", "454545", "5.5.5."]);
  stamp(g, 53, y - 1, ["2111111W11.", "3222222222W", "4333333...."]);
  return done(g, [11, y]);
}
function warScythe() {
  const g = blank(72, 16), y = 9;
  shaft(g, 0, y, 50);
  wrap(g, 6, y, 8), wrap(g, 26, y, 4);
  // 청동 테 둘로 묶은 곧게 편 낫날 (위가 날, 끝이 살짝 들림)
  stamp(g, 48, y - 2, ["xy.xy", "yzyyz", "yzyyz", "yzyyz", "zz.zz"]);
  blade(g, 53, y, 16, 5, { bend: 3, tip: 7 });
  return done(g, [10, y]);
}
function katar() {
  const g = blank(30, 17), y = 8;
  // H 손잡이: 팔뚝 따라 두 청동 옆대 · 가운데 가로 쥠대 둘
  for (let x = 0; x < 12; x++) put(g, x, y - 5, x % 4 ? "x" : "y"), put(g, x, y - 4, "z"), put(g, x, y + 4, "x"), put(g, x, y + 5, x % 4 ? "z" : "y");
  for (const gx of [4, 7]) for (let dy = -3; dy <= 3; dy++) put(g, gx, y + dy, dy % 2 ? "b" : "a");
  // 넓은 세모 날 (가운데 가위 이음매)
  for (let x = 0; x < 17; x++) {
    const r = Math.round(5 * (1 - x / 17));
    for (let dy = -r; dy <= r; dy++) put(g, 12 + x, y + dy, dy === -r ? "1" : dy === r ? "2" : dy === 0 ? (x < 12 ? "5" : "3") : dy < 0 ? "2" : "3");
  }
  put(g, 29, y, "W"), put(g, 13, y, "y");
  return done(g, [6, y]);
}
function bladeBow(bow) {
  const g = blank(22, 44);
  stamp(g, 5, 1, bow.rows);
  // 활대 바깥쪽에 강철 날을 덧대고, 양 끝에 가시
  for (let y = 1; y < 43; y++) {
    if (y > 16 && y < 26) continue;
    const r = g[y], x = r.length - 1 - [...r].reverse().findIndex((c) => c !== ".");
    x < r.length - 1 && (put(g, x + 1, y, y % 4 ? "2" : "1"), y % 6 === 2 && put(g, x + 2, y, "W"));
  }
  stamp(g, 9, 0, ["1W", "2."]), stamp(g, 9, 42, ["2.", "1W"]);
  return done(g, [16, 21]);
}
function bayonetXbow(xb) {
  const g = blank(46, 19);
  stamp(g, 0, 1, xb.rows);
  // 개머리 앞 아래에 총검 (청동 고리로 묶음)
  stamp(g, 24, 9, ["xy", "yz"]);
  blade(g, 26, 10, 16, 3, { tip: 5 });
  return done(g, [7, 9]);
}
function twinMoon() {
  const g = blank(30, 26), cy = 13;
  // 가운데 가죽 쥠 · 위아래 반달 날 둘 (앞으로 벌어진 C)
  wrap(g, 0, cy, 8);
  stamp(g, 8, cy - 2, ["xy", "yz", "yz", "yz", "zz"]);
  for (const s of [-1, 1]) for (let a = 0; a <= 26; a++) {
    const q = (a / 26) * 2.2, x = 10 + Math.sin(q) * 13, yy = cy + s * (3 + (1 - Math.cos(q)) * 4.4), th = a < 3 || a > 23 ? 0 : a < 7 || a > 19 ? 1 : 2;
    for (let k = 0; k <= th; k++) put(g, Math.round(x - k * 0.4), Math.round(yy - s * k), k === th ? (a % 5 ? "1" : "W") : k ? "2" : "3");
  }
  return done(g, [4, cy]);
}
function runeBlade() {
  const g = blank(46, 13), y = 6;
  stamp(g, 0, y - 2, [".Pp", "PpPj", "pPPj", "Ppjj", ".jj"]);
  wrap(g, 4, y, 8);
  guard(g, 12, y, 4, { curl: 1 });
  blade(g, 14, y, 29, 5, { tip: 8, sub: SUB.violet });
  // 홈에 박힌 빛나는 룬 (네 칸마다)
  for (let x = 16; x < 36; x += 4) put(g, x, y, "B"), put(g, x + 1, y, "v"), put(g, x + 2, y, "j");
  return done(g, [8, y]);
}
function oathSword(book) {
  const g = blank(44, 24), y = 6;
  pommel(g, 2, y), wrap(g, 6, y, 7);
  guard(g, 13, y, 4, { curl: 1 });
  blade(g, 15, y, 26, 5, { fuller: 1, tip: 8 });
  // 자루 끝 사슬에 매달린 작은 서약서
  line(g, 3, y + 2, 2, y + 9, (i) => (i % 2 ? "2" : "4"));
  stamp(g, 0, y + 10, book.rows);
  return done(g, [9, y]);
}
function flamberge() {
  const g = blank(68, 17), y = 8;
  stamp(g, 0, y - 2, [".xy", "xyzy", "yOoz", "xyzy", ".zy"]);
  wrap(g, 4, y, 14);
  guard(g, 18, y, 6, { curl: 1 });
  stamp(g, 20, y - 3, ["n.", "on", ".o"]), stamp(g, 20, y + 2, [".o", "on", "n."]);
  // 물결 날 (쇳물 빛) — 숨 쉬듯 일렁이는 불길
  blade(g, 20, y, 44, 5, { wave: 2.6, tip: 9, sub: SUB.molten });
  return done(g, [11, y]);
}
function windBlade() {
  const g = blank(56, 13), y = 8;
  // 마름모 끈 감은 손잡이 · 둥근 날밑 · 살짝 휜 가는 날 (바람 빛)
  for (let x = 0; x < 12; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 2 ? "t" : "h"), put(g, x, y + 1, x % 2 ? "h" : "t");
  put(g, 0, y, "z");
  stamp(g, 12, y - 3, [".xy.", "xyzy", "yz.z", "xyzy", "yzzy", ".zy."]);
  blade(g, 16, y, 37, 3, { bend: 4, tip: 6, sub: SUB.storm });
  return done(g, [5, y]);
}

// ── 표: 이름 · 쥐는 법 · 타 · 특수 · 그림 · 덧 (설명은 코드가 하는 것만) ──
export function row01(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W01+W01", "바스타드 소드", "2h", ["two.0", "one.1", "thrust.0"], "crossVerdict", bastard, {
    desc: "손잡이가 두 손 길이인 긴 장검. 비스듬히 내려 베고 → 손목을 돌려 올려 베고 → 가슴 높이로 곧게 찌른다. 특수 「십자 결단」: 숨을 고르며 칼날에 빛을 모았다가 세로 · 가로로 두 번 베어 앞에 빛나는 십자를 새기고, 잠시 뒤 그 십자가 터지며 둘레를 다시 벤다",
  });
  F("W01+W02", "츠바이헨더", "2h", ["two.1", "two.0", "two.2"], "waveCleave", zwei, {
    desc: "가죽 감은 리카소와 받이 갈고리를 단, 키만 한 양손 대검. 뒤에서 앞으로 크게 휩쓸고 → 비스듬히 내려 베고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「파도 가르기」: 앞으로 걸어 나가며 위아래로 번갈아 세 번 크게 휩쓸고, 마지막에 땅을 내려찍어 앞으로 땅이 갈라진다",
  });
  F("W01+W03", "소드브레이커", "1h", ["quick.0", "one.1", "quick.2"], "combBreak", swordbreaker, {
    desc: "칼등에 빗살 홈이 파인 막는 검. 짧게 내지르고 → 손목을 돌려 올려 베고 → 파고들며 올려친다. 특수 「칼날 꺾기」: 빗살을 앞으로 세워 0.7초 버티며 앞에서 날아오는 적 투사체를 걸어 부수고, 끝에 앞의 적들을 빗살로 걸어 비틀어 벤다 — 걸린 적은 오래 멈추고, 부순 투사체마다 비트는 힘이 세진다 (셋까지)",
  });
  F("W01+W04", "에스톡", "1h", ["thrust.0", "fin.lunge", "thrust.1"], "pierceTriple", estoc, {
    desc: "날 없이 세모 송곳으로 벼린 갑옷 뚫는 검 (손등을 감싸는 고리 자루). 가슴 높이로 곧게 찌르고 → 몸을 던져 깊게 찌르고 → 한 발 더 디디며 위로 찌른다. 특수 「갑옷 꿰기」: 앞 적을 두 번 점점 세게 찌르고, 셋째에 몸째 앞으로 뚫고 나가며 줄지은 적을 모두 꿰뚫는다",
  });
  F("W01+W05", "나기나타", "pole", ["reap.1", "thrust.0", "halb.2"], "moonVault", naginata, {
    desc: "금 띠 두른 붉은 옻칠 장대 끝에 휜 외날을 단 무기. 발목 높이로 몸을 돌며 휩쓸고 → 곧게 찌르고 → 머리 위에서 내려찍는다. 특수 「원월 베기」: 장대를 짚고 앞으로 높이 뛰어넘으며 공중에서 날을 둥글게 두 바퀴 돌려 둘레를 베고, 내려서며 발 둘레를 휩쓸어 가벼운 적을 띄운다",
  });
  F("W01+W06", "팔치온", "1h", ["axe.0", "one.0", "axe.1"], "butcher", falchion, {
    desc: "끝으로 갈수록 넓고 무거워지는 외날 칼. 어깨 너머로 내려찍고 → 앞 아래로 베고 → 아래에서 걸어 올려친다. 특수 「도살 연참」: 한 걸음씩 나아가며 점점 빠르게 세 번 내리찍는다 — 베인 적은 피를 흘리고, 셋째는 크게 밀어 넘어뜨린다",
  });
  F("W01+W07", "까마귀 부리", "pole", ["halb.0", "axe.0", "halb.2"], "ravenBeak", corbin, {
    desc: "장대 끝 한쪽에 굽은 부리, 반대쪽에 톱니 망치, 앞에 송곳을 단 무기. 멀리 찌르고 → 어깨 너머로 내려찍고 → 머리 위에서 내려찍는다. 특수 「까마귀 부리」: 부리로 앞 적을 걸어 내 앞 땅으로 끌어내리고 (무거운 적은 제자리에서 꺾고), 망치로 내리쳐 기절시킨 뒤 송곳으로 곧게 찌른다",
  });
  F("W01+W08", "전쟁낫", "pole", ["reap.0", "halb.0", "reap.1"], "harvestMarch", warScythe, {
    desc: "낫날을 곧게 펴 청동 테로 장대에 묶은 농민의 장대 무기. 머리 위에서 내려 걸어 당기고 → 멀리 찌르고 → 발목 높이로 몸을 돌며 휩쓴다. 특수 「추수 행진」: 앞으로 걸어 나가며 발목 높이로 네 번 번갈아 휩쓴다 — 베인 적은 다리가 걸려 멈칫하고 가벼운 적은 뜨며, 넷째가 가장 세게 밀어낸다",
  });
  F("W01+W10", "카타르", "claw", ["quick.0", "quick.1", "fin.lunge"], "scissorKatar", katar, {
    desc: "H자 손잡이를 쥐고 주먹 앞으로 넓은 세모 날을 뻗는 찌르는 칼. 짧게 내지르고 → 어깨를 돌려 크게 휘두르고 → 몸을 던져 깊게 찌른다. 특수 「가위 카타르」: 앞 적에게 파고들어 네 번 빠르게 찌르고, 날을 가위처럼 벌려 X자로 끊어 벤다 (피를 흘린다)",
  });
  F("W01+W11", "칼날 활", "bow", ["bow.0", "bow.1", "bow.2"], "plantedBlades", () => bladeBow(PT.bow), {
    kind: "shot", base: "W11", shot: "arrow3",
    desc: "활대 바깥에 강철 날을 덧댄 활. 재빨리 쏘고 → 반걸음 물러나 쏘고 → 무릎 꿇고 강하게 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「꽂히는 검」: 뒤로 뛰어 물러나며 칼 화살 넷을 앞 땅에 줄지어 꽂고, 잠시 뒤 꽂힌 칼이 차례로 튀어 올라 둘레를 베며 가벼운 적을 띄운다",
  });
  F("W01+W12", "총검 쇠뇌", "bow", ["bow.3", "bow.0", "bow.3"], "bayonetCharge", () => bayonetXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "개머리 앞 아래에 총검을 묶은 쇠뇌. 어깨에 대고 쏘고 → 재빨리 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「총검 돌격」: 앞으로 볼트를 쏘고, 총검을 내밀고 돌진해 지나는 적을 모두 꿰고, 멈춘 자리에서 코앞에 한 발 더 쏴 크게 날려 보낸다",
  });
  F("W01+W13", "쌍월륜", "1h", ["one.1", "one.0", "fin.throw"], "crescentCross", twinMoon, {
    desc: "가운데 쥠 위아래로 반달 날 둘이 앞으로 벌어진 무기. 손목을 돌려 올려 베고 → 앞 아래로 베고 → 회전시켜 던져 되돌아오게 한다. 특수 「반월 교차」: 반달 날 둘을 떼어 위 · 아래로 휘어 던지면, 앞 한 점에서 X자로 엇갈리며 크게 베고 곧게 손으로 돌아온다 (오가는 길도 벤다)",
  });
  F("W01+W14", "룬 블레이드", "1h", ["one.0", "one.2", "fin.cast"], "runeCarve", runeBlade, {
    el: "arcane", shot: "arcane",
    desc: "보랏빛 날의 홈에 빛나는 룬을 박은 검. 앞 아래로 베고 → 한 발 내딛어 가로로 크게 베고 → 끝에서 마력탄을 쏜다. 특수 「룬 새기기」: 앞을 세 번 베어 벤 적마다 룬을 새기고, 잠시 뒤 룬이 새겨진 적마다 발밑에서 마력 기둥이 솟아 다시 친다",
  });
  F("W01+W15", "서약 검", "1h", ["one.1", "fin.pages", "one.2"], "oathBlades", () => oathSword(PT.tinybook), {
    el: "arcane", shot: "pages",
    desc: "자루 끝 사슬에 작은 서약서를 매단 장검. 손목을 돌려 올려 베고 → 책장을 부채꼴로 날리고 → 한 발 내딛어 가로로 크게 벤다. 특수 「검의 서약」: 등 뒤에 빛의 검 다섯 자루를 부채꼴로 불러내고, 한 자루씩 차례로 가장 가까운 앞 적을 향해 쏘아 줄지은 적을 꿰뚫는다",
  });
  F("W01+B01", "플람베르그", "2h", ["two.0", "one.2", "two.2"], "emberWave", flamberge, {
    el: "fire",
    desc: "쇳물처럼 달아오른 물결 날의 양손 대검. 비스듬히 내려 베고 → 한 발 내딛어 가로로 크게 베고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「잉걸 파도」: 날을 땅에 내리꽂으면 녹은 땅이 세 번 물결쳐 앞으로 굴러가며 지나는 적을 치고 태운다 (벽에 닿으면 멈춘다)",
  });
  F("W01+B10", "바람 칼", "1h", ["one.1", "quick.1", "one.2"], "vacuumCut", windBlade, {
    el: "wind",
    desc: "끈 감은 손잡이에 둥근 날밑, 살짝 휜 가는 날에 바람이 서린 칼. 손목을 돌려 올려 베고 → 어깨를 돌려 크게 휘두르고 → 한 발 내딛어 가로로 크게 벤다. 특수 「진공 참」: 숨을 멈췄다가 앞으로 번개처럼 지나가고 (지나는 동안 맞지 않는다), 잠시 뒤 지나온 길의 적마다 X자 진공 칼자국이 터진다",
  });
  return R;
}

// 다른 줄 파일이 같이 쓰는 날 · 코등이 도구
export const GT1 = { blade, guard, pommel, SUB };
