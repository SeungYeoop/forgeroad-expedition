// 무기+무기 융합 2판 · 레이피어 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 스몰소드 · 기사 창 · 바르디슈 · 워픽 · 구겸창 · 푸시 대거 …
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { blade, guard, pommel, SUB } = GT1;
// 휘감은 고리 자루 (레이피어식 손 보호 활 둘)
const swept = (g, x, y) => { stamp(g, x, y - 5, ["..xyyx..", ".y....y.", "x......z"]); stamp(g, x, y + 3, ["y......z", ".z....z.", "..zyyz.."]); };
// 가는 송곳날: 등줄 밝음 · 아래 그늘
const needle = (g, x0, y, L, m) => { for (let x = 0; x < L; x++) { put(g, x0 + x, y, m?.[x % 8 === 3 ? "W" : "1"] ?? (x % 8 === 3 ? "W" : "1")); x < L - 8 && put(g, x0 + x, y + 1, m?.["3"] ?? (x % 5 ? "3" : "4")); } };

function smallsword() {
  const g = blank(58, 13), y = 6;
  pommel(g, 0, y), wrap(g, 4, y, 6);
  swept(g, 6, y), guard(g, 10, y, 2);
  // 조개 받침 두 장 + 아주 가는 세모 송곳날
  stamp(g, 12, y - 2, ["x.", "yz", ".z"]), stamp(g, 12, y + 1, ["x.", "yz"]);
  needle(g, 14, y, 42);
  return done(g, [7, y]);
}
function lance() {
  const g = blank(80, 21), y = 10;
  // 손 가리개 쇠 깔때기 (뾰족한 원뿔 자루) — 칠한 나무 원뿔이 앞으로 좁아짐
  wrap(g, 0, y, 8);
  for (let x = 0; x < 10; x++) for (let dy = -7 + Math.floor(x / 2); dy <= 7 - Math.floor(x / 2); dy++) put(g, 8 + x, y + dy, Math.abs(dy) === 7 - Math.floor(x / 2) ? "4" : dy < -2 ? "1" : dy > 2 ? "3" : "2");
  for (let x = 0; x < 58; x++) { const r = x < 20 ? 2 : x < 44 ? 1 : 0; for (let dy = -r; dy <= r; dy++) put(g, 18 + x, y + dy, dy < 0 ? (x % 6 === 2 ? "R" : "r") : dy > 0 ? "q" : x % 5 === 1 ? "k" : "r"); }
  stamp(g, 74, y - 1, ["1..", "2W1", "3.."]);
  return done(g, [4, y]);
}
function bardiche() {
  const g = blank(70, 26), y = 18;
  shaft(g, 0, y, 56), wrap(g, 8, y, 8);
  // 자루에 두 군데로 박힌 긴 반달 도끼날 (아래 끝은 자루에 묶이고 위 끝은 뾰족)
  for (let i = 0; i < 26; i++) {
    const yy = y - 2 - i * 0.62, bulge = Math.round(Math.sin((i / 25) * Math.PI) * 6);
    for (let k = 0; k <= 3 + bulge; k++) put(g, 40 + Math.round(i * 0.55) + k, Math.round(yy), k === 3 + bulge ? (i % 4 ? "1" : "W") : k === 0 ? "4" : k < 2 ? "3" : "2");
  }
  for (const by of [y - 1, y - 8]) put(g, 41, by, "y"), put(g, 42, by, "z");
  return done(g, [12, y]);
}
function warpick() {
  const g = blank(46, 24), y = 14;
  for (let x = 0; x < 30; x++) put(g, x, y - 1, x % 7 === 3 ? "f" : "e"), put(g, x, y, "f"), put(g, x, y + 1, x % 5 ? "d" : "c");
  wrap(g, 1, y, 8);
  // 쇠 덧띠 머리 · 아래로 휜 긴 송곳 부리 · 뒤 작은 망치
  stamp(g, 27, y - 3, ["yzy", "y1y", "z2z", "y3y", "z4z", "yzy", "zz."]);
  for (let i = 0; i < 14; i++) put(g, 30 + i, y - 2 + Math.round((i * i) / 30), i > 11 ? "W" : "1"), put(g, 30 + i, y - 1 + Math.round((i * i) / 30), i > 11 ? "2" : "3"), i < 10 && put(g, 30 + i, y + Math.round((i * i) / 30), "4");
  stamp(g, 26, y - 8, [".123.", "12345", "2W345", "12345"]);
  return done(g, [5, y]);
}
function guisarme() {
  const g = blank(74, 22), y = 13;
  shaft(g, 0, y, 52), wrap(g, 10, y, 7);
  // 긴 창끝 + 등에서 뒤로 휜 갈고리 + 아래 작은 가시
  stamp(g, 50, y - 2, ["zy", "y1", "y2", "y3", "zy"]);
  needle(g, 52, y, 20);
  for (let i = 0; i < 12; i++) { const q = (i / 11) * 2.6; put(g, 56 + Math.round(Math.sin(q) * 6 - i * 0.5), y - 2 - Math.round((1 - Math.cos(q)) * 4), i > 9 ? "W" : i % 2 ? "1" : "2"); }
  stamp(g, 54, y + 2, ["3..", ".4."]);
  return done(g, [14, y]);
}
function pushDagger(fist) {
  const g = blank(32, 18), y = 9;
  // 주먹 앞 T자 쥠대 + 주먹에서 곧게 뻗은 넓은 양날
  stamp(g, 0, 3, fist.rows);
  stamp(g, 14, y - 4, ["yz", "yz", "yz", "yz", "yz", "yz", "yz", "yz", "zz"]);
  blade(g, 16, y, 14, 7, { tip: 9 });
  return done(g, [6, y]);
}
function sniperBow(bow) {
  const g = blank(24, 50);
  // 키만 한 장궁 (원래 활을 세로로 늘림) + 가운데 조준 고리
  for (let yy = 0; yy < 48; yy++) { const sy = Math.round((yy * (bow.rows.length - 1)) / 47); [...bow.rows[sy]].forEach((c, x) => c !== "." && put(g, 4 + x, yy + 1, c)); }
  stamp(g, 17, 22, [".x.", "x.y", ".z."]);
  return done(g, [15, 24]);
}
function repeater(xb) {
  const g = blank(34, 26), y = 14;
  stamp(g, 0, y - 8, xb.rows);
  // 위에 얹은 볼트 상자 (여닫는 지렛대) — 제갈노
  stamp(g, 6, y - 10, ["fefefefefefe", "e2b2b2b2b2be", "f2b2b2b2b2bf", "efefefefefef"]);
  line(g, 3, y - 7, 8, y - 11, (i) => (i % 2 ? "y" : "z"));
  return done(g, [7, y]);
}
function drillRapier() {
  const g = blank(58, 13), y = 6;
  pommel(g, 0, y), wrap(g, 4, y, 7);
  swept(g, 7, y), guard(g, 11, y, 3);
  // 나선 홈이 감긴 원뿔 송곳 (끝으로 좁아짐)
  for (let x = 0; x < 42; x++) { const r = Math.max(0, 2 - Math.floor(x / 15)); for (let dy = -r; dy <= r; dy++) put(g, 13 + x, y + dy, (x + dy * 2) % 5 === 0 ? "4" : dy < 0 ? "1" : dy > 0 ? "3" : "2"); }
  put(g, 55, y, "W");
  return done(g, [8, y]);
}
function spellRapier() {
  const g = blank(58, 13), y = 6;
  stamp(g, 0, y - 2, [".Pj", "PBvj", "pvBj", ".jj"]);
  wrap(g, 4, y, 6);
  swept(g, 6, y), guard(g, 10, y, 2);
  needle(g, 12, y, 42, SUB.violet);
  for (let x = 16; x < 48; x += 6) put(g, x, y - 1, "B");
  return done(g, [7, y]);
}
function quillRapier() {
  const g = blank(58, 17), y = 9;
  // 자루 끝에 큰 깃펜 깃 · 잉크 빛 날
  stamp(g, 0, y - 6, ["k....", "lk...", ".lk..", "..lk.", "...lk", "....l"]);
  wrap(g, 4, y, 6);
  swept(g, 6, y), guard(g, 10, y, 2);
  needle(g, 12, y, 42, { W: "B", 1: "v", 3: "j", 4: "j" });
  put(g, 54, y, "R");
  return done(g, [7, y]);
}
function ropeDart() {
  const g = blank(36, 22), y = 6;
  // 감아 쥔 밧줄 타래 · 밧줄 끝 무거운 송곳 표
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2 * 1.4, r = 4 - a * 0.04; put(g, 5 + Math.round(Math.cos(q) * r), y + Math.round(Math.sin(q) * r), a % 2 ? "a" : "b"); }
  line(g, 8, y + 2, 16, y + 10, (i) => (i % 2 ? "a" : "b")), line(g, 16, y + 10, 22, y + 12, (i) => (i % 2 ? "b" : "a"));
  stamp(g, 22, y + 10, ["R.........", "Ryz1111W..", "ryz2222221W", "R.z33333...", "r........."]);
  return done(g, [5, y]);
}
function phoenixRapier() {
  const g = blank(58, 15), y = 7;
  pommel(g, 0, y), wrap(g, 4, y, 6);
  // 불새 날개 모양 자루 보호 (붉은 쇳물 깃) + 달아오른 송곳날
  stamp(g, 5, y - 6, ["....O", "...Oo", "..Oon", ".Oon.", "Oon.."]), stamp(g, 5, y + 2, ["Oon..", ".Oon.", "..Oon", "...Oo", "....O"]);
  guard(g, 10, y, 2);
  needle(g, 12, y, 42, SUB.molten);
  return done(g, [7, y]);
}
function galeRapier() {
  const g = blank(58, 13), y = 6;
  for (let x = 0; x < 10; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 2 ? "t" : "h"), put(g, x, y + 1, "h");
  swept(g, 6, y), guard(g, 10, y, 2);
  needle(g, 12, y, 42, SUB.storm);
  // 날을 감고 도는 바람 줄
  for (let x = 14; x < 50; x++) { const yy = y + Math.round(Math.sin(x / 2.5) * 2.4); Math.abs(yy - y) > 1 && put(g, x, yy, "t"); }
  return done(g, [7, y]);
}

export function row04(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W04+W04", "스몰소드", "1h", ["thrust.0", "thrust.1", "fin.lunge"], "fleche", smallsword, {
    desc: "조개 받침에 아주 가는 세모 송곳날을 단 결투용 검. 곧게 찌르고 → 한 발 더 디디며 위로 찌르고 → 몸을 던져 깊게 찌른다. 특수 「플레쉬」: 몸을 화살처럼 날려 앞으로 멀리 뛰어들며 지나는 적을 모두 꿰뚫고 (처음 꿴 적은 반드시 치명타), 적 너머에 내려선다",
  });
  F("W04+W05", "기사 창", "pole", ["thrust.0", "halb.0", "thrust.1"], "lanceCharge", lance, {
    desc: "손을 덮는 쇠 원뿔과 붉게 칠한 긴 나무 원뿔 창. 가슴 높이로 곧게 찌르고 → 멀리 찌르고 → 한 발 더 디디며 위로 찌른다. 특수 「창 돌격」: 창을 겨누고 0.7초 동안 앞으로 내달려 창끝에 닿는 적을 연달아 찌르며 밀고 가고, 끝에 크게 들이받는다 (벽에 닿으면 그 자리에서)",
  });
  F("W04+W06", "바르디슈", "pole", ["halb.2", "reap.0", "halb.1"], "bardicheDrag", bardiche, {
    desc: "자루에 두 군데로 묶은 길고 뾰족한 반달 도끼날 장대. 머리 위에서 내려찍고 → 내려 걸어 당기고 → 걸어서 몸 쪽으로 끌어내린다. 특수 「끌어 베기」: 날을 낮게 멀리 걸어 앞의 적들을 내 쪽으로 끌어당기며 베고 (피를 흘린다), 다가온 적을 위로 크게 쳐올린다",
  });
  F("W04+W07", "워픽", "1h", ["axe.0", "thrust.0", "axe.2"], "armorPick", warpick, {
    desc: "아래로 휜 긴 송곳 부리와 뒤 작은 망치를 단 갑옷 뚫는 곡괭이. 어깨 너머로 내려찍고 → 곧게 찌르고 → 뛰어 내려찍어 땅에 박았다 뽑는다. 특수 「갑옷 쪼개기」: 앞 적을 부리로 세 번 내리찍는다 — 찍을수록 더 깊이 박혀 세지고, 셋째에 꿰뚫어 기절시킨다",
  });
  F("W04+W08", "구겸창", "pole", ["halb.0", "halb.1", "thrust.1"], "legHook", guisarme, {
    desc: "긴 창끝 등에 뒤로 휜 갈고리를 단 장대 창. 멀리 찌르고 → 걸어서 몸 쪽으로 끌어내리고 → 한 발 더 디디며 위로 찌른다. 특수 「발 걸기」: 갈고리로 앞 적의 발목을 걸어 당겨 넘어뜨리고 (오래 일어나지 못한다), 쓰러진 적을 위에서 내리찍는다 (무거운 적은 넘어지지 않고 멈칫한다)",
  });
  F("W04+W10", "푸시 대거", "claw", ["quick.0", "quick.0", "fin.lunge"], "thousandJabs", () => pushDagger(PT.fist), {
    desc: "주먹 앞 T자 쥠대에서 넓은 양날이 곧게 뻗은 주먹 단검. 짧게 내지르고 → 다시 내지르고 → 몸을 던져 깊게 찌른다. 특수 「천 번 찌르기」: 앞으로 한 걸음씩 나아가며 1초 동안 열두 번 주먹을 내질러 찌른다 (마지막이 가장 세다)",
  });
  F("W04+W11", "저격 장궁", "bow", ["bow.2", "bow.2", "bow.1"], "snipe", () => sniperBow(PT.bow), {
    kind: "shot", base: "W11", shot: "storm",
    desc: "키만 한 장궁에 조준 고리를 단 활. 무릎 꿇고 강하게 쏘고 → 다시 무릎 꿇고 쏘고 → 반걸음 물러나 쏜다 — 쏠 때마다 화살 대신 바람 화살이 지나는 적을 밀어내며 나간다. 특수 「저격」: 0.6초 동안 가장 먼 앞 적에게 조준선을 겨눈 뒤, 눈에 안 보이게 빠른 화살로 꿰뚫는다 (반드시 치명타 · 줄지은 적도 꿰뚫음)",
  });
  F("W04+W12", "제갈노", "bow", ["bow.3", "bow.0", "bow.0"], "repeaterBurst", () => repeater(PT.xbow), {
    kind: "shot", base: "W12", shot: "fan3",
    desc: "위에 볼트 상자를 얹고 지렛대로 연달아 거는 연발 쇠뇌. 어깨에 대고 쏘고 → 재빨리 두 번 쏜다 — 쏠 때마다 화살 대신 볼트 셋이 연달아 나간다. 특수 「연노 난사」: 지렛대를 연달아 당겨 1초 동안 볼트 열 발을 위아래로 흩뿌려 쏜다",
  });
  F("W04+W13", "나선 송곳", "1h", ["thrust.0", "fin.lunge", "thrust.1"], "drillPierce", drillRapier, {
    desc: "나선 홈이 감긴 원뿔 송곳날의 검. 곧게 찌르고 → 몸을 던져 깊게 찌르고 → 한 발 더 디디며 위로 찌른다. 특수 「드릴 관통」: 앞 적에 송곳을 박고 0.6초 동안 송곳처럼 돌려 여덟 번 갈며 밀어붙이고, 끝에 꿰뚫어 터뜨린다",
  });
  F("W04+W14", "별자리 세검", "1h", ["thrust.0", "fin.cast", "thrust.1"], "constellation", spellRapier, {
    el: "arcane", shot: "arcane",
    desc: "보랏빛 송곳날에 별빛 룬이 박힌 세검. 곧게 찌르고 → 끝에서 마력탄을 쏘고 → 한 발 더 디디며 위로 찌른다. 특수 「별자리 찌르기」: 앞 허공 다섯 곳을 번개처럼 찔러 별을 새기고, 별끼리 빛줄기로 이어지며 그 선에 닿은 적을 모두 벤다",
  });
  F("W04+W15", "깃펜 세검", "1h", ["thrust.0", "fin.pages", "fin.lunge"], "signature", quillRapier, {
    el: "arcane", shot: "pages",
    desc: "자루 끝에 큰 깃펜 깃을 달고 잉크 빛 송곳날을 단 세검. 곧게 찌르고 → 책장을 부채꼴로 날리고 → 몸을 던져 깊게 찌른다. 특수 「서명」: 앞 허공에 빛나는 필기체 서명을 휘갈겨 쓰고, 잠시 뒤 서명 선을 따라 터지며 그 위의 적을 모두 친다",
  });
  F("W04+W16", "승표", "1h", ["kusari.3", "kusari.0", "kusari.2"], "dartWhirl", ropeDart, {
    kind: "chain", rope: "cord", flex: { grip: { rows: [".bab.", "acbca", ".bab."], ax: 4, ay: 1 }, hoff: 0, head: { rows: ["R.........", "Ryz1111W..", "ryz2222221W", "R.z33333...", "r........."], ax: 1, ay: 2 }, rope: "cord", lenK: 1.1 },
    desc: "밧줄 끝에 무거운 쇠 송곳 표를 단 던지는 무기. 앞으로 곧게 던졌다 감아 들이고 → 줄을 내려 휘둘러 끝으로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「승표 꿰기」: 표를 곧게 던져 줄지은 적을 꿰뚫고, 꿴 채로 몸 둘레에 두 바퀴 크게 휘돌려 둘레를 친 뒤 거둔다",
  });
  F("W04+B01", "불새 세검", "1h", ["thrust.0", "thrust.1", "fin.lunge"], "phoenixLunge", phoenixRapier, {
    el: "fire",
    desc: "불새 날개 모양 쇳물 깃이 손을 감싸는 달아오른 세검. 곧게 찌르고 → 한 발 더 디디며 위로 찌르고 → 몸을 던져 깊게 찌른다. 특수 「불새 찌르기」: 앞으로 멀리 뛰어들며 찌르고, 지나온 길에 남은 불새 날개 모양 불길이 잠시 뒤 터져 둘레를 태운다",
  });
  F("W04+B10", "바람 세검", "1h", ["thrust.0", "thrust.1", "fin.lunge"], "windTunnel", galeRapier, {
    el: "wind",
    desc: "날을 감고 도는 바람 줄이 서린 세검. 곧게 찌르고 → 한 발 더 디디며 위로 찌르고 → 몸을 던져 깊게 찌른다. 특수 「바람 구멍」: 앞으로 찔러 바람 굴을 뚫으면 둘레 적들이 굴 한가운데 줄로 빨려 들어오고, 이어 돌풍이 굴을 따라 그들을 모두 꿰뚫는다",
  });
  return R;
}
