// 무기+무기 융합 2판 · 대검 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 클레이모어 · 칠지도 · 파타 · 언월도 · 처형인의 대검 · 쐐기 대검 · 하르페 …
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { blade, guard, SUB } = GT1;
const bigPommel = (g, x, y, m = "y") => stamp(g, x, y - 3, ["..xy", ".xyzy", "xy" + m + "yz", "yz" + m + "zz", "xyzyz", ".yzz", "..z."]);

function claymore() {
  const g = blank(76, 21), y = 10;
  bigPommel(g, 0, y), wrap(g, 5, y, 15);
  // 앞으로 비스듬히 내린 코등이 끝에 네 잎 고리
  line(g, 20, y, 25, y - 7, (i) => (i % 2 ? "x" : "y")), line(g, 20, y, 25, y + 7, (i) => (i % 2 ? "z" : "y"));
  line(g, 21, y, 26, y - 7, "z"), line(g, 21, y, 26, y + 7, "z");
  stamp(g, 25, y - 10, [".x.", "x.y", ".y."]), stamp(g, 25, y + 8, [".y.", "y.z", ".z."]);
  guard(g, 20, y, 2);
  blade(g, 23, y, 49, 7, { fuller: 1, tip: 12, f0: 4 });
  return done(g, [12, y]);
}
function chiljido() {
  const g = blank(70, 23), y = 11;
  bigPommel(g, 0, y), wrap(g, 5, y, 12);
  guard(g, 17, y, 4);
  blade(g, 19, y, 46, 5, { tip: 8 });
  // 곧은 날에서 위아래로 번갈아 돋은 가지 여섯 (앞으로 휘어 오름)
  for (let k = 0; k < 6; k++) {
    const x = 24 + k * 7, s = k % 2 ? 1 : -1;
    for (let i = 1; i <= 6; i++) put(g, x + Math.round(i * 0.8 + (i * i) / 12), y + s * (2 + i), i === 6 ? "W" : i % 2 ? "1" : "2"), put(g, x + Math.round(i * 0.8 + (i * i) / 12) - 1, y + s * (2 + i), s > 0 ? "3" : "2");
  }
  // 금 상감 (날 가운데 점선)
  for (let x = 22; x < 58; x += 3) put(g, x, y, "x");
  return done(g, [10, y]);
}
function pata() {
  const g = blank(68, 17), y = 8;
  // 팔뚝을 덮는 강철 권갑 (비늘 띠 · 손 쥠은 안쪽)
  for (let x = 0; x < 16; x++) for (let dy = -5; dy <= 5; dy++) { const r = 5 - Math.floor(Math.max(0, x - 10) * 0.6); Math.abs(dy) <= r && put(g, x, y + dy, Math.abs(dy) === r ? "4" : dy < -2 ? (x % 4 ? "2" : "1") : dy > 2 ? "3" : x % 4 === 0 ? "5" : "3"); }
  for (const bx of [4, 9]) for (let dy = -5; dy <= 5; dy++) put(g, bx, y + dy, "y");
  stamp(g, 15, y - 3, ["zy", "yz", "yz", "yz", "yz", "yz", "zy"]);
  blade(g, 17, y, 47, 5, { fuller: 1, tip: 9 });
  return done(g, [7, y]);
}
function guandao() {
  const g = blank(78, 24), y = 16;
  shaft(g, 0, y, 50);
  wrap(g, 10, y, 8);
  stamp(g, 0, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  // 용 아가리 청동 물림 + 넓게 부푼 반달 날 (등에 톱니 가시 하나)
  stamp(g, 48, y - 3, ["..xy.", ".xyzy", "xyRzz", "yzzzy", ".yzz.", "..z.."]);
  for (let x = 0; x < 26; x++) {
    const top = y - 1 - Math.round(Math.sin((x / 26) * Math.PI * 0.9) * 9 + (x / 26) * 4), bot = y + 1 - Math.round((x / 26) ** 2 * 10);
    for (let yy = top; yy <= bot; yy++) put(g, 53 + x, yy, yy === top ? (x % 5 ? "1" : "W") : yy === top + 1 ? "2" : yy === bot ? "4" : yy === bot - 1 ? "5" : "3");
  }
  stamp(g, 57, y + 1, ["3..", "43.", ".4."]);
  put(g, 79 - 1, y - 13, "W");
  return done(g, [14, y]);
}
function executioner() {
  const g = blank(66, 19), y = 9;
  bigPommel(g, 0, y), wrap(g, 5, y, 12);
  guard(g, 17, y, 5);
  // 끝이 둥근 넓은 날 (찌르지 않는 칼) · 홈에 새긴 바퀴 문양 · 끝 구멍
  for (let x = 0; x < 44; x++) {
    const r = x < 40 ? 4 : Math.round(Math.sqrt(Math.max(0, 16 - (x - 40) ** 2 * 1.0)));
    for (let dy = -r; dy <= r; dy++) put(g, 19 + x, y + dy, dy === -r ? (x % 7 ? "1" : "W") : dy === r ? "2" : Math.abs(dy) <= 1 && x > 3 && x < 30 ? "4" : dy < 0 ? "2" : "3");
  }
  for (const [cx, cy] of [[34, y], [44, y]]) for (let a = 0; a < 8; a++) put(g, cx + Math.round(Math.cos((a * Math.PI) / 4) * 1.6), cy + Math.round(Math.sin((a * Math.PI) / 4) * 1.6), "x");
  put(g, 56, y, "."), put(g, 57, y, ".");
  return done(g, [10, y]);
}
function wedge() {
  const g = blank(62, 21), y = 10;
  bigPommel(g, 0, y), wrap(g, 5, y, 12);
  guard(g, 17, y, 6);
  // 두꺼운 쐐기 날: 검은 쇠 · 끝이 뭉툭한 쐐기 · 등에 리벳 줄
  for (let x = 0; x < 40; x++) {
    const r = x < 32 ? 5 : 5 - Math.round((x - 32) * 0.55);
    for (let dy = -r; dy <= r; dy++) put(g, 19 + x, y + dy, dy === -r ? "3" : dy === r ? "5" : dy === -r + 1 ? "4" : dy === r - 1 ? "5" : x % 9 === 4 && dy === -2 ? "2" : "4");
    x < 32 && x % 6 === 3 && put(g, 19 + x, y - 3, "1");
  }
  for (let x = 52; x < 59; x++) put(g, x, y - Math.max(0, 5 - Math.round((x - 51) * 0.55)), "1");
  return done(g, [10, y]);
}
function harpe() {
  const g = blank(66, 21), y = 12;
  bigPommel(g, 0, y), wrap(g, 5, y, 12);
  guard(g, 17, y, 4, { curl: 1 });
  blade(g, 19, y, 42, 5, { fuller: 1, tip: 8 });
  // 날 끝 쪽에서 위로 돋아 뒤로 굽은 갈고리 날 (안쪽이 날)
  for (let i = 0; i < 14; i++) { const q = (i / 13) * 2.4, x = 44 + Math.round(Math.sin(q) * 6 - i * 0.6), yy = y - 3 - Math.round((1 - Math.cos(q)) * 4.5); put(g, x, yy, "3"), put(g, x - 1, yy, i > 3 ? "1" : "2"), i > 2 && put(g, x + 1, yy, "4"); }
  return done(g, [10, y]);
}
function fistSword(fist) {
  const g = blank(68, 19), y = 9;
  // 자루를 쥔 권갑 (손등 덮개 · 손목 비늘) + 굵은 대검
  wrap(g, 0, y, 14);
  stamp(g, 3, y - 6, fist.rows);
  guard(g, 15, y, 5, { curl: 1 });
  blade(g, 17, y, 46, 7, { fuller: 1, tip: 11 });
  return done(g, [8, y]);
}
function swordBow(bow) {
  const g = blank(70, 44);
  stamp(g, 4, 1, bow.rows);
  // 활에 메긴 대검 한 자루 (자루가 시위 쪽)
  wrap(g, 2, 21, 8);
  guard(g, 10, 21, 3);
  blade(g, 12, 21, 52, 5, { fuller: 1, tip: 10 });
  return done(g, [15, 21]);
}
function ballista(xb) {
  const g = blank(70, 26), y = 12;
  // 큰 쇠뇌 틀 (원래 쇠뇌를 두 배로 넓힌 활대) + 창만 한 볼트
  stamp(g, 0, y - 8, xb.rows);
  line(g, 20, y - 2, 24, y - 11, (i) => (i % 2 ? "e" : "f")), line(g, 20, y + 2, 24, y + 11, (i) => (i % 2 ? "e" : "f"));
  line(g, 24, y - 11, 10, y, "s"), line(g, 24, y + 11, 10, y, "s");
  shaft(g, 10, y, 44);
  stamp(g, 53, y - 4, ["1......", "21.....", "3W1111.", "2222222W", "3W3333.", "43.....", "4......"]);
  stamp(g, 10, y - 3, ["k.", "lk", ".."]), stamp(g, 10, y + 2, ["..", "lk", "k."]);
  return done(g, [7, y]);
}
function sawSword() {
  const g = blank(70, 23), y = 11;
  bigPommel(g, 0, y), wrap(g, 5, y, 12);
  guard(g, 17, y, 4);
  blade(g, 19, y, 46, 7, { tip: 11 });
  // 날밑 쪽에 박힌 톱니 원반 (축 · 이 열여섯)
  const cx = 27, cy = y;
  for (let yy = -8; yy <= 8; yy++) for (let xx = -8; xx <= 8; xx++) { const d = Math.hypot(xx, yy); d <= 7 && put(g, cx + xx, cy + yy, d < 2 ? "y" : d < 3 ? "z" : d > 6 ? "4" : (xx + yy) < -2 ? "2" : "3"); }
  for (let a = 0; a < 16; a++) { const q = (a / 16) * Math.PI * 2; put(g, cx + Math.round(Math.cos(q) * 8), cy + Math.round(Math.sin(q) * 8), a % 2 ? "1" : "W"); }
  return done(g, [10, y]);
}
function arcaneGreat() {
  const g = blank(72, 19), y = 9;
  bigPommel(g, 0, y, "P"), wrap(g, 5, y, 13);
  guard(g, 18, y, 6, { curl: 1 });
  // 코등이 가운데 큰 마정석 + 보랏빛 날 · 홈에 룬
  stamp(g, 17, y - 2, [".Pp.", "PBvp", "pvBj", ".pj."]);
  blade(g, 21, y, 46, 7, { tip: 11, sub: SUB.violet });
  for (let x = 25; x < 54; x += 5) put(g, x, y - 1, "B"), put(g, x + 1, y, "v"), put(g, x, y + 1, "B");
  return done(g, [11, y]);
}
function tomeGreat(book) {
  const g = blank(72, 28), y = 9;
  bigPommel(g, 0, y), wrap(g, 5, y, 13);
  guard(g, 18, y, 5, { curl: 1 });
  blade(g, 20, y, 46, 7, { fuller: 1, tip: 11 });
  // 날밑에 감긴 부적 종이 띠 + 사슬에 매달린 금서
  for (let x = 22; x < 31; x++) for (let dy = -3; dy <= 3; dy++) put(g, x, y + dy, (x + dy) % 3 ? "k" : "l");
  for (let x = 23; x < 31; x += 3) put(g, x, y, "R");
  line(g, 27, y + 4, 31, y + 12, (i) => (i % 2 ? "2" : "4"));
  stamp(g, 29, y + 13, book.rows);
  return done(g, [11, y]);
}
function chainGreat() {
  const g = blank(72, 31), y = 9;
  bigPommel(g, 2, y), wrap(g, 7, y, 12);
  guard(g, 19, y, 5);
  blade(g, 21, y, 45, 7, { fuller: 1, tip: 11 });
  // 날을 감은 사슬 (비스듬한 고리) + 자루 끝에서 늘어진 사슬과 쇠 갈고리
  for (let x = 24; x < 46; x += 4) line(g, x, y - 3, x + 3, y + 3, (i) => (i % 2 ? "5" : "2"));
  for (let i = 0; i < 7; i++) i % 2 ? stamp(g, 2 + Math.round(i * 0.6), y + 3 + i * 2, ["2", "4"]) : stamp(g, 1 + Math.round(i * 0.6), y + 3 + i * 2, ["24"]);
  stamp(g, 4, y + 16, [".1..", "2.1.", "3..W", ".33."]);
  return done(g, [13, y]);
}
function volcanoGreat() {
  const g = blank(70, 21), y = 10;
  bigPommel(g, 0, y, "O"), wrap(g, 5, y, 13);
  guard(g, 18, y, 6, { curl: 1 });
  // 검은 흑요석 날 사이로 쇳물이 갈라져 흐르는 대검
  for (let x = 0; x < 46; x++) {
    const r = x < 36 ? 5 : Math.max(0, 5 - Math.round((x - 36) * 0.5));
    for (let dy = -r; dy <= r; dy++) { const crack = (Math.abs(dy - Math.round(Math.sin(x / 3.2) * 2)) === 0 && x > 2) || (x % 11 === 5 && Math.abs(dy) < r); put(g, 20 + x, y + dy, crack ? (x % 3 ? "o" : "O") : dy === -r ? "3" : dy === r ? "5" : "4"); }
  }
  put(g, 66, y, "O");
  return done(g, [11, y]);
}
function typhoonGreat() {
  const g = blank(72, 23), y = 11;
  bigPommel(g, 0, y, "T"), wrap(g, 5, y, 13);
  guard(g, 18, y, 5, { curl: 1 });
  // 코등이 양쪽 바람 깃 + 바람 빛 넓은 날 (나선 홈)
  stamp(g, 14, y - 10, ["T...", "tT..", "htT.", ".htT", "..ht"]), stamp(g, 14, y + 6, ["..ht", ".htT", "htT.", "tT..", "T..."]);
  blade(g, 20, y, 47, 7, { tip: 11, sub: SUB.storm });
  for (let x = 23; x < 56; x++) put(g, x, y + Math.round(Math.sin(x / 2.2) * 1.5), "T");
  return done(g, [11, y]);
}

export function row02(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W02+W02", "클레이모어", "2h", ["two.0", "two.1", "two.2"], "highlandCharge", claymore, {
    desc: "앞으로 비스듬히 내린 코등이 끝에 네 잎 고리를 단 키보다 긴 양손 대검. 비스듬히 내려 베고 → 뒤에서 앞으로 크게 휩쓸고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「하일랜드 돌격」: 날을 낮게 들고 앞으로 내달려 부딪는 적을 날 위에 걸어 함께 밀고 가다가, 끝에 하늘로 크게 퍼 올려 날려 보낸다",
  });
  F("W02+W03", "칠지도", "2h", ["two.0", "thrust.0", "two.2"], "sevenBranch", chiljido, {
    desc: "곧은 날에서 위아래로 번갈아 가지 여섯이 돋은 금 상감 대검. 비스듬히 내려 베고 → 곧게 찌르고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「칠지 번개」: 칼을 높이 들면 가지 여섯에서 번개가 갈라져 둘레 가까운 적들에게 차례로 떨어져 잠깐 멈추게 한다 (적이 적으면 한 적에 여러 번)",
  });
  F("W02+W04", "파타", "1h", ["thrust.0", "one.2", "fin.lunge"], "pataSpiral", pata, {
    desc: "팔뚝을 덮는 강철 권갑 끝에 긴 곧은 날을 단 무기 (손은 권갑 안 가로대를 쥔다). 곧게 찌르고 → 한 발 내딛어 가로로 크게 베고 → 몸을 던져 깊게 찌른다. 특수 「나선 찌르기」: 앞으로 뛰어들며 꿰뚫고, 그 자리에서 몸째 한 바퀴 돌며 둘레를 벤 뒤, 더 멀리 한 번 더 뛰어들며 꿰뚫는다",
  });
  F("W02+W05", "언월도", "pole", ["halb.2", "reap.1", "fin.twirl"], "crescentMoon", guandao, {
    desc: "용 아가리 청동 물림에 넓게 부푼 반달 날을 단 장대 칼. 머리 위에서 내려찍고 → 발목 높이로 몸을 돌며 휩쓸고 → 장대를 머리 위로 돌려 내려친다. 특수 「청룡 언월」: 크게 휘둘러 반달 모양 칼바람을 앞으로 날려 보낸다 — 지나는 적을 모두 베고 벽에 닿으면 흩어진다",
  });
  F("W02+W06", "처형인의 대검", "2h", ["two.0", "axe.0", "two.2"], "guillotine", executioner, {
    desc: "끝이 둥글고 넓은, 찌르지 않는 처형용 대검 (홈에 바퀴 문양). 비스듬히 내려 베고 → 어깨 너머로 내려찍고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「단두대」: 뛰어오르면 앞 적 머리 위 하늘에서 커다란 빛의 칼날이 떨어져 내리찍고, 나도 내려서며 함께 찍는다",
  });
  F("W02+W07", "쐐기 대검", "2h", ["axe.0", "two.1", "axe.2"], "wedgeWall", wedge, {
    desc: "망치처럼 두껍고 끝이 뭉툭한 검은 쇠 쐐기 날의 대검. 어깨 너머로 내려찍고 → 뒤에서 앞으로 크게 휩쓸고 → 뛰어 내려찍어 땅에 박았다 뽑는다. 특수 「쐐기 박기」: 날을 땅에 박아 앞의 땅을 바위벽으로 솟구치게 한다 — 솟을 때 위의 적을 치고 띄우며, 벽은 1.5초 동안 서서 앞에서 날아오는 적 투사체를 막는다",
  });
  F("W02+W08", "하르페", "2h", ["reap.0", "two.1", "two.0"], "harpeReap", harpe, {
    desc: "날 끝 쪽에서 뒤로 굽은 갈고리 날이 돋은 대검. 머리 위에서 내려 걸어 당기고 → 뒤에서 앞으로 크게 휩쓸고 → 비스듬히 내려 벤다. 특수 「하르페 낚기」: 갈고리로 앞의 가벼운 적들을 걸어 머리 위로 넘겨 등 뒤 땅에 메치고, 돌아서며 크게 벤다 (무거운 적은 걸어 그 자리에 꿇린다)",
  });
  F("W02+W10", "투검권", "2h", ["two.0", "quick.1", "two.2"], "swordToss", () => fistSword(PT.fist), {
    desc: "권갑 낀 손으로 쥐는 굵은 대검. 비스듬히 내려 베고 → 어깨를 돌려 크게 휘두르고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「던지고 주먹」: 대검을 돌려 던져 첫 적 · 벽 · 땅에 박고, 그리로 달려가 맨 권갑으로 세 번 치고, 박힌 대검을 뽑아 올리며 벤다",
  });
  F("W02+W11", "발검궁", "bow", ["bow.2", "bow.0", "bow.2"], "greatArrow", () => swordBow(PT.bow), {
    kind: "shot", base: "W11", shot: "bolt",
    desc: "대검 한 자루를 화살처럼 메기는 큰 활. 무릎 꿇고 강하게 쏘고 → 재빨리 쏘고 → 다시 무릎 꿇고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「대검 화살」: 메긴 대검을 쏘아 보내 벽까지 줄지은 적을 모두 꿰뚫고, 지나간 땅에 칼자국을 남긴다",
  });
  F("W02+W12", "노포", "bow", ["bow.3", "bow.2", "bow.3"], "ballista", () => ballista(PT.xbow), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "활대를 두 배로 넓혀 창만 한 볼트를 거는 어깨 노포. 어깨에 대고 쏘고 → 무릎 꿇고 강하게 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「노포 발사」: 무릎 꿇고 시위를 감아 당겨, 적 셋까지 꿰뚫는 창 볼트를 쏜다 — 마지막 꿴 적은 그 자리에 박혀 오래 멈추고 나무 조각이 튄다",
  });
  F("W02+W13", "회전톱 대검", "2h", ["two.1", "two.0", "fin.spin"], "sawGrind", sawSword, {
    desc: "날밑 쪽에 톱니 원반을 박은 대검. 뒤에서 앞으로 크게 휩쓸고 → 비스듬히 내려 베고 → 몸을 한 바퀴 돌려 둘레를 벤다. 특수 「톱날 갈기」: 원반을 돌려 날을 앞으로 내밀고 1초 동안 밀고 나가며 앞 적을 여덟 번 갈아 벤다 (불똥이 튀고 적이 조금씩 밀린다)",
  });
  F("W02+W14", "마정 대검", "2h", ["two.0", "fin.cast", "two.2"], "spectralBlade", arcaneGreat, {
    el: "arcane", shot: "arcane",
    desc: "코등이에 큰 마정석을 박은 보랏빛 대검 (홈에 룬). 비스듬히 내려 베고 → 끝에서 마력탄을 쏘고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「마력 해방」: 칼을 치켜들면 세 배 크기의 빛의 대검이 머리 위에서 앞으로 크게 내리쳐 앞 땅을 길게 벤다",
  });
  F("W02+W15", "금서 대검", "2h", ["two.1", "fin.pages", "two.2"], "sealBreak", () => tomeGreat(PT.tinybook), {
    el: "arcane", shot: "pages",
    desc: "날밑을 부적 종이로 감고 사슬에 금서를 매단 대검. 뒤에서 앞으로 크게 휩쓸고 → 책장을 부채꼴로 날리고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「봉인 해제」: 앞 땅에 봉인 진을 펼쳐 둘레 적들을 가운데로 끌어모으고, 뛰어들어 진 가운데를 내려찍어 터뜨린다",
  });
  F("W02+W16", "사슬 대검", "2h", ["two.0", "two.1", "two.2"], "chainYank", chainGreat, {
    desc: "날에 사슬을 감고 자루 끝 사슬에 쇠 갈고리를 단 대검. 비스듬히 내려 베고 → 뒤에서 앞으로 크게 휩쓸고 → 머리 뒤까지 들어 땅을 내려찍는다. 특수 「사슬 당기기」: 대검을 사슬째 앞으로 던져 첫 적에 박고 — 가벼운 적은 내 앞으로 끌어와 내려찍고, 무거운 적 · 벽이면 내가 사슬을 타고 날아가 내려찍는다",
  });
  F("W02+B01", "화산 대검", "2h", ["two.2", "two.1", "two.2"], "eruption", volcanoGreat, {
    el: "fire",
    desc: "검은 흑요석 날 사이로 쇳물이 갈라져 흐르는 대검. 머리 뒤까지 들어 땅을 내려찍고 → 뒤에서 앞으로 크게 휩쓸고 → 다시 내려찍는다. 특수 「분화」: 칼을 땅에 꽂으면 앞으로 다섯 군데 땅에서 차례로 용암이 솟구쳐 위의 적을 치고 띄우며 태운다 (벽 너머로는 솟지 않는다)",
  });
  F("W02+B10", "태풍 대검", "2h", ["two.1", "fin.spin", "two.0"], "typhoonCut", typhoonGreat, {
    el: "wind",
    desc: "코등이 양쪽에 바람 깃을 단 바람 빛 대검 (날에 나선 홈). 뒤에서 앞으로 크게 휩쓸고 → 몸을 한 바퀴 돌려 둘레를 베고 → 비스듬히 내려 벤다. 특수 「태풍 베기」: 제자리에서 세 바퀴 돌아 둘레를 베고, 앞에 회오리를 남긴다 — 회오리는 1.2초 동안 둘레 적을 빨아들이며 연달아 벤다",
  });
  return R;
}
