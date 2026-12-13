// 무기+무기 융합 2판 · 전투도끼 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 라브리스 · 폴액스 · 수염 도끼 · 곰발 장갑 · 프란키스카 · 반달 쇠뇌 · 바퀴날 도끼 · 룬 도끼 · 판결 도끼 · 사슬 도끼 · 용암 도끼 · 폭풍 도끼
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";
import { GT1 } from "./ww01.js";

const { blank, put, stamp, line, shaft, wrap, done } = GT;
const { SUB } = GT1;
// 도끼날: 자루 x에 붙어 오른쪽으로 부채꼴로 넓어지는 날 (up/down = 날 끝이 위아래로 뻗는 길이, L = 날 깊이)
//   날 끝 한 줄은 밝게(W/1) · 자루 쪽은 어둡게(4) · 가운데 2/3 · m = 재질 바꿈
const axeHead = (g, x, y, up, down, L, m, flip = 1) => {
  // 자루 쪽 목은 좁고(반폭 2) 날 끝으로 갈수록 위아래로 퍼지며, 날 끝은 둥글게 부푼 호 (뿔 끝이 살짝 뒤로)
  for (let k = 0; k < L; k++) {
    const t = L > 1 ? k / (L - 1) : 1, top = Math.round(2 + (up - 2) * t ** 1.6), bot = Math.round(2 + (down - 2) * t ** 1.6);
    for (let dy = -top; dy <= bot; dy++) {
      const q = dy < 0 ? -dy / up : dy / down, edge = L - 1 - Math.round(q * q * 3);
      if (k > edge) continue;
      const c = k === edge ? ((dy + 40) % 3 ? "1" : "W") : k === edge - 1 ? "2" : dy === -top ? "3" : dy === bot ? "4" : k < 2 ? "4" : dy < 0 ? "2" : "3";
      put(g, x + flip * k, y + dy, m?.[c] ?? c);
    }
  }
};
const socket = (g, x, y, h) => { for (let dy = -h; dy <= h; dy++) put(g, x, y + dy, Math.abs(dy) === h ? "z" : "y"), put(g, x + 1, y + dy, Math.abs(dy) === h ? "y" : "x"); };

function labrys() {
  const g = blank(70, 30), y = 15;
  shaft(g, 0, y, 58), wrap(g, 6, y, 10), wrap(g, 30, y, 4);
  // 자루 끝 양쪽으로 펼친 쌍날 (나비 날개) + 가운데 청동 소켓 + 꼭지 가시
  axeHead(g, 58, y, 12, 12, 11), axeHead(g, 55, y, 12, 12, 9, null, -1);
  socket(g, 55, y, 3), stamp(g, 57, y - 2, ["yz", "zy", "yz", "zy", "yz"]);
  stamp(g, 56, y - 6, [".1", "W2", "12"]);
  return done(g, [12, y]);
}
function poleaxe() {
  const g = blank(86, 30), y = 17;
  shaft(g, 0, y, 62), wrap(g, 10, y, 8), wrap(g, 30, y, 6);
  for (let x = 48; x < 62; x++) put(g, x, y - 1, x % 3 ? "3" : "2"), put(g, x, y + 1, "4");
  socket(g, 61, y, 4);
  // 위로 솟은 도끼날 (날 끝이 위) · 아래 네 갈래 망치 · 앞으로 뻗은 긴 송곳
  for (let i = 0; i < 11; i++) { const h = 6 + Math.round(Math.sin(((i + 1) / 12) * Math.PI) * 5) + (i > 8 ? 2 : 0); for (let k = 0; k < h; k++) put(g, 62 + i, y - 2 - k, k === h - 1 ? (i % 3 ? "1" : "W") : k === 0 ? "4" : k < 3 ? "3" : "2"); }
  stamp(g, 61, y + 2, ["2323", "3434", "2.2.", "4.4."]);
  for (let i = 0; i < 18; i++) put(g, 63 + i, y, i > 15 ? "W" : i % 4 === 1 ? "1" : "2"), i < 12 && put(g, 63 + i, y + 1, "4");
  return done(g, [14, y]);
}
function beardedAxe() {
  const g = blank(76, 32), y = 10;
  shaft(g, 0, y, 62), wrap(g, 8, y, 9), wrap(g, 26, y, 5);
  // 위는 짧고 아래로 길게 늘어진 수염 날 (자루 쪽 안이 깊게 파여 걸기 좋다) + 룬 새김
  axeHead(g, 58, y, 5, 18, 11);
  for (let dy = 5; dy <= 18; dy++) for (let k = 0; k < Math.min(5, Math.round((dy - 4) * 0.45)); k++) put(g, 58 + k, y + dy, ".");
  socket(g, 56, y, 3);
  put(g, 62, y + 2, "5"), put(g, 63, y + 3, "5"), put(g, 62, y + 4, "5"), put(g, 61, y + 3, "5");
  return done(g, [12, y]);
}
function bearPaw(fist) {
  const g = blank(30, 22), y = 10;
  stamp(g, 0, 5, fist.rows);
  // 주먹 위 청동 덧판에 아래로 휜 짧은 도끼날 셋 (곰 발톱)
  for (let x = 5; x < 15; x++) put(g, x, y - 4, x % 2 ? "x" : "y");
  for (const [bx, L] of [[13, 9], [16, 11], [19, 9]]) for (let i = 0; i < L; i++) { const yy = y - 6 + i, xx = bx + Math.round(Math.sin((i / L) * 1.6) * 5); put(g, xx, yy, i === L - 1 ? "W" : "1"), put(g, xx - 1, yy, "3"), i > 2 && put(g, xx - 2, yy, "4"); }
  return done(g, [6, y]);
}
function francisca() {
  const g = blank(40, 26), y = 16;
  // 짧고 휜 자루 + 위로 꺾여 솟은 프란키스카 날 (던지기 좋은 무게 중심)
  for (let x = 0; x < 28; x++) { const yy = y - Math.round((x * x) / 220); put(g, x, yy - 1, x % 6 === 2 ? "f" : "e"), put(g, x, yy, "f"), put(g, x, yy + 1, "d"); }
  wrap(g, 2, y, 7);
  for (let i = 0; i < 14; i++) { const xx = 26 + Math.round(i * 0.55), yy = y - 4 - i, wd = 3 + Math.round(Math.sin((i / 13) * Math.PI) * 4) + (i > 10 ? 2 : 0); for (let k = 0; k < wd; k++) put(g, xx + k, yy, k === wd - 1 ? (i % 3 ? "1" : "W") : k === 0 ? "4" : "2"); }
  for (let i = 0; i < 5; i++) put(g, 25 + i, y - 2 + Math.floor(i / 2), i % 2 ? "3" : "4");
  return done(g, [5, y]);
}
function crescentXbow(xb) {
  const g = blank(48, 30), y = 16;
  stamp(g, 0, y - 8, xb.rows);
  // 시위에 건 반달 도끼날 화살 (넓은 초승달 날이 앞으로)
  for (let x = 4; x < 28; x++) put(g, x, y - 9, x % 5 === 1 ? "f" : "e");
  for (let dy = -7; dy <= 7; dy++) { const x = 24 + Math.round(6 - (dy * dy) / 9); put(g, x + 2, y - 9 + dy, Math.abs(dy) > 5 ? "W" : "1"), put(g, x + 1, y - 9 + dy, "2"), Math.abs(dy) < 6 && put(g, x, y - 9 + dy, "4"); }
  return done(g, [7, y]);
}
function wheelAxe() {
  const g = blank(62, 30), y = 15;
  shaft(g, 0, y, 46), wrap(g, 8, y, 9);
  // 자루 끝 축에 꿴 톱니 둘레의 둥근 바퀴날 (속은 청동 살 넷)
  const cx = 49, r = 11;
  for (let a = 0; a < 96; a++) {
    const q = (a / 96) * Math.PI * 2, tooth = a % 6 < 2 ? 1 : 0;
    for (let k = -1; k <= tooth; k++) put(g, cx + Math.round(Math.cos(q) * (r + k)), y + Math.round(Math.sin(q) * (r + k)), k === tooth ? (a % 12 ? "1" : "W") : k === -1 ? "3" : "2");
  }
  for (let s = 0; s < 4; s++) { const q = (s / 4) * Math.PI * 2 + 0.4; line(g, cx, y, cx + Math.round(Math.cos(q) * (r - 2)), y + Math.round(Math.sin(q) * (r - 2)), (i) => (i % 2 ? "y" : "z")); }
  stamp(g, cx - 1, y - 1, ["xy", "yz"]);
  return done(g, [12, y]);
}
function runeAxe() {
  const g = blank(60, 26), y = 13;
  shaft(g, 0, y, 46), wrap(g, 4, y, 9);
  for (let x = 16; x < 44; x += 5) put(g, x, y, "P");
  axeHead(g, 46, y, 10, 10, 10, SUB.violet), socket(g, 44, y, 3);
  // 날에 새긴 빛나는 룬 셋
  for (const [x, yy] of [[49, y - 5], [51, y], [49, y + 5]]) stamp(g, x, yy - 1, ["B.", "vB", "B."]);
  return done(g, [8, y]);
}
function verdictAxe() {
  const g = blank(64, 30), y = 15;
  shaft(g, 0, y, 48), wrap(g, 4, y, 8);
  // 자루에 감은 판결문 두루마리 (붉은 봉랍) + 넓고 곧은 처형 도끼날
  for (let x = 18; x < 34; x++) { put(g, x, y - 2, "k"), put(g, x, y - 1, x % 3 ? "l" : "k"), put(g, x, y + 1, x % 3 ? "l" : "m"), put(g, x, y + 2, "m"); }
  stamp(g, 24, y - 1, ["Rq", "qR"]);
  axeHead(g, 50, y, 12, 12, 13);
  socket(g, 48, y, 4);
  for (let dy = -6; dy <= 6; dy += 6) put(g, 57, y + dy, "R");
  return done(g, [8, y]);
}
function chainAxeHead() { return { rows: [".....12W", "....1222", "zy.12223", "yz112234", "zy.1223", "....12", ".....1"], ax: 1, ay: 3 }; }
function chainAxe() {
  const g = blank(40, 26), y = 6;
  for (let a = 0; a < 36; a++) { const q = (a / 36) * Math.PI * 2 * 1.3, r = 4 - a * 0.05; put(g, 5 + Math.round(Math.cos(q) * r), y + Math.round(Math.sin(q) * r), a % 2 ? "3" : "4"); }
  line(g, 8, y + 2, 18, y + 12, (i) => (i % 2 ? "2" : "4")), line(g, 18, y + 12, 26, y + 14, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 26, y + 11, chainAxeHead().rows);
  return done(g, [5, y]);
}
function magmaAxe() {
  const g = blank(62, 30), y = 15;
  // 그을린 자루 · 쇳물 갈라짐이 흐르는 두꺼운 날 · 날 끝에서 떨어지는 쇳물 방울
  for (let x = 0; x < 48; x++) put(g, x, y - 1, x % 6 === 2 ? "c" : "d"), put(g, x, y, x % 7 === 3 ? "n" : "c"), put(g, x, y + 1, "d");
  wrap(g, 4, y, 9);
  axeHead(g, 48, y, 12, 12, 12, { W: "O", 1: "o", 2: "5", 3: "5", 4: "4" }), socket(g, 46, y, 3);
  line(g, 51, y - 8, 55, y - 2, (i) => (i % 2 ? "O" : "o")), line(g, 55, y - 2, 52, y + 4, (i) => (i % 2 ? "o" : "O")), line(g, 52, y + 4, 56, y + 9, "o");
  put(g, 60, y + 13, "O"), put(g, 59, y + 14, "o"), put(g, 61, y + 16, "o");
  return done(g, [8, y]);
}
function stormAxe() {
  const g = blank(62, 28), y = 14;
  for (let x = 0; x < 48; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 3 ? "t" : "h"), put(g, x, y + 1, "h");
  wrap(g, 6, y, 8);
  axeHead(g, 48, y, 11, 11, 11, SUB.storm), socket(g, 46, y, 3);
  // 날 뒤로 갈라져 날리는 바람 깃 셋
  for (const [yy, L] of [[y - 8, 9], [y, 12], [y + 8, 9]]) for (let i = 0; i < L; i++) put(g, 44 - i, yy + Math.round(Math.sin(i / 2) * 1.2), i % 2 ? "t" : "T");
  return done(g, [10, y]);
}

export function row06(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W06+W06", "라브리스", "pole", ["axe.0", "axe.1", "axe.2"], "labrysSpin", labrys, {
    desc: "자루 끝 양쪽으로 나비 날개처럼 펼친 쌍날 도끼. 어깨 너머로 내려찍고 → 앞 아래로 베고 → 아래에서 걸어 올려친다. 특수 「나비 회전」: 쌍날을 몸 둘레로 1초 동안 팽이처럼 돌리며 앞으로 나아가 둘레를 잇달아 베고, 끝에 머리 위에서 내려찍어 땅을 쪼갠다",
  });
  F("W06+W07", "폴액스", "pole", ["halb.2", "two.2", "thrust.1"], "poleaxeCombo", poleaxe, {
    desc: "앞에 도끼날, 뒤에 네 갈래 망치, 꼭대기에 긴 송곳을 단 기사의 장대 도끼. 머리 위에서 내려찍고 → 크게 내려찍고 → 한 발 더 디디며 위로 찌른다. 특수 「세 얼굴」: 자루를 돌려 망치로 내리쳐 기절시키고 → 도끼날로 걸어 끌어내리고 → 송곳으로 꿰뚫어 밀어낸다 (기절한 적에게 송곳이 더 깊다)",
  });
  F("W06+W08", "수염 도끼", "pole", ["axe.1", "halb.1", "axe.0"], "beardHook", beardedAxe, {
    desc: "아래로 길게 늘어진 수염 날에 룬을 새긴 바이킹 장대 도끼. 앞 아래로 베고 → 걸어서 몸 쪽으로 끌어내리고 → 어깨 너머로 내려찍는다. 특수 「어깨 넘기기」: 수염 날로 앞 적을 걸어 내 머리 위로 넘겨 뒤 땅에 메치고 (무거운 적은 제자리에서 꺾인다), 돌아서며 내려찍는다",
  });
  F("W06+W10", "곰발 장갑", "claw", ["quick.0", "quick.1", "fin.upper"], "bearMaul", () => bearPaw(PT.fist), {
    desc: "주먹 위 청동 덧판에 아래로 휜 짧은 도끼날 셋을 단 장갑. 짧게 할퀴고 → 반대로 할퀴고 → 아래에서 쳐올린다. 특수 「곰의 난타」: 좌우로 번갈아 네 번 내리 할퀴어 피를 흘리게 하고, 두 주먹을 모아 크게 내리쳐 땅을 울린다",
  });
  F("W06+W11", "프란키스카", "1h", ["axe.0", "axe.1", "fin.throw"], "franciscaBounce", francisca, {
    desc: "짧게 휜 자루 끝에 위로 꺾여 솟은 날을 단 던지는 도끼. 어깨 너머로 내려찍고 → 앞 아래로 베고 → 회전시켜 던져 되돌아오게 한다. 특수 「튀는 도끼」: 도끼를 낮게 던지면 땅에 세 번 튀며 나아가 튈 때마다 둘레를 찍고, 다시 손으로 돌아온다",
  });
  F("W06+W12", "반달 쇠뇌", "bow", ["bow.0", "bow.3", "bow.0"], "cleaveBolt", () => crescentXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "bolt",
    desc: "볼트 대신 반달 도끼날 화살을 거는 쇠뇌. 어깨에 대고 쏘고 → 무릎 꿇고 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「쪼개는 화살」: 큰 반달 날을 쏘아 느리게 돌며 날아가 닿는 가벼운 적을 날에 실어 함께 밀고 가다, 벽이나 끝에 박히며 둘레를 터뜨린다",
  });
  F("W06+W13", "바퀴날 도끼", "pole", ["axe.0", "fin.twirl", "axe.2"], "wheelRoll", wheelAxe, {
    desc: "자루 끝 축에 톱니 둘레의 둥근 바퀴날을 꿴 도끼. 어깨 너머로 내려찍고 → 머리 위로 돌려 내려치고 → 아래에서 걸어 올려친다. 특수 「바퀴 굴리기」: 바퀴날을 축에서 풀어 땅에 굴려 보내면 불똥을 튀기며 앞으로 굴러가 지나는 적을 잇달아 갈고, 벽에 부딪히면 되굴러 손으로 돌아온다",
  });
  F("W06+W14", "룬 도끼", "1h", ["axe.0", "fin.cast", "axe.1"], "runeSplitter", runeAxe, {
    el: "arcane", shot: "arcane",
    desc: "날에 빛나는 룬 셋을 새긴 보랏빛 도끼. 어깨 너머로 내려찍고 → 끝에서 마력탄을 쏘고 → 앞 아래로 벤다. 특수 「룬 쪼개기」: 땅을 찍으면 룬이 새겨진 금이 앞으로 달려 나가며 세 곳에서 보랏빛 가시가 솟아 위의 적을 띄운다",
  });
  F("W06+W15", "판결 도끼", "pole", ["two.2", "fin.pages", "axe.0"], "verdict", verdictAxe, {
    el: "arcane", shot: "pages",
    desc: "자루에 봉랍 찍힌 판결문을 감고 넓고 곧은 처형 날을 단 도끼. 크게 내려찍고 → 책장을 부채꼴로 날리고 → 어깨 너머로 내려찍는다. 특수 「판결」: 앞 적 셋까지 머리 위에 붉은 판결 문양을 찍고, 0.6초 뒤 각자의 머리 위로 빛의 도끼가 떨어져 내리친다 (판결 받은 적은 반드시 치명타)",
  });
  F("W06+W16", "사슬 도끼", "1h", ["kusari.3", "kusari.0", "kusari.2"], "axeReel", chainAxe, {
    kind: "chain", rope: "chain", flex: { grip: { rows: [".444.", "42324", ".444."], ax: 4, ay: 1 }, hoff: 0, head: chainAxeHead(), rope: "chain", lenK: 1.0 },
    desc: "쇠사슬 끝에 무거운 도끼 머리를 단 사슬 무기. 앞으로 곧게 던졌다 감아 들이고 → 사슬을 내려 휘둘러 도끼로 치고 → 머리 위로 돌려 둘레를 친다. 특수 「도끼 감기」: 도끼를 던져 앞 적에 박고 사슬째 머리 위로 크게 휘둘러 내 뒤 땅에 내리꽂는다 (무거운 적은 끌려오지 않고 박힌 채 크게 베인다)",
  });
  F("W06+B01", "용암 도끼", "pole", ["axe.0", "two.2", "axe.2"], "magmaSplit", magmaAxe, {
    el: "fire",
    desc: "쇳물 갈라짐이 흐르는 두꺼운 날에서 쇳물이 떨어지는 도끼. 어깨 너머로 내려찍고 → 크게 내려찍고 → 아래에서 걸어 올려친다. 특수 「용암 쪼개기」: 땅을 내려찍어 쪼개면 용암 틈이 앞으로 길게 벌어지고, 잠시 뒤 틈을 따라 차례로 용암이 솟아 위의 적을 태우며 띄운다",
  });
  F("W06+B10", "폭풍 도끼", "1h", ["axe.0", "axe.1", "fin.leap"], "galeDrop", stormAxe, {
    el: "wind",
    desc: "날 뒤로 바람 깃이 갈라져 날리는 폭풍빛 도끼. 어깨 너머로 내려찍고 → 앞 아래로 베고 → 뛰어올라 내려찍는다. 특수 「돌풍 낙하」: 도끼를 휘둘러 회오리 기둥을 일으켜 앞 적들을 위로 띄우고, 함께 날아올라 공중의 적들을 베어 내리며 땅에 내려찍는다",
  });
  return R;
}
