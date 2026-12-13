// 무기+무기 융합 2판 · 쇠뇌 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 공성 아르발레스트 · 톱날 원반 쇠뇌 · 마력 포노 · 주문 포탑 쇠뇌 · 덫줄 쇠뇌 · 화약단지 쇠뇌 · 돌풍 쇠뇌
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";

const { blank, put, stamp, line, done } = GT;
const mapRows = (rows, m) => rows.map((r) => [...r].map((c) => m[c] ?? c).join(""));

function arbalest(xb) {
  const g = blank(46, 30), y = 15;
  stamp(g, 6, y - 8, xb.rows);
  // 강철 활대를 한 겹 더 (앞으로 부푼 두 겹) · 개머리 뒤 감는 바퀴 손잡이 · 굵은 공성 볼트
  for (let i = -11; i <= 11; i++) put(g, 29 + Math.round(Math.cos((i / 11) * 1.4) * 3), y - 1 + i, Math.abs(i) > 9 ? "W" : "2"), put(g, 30 + Math.round(Math.cos((i / 11) * 1.4) * 3), y - 1 + i, "4");
  for (let a = 0; a < 16; a++) { const q = (a / 16) * Math.PI * 2; put(g, 4 + Math.round(Math.cos(q) * 3), y + 1 + Math.round(Math.sin(q) * 3), a % 4 ? "3" : "x"); }
  line(g, 4, y + 1, 1, y - 3, () => "y"), put(g, 1, y - 4, "x");
  for (let x = 14; x < 38; x++) put(g, x, y - 1, x > 34 ? "W" : x % 5 === 0 ? "3" : "f");
  stamp(g, 36, y - 3, ["1.", "21W", "1."]);
  return done(g, [12, y]);
}
function discXbow(xb) {
  const g = blank(44, 30), y = 17;
  stamp(g, 2, y - 8, xb.rows);
  // 시위 자리에 얹은 톱날 원반 (이빨 열 개) · 몸통 옆 여분 원반 둘
  const cx = 24, cy = y - 3, r = 6;
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2; put(g, cx + Math.round(Math.cos(q) * r), cy + Math.round(Math.sin(q) * r), "2"), put(g, cx + Math.round(Math.cos(q) * (r - 1)), cy + Math.round(Math.sin(q) * (r - 1)), "3"); }
  for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2; put(g, cx + Math.round(Math.cos(q) * (r + 1)), cy + Math.round(Math.sin(q) * (r + 1)), "W"); }
  stamp(g, cx - 1, cy - 1, ["4x4", "x5x", "4x4"]);
  for (const x of [8, 11]) stamp(g, x, y + 3, [".2.", "232", ".2."]);
  return done(g, [7, y]);
}
function arcaneCannon(xb) {
  const g = blank(44, 28), y = 15;
  stamp(g, 2, y - 8, mapRows(xb.rows, { f: "j", e: "p", R: "P", r: "p" }));
  // 볼트 홈 대신 마력 포신 (보랏빛 관 + 끝 고리) · 포신 안 구슬
  for (let x = 12; x < 32; x++) for (let k = -2; k <= 2; k++) put(g, x, y - 1 + k, Math.abs(k) === 2 ? "j" : k === -1 ? "P" : "p");
  for (const x of [16, 22, 28]) for (let k = -3; k <= 3; k++) put(g, x, y - 1 + k, "x");
  stamp(g, 31, y - 5, [".jj.", "jPPj", "jPBPj", "jPPj", ".jj."]);
  return done(g, [7, y]);
}
function turretXbow(xb, book) {
  const g = blank(44, 34), y = 14;
  stamp(g, 4, y - 8, xb.rows);
  // 몸통 아래 접이 세발 다리 · 다리 이음에 묶은 작은 주문서 (포탑으로 세우면 스스로 쏨)
  line(g, 14, y + 3, 8, y + 16, (i) => (i % 3 ? "3" : "4")), line(g, 15, y + 3, 15, y + 17, (i) => (i % 3 ? "3" : "4")), line(g, 16, y + 3, 22, y + 16, (i) => (i % 3 ? "3" : "4"));
  stamp(g, 13, y + 2, ["xyx", "yxy"]);
  stamp(g, 17, y + 6, book.rows);
  return done(g, [9, y]);
}
function wireXbow(xb) {
  const g = blank(44, 30), y = 14;
  stamp(g, 2, y - 8, xb.rows);
  // 몸통 아래 사슬 감는 북(드럼) · 볼트 꼬리에 이어진 사슬
  for (let x = 8; x < 18; x++) for (let k = 0; k < 6; k++) put(g, x, y + 3 + k, k === 0 || k === 5 ? "4" : (x + k) % 2 ? "2" : "3");
  stamp(g, 7, y + 4, ["y", "x", "y", "x"]), stamp(g, 18, y + 4, ["y", "x", "y", "x"]);
  line(g, 17, y + 3, 25, y - 1, (i) => (i % 2 ? "2" : "4"));
  return done(g, [7, y]);
}
function bombXbow(xb) {
  const g = blank(44, 30), y = 16;
  stamp(g, 2, y - 8, xb.rows);
  // 볼트 끝에 매단 화약 단지 (흙빛 단지 + 끈 + 불붙은 심지)
  stamp(g, 25, y - 6, ["..O.", "..o.", ".bb.", "cbbbc", "bQUQb", "bUQUb", "cbbbc", ".cc."]);
  for (let x = 18; x < 25; x++) put(g, x, y - 1, "n");
  return done(g, [7, y]);
}
function galeXbow(xb) {
  const g = blank(44, 30), y = 15;
  stamp(g, 2, y - 8, mapRows(xb.rows, { 1: "T", 2: "t", 3: "h", f: "h", e: "t" }));
  // 활대 안쪽 바람개비 날개 넷 · 개머리 뒤 배출구
  const cx = 20, cy = y - 1;
  for (let i = 0; i < 4; i++) { const q = (i / 4) * Math.PI * 2 + 0.4; for (let k = 1; k < 6; k++) put(g, cx + Math.round(Math.cos(q + k * 0.15) * k), cy + Math.round(Math.sin(q + k * 0.15) * k), k > 3 ? "T" : "t"); }
  put(g, cx, cy, "W");
  for (const yy of [y - 2, y, y + 2]) put(g, 1, yy, "T"), put(g, 0, yy, "t");
  return done(g, [7, y]);
}

export function row12(PT) {
  const R = {};
  const F = (k, name, hits, sp, grid, shot, o) => (R[k] = { name, cls: "new", grip: "bow", hits, sp, grid, kind: "shot", base: "W12", shot, ...o });
  F("W12+W12", "공성 아르발레스트", ["bow.3", "bow.2", "bow.3"], "wallPin", () => arbalest(PT.xbow), "bolt", {
    desc: "강철 활대를 두 겹 대고 개머리 뒤에 감는 바퀴를 단 공성 쇠뇌. 어깨에 대고 쏘고 → 무릎 꿇고 강하게 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「벽 박기」: 바퀴를 감아 공성 볼트를 쏘면 맞은 적을 뒤로 끌고 날아가, 벽에 닿으면 그대로 박아 크게 다치게 하고 묶어 둔다 (1.5초)",
  });
  F("W12+W13", "톱날 원반 쇠뇌", ["bow.3", "bow.0", "bow.0"], "sawDisc", () => discXbow(PT.xbow), "disc", {
    desc: "시위 자리에 톱날 원반을 얹어 쏘는 쇠뇌. 어깨에 대고 쏘고 → 재빨리 두 번 쏜다 — 쏠 때마다 원반이 날아갔다 되돌아온다. 특수 「구르는 톱날」: 큰 톱날 원반을 땅에 굴려 보내면 바닥을 따라 구르며 닿는 적을 잇달아 갈고, 벽에 부딪히면 튕겨 되돌아온다 (3초)",
  });
  F("W12+W14", "마력 포노", ["bow.3", "fin.cast", "bow.0"], "gravityOrb", () => arcaneCannon(PT.xbow), "arcane", {
    el: "arcane",
    desc: "볼트 홈 대신 보랏빛 마력 포신을 단 쇠뇌. 어깨에 대고 쏘고 → 포신 끝에서 마력탄을 쏘고 → 재빨리 쏜다 — 쏠 때마다 화살 대신 마력탄이 적을 쫓아 나간다. 특수 「중력 구슬」: 느리게 나아가는 무거운 마력 구슬을 쏘면 둘레 적을 안으로 빨아들이다가, 1.5초 뒤 안쪽으로 무너지며 터진다",
  });
  F("W12+W15", "주문 포탑 쇠뇌", ["bow.0", "bow.3", "fin.pages"], "autoTurret", () => turretXbow(PT.xbow, PT.tinybook), "fan3", {
    el: "arcane",
    desc: "몸통 아래 접이 세발 다리와 주문서를 단 쇠뇌. 재빨리 쏘고 → 어깨에 대고 쏘고 → 책장을 부채꼴로 날린다 — 쏠 때마다 화살 대신 볼트 셋이 연달아 나간다. 특수 「주문 포탑」: 쇠뇌 한 틀을 앞 땅에 세워 두면 5초 동안 주문서가 시위를 감아 가장 가까운 적에게 스스로 볼트를 쏜다",
  });
  F("W12+W16", "덫줄 쇠뇌", ["bow.3", "bow.0", "bow.3"], "tripwire", () => wireXbow(PT.xbow), "bolt", {
    desc: "몸통 아래 사슬 북을 달고 볼트 꼬리에 사슬을 이은 쇠뇌. 어깨에 대고 쏘고 → 재빨리 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「덫줄」: 사슬 볼트를 앞 땅에 쏘아 박으면 내 발밑에서 볼트까지 정강이 높이로 사슬이 6초 동안 팽팽히 걸리고, 그 줄을 지나는 적은 걸려 넘어진다 (0.8초)",
  });
  F("W12+B01", "화약단지 쇠뇌", ["bow.3", "bow.2", "bow.0"], "stickyBomb", () => bombXbow(PT.xbow), "bolt", {
    el: "fire",
    desc: "볼트 끝에 심지 붙은 화약 단지를 매단 쇠뇌. 어깨에 대고 쏘고 → 무릎 꿇고 강하게 쏘고 → 재빨리 쏜다 — 쏠 때마다 화살 대신 무거운 볼트가 줄지은 적을 꿰뚫으며 나간다. 특수 「달라붙는 단지」: 화약 단지 볼트를 적에게 박으면 심지가 1.5초 타들어 간 뒤 크게 터져 둘레를 태운다 — 적이 도망쳐도 단지는 따라간다",
  });
  F("W12+B10", "돌풍 쇠뇌", ["bow.3", "bow.1", "bow.3"], "recoilBlast", () => galeXbow(PT.xbow), "storm", {
    el: "wind",
    desc: "활대 안쪽에 바람개비 날개를 달고 개머리 뒤에 배출구를 낸 쇠뇌. 어깨에 대고 쏘고 → 반걸음 물러나 쏘고 → 다시 어깨에 대고 쏜다 — 쏠 때마다 화살 대신 바람 화살이 지나는 적을 밀어내며 나간다. 특수 「반동 돌풍」: 앞으로 넓은 돌풍 볼트를 쏘아 앞 적을 모두 멀리 밀어내고, 그 반동으로 나는 뒤로 크게 미끄러진다 (미끄러지는 동안 맞지 않는다)",
  });
  return R;
}
