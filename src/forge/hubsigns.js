// 거점 걸린 간판(글자 없음, 2026-12-10) · 가까이 간 시설 표시(반짝임 + 작은 화살)
import { canvasOf, PAL } from "./hubpaint.js";

// 그림 문자: k 테두리 · i/I 쇠(어둠/밝음) · w/W 나무 · g 금 · . 비움
const COL = { k: 0x1c1410, i: 0x6a6a74, I: 0xb4b8c4, w: 0x7a5636, W: 0xb48c5a, g: 0xd8a83a, r: 0xa8342a, R: 0xd85a3a, G: 0x4a8a34, L: 0x8ac85a, o: 0xe07a2a, c: 0xd8c0a0, C: 0x9a7a58, s: 0x8a8a90, S: 0xc8c8cc };
const ICON = {
  // 대장간: 모루 위 망치
  forge: [
    "...kkkkkkkk.....",
    "...kIIIIIIk.....",
    "...kiiiiiik.....",
    "...kkkkWkkk.....",
    "......kWk.......",
    "......kWk.......",
    "......kwk.......",
    "..kkkkkkkkkkkk..",
    "kkIIIIIIIIIIIik.",
    ".kkkiiiiiiiiik..",
    "....kkiiiiikk...",
    ".....kiiiik.....",
    "...kkiiiiiikk...",
    "...kkkkkkkkkk...",
  ],
  // 갑옷 공방: 코 가리개 투구
  armory: [
    "......kkkk......",
    "....kkIIIikk....",
    "...kIIIIiiiik...",
    "..kIIIIiiiiiik..",
    "..kIIiiiiiiiik..",
    "..kggggggggggk..",
    "..kiikkIIkkiik..",
    "..kik..II..kik..",
    "..kik..II..kik..",
    "..kik..kk..kik..",
    "..kk........kk..",
  ],
  // 창고: 자물쇠 궤짝
  wardrobe: [
    "..kkkkkkkkkkkk..",
    ".kWWWWWWWWWWWWk.",
    ".kwwwwwwwwwwwwk.",
    ".kiiiiiiiiiiiik.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkggkkkkkk.",
    ".kwwwwggggwwwwk.",
    ".kwwwwgkkgwwwwk.",
    ".kwwwwggggwwwwk.",
    ".kiiiiiiiiiiiik.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
  ],
  // 무술 도장: 엇갈린 목검
  dojo: [
    "kk............kk",
    "kWk..........kWk",
    ".kWk........kWk.",
    "..kWk......kWk..",
    "...kWk....kWk...",
    "....kWk..kWk....",
    ".....kWkkWk.....",
    "......kWWk......",
    ".....kWkkWk.....",
    "....kWk..kWk....",
    "..kkgkk..kkgkk..",
    "..kwk......kwk..",
    ".kwk........kwk.",
    ".kk..........kk.",
  ],
  // 제련소: 주괴 셋
  smelt: [
    "....kkkkkkkk....",
    "...kggggggggk...",
    "..koooooooooook.",
    "..kkkkkkkkkkkkk.",
    ".kkkkkkk.kkkkkkk",
    "kIIIIIIk.kIIIIIk",
    "kiiiiiiik.kiiiik",
    "kkkkkkkkk.kkkkkk",
  ],
  // 석공장: 다듬은 돌 + 정
  mason: [
    "..........kk....",
    ".........kIk....",
    "........kIk.....",
    ".......kik......",
    "......kWk.......",
    ".....kWk........",
    ".kkkkwkkkkkk....",
    ".kSSSSSSSSSk....",
    ".kSsssssssSk....",
    ".kSsssssssSk....",
    ".kssssssssss....",
    ".kkkkkkkkkkk....",
  ],
  // 제재소: 통나무 끝 (나이테)
  lumber: [
    ".....kkkkkk.....",
    "...kkWWWWWWkk...",
    "..kWWwwwwwwWWk..",
    ".kWwwWWWWWWwwWk.",
    ".kWwWwwwwwwWwWk.",
    ".kWwWwWWWWwWwWk.",
    ".kWwWwWkkWwWwWk.",
    ".kWwWwWWWWwWwWk.",
    ".kWwWwwwwwwWwWk.",
    ".kWwwWWWWWWwwWk.",
    "..kWWwwwwwwWWk..",
    "...kkWWWWWWkk...",
    ".....kkkkkk.....",
  ],
  // 무두질터: 펼쳐 건 가죽
  tan: [
    "kkkkkkkkkkkkkkkk",
    "kw..kkkkkkkk..wk",
    "kw.kcccccccck.wk",
    "kwkccCccccCcckwk",
    "kw.kcccccccck.wk",
    "kw..kcccccck..wk",
    "kw..kcccccck..wk",
    "kw.kccCccCcck.wk",
    "kw.kcccccccck.wk",
    "kw..kkkcckkk..wk",
    "kw.....kk.....wk",
  ],
  // 베틀: 실패와 실
  loom: [
    "...kkkkkkkkkk...",
    "...kWWWWWWWWk...",
    "....kkkkkkkk....",
    ".....kRRRRk.....",
    ".....krrrrk.....",
    ".....kRRRRk.....",
    ".....krrrrk.....",
    ".....kRRRRk.....",
    "....kkkkkkkk....",
    "...kWWWWWWWWk...",
    "...kkkkkkkkkkr..",
    "..............r.",
  ],
  // 약방: 약병
  apoth: [
    "......kkkk......",
    "......kWWk......",
    ".......kk.......",
    "......kIIk......",
    ".....kI..ik.....",
    "....kI....ik....",
    "...kILLLLLLik...",
    "...kGLGGGGGGk...",
    "...kGGGGGGLGk...",
    "....kGGGGGGk....",
    ".....kkkkkk.....",
  ],
  // 부엌 화덕: 김 나는 솥
  kitchen: [
    "....c...c...c...",
    ".....c...c...c..",
    "....c...c...c...",
    "..kkkkkkkkkkkk..",
    ".kIIIIIIIIIIIIk.",
    "kkiiiiiiiiiiiikk",
    "..kiiiiiiiiiik..",
    "..kiiiiiiiiiik..",
    "...kkkkkkkkkk...",
    "....o.R..R.o....",
    "...kokRookRok...",
  ],
};

// 판자 크기 · 사슬 길이 · 팔 길이 · 판자 밑이 땅에서 뜬 높이(주인공 머리 위)
const BW = 24, BH = 20, CH = 3, ARM = 20, LIFT = 34, TOP = 3;
// 판자 두 장 + 못 + 그림 (ox, oy = 판자 왼쪽 위)
function board(B, ic, ox, oy) {
  for (let y = 0; y < BH; y++)
    for (let x = 0; x < BW; x++) {
      const edge = x === 0 || y === 0 || x === BW - 1 || y === BH - 1;
      const seam = y === BH >> 1;
      const grain = ((x * 7 + y * 13) % 11 === 0 ? 1 : 0) + (y < 2 ? -1 : y > BH - 3 ? 1 : 0);
      const tone = edge ? 4 : seam ? 3 : Math.max(0, Math.min(4, 1 + grain + (x > BW - 4 ? 1 : 0)));
      B.put(ox + x, oy + y, PAL.plank[tone]);
    }
  for (const [x, y] of [[2, 2], [BW - 3, 2], [2, BH - 3], [BW - 3, BH - 3]]) B.put(ox + x, oy + y, 0x9a9aa4);
  const iw = ic[0].length, ix = ox + ((BW - iw) >> 1), iy = oy + ((BH - ic.length) >> 1);
  ic.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && B.put(ix + i, iy + j, COL[ch])));
}
// 땅에 박힌 기둥 + 쇠 팔 + 사슬 두 줄 + 판자. dir = 팔이 뻗는 쪽(1 오른쪽 · -1 왼쪽)
// 돌려줌: c(그림) · g(판자만, 가까이 갈 때 밝히는 덧칠) · ax(기둥 자리 → 그림 왼쪽까지 x)
export function signArt(kind, dir = 1) {
  const ic = ICON[kind], w = 3 + ARM + (BW >> 1) + 1, h = TOP + 3 + CH + BH + LIFT;
  const M = (x) => (dir > 0 ? x : w - 1 - x); // 왼쪽 기준으로 그리고 dir < 0 이면 뒤집는다
  const bx0 = 3 + ARM - (BW >> 1), by0 = TOP + 3 + CH;
  const put = (B, x, y, c) => B.put(M(x), y, c);
  const drawBoard = (B) => {
    const tmp = { put: (x, y, c) => put(B, x, y, c) };
    board(tmp, ic, bx0, by0);
  };
  const c = canvasOf(w, h, (B) => {
    // 기둥 (3칸: 밝음 · 중간 · 어둠) + 꼭대기 쇠 모자 + 밑동 돌
    for (let y = 0; y < h; y++) for (let i = 0; i < 3; i++) put(B, i, y, y < 2 ? 0x4a4a52 : PAL.bark[i + 1 + ((y * 5) % 13 === 0 ? 1 : 0)]);
    for (let y = h - 3; y < h; y++) for (let i = -1; i < 4; i++) put(B, i + 1, y, PAL.stone[3 + (y === h - 1 ? 1 : 0)]);
    // 쇠 팔 + 받침 사선 + 끝 고리
    for (let x = 3; x < 3 + ARM + 2; x++) put(B, x, TOP, 0x5a5a64), put(B, x, TOP + 1, 0x34343c);
    for (let k = 0; k < 9; k++) put(B, 3 + k, TOP + 10 - k, 0x34343c);
    put(B, 3 + ARM + 1, TOP + 2, 0x5a5a64);
    // 사슬 두 줄
    for (let y = TOP + 2; y < by0; y++) for (const x of [bx0 + 4, bx0 + BW - 5]) put(B, x, y, y % 2 ? 0x9a9aa4 : 0x4a4a52);
    drawBoard(B);
  });
  const g = canvasOf(w, h, drawBoard);
  return { c, g, w, h, ax: dir > 0 ? 0 : -(w - 3) };
}

// 가까이 간 시설: 간판이 있으면 간판을 밝히고, 머리 위에 작은 금빛 화살이 오르내린다 (글자 없음)
const ARROW = ["kkkkkkk", "kgggggk", ".kgggk.", "..kgk..", "...k..."];
export function nearMark(sc) {
  if (!sc.textures.exists("hub_nearmark")) {
    const cv = document.createElement("canvas");
    (cv.width = 7), (cv.height = 5);
    const x = cv.getContext("2d");
    ARROW.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && ((x.fillStyle = ch === "k" ? "#1c1410" : "#f0c850"), x.fillRect(i, j, 1, 1))));
    sc.textures.addCanvas("hub_nearmark", cv);
  }
  const m = sc.add.image(0, 0, "hub_nearmark").setOrigin(0.5, 1).setDepth(50).setVisible(!1);
  sc.tweens.add({ targets: m, scaleY: 0.92, duration: 520, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  return { m, cur: null, t: 0 };
}
// 매 프레임: near = 가까운 시설(없으면 null) · floorY = 바닥 높이 · dt(ms)
export function nearTick(sc, st, near, floorY, dt) {
  if (st.cur !== near) {
    st.cur?.signGlow && sc.tweens.add({ targets: st.cur.signGlow, alpha: 0, duration: 200 });
    near?.signGlow && sc.tweens.add({ targets: near.signGlow, alpha: 0.55, duration: 200 });
    st.cur = near;
  }
  st.t += dt;
  st.m.setVisible(!1); // 가까이 가면 이름 상자가 뜨므로 화살은 쓰지 않는다 (2026-12-10)
}
