// 주인공 포즈 묶음 (퀄리티 계획 ①) — hero.js가 이 좌표로 그린다
//   pz(o): 사람이 손으로 정하는 값 → 관절 좌표
//     lean: 몸통을 앞으로 · dy: 몸 전체(엉덩이 포함)를 아래로(무릎 굽힘) · ty: 몸통만 위아래(숨) · sq: 웅크림
//     hx: 엉덩이 가운데 이동 · hs: 두 엉덩이 사이 반 폭(기본 2)
//     fa/ba: 앞·뒤 손 = 어깨에서 [dx, dy] · ff/bf: 앞·뒤 발 = [가운데(24)에서 dx, 들림]
//     fe/be: 팔꿈치(1 = 사람 팔 방향) · fk/bk: 무릎 · ft/bt: 발끝(1 앞 · 0 세움 · -1 뒤)
//     hd: 머리 [dx,dy] · cape: 망토 날림(음수 = 앞으로 감김) · ready: 무기를 앞으로 든 자세
//     cs: 망토 상태를 정함(hero.js CAPE_STATES) · rot: 장 전체를 piv 둘레로 돌린 각도(도, + = 시계 방향) · ck: 돌린 장에 굽는 망토 장
//   발 좌표는 같은 동작 안에서 디딘 발이 움직이지 않게 맞췄다 (tools/footslip.mjs로 검사)
export function pz(o) {
  const lean = o.lean ?? 0, dy = o.dy ?? 0, sq = o.sq ?? 0;
  const x = 20 + lean, y = 31 + dy + sq + (o.ty ?? 0), hip = 39 + dy + (o.hy ?? 0);
  const hc = x + 4 + (o.hx ?? 0), hs = o.hs ?? 2;
  const sF = [x + 7, y + 1 - sq], sB = [x + 1 + (o.sb ?? 0), y + 1 - sq];
  const fa = o.fa ?? [1, 7], ba = o.ba ?? [1, 7], ff = o.ff ?? [2, 0], bf = o.bf ?? [-4, 0];
  return {
    x, y, sq, hip, hfx: hc + hs, hbx: hc - hs, hd: o.hd,
    fh: [sF[0] + fa[0], sF[1] + fa[1]], bh: [sB[0] + ba[0], sB[1] + ba[1]],
    ff: [24 + ff[0], 47 - ff[1]], bf: [24 + bf[0], 47 - bf[1]],
    fe: o.fe, be: o.be, fk: o.fk, bk: o.bk, ft: o.ft, bt: o.bt,
    cape: o.cape ?? 0, ready: o.ready, lying: o.lying,
    cs: o.cs, rot: o.rot, piv: o.piv, ck: o.ck, dim: o.dim, w: o.w, sb: o.sb,
  };
}
const seq = (base, list) => list.map((o) => pz({ ...base, ...o }));

// ── 대기: 가슴·어깨가 1도트 오르내리고 망토가 늦게 따라온다 ──
const IDLE = seq({}, [
  { cape: 0 }, { cape: 0.4 }, { ty: -1, cape: 0.8 }, { ty: -1, cape: 1.2 }, { cape: 1 }, { cape: 0.5 },
]);
// ── 전투 대기: 적이 가까우면. 무릎을 굽히고 발을 벌리고 무기를 앞으로 ──
const CIDLE = seq({ lean: 1, hx: -1, ff: [4, 0], bf: [-5, 0], fa: [4, 3], ba: [5, 3], ready: 1 }, [
  { dy: 2, cape: 0.5 }, { dy: 2, cape: 0.8 }, { dy: 3, cape: 1.2, fa: [4, 2] }, { dy: 3, cape: 1.5, fa: [4, 2] }, { dy: 2, cape: 1.1 }, { dy: 2, cape: 0.7 },
]);
// ── 딴청 A: 목을 돌려 푼다 (어깨를 으쓱 → 머리를 앞·뒤·위로) ──
const FIDA = seq({}, [
  {}, { ty: -1, hd: [1, 1], fa: [1, 6], ba: [1, 6] }, { ty: -1, hd: [0, 1], fa: [1, 6] }, { ty: -1, hd: [-1, 0], fa: [0, 6], cape: 0.5 },
  { hd: [-1, -1], cape: 0.8 }, { hd: [0, -1], cape: 0.6 }, { hd: [1, 0], cape: 0.3 }, {},
]);
// ── 딴청 B: 망토 깃을 잡아 여민다 ──
const FIDB = seq({}, [
  { cape: 0 }, { fa: [3, 4], cape: 0.4 }, { fa: [2, 0], cape: 0.8 }, { fa: [1, -1], ty: -1, cape: 1.3 },
  { fa: [1, 1], dy: 1, cape: -1 }, { fa: [2, 3], dy: 1, cape: -1.6 }, { fa: [2, 5], cape: -0.6 }, { cape: 0 },
]);
// ── 달리기 출발: 몸을 먼저 기울인다 ──
const RSTART = seq({ lean: 2, hx: -1 }, [
  { dy: 1, ff: [3, 0], bf: [-5, 0], bt: 0, fa: [-3, 5], ba: [3, 4], cape: 1 },
  { dy: 0, ff: [5, 2], bf: [-4, 1], bt: 0, fa: [-4, 3], ba: [4, 3], cape: 2 },
]);
// ── 달리기 8장: 디딤(앞) · 내려앉음 · 지나감 · 박참 → 디딤(뒤) … 팔은 같은 쪽 다리와 반대로 ──
const RUN = seq({ lean: 2, hx: -1, hs: 1 }, [
  { dy: 0, ff: [5, 0], bf: [-4, 2], fa: [-4, 4], ba: [4, 3], cape: 2 },
  { dy: 1, ff: [3, 0], bf: [-3, 3], fa: [-2, 6], ba: [2, 5], cape: 2.8 },
  { dy: 0, ff: [1, 0], bf: [1, 3], fa: [0, 7], ba: [0, 7], cape: 2.2 },
  { dy: -1, ff: [-2, 1], ft: 0, bf: [4, 2], fa: [3, 4], ba: [-3, 5], cape: 3 },
  { dy: 0, bf: [3, 0], ff: [-4, 2], fa: [4, 3], ba: [-4, 4], cape: 2 },
  { dy: 1, bf: [1, 0], ff: [-2, 3], fa: [2, 5], ba: [-2, 6], cape: 2.8 },
  { dy: 0, bf: [-1, 0], ff: [2, 3], fa: [0, 7], ba: [0, 7], cape: 2.2 },
  { dy: -1, bf: [-3, 1], bt: 0, ff: [5, 2], fa: [-3, 5], ba: [3, 4], cape: 3 },
]);
// ── 멈춤: 앞발로 버티고 망토가 앞으로 감긴다 ──
const STOP = seq({}, [
  { lean: -1, hx: 1, dy: 1, ff: [4, 0], bf: [-3, 0], fa: [3, 3], ba: [4, 2], cape: -2 },
  { dy: 1, ff: [4, 0], bf: [-3, 0], fa: [2, 5], ba: [2, 5], cape: -2.6 },
  { ff: [3, 0], bf: [-3, 0], fa: [1, 6], ba: [1, 6], cape: -1 },
]);
// ── 방향 전환: 뒷발을 끌며 미끄러진다 (망토는 아직 옛 방향 = 앞으로) ──
const TURN = seq({}, [
  { lean: 2, hx: -2, dy: 2, ff: [3, 0], bf: [-6, 0], bt: -1, fa: [4, 1], ba: [-4, 2], cape: -3 },
  { lean: 1, hx: -1, dy: 1, ff: [3, 0], bf: [-5, 0], fa: [3, 4], ba: [-2, 5], cape: -1.2 },
  { lean: 1, hx: -1, ff: [3, 1], bf: [-4, 0], fa: [-2, 5], ba: [2, 5], cape: 1 },
]);
// ── 점프: 준비(이미 떠오르며 재생) · 상승 · 정점 · 낙하 ──
const JPREP = seq({}, [
  { dy: 2, lean: 1, ff: [2, 0], bf: [-4, 0], fa: [-3, 5], ba: [-3, 5], cape: 0 },
  { dy: -1, ff: [2, 1], ft: 0, bf: [-3, 2], bt: 0, fa: [2, -2], ba: [1, -1], cape: 0.5 },
]);
const RISE = seq({ dy: -1 }, [
  { ff: [3, 4], bf: [-2, 1], bt: 0, fa: [3, -4], ba: [-2, 3], cape: 0.3 },
  { ff: [3, 5], bf: [-2, 1], bt: 0, fa: [2, -5], ba: [-2, 2], cape: 0.8 },
]);
const APEX = seq({ dy: -1 }, [
  { ff: [3, 3], bf: [-1, 3], fa: [5, 0], ba: [-4, 1], cape: 3 },
  { ff: [3, 3], bf: [-1, 4], fa: [5, -1], ba: [-4, 0], cape: 3.6 },
]);
const FALL = seq({}, [
  { ff: [2, 1], ft: 0, bf: [-3, 2], bt: 0, fa: [3, -3], ba: [-3, -2], cape: 4 },
  { ff: [2, 1], ft: 0, bf: [-3, 3], bt: 0, fa: [3, -4], ba: [-3, -3], cape: 4.6 },
]);
// ── 2단 점프: 몸을 공처럼 말았다 편다 (망토가 뒤집혀 반 바퀴처럼 보인다) ──
const DJUMP = seq({}, [
  { dy: -2, lean: 1, hd: [1, 1], ff: [4, 5], bf: [1, 5], fa: [3, 3], ba: [3, 3], cape: 3 },
  { dy: -2, lean: 2, hx: -1, hd: [2, 2], ff: [3, 6], bf: [1, 6], fa: [2, 4], ba: [2, 4], cape: 5 },
  { dy: -2, lean: 1, hd: [1, 2], ff: [3, 6], bf: [0, 5], fa: [3, 3], ba: [2, 3], cape: -2 },
  { dy: -1, ff: [3, 3], bf: [-2, 2], fa: [4, -1], ba: [-3, 1], cape: 1 },
]);
// ── 착지: 가벼움(무릎만) · 무거움(손을 짚음, 움직이면 바로 끊김) ──
const LANDL = seq({ ff: [2, 0], bf: [-4, 0] }, [
  { dy: 2, lean: 1, hx: -1, fa: [3, 4], ba: [2, 4], cape: 3 },
  { dy: 1, fa: [2, 6], ba: [1, 6], cape: 1.2 },
]);
const LANDH = seq({ ff: [4, 0], bf: [-4, 0] }, [
  { dy: 5, sq: 2, lean: 3, hx: -2, hd: [1, 1], fa: [1, 9], ba: [2, 8], cape: 4 },
  { dy: 6, sq: 2, lean: 3, hx: -2, hd: [1, 1], fa: [1, 9], ba: [2, 8], cape: 3 },
  { dy: 3, sq: 1, lean: 2, hx: -1, fa: [2, 6], ba: [2, 6], cape: 1.5 },
  { dy: 1, lean: 1, hx: -1, fa: [1, 7], ba: [1, 7], cape: 0.5 },
]);
// ── 대시: 낮게 미끄러진다, 팔은 뒤로, 망토는 수평 ──
const DASH = seq({ hx: -1 }, [
  { dy: 2, lean: 2, ff: [4, 1], bf: [-5, 1], bt: -1, fa: [-5, 2], ba: [-5, 3], cape: 4 },
  { dy: 3, lean: 3, ff: [5, 0], bf: [-6, 1], bt: -1, fa: [-6, 1], ba: [-6, 2], cape: 5 },
  { dy: 3, lean: 3, ff: [5, 0], bf: [-6, 2], bt: -1, fa: [-6, 2], ba: [-5, 1], cape: 5.5 },
  { dy: 2, lean: 2, ff: [4, 1], bf: [-5, 1], fa: [-3, 4], ba: [-3, 4], cape: 4 },
]);
// ── 발판 내려가기: 웅크렸다 다리를 접고 떨어진다 ──
const DROP = seq({}, [
  { dy: 2, ff: [2, 0], bf: [-4, 0], fa: [2, 5], ba: [2, 5], cape: 0.5 },
  { ff: [2, 3], bf: [-3, 3], fa: [3, 2], ba: [-2, 3], cape: 2 },
]);

// ── 1-4 ──
// 피격: 작게(2장) · 크게(3장, 발이 뜬다). 앞에서 맞으면 뒤로 젖히고(b), 뒤에서 맞으면 앞으로 꺾인다(f)
const HURT_S = seq({ ff: [3, 0], bf: [-3, 0] }, [
  { lean: -2, hx: 1, hd: [-1, -1], fa: [-1, 4], ba: [-3, 3] },
  { lean: -1, hx: 1, dy: 1, hd: [-1, 0], fa: [0, 6], ba: [-2, 5] },
]);
const HURT_SF = seq({ ff: [4, 0], bf: [-4, 0] }, [
  { lean: 3, hx: -1, hd: [1, 1], fa: [-3, 4], ba: [-4, 2], bt: 0 },
  { lean: 2, dy: 1, hd: [1, 0], fa: [-1, 6], ba: [-2, 5] },
]);
const HURT_B = seq({}, [
  { lean: -3, hx: 2, dy: -1, hd: [-2, -1], ff: [4, 2], bf: [-2, 1], bt: 0, fa: [-2, -1], ba: [-4, 1] },
  { lean: -3, hx: 2, dy: -1, hd: [-2, 0], ff: [5, 3], bf: [-1, 2], bt: 0, fa: [-1, -3], ba: [-4, -1] },
  { lean: -1, hx: 1, hd: [-1, 0], ff: [3, 1], bf: [-3, 0], fa: [1, 4], ba: [-2, 4] },
]);
const HURT_BF = seq({}, [
  { lean: 4, hx: -2, dy: -1, hd: [2, 1], ff: [3, 1], bf: [-5, 2], bt: 0, fa: [-4, 1], ba: [-5, -1] },
  { lean: 4, hx: -2, dy: -1, hd: [2, 2], ff: [4, 2], bf: [-5, 3], bt: 0, fa: [-3, -1], ba: [-5, -2] },
  { lean: 2, hx: -1, hd: [1, 0], ff: [3, 0], bf: [-4, 1], fa: [0, 5], ba: [-1, 5] },
]);
// 막기: 들기 · 버티기 · 맞음 (방패는 glue.js가 앞손 자리에 띄운다)
const BLOCK = seq({ ff: [4, 0], bf: [-5, 0] }, [
  { dy: 1, lean: 1, fa: [4, 4], ba: [3, 5] },
  { dy: 2, lean: 1, hx: -1, ff: [5, 0], fa: [5, 1], ba: [4, 3] },
  { dy: 2, hd: [-1, 0], fa: [4, 1], ba: [3, 3] },
]);
// 죽음 8장: 휘청 → 무릎이 꺾임 → 무릎 꿇음 → 뒷손을 짚음 → 늘어짐 → 옆으로 기욺 → 누움 → 숨이 멎음
const DEATH = seq({ ff: [3, 0], bf: [-3, 0] }, [
  { lean: -2, hx: 1, hd: [-1, 0], fa: [-1, 5], ba: [-3, 4] },
  { dy: 3, hd: [1, 1], fa: [1, 8], ba: [0, 8] },
  { dy: 5, sq: 1, lean: 1, hd: [1, 2], bf: [-5, 0], bt: 0, fa: [1, 9], ba: [0, 9] },
  { dy: 6, sq: 2, lean: -1, hd: [-1, 2], bf: [-5, 0], bt: 0, fa: [1, 8], ba: [-4, 9] },
  { dy: 6, sq: 2, lean: -2, hd: [-2, 3], ff: [4, 1], bf: [-5, 0], bt: 0, fa: [0, 8], ba: [-5, 9] },
  { dy: 6, sq: 2, lean: -2, hd: [-2, 3], ff: [4, 1], bf: [-5, 0], bt: 0, fa: [0, 8], ba: [-5, 9], rot: -42, piv: [19, 46], cs: "down", ck: 1 },
  // 등을 대고 눕는다: 선 자세를 -90도 돌리면 앞(+x)이 위, 등이 땅(47줄). 돌림 중심 = 몸이 그림판 가운데 오도록
  { lean: -1, hd: [-1, 1], fa: [-2, 7], ba: [-3, 6], ff: [3, 0], bf: [0, 0], rot: -90, piv: [27, 37], cs: "down", ck: 2 },
  { lean: -1, hd: [-1, 2], fa: [-1, 7], ba: [-3, 6], ff: [3, 0], bf: [0, 0], rot: -90, piv: [27, 37], cs: "down", ck: 0, dim: 0.72 },
]);
// 헤엄 6장: 선 자세로 팔을 젓고 발을 찬 뒤 장 전체를 75도 눕힌다(머리가 앞) · 망토는 물속 장을 같이 굽는다
const SWIM = seq({ ff: [1, 0], bf: [-1, 0], ft: 0, bt: 0, rot: 75, piv: [24, 37] }, [
  { fa: [2, -8], ba: [0, 8], ff: [2, 1], bf: [-2, 0], ck: 0 },
  { fa: [5, -4], ba: [-3, 4], ff: [1, 0], bf: [-1, 1], ck: 1 },
  { fa: [5, 3], ba: [-4, -3], ff: [-1, 1], bf: [1, 0], ck: 2 },
  { fa: [1, 8], ba: [-2, -8], ff: [-2, 0], bf: [2, 1], ck: 0 },
  { fa: [-3, 4], ba: [4, -5], ff: [-1, 1], bf: [1, 0], ck: 1 },
  { fa: [-4, -3], ba: [5, 2], ff: [1, 0], bf: [-1, 1], ck: 2 },
]);
// 물속 정지 4장: 선 채로 손을 젓고 발을 찬다
const TREAD = seq({ cs: "water", ft: 0, bt: 0 }, [
  { fa: [4, 4], ba: [3, 5], ff: [2, 2], bf: [-3, 1] },
  { ty: 1, fa: [5, 2], ba: [4, 3], ff: [0, 3], bf: [-2, 2] },
  { ty: 1, fa: [4, 4], ba: [3, 5], ff: [-1, 2], bf: [0, 1] },
  { fa: [3, 6], ba: [2, 6], ff: [1, 1], bf: [-3, 2] },
]);
// 사다리 4장(팔다리 번갈아) · 매달려 멈춤 1장(줄·그네도)
const LADDER = seq({ lean: 1, ft: 0, bt: 0, cs: "down" }, [
  { fa: [3, -7], ba: [2, -3], ff: [3, 1], bf: [2, 4] },
  { fa: [3, -5], ba: [2, -5], ff: [3, 2], bf: [2, 3] },
  { fa: [3, -3], ba: [2, -7], ff: [3, 4], bf: [2, 1] },
  { fa: [3, -5], ba: [2, -5], ff: [3, 3], bf: [2, 2] },
]);
const HANG = seq({ cs: "down", ft: 0, bt: 0 }, [{ fa: [1, -8], ba: [0, -8], ff: [1, 1], bf: [-1, 0] }]);
// 시전 준비 4장(준비 시간에 맞춰 늘인다) · 발사 3장
const CASTP = seq({ dy: 1, ff: [3, 0], bf: [-4, 0] }, [
  { fa: [3, 2], ba: [3, 3] },
  { fa: [4, 0], ba: [4, 1] },
  { ty: -1, fa: [5, -1], ba: [4, 0] },
  { fa: [5, 0], ba: [4, 1] },
]);
const CASTR = seq({ ff: [4, 0], bf: [-5, 0] }, [
  { lean: 2, fa: [8, -1], ba: [-2, 4] },
  { lean: 2, fa: [8, 0], ba: [-3, 4] },
  { lean: 1, ff: [3, 0], bf: [-4, 0], fa: [6, 2], ba: [-1, 5] },
]);
// 귀환: 무릎 꿇고 손을 땅에 → 그대로 숨 쉬며 기다림
const RECALL = seq({ ff: [3, 0] }, [
  { dy: 2, lean: 1, bf: [-4, 0], fa: [2, 6], ba: [1, 6] },
  { dy: 4, sq: 1, lean: 2, hd: [1, 1], bf: [-5, 0], bt: 0, fa: [3, 8], ba: [1, 7] },
  { dy: 5, sq: 1, lean: 2, hd: [1, 2], bf: [-6, 0], bt: 0, fa: [4, 10], ba: [0, 6] },
  { dy: 5, sq: 1, lean: 2, ty: -1, hd: [1, 1], bf: [-6, 0], bt: 0, fa: [4, 10], ba: [0, 6] },
]);
const RECALLH = [RECALL[2], RECALL[3]];
// 상호작용 3장 · 상자 열기 4장(누르고 있는 동안 반복: 뚜껑을 밀어 올림)
const INTERACT = seq({ ff: [3, 0], bf: [-4, 0] }, [
  { lean: 1, fa: [4, 4] },
  { lean: 2, dy: 1, hd: [1, 1], fa: [7, 3] },
  { lean: 1, fa: [4, 5] },
]);
const CHEST = seq({ dy: 4, sq: 1, lean: 3, ff: [4, 0], bf: [-4, 0] }, [
  { hd: [1, 1], fa: [6, 6], ba: [6, 7] },
  { hd: [1, 1], fa: [6, 5], ba: [6, 6] },
  { dy: 3, hd: [1, 0], fa: [7, 3], ba: [7, 4] },
  { hd: [1, 1], fa: [6, 5], ba: [6, 6] },
]);

// 동작 이름 → [포즈 목록, 한 장 ms, 반복, 다음 동작]
export const MOVES = {
  idle: [IDLE, 150, 1],
  cidle: [CIDLE, 110, 1],
  fida: [FIDA, 140, 0, "idle"],
  fidb: [FIDB, 140, 0, "idle"],
  rstart: [RSTART, 45, 0, "run"],
  run: [RUN, 65, 1],
  stop: [STOP, 60, 0, "idle"],
  turn: [TURN, 45, 0, "run"],
  jprep: [JPREP, 25, 0, "rise"],
  rise: [RISE, 80, 1],
  apex: [APEX, 80, 1],
  fall: [FALL, 80, 1],
  djump: [DJUMP, 45, 0, "apex"],
  landl: [LANDL, 50, 0],
  landh: [LANDH, 55, 0],
  dash: [DASH, 35, 0],
  drop: [DROP, 45, 0, "fall"],
  hurtS: [HURT_S, 55, 0],
  hurtSF: [HURT_SF, 55, 0],
  hurtB: [HURT_B, 55, 0],
  hurtBF: [HURT_BF, 55, 0],
  block: [BLOCK, 50, 0],
  death: [DEATH, 90, 0],
  swim: [SWIM, 100, 1],
  tread: [TREAD, 100, 1],
  ladder: [LADDER, 90, 1],
  hang: [HANG, 1000, 1],
  castp: [CASTP, 100, 0],
  castr: [CASTR, 50, 0],
  recall: [RECALL, 120, 0, "recallh"],
  recallh: [RECALLH, 300, 1],
  interact: [INTERACT, 70, 0],
  chest: [CHEST, 110, 1],
};
// 동작 안에서 발이 땅에 닿는 장(먼지): 달리기 디딤 두 장
export const STEPS = { run: [0, 4] };
