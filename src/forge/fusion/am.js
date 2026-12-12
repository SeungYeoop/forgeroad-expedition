// 방어구+마법 조합책 (5단계 AM): 방어구가 제 쓰임새대로 그 마법을 불러낸다 — 판금은 맞는 순간 둘레에서 · 방패는 막는 순간 방패 앞에서 크게 · 망토는 대시로 떠난 자리와 닿은 자리에서
//   방어구 종류(cls) = 언제 · 어디서 / 마법 = 무엇이(fusion/sm.js MAG — 스킬+마법과 같은 마법 물건)
//   run.js fzHurt(맞음 · 막음) · fzDash(대시)가 부른다 · 같은 방어구의 마법은 1초에 한 번 · 키 = "방어구+마법"
import { FUSE_FX } from "../balance.js";
import * as U from "./wmkit.js";
import { MAG } from "./sm.js";

const N = FUSE_FX.wm;
const { PI } = U;
const ARMORS = ["A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08", "A09", "A10", "A11", "A12", "A13", "A14", "A15", "A16", "A17", "A18", "A19", "A20", "B03", "B06", "B11"];
const AN = { A01: ["경갑", "가죽 갑옷", "light"], A02: ["중갑", "사슬 갑옷", "heavy"], A03: ["중갑", "판금 갑옷", "heavy"], A04: ["로브", "견습 로브", "robe"], A05: ["로브", "현자의 로브", "robe"], A06: ["망토", "여행자 망토", "cloak"], A07: ["망토", "그림자 망토", "cloak"], A08: ["방패", "나무 방패", "shield"], A09: ["방패", "가시 방패", "shield"], A10: ["방패", "탑 방패", "shield"], A11: ["방패", "거울 방패", "shield"], A12: ["중갑", "비늘 갑옷", "heavy"], A13: ["경갑", "뼈 갑옷", "light"], A14: ["경갑", "수도사 도복", "light"], A15: ["경갑", "광부의 작업복", "light"], A16: ["경갑", "모피 외투", "light"], A17: ["로브", "성직자의 법의", "robe"], A18: ["경갑", "연금술사 앞치마", "light"], A19: ["망토", "깃털 망토", "cloak"], A20: ["중갑", "고대 골렘 갑주", "heavy"], B03: ["중갑", "광맥 갑각", "heavy"], B06: ["비늘", "얼어붙은 비늘", "heavy"], B11: ["왕관", "그림자 왕관", "robe"] };
const MGN = { M01: "화염", M02: "화륜", M03: "화염", M04: "유성", B05: "심장", M05: "빙창", M06: "서리", M07: "빙벽", M08: "서리구", M09: "뇌시", M10: "낙뢰", M11: "연뢰", M12: "뇌구", M13: "풍인", M14: "선풍", M15: "돌풍", M16: "상승", M17: "암석", M18: "가시", M19: "지진", M20: "대지", M21: "독침", M22: "독무", M23: "부패", M24: "독늪", B04: "역병", M25: "광창", M26: "은총", M27: "섬광", M28: "심판", M29: "암구", M30: "흡혼", M31: "낙인", M32: "암수" };

// ── 방어구 종류: 언제 · 어디서 (put(x, y, a, k)) ──
//   S = 맞은 정보(attacker · srcX · melee) · guard = 막는 중
const KIND = {
  heavy: { w: "맞는 순간 몸 둘레 세 자리에서", hurt: (p, S, put) => { const d = S?.srcX != null ? Math.sign(S.srcX - p.cx) || p.facing : p.facing; put(p.cx + d * 24, p.body.y - 18, d > 0 ? 0 : PI, 1); put(p.cx - d * 20, p.body.y - 18, d > 0 ? PI : 0, 0.5); put(p.cx, p.body.y - 44, -PI / 2, 0.5); } },
  shield: { w: "막는 순간 방패 앞(공격한 쪽)에서 크게", hurt: (p, S, put, guard) => { if (!guard) return !1; const d = S?.srcX != null ? Math.sign(S.srcX - p.cx) || p.facing : p.facing; put(p.cx + d * 26, p.body.y - 18, d > 0 ? 0 : PI, 2); } },
  robe: { w: "맞는 순간 몸을 감싸듯 네 자리에서", hurt: (p, S, put) => { for (let i = 0; i < 4; i++) { const a = -PI / 4 - i * (PI / 2) * 0.66; put(p.cx + Math.cos(a) * 26, p.body.y - 20 + Math.sin(a) * 18, a, 0.5); } } },
  cloak: { w: "대시로 떠난 자리와 닿은 자리에서", dash: (A, p, put) => { const x0 = p.cx, y0 = p.body.y - 18, d = p.facing; put(x0, y0, d > 0 ? PI : 0, 1); A.later(180, () => put(p.cx, p.body.y - 18, d > 0 ? 0 : PI, 0.5)); } },
  light: { w: "대시가 끝난 자리에서 앞으로", dash: (A, p, put) => A.later(170, () => put(p.cx + p.facing * 12, p.body.y - 18, p.facing > 0 ? 0 : PI, 1)) },
};

export const AMBOOK = {};
for (const a of ARMORS) for (const [m, Mg] of Object.entries(MAG)) {
  const [, nm, kind] = AN[a], Kd = KIND[kind];
  AMBOOK[`${a}+${m}`] = { n: `${MGN[m]} ${nm}`, d: `${nm}의 쓰임새 그대로 — ${Kd.w} ${Mg.w}`, kind, mag: m };
}
// run.js가 부름: 맞음(막음 포함) · 대시 — A = 방어구로 만든 주문 도구, K = { p, sc, st }
export function armorHurt(A, K, key, S, guard) {
  const E = AMBOOK[key], Kd = E && KIND[E.kind];
  if (!Kd?.hurt || (K.st._amT ?? 0) > K.sc.time.now) return;
  const put = (x, y, ang, k) => MAG[E.mag].at(A, x, y, ang, K.p.facing, k, K);
  Kd.hurt(K.p, S, put, guard) !== !1 && (K.st._amT = K.sc.time.now + 1000);
}
export function armorDash(A, K, key) {
  const E = AMBOOK[key], Kd = E && KIND[E.kind];
  if (!Kd?.dash || (K.st._amT ?? 0) > K.sc.time.now) return;
  K.st._amT = K.sc.time.now + 900;
  Kd.dash(A, K.p, (x, y, ang, k) => MAG[E.mag].at(A, x, y, ang, K.p.facing, k, K));
}
void N;
