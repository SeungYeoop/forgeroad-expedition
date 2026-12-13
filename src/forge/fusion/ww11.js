// 무기+무기 융합 2판 · 활 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 쌍현 대궁 · 도르래 활 · 고리날 활 · 별빛 활 · 예언 활 · 볼라 활 · 불새 활 · 회오리 활
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";

const { blank, put, stamp, line, done } = GT;
// 활대: 시위 x(xs) · 위 끝 y0 · 길이 H · 가운데 부풂 dep · 끝 젖힘 rc(리커브) · 재질 m(나무 기본: 밝은 e · 어두운 f · 그늘 d)
//   한 줄마다 두 칸 두께 (앞 밝게 · 뒤 어둡게) · 손잡이 가운데 가죽 감개
const limb = (g, xs, y0, H, dep, rc = 0, m = {}) => {
  const pts = [];
  for (let i = 0; i <= H; i++) {
    const u = i / H, bulge = Math.sin(u * Math.PI) * dep, tip = Math.min(u, 1 - u) < 0.12 ? -rc * (1 - Math.min(u, 1 - u) / 0.12) : 0;
    const x = Math.round(xs + 2 + bulge + tip), y = y0 + i;
    pts.push([x, y]);
    const grip = Math.abs(u - 0.5) < 0.1;
    put(g, x, y, grip ? (i % 2 ? "a" : "b") : m.e ?? "e"), put(g, x + 1, y, grip ? "c" : m.f ?? "f"), !grip && Math.abs(u - 0.5) < 0.3 && put(g, x + 2, y, m.d ?? "f");
  }
  return pts;
};
const string = (g, x, y0, y1, c = "s") => { for (let y = y0; y <= y1; y++) put(g, x, y, c); };

function twinGreatBow() {
  const g = blank(22, 60), y0 = 2, H = 54;
  limb(g, 3, y0, H, 9, 3);
  // 두 줄 시위 (앞 줄 · 뒤 줄) · 끝 뼈 고리 · 가운데 조준 깃
  string(g, 3, y0 + 2, y0 + H - 2), string(g, 5, y0 + 4, y0 + H - 4, "l");
  stamp(g, 2, y0 - 1, ["kk", "lk"]), stamp(g, 2, y0 + H, ["lk", "kk"]);
  stamp(g, 13, y0 + H / 2 - 2, ["x.", "yx", "x."]);
  return done(g, [14, y0 + H / 2]);
}
function pulleyBow() {
  const g = blank(26, 50), y0 = 4, H = 40;
  limb(g, 4, y0, H, 6, 0, { e: "3", f: "4", d: "4" });
  // 위아래 끝 도르래 바퀴 · 엇갈려 지나는 케이블 · 손잡이 위 조준 핀
  for (const cy of [y0, y0 + H]) for (let a = 0; a < 16; a++) { const q = (a / 16) * Math.PI * 2; put(g, 7 + Math.round(Math.cos(q) * 3), cy + Math.round(Math.sin(q) * 3), a % 4 ? "2" : "W"); }
  for (const cy of [y0, y0 + H]) put(g, 7, cy, "x");
  line(g, 4, y0 + 1, 9, y0 + H - 1, (i) => (i % 3 ? "s" : "l")), line(g, 9, y0 + 1, 4, y0 + H - 1, (i) => (i % 3 ? "l" : "s"));
  string(g, 4, y0 + 3, y0 + H - 3);
  for (const yy of [y0 + H / 2 - 5, y0 + H / 2 - 3]) put(g, 14, yy, "x"), put(g, 15, yy, "y");
  return done(g, [12, y0 + H / 2]);
}
function ringBow() {
  const g = blank(30, 52), y0 = 6, H = 40;
  limb(g, 4, y0, H, 7, 1);
  string(g, 4, y0 + 1, y0 + H - 1);
  // 활대 두 끝에 반달 고리날 (바깥으로 휜 칼날 원호)
  for (const [cy, s] of [[y0 + 1, -1], [y0 + H - 1, 1]]) for (let a = 0; a < 14; a++) { const q = (a / 13) * Math.PI, x = 10 + Math.round(Math.cos(q - Math.PI / 2) * 7 * 0 + Math.sin(q) * 8), y = cy + s * Math.round(-Math.cos(q) * 5) + s * 0; put(g, x, y, a % 3 ? "1" : "W"), put(g, x - 1, y, "3"); }
  return done(g, [12, y0 + H / 2]);
}
function starBow() {
  const g = blank(24, 50), y0 = 3, H = 44;
  limb(g, 3, y0, H, 7, 2, { e: "p", f: "j", d: "j" });
  string(g, 3, y0 + 2, y0 + H - 2, "P");
  // 활 끝과 가운데 별 보석 · 활대를 따라 박힌 작은 별빛
  for (const cy of [y0, y0 + H]) stamp(g, 4, cy - 1, [".P.", "PBP", ".P."]);
  stamp(g, 13, y0 + H / 2 - 2, ["..P..", ".PBP.", "PBBBP", ".PBP.", "..P.."]);
  for (const k of [0.25, 0.35, 0.65, 0.75]) put(g, 3 + 2 + Math.round(Math.sin(k * Math.PI) * 7) + 1, y0 + Math.round(k * H), "B");
  return done(g, [13, y0 + H / 2]);
}
function prophecyBow() {
  const g = blank(26, 50), y0 = 3, H = 44;
  limb(g, 3, y0, H, 8, 2);
  string(g, 3, y0 + 2, y0 + H - 2);
  // 손잡이를 감은 두루마리 · 아래로 늘어진 예언 쪽지 둘 (붉은 글씨)
  stamp(g, 11, y0 + H / 2 - 4, ["kkkkk", "kRlRk", "kkkkk", "lRlRl", "kkkkk", "kRlRk", "kkkkk"]);
  for (const [x, L] of [[13, 8], [15, 6]]) for (let i = 0; i < L; i++) put(g, x + (i > 4 ? 1 : 0), y0 + H / 2 + 4 + i, i % 3 === 1 ? "R" : "k");
  return done(g, [13, y0 + H / 2]);
}
function bolaBow() {
  const g = blank(28, 50), y0 = 3, H = 44;
  limb(g, 3, y0, H, 8, 2);
  string(g, 3, y0 + 2, y0 + H - 2);
  // 활대에 감은 사슬 · 손잡이에 매단 볼라 추 둘 (사슬로 이어짐)
  for (let i = 4; i < H - 4; i += 3) { const u = i / H; put(g, 3 + 2 + Math.round(Math.sin(u * Math.PI) * 8) + 2, y0 + i, "3"); }
  line(g, 13, y0 + H / 2 + 2, 18, y0 + H / 2 + 8, (i) => (i % 2 ? "2" : "4")), line(g, 13, y0 + H / 2 + 2, 22, y0 + H / 2 + 4, (i) => (i % 2 ? "4" : "2"));
  stamp(g, 16, y0 + H / 2 + 8, [".33.", "3123", "3223", ".33."]), stamp(g, 21, y0 + H / 2 + 2, [".33.", "3123", "3223", ".33."]);
  return done(g, [13, y0 + H / 2]);
}
function phoenixBow() {
  const g = blank(28, 54), y0 = 5, H = 44;
  limb(g, 3, y0, H, 8, 3, { e: "o", f: "n", d: "n" });
  string(g, 3, y0 + 2, y0 + H - 2, "O");
  // 활 끝마다 불새 꼬리깃 (불꽃 세 갈래)
  stamp(g, 3, y0 - 5, ["..O..", ".Oo.O", "Oon.o", ".nn..", "..n.."]);
  stamp(g, 3, y0 + H, ["..n..", ".nn..", "Oon.o", ".Oo.O", "..O.."]);
  for (const [x, yy] of [[16, y0 + 10], [17, y0 + 30], [15, y0 + 20]]) put(g, x, yy, "O");
  return done(g, [13, y0 + H / 2]);
}
function cycloneBow() {
  const g = blank(28, 54), y0 = 5, H = 44;
  limb(g, 3, y0, H, 8, 3, { e: "t", f: "h", d: "h" });
  string(g, 3, y0 + 2, y0 + H - 2, "T");
  // 활 끝 바람 깃 · 손잡이 앞 작은 소용돌이
  for (const [cy, s] of [[y0, -1], [y0 + H, 1]]) for (let i = 0; i < 7; i++) put(g, 5 + i, cy + s * Math.round(i * 0.6), i % 2 ? "T" : "t"), put(g, 5 + i, cy + s * (Math.round(i * 0.6) + 1), "h");
  for (let i = 0; i < 12; i++) { const q = i * 0.6; put(g, 18 + Math.round(Math.cos(q) * (1 + i * 0.3)), y0 + H / 2 + Math.round(Math.sin(q) * (1 + i * 0.3)), i % 2 ? "t" : "T"); }
  return done(g, [13, y0 + H / 2]);
}

export function row11() {
  const R = {};
  const F = (k, name, hits, sp, grid, shot, o) => (R[k] = { name, cls: "new", grip: "bow", hits, sp, grid, kind: "shot", base: "W11", shot, ...o });
  F("W11+W11", "쌍현 대궁", ["bow.2", "bow.0", "bow.2"], "pierceDraw", twinGreatBow, "storm", {
    desc: "키를 넘는 대궁에 시위를 두 줄 건 활. 무릎 꿇고 강하게 쏘고 → 재빨리 쏘고 → 다시 무릎 꿇고 쏜다 — 쏠 때마다 화살 대신 바람 화살이 지나는 적을 밀어내며 나간다. 특수 「만궁 관통」: 두 줄 시위를 끝까지 당겼다 놓으면 굵은 화살이 벽까지 일직선으로 꿰뚫고, 가장 멀리 맞은 적을 그 자리에 박아 둔다 (1초)",
  });
  F("W11+W12", "도르래 활", ["bow.0", "bow.3", "bow.0"], "pulleyStream", pulleyBow, "fan3", {
    desc: "쇠 활대 두 끝에 도르래 바퀴를 달고 케이블을 엇걸어 감은 활. 재빨리 쏘고 → 어깨에 대고 쏘고 → 다시 재빨리 쏜다 — 쏠 때마다 화살 대신 볼트 셋이 연달아 나간다. 특수 「도르래 속사」: 도르래를 감아 화살 여덟 대를 쉬지 않고 쏟아 내며, 쏘는 동안 겨눔이 위에서 아래로 훑어 내려간다",
  });
  F("W11+W13", "고리날 활", ["bow.0", "bow.1", "bow.2"], "ricochet", ringBow, "arrow3", {
    desc: "활대 두 끝에 반달 고리날을 단 활. 재빨리 쏘고 → 반걸음 물러나 쏘고 → 무릎 꿇고 강하게 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「튕김 화살」: 고리날 촉 화살을 쏘면 맞은 적에서 가장 가까운 다른 적으로 튕겨 가며 다섯 번까지 꿰고, 튕길 때마다 조금씩 세진다",
  });
  F("W11+W14", "별빛 활", ["bow.1", "fin.cast", "bow.2"], "starSeekers", starBow, "arcane", {
    el: "arcane",
    desc: "보랏빛 활대 끝과 손잡이에 별 보석을 박은 활. 반걸음 물러나 쏘고 → 활 끝에서 마력탄을 쏘고 → 무릎 꿇고 강하게 쏜다 — 쏠 때마다 화살 대신 마력탄이 적을 쫓아 나간다. 특수 「별 사냥꾼」: 내 둘레에 별빛 화살 여섯 대를 고리로 띄웠다가 한 대씩 풀어 놓으면, 저마다 가장 가까운 적에게 휘어 날아가 꽂힌다",
  });
  F("W11+W15", "예언 활", ["bow.2", "bow.1", "fin.pages"], "markedRain", prophecyBow, "pages", {
    el: "arcane",
    desc: "손잡이에 두루마리를 감고 붉은 예언 쪽지를 늘어뜨린 활. 무릎 꿇고 강하게 쏘고 → 반걸음 물러나 쏘고 → 책장을 부채꼴로 날린다 — 쏠 때마다 화살 대신 책장이 부채꼴로 나간다. 특수 「예언의 비」: 앞 적에게 낙인 화살을 박으면, 그 적이 어디로 가든 2초 동안 하늘에서 화살 여섯 대가 차례로 그 머리 위로 떨어진다",
  });
  F("W11+W16", "볼라 활", ["bow.0", "bow.2", "bow.0"], "bolaShot", bolaBow, "arrow3", {
    desc: "활대에 사슬을 감고 손잡이에 쇠추 둘을 매단 활. 재빨리 쏘고 → 무릎 꿇고 강하게 쏘고 → 다시 재빨리 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「볼라 사격」: 사슬로 이은 화살 두 대를 위아래로 벌려 쏘면 사슬이 펼쳐진 채 날아가 걸린 적을 모두 휘감아 한데 묶는다 (1.2초)",
  });
  F("W11+B01", "불새 활", ["bow.2", "bow.0", "bow.1"], "phoenixArrow", phoenixBow, "arrow3", {
    el: "fire",
    desc: "쇳물빛 활대 두 끝에 불새 꼬리깃을 단 활. 무릎 꿇고 강하게 쏘고 → 재빨리 쏘고 → 반걸음 물러나 쏜다 — 쏠 때마다 화살 대신 화살 셋이 부채꼴로 나간다. 특수 「불새 화살」: 날개 편 불새 화살을 쏘면 지나간 땅에 불길을 3초 남기며 적을 꿰뚫고, 벽이나 끝에 닿으면 크게 터진다",
  });
  F("W11+B10", "회오리 활", ["bow.1", "bow.2", "bow.0"], "cycloneArrow", cycloneBow, "storm", {
    el: "wind",
    desc: "폭풍빛 활대 끝에 바람 깃을 달고 손잡이 앞에 소용돌이를 두른 활. 반걸음 물러나 쏘고 → 무릎 꿇고 강하게 쏘고 → 재빨리 쏜다 — 쏠 때마다 화살 대신 바람 화살이 지나는 적을 밀어내며 나간다. 특수 「회오리 화살」: 쏜 화살이 천천히 나아가는 회오리로 바뀌어 닿는 적을 휘말아 끌고 가며 잇달아 베고, 끝에 위로 날려 보낸다",
  });
  return R;
}
