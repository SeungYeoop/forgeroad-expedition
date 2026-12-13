// 무기+무기 융합 2판 · 쌍단검 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 쿠크리 · 맹고슈 · 투창 · 토마호크 · 정과 망치 · 카람빗 · 바그나크 …
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { blade, guard, SUB } = GT1;
// 뼈 손잡이 (짧은 칼)
const boneGrip = (g, x, y, L) => { for (let i = 0; i < L; i++) put(g, x + i, y - 1, i % 3 ? "k" : "l"), put(g, x + i, y, i % 4 === 1 ? "l" : "k"), put(g, x + i, y + 1, "m"); };

function kukri() {
  const g = blank(36, 16), y = 6;
  boneGrip(g, 1, y, 9), put(g, 0, y, "y"), put(g, 0, y - 1, "x"), put(g, 0, y + 1, "z");
  guard(g, 10, y, 2);
  // 앞으로 꺾여 배가 부른 날 (아래가 날) · 날밑 홈
  for (let x = 0; x < 24; x++) {
    const bend = Math.round(Math.max(0, x - 6) * 0.32), top = y - 1 + bend - (x > 18 ? Math.round((x - 18) * 0.5) : 0), bot = y + 2 + bend + Math.round(Math.sin((x / 24) * Math.PI) * 3) - (x > 20 ? (x - 20) * 2 : 0);
    for (let yy = top; yy <= bot; yy++) put(g, 12 + x, yy, yy === top ? "4" : yy === bot ? (x % 4 ? "1" : "W") : yy === bot - 1 ? "2" : "3");
  }
  put(g, 13, y + 1, "5");
  return done(g, [5, y]);
}
function mainGauche() {
  const g = blank(34, 17), y = 8;
  boneGrip(g, 1, y, 7), put(g, 0, y, "y");
  // 손을 덮는 조개 코등이 · 길게 뻗은 받이 막대 · 옆 고리
  stamp(g, 8, y - 6, [".xy.", "xyzy", "yz.z", "yz.z", "yz.z", "yz.z", "yz.z", "yz.z", "yz.z", "yz.z", "yz.z", "xyzy", ".zy."]);
  line(g, 10, y - 2, 13, y - 5, "y"), line(g, 10, y + 2, 13, y + 5, "z");
  blade(g, 12, y, 20, 3, { tip: 5 });
  return done(g, [4, y]);
}
function javelins() {
  const g = blank(46, 13), y = 6;
  // 짧은 투창 셋을 묶은 다발 (가죽 끈) — 손에 쥔 것은 가운데 한 자루
  for (const [dy, dx] of [[-3, 3], [0, 0], [3, 5]]) {
    for (let x = 0; x < 30; x++) put(g, dx + x, y + dy, x % 6 === 3 ? "f" : "e"), put(g, dx + x, y + dy + 1, "d");
    stamp(g, dx + 30, y + dy - 1, ["1...", "2W11", "322W", "4..."]);
  }
  for (let dy = -3; dy <= 4; dy++) put(g, 12, y + dy, dy % 2 ? "a" : "b"), put(g, 13, y + dy, "c");
  return done(g, [8, y]);
}
function tomahawk() {
  const g = blank(32, 20), y = 10;
  for (let x = 0; x < 22; x++) put(g, x, y - 1, x % 5 === 2 ? "f" : "e"), put(g, x, y, "f"), put(g, x, y + 1, x % 4 ? "d" : "c");
  wrap(g, 2, y, 6);
  // 깃털 술 (손잡이 끝) · 작은 도끼날 + 등 가시
  stamp(g, 0, y + 2, ["R.", "rR", ".r"]);
  stamp(g, 20, y - 8, ["...1....", "...21...", "...221..", "...2221.", "..x32221", "xyz33322", "yzz3332W", "xyz3332W", "..x3322.", "...332..", "...44..."]);
  stamp(g, 18, y - 2, ["2.", "32", "4."]);
  return done(g, [6, y]);
}
function chiselHammer() {
  const g = blank(34, 22), y = 14;
  // 손잡이 + 끝에 쇠 정 (송곳처럼 길고 끝이 납작) · 손잡이 위에 매단 작은 망치
  wrap(g, 0, y, 9);
  stamp(g, 9, y - 2, ["yx", "zy", "zy", "zy", "zx"]);
  for (let x = 0; x < 20; x++) { const r = x < 16 ? 1 : 0; put(g, 11 + x, y, x % 5 ? "2" : "1"); r && (put(g, 11 + x, y - 1, "1"), put(g, 11 + x, y + 1, "4")); }
  stamp(g, 31, y - 2, ["1", "W", "2", "3", "4"]);
  // 망치 (가죽끈에 매달림)
  line(g, 4, y - 2, 6, y - 7, (i) => (i % 2 ? "a" : "b"));
  stamp(g, 2, y - 13, ["123332", "2W3345", "123332", "..ef..", "..fe..", "..ef.."]);
  return done(g, [4, y]);
}
function karambit() {
  const g = blank(28, 20), y = 6;
  // 손가락 고리 · 짧은 손잡이 · 갈고리처럼 아래로 굽은 날 (안쪽이 날)
  stamp(g, 0, y - 3, [".xyx.", "x...y", "y...z", "x...y", ".yzy."]);
  for (let x = 0; x < 8; x++) put(g, 5 + x, y - 1, x % 2 ? "a" : "b"), put(g, 5 + x, y, x % 2 ? "b" : "c"), put(g, 5 + x, y + 1, "d");
  for (let i = 0; i < 20; i++) {
    const q = (i / 19) * 1.9, x = 13 + Math.round(Math.sin(q) * 10), yy = y + Math.round((1 - Math.cos(q)) * 7), th = i > 16 ? 0 : i > 12 ? 1 : 2;
    for (let k = 0; k <= th; k++) put(g, x - k, yy + k, k === 0 ? "4" : k === th ? (i % 4 ? "1" : "W") : "3");
  }
  return done(g, [8, y]);
}
function bagh(fist) {
  const g = blank(30, 18);
  stamp(g, 0, 3, fist.rows);
  // 주먹 마디 사이로 튀어나온 휜 쇠 발톱 넷
  for (let k = 0; k < 4; k++) { const y0 = 4 + k * 3; for (let i = 0; i < 11; i++) put(g, 14 + i, y0 + Math.round((i * i) / 30), i > 8 ? "W" : i % 2 ? "1" : "2"), i < 9 && put(g, 14 + i, y0 + 1 + Math.round((i * i) / 30), "4"); }
  return done(g, [6, 9]);
}
function horseBow(bow) {
  const g = blank(22, 44);
  // 겹활 (활대 끝이 뒤로 젖힌 짧은 기마 활) — 뿔 덧댐 · 손잡이 가죽
  stamp(g, 5, 1, bow.rows);
  for (let y = 1; y < 43; y++) { const r = g[y], x = r.length - 1 - [...r].reverse().findIndex((c) => c !== "."); x < r.length && x > 0 && y % 3 === 0 && (y < 15 || y > 27) && put(g, x, y, "l"); }
  for (let y = 18; y < 24; y++) put(g, 15, y, y % 2 ? "a" : "b");
  return done(g, [15, 21]);
}
function sleeveXbow() {
  const g = blank(32, 18), y = 9;
  // 팔뚝에 차는 작은 쇠뇌 (가죽 띠 둘) + 아래 숨은 칼날
  for (let x = 0; x < 16; x++) put(g, x, y - 2, "a"), put(g, x, y - 1, x % 3 ? "b" : "c"), put(g, x, y, x % 3 ? "b" : "a"), put(g, x, y + 1, "d");
  for (const bx of [3, 10]) for (let dy = -3; dy <= 2; dy++) put(g, bx, y + dy, "y");
  line(g, 14, y - 6, 17, y - 2, "e"), line(g, 14, y + 2, 17, y - 1, "e"), line(g, 14, y - 6, 6, y - 2, "s"), line(g, 14, y + 2, 6, y - 1, "s");
  stamp(g, 6, y - 3, ["2W111111111W", "322222222223"]);
  blade(g, 10, y + 3, 18, 3, { tip: 5 });
  return done(g, [5, y]);
}
function shurikenPack() {
  const g = blank(26, 20), y = 10;
  // 가죽 손띠에 꽂은 표창 셋 (네 갈래 별)
  wrap(g, 0, y, 7);
  const star = (cx, cy) => { for (let i = -4; i <= 4; i++) put(g, cx + i, cy, Math.abs(i) === 4 ? "W" : "2"), put(g, cx, cy + i, Math.abs(i) === 4 ? "W" : "3"); for (const [a, b] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) put(g, cx + a, cy + b, "1"); put(g, cx, cy, "5"); };
  star(11, y - 4), star(18, y + 3), star(11, y + 6);
  return done(g, [3, y]);
}
function athame() {
  const g = blank(32, 13), y = 6;
  stamp(g, 0, y - 2, [".Pj", "PBvj", "pvBj", ".jj"]);
  for (let x = 0; x < 8; x++) put(g, 3 + x, y - 1, "j"), put(g, 3 + x, y, x % 2 ? "P" : "p"), put(g, 3 + x, y + 1, "j");
  guard(g, 11, y, 3, { curl: 1 });
  // 물결 양날 (보라 쇠) · 가운데 룬 등줄
  blade(g, 13, y, 16, 5, { tip: 7, wave: 1.8, sub: SUB.violet });
  for (let x = 14; x < 24; x += 3) put(g, x, y, "B");
  return done(g, [6, y]);
}
function talismanKnife(book) {
  const g = blank(34, 24), y = 6;
  boneGrip(g, 1, y, 8);
  guard(g, 9, y, 2);
  blade(g, 11, y, 18, 3, { tip: 5 });
  // 날에 감긴 붉은 글씨 부적 두 장 · 자루 끝 작은 주문서
  for (const bx of [14, 21]) for (let dy = -2; dy <= 3; dy++) put(g, bx, y + dy, dy === 0 ? "R" : "k"), put(g, bx + 1, y + dy, dy === 1 ? "q" : "l");
  line(g, 1, y + 2, 2, y + 9, (i) => (i % 2 ? "2" : "4"));
  stamp(g, 0, y + 10, book.rows);
  return done(g, [5, y]);
}
function chainKnives() {
  const g = blank(34, 22), y = 8;
  // 손에 쥔 비수 + 손잡이 고리에서 늘어진 사슬 끝 둘째 비수
  boneGrip(g, 1, y, 7), put(g, 0, y, "y");
  guard(g, 8, y, 2);
  blade(g, 10, y, 16, 3, { tip: 5 });
  for (let i = 0; i < 6; i++) i % 2 ? stamp(g, 2 + i * 2, y + 3 + i, ["2", "4"]) : stamp(g, 2 + i * 2, y + 3 + i, ["24"]);
  stamp(g, 14, y + 8, ["yz.......", "zy2W1111W", "yz32222..", "........."]);
  return done(g, [4, y]);
}
function emberKunai() {
  const g = blank(32, 13), y = 6;
  // 고리 손잡이 쿠나이 (불씨 빛 날) — 고리에 매단 붉은 술
  stamp(g, 0, y - 2, [".xy", "x.z", "y.y", "x.z", ".yz"]);
  for (let x = 0; x < 8; x++) put(g, 3 + x, y - 1, x % 2 ? "a" : "q"), put(g, 3 + x, y, x % 2 ? "q" : "a"), put(g, 3 + x, y + 1, "d");
  for (let x = 0; x < 18; x++) { const r = x < 4 ? 1 : x < 12 ? 2 : Math.max(0, 2 - Math.round((x - 12) / 3)); for (let dy = -r; dy <= r; dy++) put(g, 11 + x, y + dy, dy === -r ? "O" : dy === r ? "n" : dy === 0 ? "O" : "o"); }
  put(g, 29, y, "O");
  stamp(g, 0, y + 3, ["R.", "rR", "R."]);
  return done(g, [6, y]);
}
function galeDagger() {
  const g = blank(32, 15), y = 7;
  // 깃 모양 바람 비수 (날이 깃털처럼 갈라짐)
  for (let x = 0; x < 9; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 2 ? "t" : "h"), put(g, x, y + 1, "h");
  guard(g, 9, y, 3);
  blade(g, 11, y, 18, 5, { tip: 8, sub: SUB.storm });
  for (let x = 13; x < 25; x += 3) put(g, x, y - 3, "T"), put(g, x + 1, y + 3, "t");
  return done(g, [4, y]);
}

export function row03(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W03+W03", "쌍 쿠크리", "1h", ["quick.0", "quick.2", "fin.cross"], "drillSpin", kukri, {
    desc: "앞으로 꺾여 배가 부른 날을 가진 쿠크리 두 자루. 짧게 내지르고 → 파고들며 올려치고 → X자로 두 번 벤다. 특수 「송곳 회전」: 앞으로 뛰어들며 몸을 눕혀 송곳처럼 세 바퀴 돌아 지나는 적을 연달아 베고, 내려서며 두 날을 땅에 꽂아 둘레를 친다",
  });
  F("W03+W04", "맹고슈", "1h", ["quick.0", "thrust.0", "fin.lunge"], "riposte", mainGauche, {
    desc: "손을 덮는 조개 코등이와 긴 받이 막대를 단 막는 단검. 짧게 내지르고 → 곧게 찌르고 → 몸을 던져 깊게 찌른다. 특수 「흘려 찌르기」: 뒤로 반걸음 물러나며 잠깐 맞지 않고 (그사이 앞에서 날아오는 적 투사체를 쳐 낸다), 곧바로 앞으로 튀어 나가 세 번 빠르게 찌른다",
  });
  F("W03+W05", "투창 다발", "1h", ["thrust.0", "quick.1", "fin.throw"], "javelinRain", javelins, {
    desc: "짧은 투창 셋을 가죽 끈으로 묶은 다발 (가운데 한 자루를 쥐고 찌른다). 곧게 찌르고 → 어깨를 돌려 크게 휘두르고 → 회전시켜 던져 되돌아오게 한다. 특수 「투창 세례」: 앞 적들을 겨눠 투창 셋을 높이 포물선으로 차례로 던진다 — 맞은 적을 꿰고 땅에 꽂힌다",
  });
  F("W03+W06", "토마호크", "1h", ["axe.0", "quick.1", "axe.1"], "tomahawkRain", tomahawk, {
    desc: "깃털 술을 단 짧은 자루에 작은 도끼날과 등 가시를 단 던지는 손도끼. 어깨 너머로 내려찍고 → 어깨를 돌려 크게 휘두르고 → 아래에서 걸어 올려친다. 특수 「토마호크 비」: 뛰어올라 앞 아래 땅으로 손도끼 넷을 부채꼴로 내리던진다 — 빙글 돌며 떨어져 맞은 적을 찍고 땅에 박힌다",
  });
  F("W03+W07", "정과 망치", "1h", ["thrust.0", "axe.0", "thrust.1"], "chiselDrive", chiselHammer, {
    desc: "끝이 납작한 쇠 정, 손잡이에 작은 망치를 매단 석공의 무기. 곧게 찌르고 → 어깨 너머로 내려찍고 → 한 발 더 디디며 위로 찌른다. 특수 「정 박기」: 앞 적에 정을 박아 그 자리에 묶고, 매단 망치로 정 머리를 세 번 점점 세게 내리친다 (셋째에 기절)",
  });
  F("W03+W08", "카람빗", "1h", ["quick.1", "quick.2", "fin.cross"], "karambitWeave", karambit, {
    desc: "손가락 고리를 끼고 쥐는, 발톱처럼 아래로 굽은 짧은 칼. 어깨를 돌려 크게 휘두르고 → 파고들며 올려치고 → X자로 두 번 벤다. 특수 「휘감아 지나기」: 앞 적을 스치며 등 뒤로 빠져나가고 다시 앞으로 빠져나가기를 세 번 — 지날 때마다 그 적을 벤다 (지나는 동안 맞지 않는다)",
  });
  F("W03+W10", "바그나크", "claw", ["quick.0", "quick.1", "quick.2"], "tigerPounce", () => bagh(PT.fist), {
    desc: "주먹 마디 사이로 휜 쇠 발톱 넷이 튀어나온 권갑. 짧게 내지르고 → 어깨를 돌려 크게 휘두르고 → 파고들며 올려친다. 특수 「범 덮치기」: 앞 적에게 뛰어 덮쳐 다섯 번 빠르게 할퀴고 (세 줄 발톱 자국 · 피를 흘린다), 걷어차며 뒤로 뛰어 물러난다",
  });
  F("W03+W11", "기마 단궁", "bow", ["bow.0", "bow.1", "bow.0"], "rollShot", () => horseBow(PT.bow), {
    kind: "shot", base: "W11", shot: "arrow3",
    desc: "끝이 뒤로 젖힌 짧은 뿔 덧댄 겹활. 재빨리 쏘고 → 반걸음 물러나 쏘고 → 다시 재빨리 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「구르며 쏘기」: 앞으로 굴러 적 사이를 빠져나가고 (구르는 동안 맞지 않는다), 돌아서서 등 뒤가 된 적들에게 화살 넷을 연달아 쏜다",
  });
  F("W03+W12", "소매 쇠뇌", "bow", ["bow.3", "bow.0", "bow.3"], "hiddenBlade", sleeveXbow, {
    kind: "shot", base: "W12", shot: "fan3",
    desc: "팔뚝에 차는 작은 쇠뇌와 그 아래 숨은 칼날. 어깨에 대고 쏘고 → 재빨리 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 볼트 셋이 연달아 나간다. 특수 「숨은 칼날」: 앞 적에게 독침 셋을 빠르게 쏘고 (독), 파고들어 숨은 칼날을 튀어나오게 해 깊게 찌른다",
  });
  F("W03+W13", "표창", "1h", ["quick.0", "quick.1", "fin.throw"], "shurikenStorm", shurikenPack, {
    desc: "가죽 손띠에 꽂은 네 갈래 표창 묶음. 짧게 내지르고 → 어깨를 돌려 크게 휘두르고 → 회전시켜 던져 되돌아오게 한다. 특수 「표창 폭풍」: 앞으로 부채꼴로 표창 여덟을 흩뿌린다 — 땅에 닿으면 한 번 튀어 다시 날아가며, 닿는 적을 벤다",
  });
  F("W03+W14", "의식 단검", "1h", ["quick.0", "fin.cast", "quick.2"], "shadowClones", athame, {
    el: "arcane", shot: "arcane",
    desc: "룬 등줄이 박힌 보랏빛 물결 양날 의식 단검. 짧게 내지르고 → 끝에서 마력탄을 쏘고 → 파고들며 올려친다. 특수 「그림자 분신」: 내 그림자 셋을 불러내 차례로 앞으로 뛰쳐나가 지나는 적을 꿰뚫고 사라진다",
  });
  F("W03+W15", "부적 단검", "1h", ["quick.1", "fin.pages", "quick.0"], "talismanBurst", () => talismanKnife(PT.tinybook), {
    el: "fire", shot: "pages",
    desc: "날에 붉은 글씨 부적을 감고 자루 끝에 작은 주문서를 단 단검. 어깨를 돌려 크게 휘두르고 → 책장을 부채꼴로 날리고 → 짧게 내지른다. 특수 「부적 꽂기」: 부적 감은 단검 넷을 가까운 앞 적들에게 던져 꽂고, 잠시 뒤 부적이 한꺼번에 불타 터진다 (태운다)",
  });
  F("W03+W16", "사슬 비수", "1h", ["quick.0", "quick.1", "fin.cross"], "twinChains", chainKnives, {
    desc: "손에 쥔 비수의 고리에서 사슬로 둘째 비수를 늘어뜨린 무기. 짧게 내지르고 → 어깨를 돌려 크게 휘두르고 → X자로 두 번 벤다. 특수 「쌍사슬 회전」: 사슬 비수 둘을 몸 둘레로 서로 반대로 돌리며 앞으로 걸어 나가 닿는 적을 연달아 베고, 끝에 둘을 앞으로 곧게 내던져 꿰뚫는다",
  });
  F("W03+B01", "불씨 쿠나이", "1h", ["quick.0", "quick.2", "fin.lunge"], "emberDash", emberKunai, {
    el: "fire",
    desc: "고리 손잡이에 붉은 술을 단, 불씨처럼 달아오른 쿠나이. 짧게 내지르고 → 파고들며 올려치고 → 몸을 던져 깊게 찌른다. 특수 「불꽃 질주」: 위아래로 꺾으며 앞으로 세 번 내달려 지나는 적을 베고, 지나간 땅에 1초 동안 불길을 남긴다 (태운다)",
  });
  F("W03+B10", "바람 비수", "1h", ["quick.1", "quick.0", "fin.cross"], "galeChain", galeDagger, {
    el: "wind",
    desc: "날이 깃털처럼 갈라진 바람 빛 비수. 어깨를 돌려 크게 휘두르고 → 짧게 내지르고 → X자로 두 번 벤다. 특수 「질풍 연격」: 둘레 적 다섯까지 차례로 바람처럼 날아가 하나씩 베고 (나는 동안 맞지 않는다), 처음 자리로 돌아온다",
  });
  return R;
}
