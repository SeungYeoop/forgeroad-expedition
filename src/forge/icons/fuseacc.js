// 융합 아이콘 장식 (방어구+방어구 · 스킬+스킬): 두 그림을 겹치지 않고 한 물건 · 한 장면으로
//   AA = 바탕 갑옷 몸에 두 번째 방어구의 표식이 붙는다 (사슬 자락 · 어깨판 · 등불 · 약병 …) — 갑옷 모양(가림 칸)을 읽어 어깨 · 가슴 · 허리를 찾는다
//   SS = 바탕 기술 문양 뒤에 두 번째 기술이 화면에 내놓는 것이 깔린다 (사슬 · 초승달 · 덫 · 소리 물결 …)
const OL = 0x0c0a10;
const STEEL = [0x3a3e48, 0x5a6272, 0x8a94a8, 0xc8d2e2, 0xffffff];
const BRASS = [0x5a3608, 0x8a5a14, 0xc89428, 0xffe080];
const LEA = [0x2a1a0e, 0x4a3018, 0x6a4628, 0x9a6a40];

// 지금 그림의 가림 칸 · 테두리 상자 · 어깨 · 가슴 · 허리 줄
function shapeOf(B) {
  const W = B.w, H = B.h, on = new Uint8Array(W * H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((B.get(x, y) >>> 24) > 120) {
    on[y * W + x] = 1;
    x0 = Math.min(x0, x), x1 = Math.max(x1, x), y0 = Math.min(y0, y), y1 = Math.max(y1, y);
  }
  if (x1 < 0) (x0 = 4), (x1 = 19), (y0 = 3), (y1 = 21);
  const S = (x, y) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x] === 1;
  const span = (y) => {
    let a = -1, b = -1;
    for (let x = 0; x < W; x++) if (S(x, y)) (a < 0 && (a = x)), (b = x);
    return a < 0 ? [x0, x1] : [a, b];
  };
  const h = y1 - y0, cx = Math.round((x0 + x1) / 2);
  const sy = y0 + 2, [lx, rx] = span(sy);
  return { S, span, x0, x1, y0, y1, cx, sy, lx, rx, chest: y0 + Math.round(h * 0.34), belt: y0 + Math.round(h * 0.64) };
}
// 몸 위에만 칠하기 / 몸 뒤(빈 칸)에만 칠하기
const onBody = (B, K) => (x, y, c, a = 255) => K.S(Math.round(x), Math.round(y)) && B.px(x, y, c, a);
const behind = (B, K) => (x, y, c, a = 255) => !K.S(Math.round(x), Math.round(y)) && B.px(x, y, c, a);
const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7;

// ── 방어구+방어구: 두 번째 방어구(sec)의 표식을 바탕 갑옷에 붙인다 ──
const AA = {
  // 가죽: 어깨에서 허리로 가로지르는 가죽 띠 + 놋쇠 버클
  A01(B, K) {
    const P = onBody(B, K), ax = K.lx + 1, ay = K.sy + 1, bx = K.rx - 2, by = K.belt + 2, n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(ax + ((bx - ax) * i) / n), y = Math.round(ay + ((by - ay) * i) / n);
      P(x, y - 1, LEA[3]), P(x, y, LEA[2]), P(x, y + 1, LEA[1]), P(x, y + 2, LEA[0]);
    }
    const mx = Math.round((ax + bx) / 2), my = Math.round((ay + by) / 2);
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) B.px(mx + dx, my + dy, dy < 0 ? BRASS[3] : BRASS[2]);
    B.px(mx, my, LEA[0]), B.px(mx + 1, my + 1, BRASS[1]);
  },
  // 사슬: 아랫단에 사슬 자락이 드리운다
  A02(B, K) {
    const top = K.y1 - 3, bot = Math.min(22, K.y1 + 2), [a, b] = K.span(K.y1 - 1);
    for (let y = top; y <= bot; y++) {
      const shrink = Math.max(0, y - K.y1) + 1;
      for (let x = a + shrink - 1; x <= b - shrink + 1; x++) {
        if (y <= K.y1 && !K.S(x, y)) continue;
        B.px(x, y, y === top ? STEEL[0] : (x + y) % 2 ? STEEL[1] : y === bot ? STEEL[2] : STEEL[3]);
      }
    }
  },
  // 판금: 두 어깨에 둥근 강철 어깨판 + 리벳
  A03(B, K) {
    for (const [x, s] of [[K.lx + 1, -1], [K.rx - 1, 1]]) {
      const y = K.sy + 1;
      B.ellipse(x, y, 3.2, 2.4, STEEL[0]);
      B.ellipse(x, y - 0.4, 2.6, 1.8, STEEL[2]);
      B.ellipse(x - s * 0.4, y - 1, 1.6, 0.9, STEEL[3]);
      for (let k = -2; k <= 2; k++) B.px(x + k, y + 2, STEEL[1]);
      B.px(x + s, y, STEEL[4]);
    }
  },
  // 견습 로브: 가슴의 푸른 마나 보석 브로치 (놋쇠 발톱)
  A04(B, K) {
    const x = K.cx, y = K.chest;
    B.circle(x, y, 3.6, 0x5aa0ff, 50);
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) B.px(x + dx, y + dy, BRASS[2]);
    B.poly([[x, y - 2.6], [x + 2.6, y], [x, y + 2.6], [x - 2.6, y]], 0x1a3a8a);
    B.poly([[x, y - 1.8], [x + 1.8, y], [x, y + 1.8], [x - 1.8, y]], 0x3a7aff);
    B.px(x - 1, y - 1, 0x9ad0ff), B.px(x, y - 1, 0x9ad0ff), B.px(x - 1, y, 0xffffff);
    B.px(x + 3, y + 3, 0x9ad0ff, 200);
  },
  // 현자의 로브: 가슴에 수놓은 보라 룬 원
  A05(B, K) {
    const P = onBody(B, K), x = K.cx, y = K.chest + 1;
    for (let a = 0; a < 6.283; a += 0.18) P(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 0x8a4ad0);
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; P(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 0xe0b0ff); }
    P(x, y - 1, 0xc890ff), P(x - 1, y, 0xc890ff), P(x + 1, y, 0xc890ff), P(x, y + 1, 0xc890ff), P(x, y, 0xffffff);
  },
  // 여행자 망토: 어깨 뒤로 갈색 망토가 드리운다
  A06(B, K) { cape(B, K, [0x3a2414, 0x5a3a22, 0x7a5432], 0), clasp(B, K, BRASS[1], BRASS[3], 0x8a5a14); },
  // 그림자 망토: 너덜너덜한 검보라 망토 + 연기 자락
  A07(B, K) {
    cape(B, K, [0x140c1c, 0x2a1e34, 0x4a3a5e], 1), clasp(B, K, STEEL[1], STEEL[3], 0x9a5ae0);
    for (const [x, y] of [[K.x0 - 3, K.y1 - 6], [K.x1 + 3, K.y1 - 4], [K.x0 - 2, K.y1 - 10]]) (B.px(x, y, 0x6a4a8a, 150), B.px(x, y - 1, 0x6a4a8a, 90));
  },
  // 나무 방패: 허리 옆에 멘 작은 나무 원방패 (쇠 테 · 쇠 돌기)
  A08(B, K) {
    const x = Math.min(19, K.x1 - 2), y = Math.min(18, K.belt + 2);
    B.circle(x, y, 4.6, 0x2a1608);
    B.circle(x, y, 3.8, 0x8a5e38);
    for (const dx of [-2, 0, 2]) for (let dy = -3; dy <= 3; dy++) dx * dx + dy * dy <= 12 && B.px(x + dx, y + dy, (dx + dy) % 2 ? 0x6a4428 : 0x9a6c42);
    B.ring(x, y, 4.1, 0.8, STEEL[1]);
    B.circle(x, y, 1.4, STEEL[2]), B.px(x - 1, y - 1, STEEL[4]);
  },
  // 탑 방패: 왼쪽에 세운 큰 강철 방패 (가운데 금띠)
  A10(B, K) {
    const xa = Math.max(0, K.x0 - 2), xb = xa + 6, ya = K.sy - 1, yb = Math.min(22, K.y1);
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      if ((y === yb && (x === xa || x === xb)) || (y === yb - 1 && x === xa)) continue;
      const c = y === ya ? STEEL[3] : x === xa ? STEEL[3] : x === xb ? STEEL[0] : x === xa + 3 ? BRASS[2] : y === yb ? STEEL[1] : STEEL[2];
      B.px(x, y, c);
    }
    B.px(xa + 3, ya + 3, BRASS[3]), B.px(xa + 1, ya + 1, STEEL[4]);
  },
  // 거울 방패: 가슴에 닦은 은 거울 원판
  A11(B, K) {
    const x = K.cx, y = K.chest + 1;
    B.circle(x, y, 3.4, BRASS[1]);
    B.circle(x, y, 2.6, 0xb8d4ee);
    B.circle(x + 0.6, y + 0.6, 1.6, 0x8aa8c8);
    B.px(x - 1, y - 1, 0xffffff), B.px(x - 2, y, 0xe8f4ff), B.px(x, y - 2, 0xe8f4ff);
  },
  // 비늘 갑옷: 배 아래로 비늘 조각이 겹겹이
  A12(B, K) {
    const P = onBody(B, K);
    // 겹친 비늘: 비늘마다 위 가장자리만 밝고 아래로 어두워진다 (배 아래 반쪽만)
    for (let y = K.belt - 1, r = 0; y < K.y1 - 1; y += 2, r++) for (let x = K.x0 + 1 + (r % 2) * 1.5; x <= K.x1 - 1; x += 3) {
      P(x, y, 0x6aa88a), P(x + 1, y, 0x4a8a6c), P(x, y + 1, 0x2a5a46), P(x + 1, y + 1, 0x1e4636), P(x + 2, y + 1, 0x16302a);
    }
  },
  // 뼈 갑옷: 두 어깨에서 위로 휜 뼈 뿔
  A13(B, K) {
    for (const [x, s] of [[K.lx, -1], [K.rx, 1]]) {
      const pts = [[0, 0], [s, -1], [s, -2], [s * 2, -3], [s * 2, -4]];
      pts.forEach(([dx, dy], i) => (B.px(x + dx, K.sy + dy, i === 4 ? 0xfff8ea : 0xe2d6b8), B.px(x + dx - s, K.sy + dy, 0x9a8a6a)));
      B.px(x - s * 2, K.sy - 1, 0xe2d6b8), B.px(x - s * 2, K.sy - 2, 0xfff8ea);
    }
  },
  // 수도사 도복: 허리를 감은 붉은 띠 + 매듭 · 늘어진 끈
  A14(B, K) {
    const P = onBody(B, K), [a, b] = K.span(K.belt);
    for (let x = a; x <= b; x++) (P(x, K.belt, 0xd05a40), P(x, K.belt + 1, 0x8a2a1e));
    const kx = K.cx + 2;
    B.px(kx, K.belt, 0xa03a2a), B.px(kx + 1, K.belt, 0x6a1e14), B.px(kx, K.belt + 1, 0x6a1e14), B.px(kx + 1, K.belt + 1, 0xa03a2a);
    for (let k = 2; k <= 5; k++) (B.px(kx + (k > 3 ? 1 : 0), K.belt + k, k % 2 ? 0xa03a2a : 0x8a2a1e), B.px(kx + 2, K.belt + k - 1, 0x8a2a1e));
  },
  // 광부의 작업복: 허리 오른쪽에 매단 등불
  A15(B, K) {
    const x = Math.min(20, K.rx - 1), y = Math.min(17, K.belt + 1);
    B.circle(x, y + 3, 4, 0xffc040, 45);
    B.px(x - 1, y - 1, STEEL[1]), B.px(x, y, STEEL[2]), B.px(x, y + 1, STEEL[1]);
    B.rect(x - 1, y + 2, 3, 1, BRASS[0]);
    B.rect(x - 1, y + 3, 3, 3, BRASS[1]);
    B.px(x, y + 3, 0xffd060), B.px(x, y + 4, 0xfff4c0), B.px(x, y + 5, 0xffd060);
    B.rect(x - 1, y + 6, 3, 1, BRASS[0]);
  },
  // 모피 외투: 목둘레 · 어깨에 털 깃
  A16(B, K) {
    const [a, b] = K.span(K.sy);
    for (let x = a - 1; x <= b + 1; x++) {
      const d = hash(x, 3);
      B.px(x, K.sy - 1, d < 3 ? 0xf2e8d6 : 0xd8c8a8);
      B.px(x, K.sy, d % 2 ? 0xc8b088 : 0xe8dcc8);
      d > 2 && B.px(x, K.sy + 1, 0x9a8060);
    }
  },
  // 성직자의 법의: 가슴에 금빛 성표 + 빛살
  A17(B, K) {
    const x = K.cx, y = K.chest + 1;
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) B.px(x + dx, y + dy, 0xfff0a0, 140);
    for (let k = -2; k <= 2; k++) (B.px(x, y + k, 0xf0c040), B.px(x + k, y - 1, 0xf0c040));
    B.px(x, y + 3, 0xc89428), B.px(x + 1, y + 2, BRASS[1]), B.px(x + 3, y - 1, BRASS[1]);
    B.px(x, y - 2, 0xfff0a0), B.px(x - 1, y - 1, 0xfff0a0), B.px(x, y - 1, 0xffffff);
  },
  // 연금술사 앞치마: 허리띠에 꽂은 약병 셋
  A18(B, K) {
    const y = Math.min(18, K.belt), [a, b] = K.span(y);
    for (let x = a; x <= b; x++) B.px(x, y + 3, LEA[1]);
    [[K.cx - 4, 0xd03a3a], [K.cx, 0x4ac46a], [K.cx + 4, 0x4a8aff]].forEach(([x, c]) => {
      B.px(x, y - 1, 0x8a6a40);
      B.px(x, y, 0xd8e8f0);
      B.rect(x - 1, y + 1, 3, 2, c);
      B.px(x - 1, y + 1, 0xffffff, 200);
      B.px(x + 1, y + 2, 0x101018, 120);
    });
  },
  // 깃털 망토: 왼어깨에서 부채꼴로 솟은 깃털
  A19(B, K) {
    const ox = K.lx + 1, oy = K.sy + 1;
    for (const [ang, len] of [[-2.2, 7], [-1.85, 8], [-2.55, 6]]) {
      for (let i = 0; i <= len; i++) {
        const x = ox + Math.cos(ang) * i, y = oy + Math.sin(ang) * i;
        B.px(x, y, i > len - 2 ? 0xe8eef4 : 0xb8cce0);
        i > 1 && B.px(x + Math.cos(ang + 1.57), y + Math.sin(ang + 1.57), i % 2 ? 0x4a6a8a : 0x6a8aaa);
      }
    }
  },
  // 고대 골렘 갑주: 오른어깨의 돌덩이 어깨 + 푸른 핵
  A20(B, K) {
    const x = K.rx - 1, y = K.sy;
    B.poly([[x - 3, y + 3], [x - 2, y - 1], [x + 1, y - 2], [x + 3, y], [x + 3, y + 3]], 0x3a3e42);
    B.poly([[x - 2, y + 2], [x - 1, y - 1], [x + 1, y - 1], [x + 2, y + 1], [x + 2, y + 2]], 0x6a6e72);
    B.px(x - 1, y - 1, 0x9a9ea2), B.px(x, y - 1, 0x9a9ea2), B.px(x + 2, y + 2, 0x2a2e32);
    B.circle(x, y + 1, 2, 0x5ae0ff, 60), B.px(x, y + 1, 0x5ae0ff), B.px(x, y + 1, 0xd8ffff, 160);
  },
  // 광맥 갑각: 오른어깨에서 자라난 광석 결정
  B03(B, K) {
    const ox = K.rx - 1, oy = K.sy + 1;
    [[0.45, 6, 0x3ac8c0, 0xbaffff, 0x1a6a70], [0.95, 4, 0x9a5ae0, 0xe0c0ff, 0x4a2a7a], [0.1, 4, 0x3ac8c0, 0xbaffff, 0x1a6a70]].forEach(([a, n, c, h, d]) => {
      const ux = Math.sin(a), uy = -Math.cos(a);
      for (let i = 0; i < n; i++) {
        const x = ox + ux * i, y = oy + uy * i;
        B.px(x, y, c), B.px(x - 1, y, i === n - 1 ? h : d), B.px(x + 1, y, i < n - 1 ? h : c);
      }
      B.px(ox + ux * n, oy + uy * n, 0xffffff);
    });
  },
  // 얼어붙은 비늘: 아랫단에 고드름 · 가장자리에 서리
  B06(B, K) {
    const [a, b] = K.span(K.y1);
    for (let x = a + 1; x <= b - 1; x += 2) {
      const n = 2 + (hash(x, 9) % 3);
      for (let k = 1; k <= n; k++) B.px(x, K.y1 + k, k === 1 ? 0xd8f6ff : k === n ? 0xffffff : 0x7cc8ee);
    }
    for (let y = K.y0; y <= K.y1; y++) for (let x = K.x0; x <= K.x1; x++)
      if (K.S(x, y) && (!K.S(x - 1, y) || !K.S(x, y - 1)) && hash(x, y) < 3) B.px(x, y, 0xe8f8ff, 170);
  },
  // 그림자 왕관: 갑옷 뒤로 비켜 선 그림자 분신
  B11(B, K, src) {
    const P = behind(B, K);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if ((src[y * 24 + x] >>> 24) > 120) {
      const edge = !((src[y * 24 + x - 1] >>> 24) > 120) || !((src[(y - 1) * 24 + x] >>> 24) > 120);
      P(x - 3, y - 1, edge ? 0x6a4a9a : 0x2e2048, 210);
    }
  },
};
// 망토 여밈: 목 아래 두 단추를 잇는 사슬 (가운데 보석)
function clasp(B, K, c, h, gem) {
  const y = K.sy + 1;
  for (const x of [K.cx - 2, K.cx + 2]) (B.px(x, y, c), B.px(x, y - 1, h), B.px(x + 1, y, c));
  B.px(K.cx - 1, y + 1, c), B.px(K.cx + 1, y + 1, c), B.px(K.cx, y + 1, gem), B.px(K.cx, y + 2, c);
}
// 망토: 어깨에서 아래로 넓어지며 몸 뒤에 드리운다 (빈 칸에만)
function cape(B, K, C, torn) {
  const P = behind(B, K), ya = K.sy, yb = Math.min(23, K.y1 + 1);
  for (let y = ya; y <= yb; y++) {
    const u = (y - ya) / Math.max(1, yb - ya), xa = Math.round(K.lx - 1 - u * 3), xb = Math.round(K.rx + 1 + u * 3);
    for (let x = xa; x <= xb; x++) {
      if (torn && y >= yb - 1 && hash(x, y) < 3) continue;
      P(x, y, x === xa || x === xb ? C[0] : (x - xa) % 4 === 1 ? C[0] : x - xa === 1 || xb - x === 1 ? C[2] : C[1]);
    }
  }
}
export function aaAccent(B, sec) {
  const K = shapeOf(B), src = B.buf.slice();
  (AA[sec] ?? AA.A01)(B, K, src);
  B.outline(OL);
}

// ── 스킬+스킬: 두 번째 기술(sec)이 화면에 내놓는 것을 바탕 문양 뒤에 깐다 ──
const SKY = [0x2a5a8a, 0x5a9ad0, 0xa8d8ff, 0xe8f6ff];
const arcPts = (cx, cy, r, a0, a1, f) => { for (let a = a0; a <= a1; a += 0.5 / r) f(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (a - a0) / (a1 - a0)); };
function dagger(B, x, y, dx, dy) {
  for (let i = 0; i < 4; i++) B.px(x + dx * i, y + dy * i, i < 1 ? LEA[2] : i === 1 ? BRASS[2] : i === 3 ? STEEL[4] : STEEL[3]);
  B.px(x + dx - dy, y + dy + dx, BRASS[1]);
}
const SS = {
  // 회전베기: 둘레를 도는 칼날 고리
  S01(B) {
    arcPts(12, 12, 10, 0, 6.283, (x, y) => B.px(x, y, SKY[1], 120));
    for (const a of [0.6, 2.7, 4.8]) { const x = 12 + Math.cos(a) * 10, y = 12 + Math.sin(a) * 10; dagger(B, x, y, Math.round(-Math.sin(a)), Math.round(Math.cos(a))); }
  },
  // 돌진찌르기: 뒤로 끌리는 속도 줄
  S02(B) { [[5, 7], [9, 4], [13, 8], [17, 5], [20, 3]].forEach(([y, n]) => { for (let i = 0; i < n; i++) B.px(1 + i, y, i === n - 1 ? SKY[3] : SKY[2], 70 + i * 22); }); },
  // 내려찍기: 바닥이 갈라진 금 · 튄 돌
  S03(B) {
    for (const [x, y] of [[4, 21], [5, 22], [7, 21], [8, 20], [10, 21], [12, 22], [14, 21], [15, 20], [17, 21], [19, 22], [20, 21]]) (B.px(x, y, 0x1a1008), B.px(x, y - 1, 0x8a7a66, 180));
    for (const [x, y] of [[3, 17], [20, 16], [6, 15], [18, 18]]) (B.px(x, y, 0x9a8a76), B.px(x + 1, y + 1, 0x5a4a3a));
  },
  // 올려베기: 아래에서 위로 솟는 반달 궤적
  S04(B) { arcPts(19, 19, 15, 3.4, 4.75, (x, y, u) => (B.px(x, y, SKY[2], 60 + u * 150), B.px(x + 1, y + 1, SKY[1], 60 + u * 80))); },
  // 반월참: 뒤에 걸린 커다란 초승달 검기
  S05(B) {
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const a = Math.hypot(x - 15, y - 9) <= 8, b = Math.hypot(x - 18, y - 6) <= 7;
      a && !b && B.px(x, y, Math.hypot(x - 18, y - 6) <= 8 ? SKY[3] : SKY[2], 150);
    }
  },
  // 연속찌르기: 오른쪽으로 박히는 짧은 찌르기 줄
  S06(B) { for (const [y, x0] of [[4, 14], [9, 16], [15, 15], [20, 13]]) for (let i = 0; i < 6; i++) B.px(x0 + i, y, i === 5 ? SKY[3] : SKY[1], 90 + i * 25); },
  // 그림자 걸음: 왼쪽에 선 보라 그림자 사람
  S07(B) {
    const P = (x, y) => B.px(x, y, 0x3a2058, 170);
    B.circle(5, 6, 2, 0x3a2058, 170);
    for (let y = 8; y <= 15; y++) for (let x = 3; x <= 7; x++) P(x, y);
    for (let y = 16; y <= 21; y++) (P(3 + (y > 18 ? 0 : 1), y), P(6 + (y > 18 ? 1 : 0), y));
    B.px(6, 5, 0xc890ff);
  },
  // 발도: 가로로 그어진 흰 섬광
  S08(B) {
    for (let x = 0; x < 24; x++) { const y = 16 - x * 0.3; B.px(x, y, SKY[3], 110 + Math.sin(x / 7.6) * 120), B.px(x, y - 1, SKY[2], 60), B.px(x, y + 1, SKY[2], 60); }
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [0, -2], [0, 2]]) B.px(21 + dx, 9.7 + dy, 0xffffff, dx || dy ? 170 : 255);
  },
  // 받아치기: 튕겨 나는 불꽃 + 맞부딪힌 쇠
  S09(B) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, -2], [2, 2], [2, -2], [-2, 2], [-3, 0], [3, 0]]) B.px(5 + dx, 18 + dy, Math.abs(dx) + Math.abs(dy) > 2 ? 0xffe080 : 0xffffff, 200);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [-2, -2]]) B.px(19 + dx, 5 + dy, 0xffe080, 160);
  },
  // 도약베기: 크게 뛰어오른 점선 궤적
  S10(B) { for (let i = 0; i <= 12; i++) { const u = i / 12, x = 1 + u * 21, y = 20 - Math.sin(u * 3.1416) * 17; i % 2 || B.px(x, y, SKY[2], 200); } },
  // 갈고리 사슬: 둘레를 감아 도는 쇠사슬 + 갈고리
  S11(B) {
    let k = 0;
    arcPts(12, 12, 10, 1.2, 5.4, (x, y) => { k++ % 3 === 0 ? B.px(x, y, STEEL[3]) : k % 3 === 1 ? B.px(x, y, STEEL[1]) : B.px(x, y, STEEL[0]); });
    const a = 5.4, x = 12 + Math.cos(a) * 10, y = 12 + Math.sin(a) * 10;
    B.px(x + 1, y, STEEL[3]), B.px(x + 2, y + 1, STEEL[3]), B.px(x + 2, y + 2, STEEL[2]), B.px(x + 1, y + 3, STEEL[4]);
  },
  // 전투 함성: 오른쪽으로 퍼지는 소리 물결
  S12(B) { for (const [r, a] of [[6, 200], [9, 150], [12, 100]]) arcPts(6, 12, r, -0.9, 0.9, (x, y) => B.px(x, y, 0xffd890, a)); },
  // 집중: 금빛 별
  S13(B) {
    const star = (x, y, n, c) => { for (let k = -n; k <= n; k++) (B.px(x + k, y, c, 255 - Math.abs(k) * 50), B.px(x, y + k, c, 255 - Math.abs(k) * 50)); B.px(x, y, 0xffffff); };
    star(19, 4, 3, 0xffe080), star(4, 19, 2, 0xffc040);
  },
  // 지면 강타: 바닥에서 솟은 바위 가시
  S14(B) {
    for (const [x, h] of [[3, 6], [11, 4], [20, 7]]) for (let k = 0; k < h; k++) {
      const w = Math.max(0, Math.round((h - k) / 2.5));
      for (let d = -w; d <= w; d++) B.px(x + d, 22 - k, d < 0 ? 0xa89a86 : d === 0 ? 0x7a6a56 : 0x4a3e32);
    }
  },
  // 단검 투척: 사선으로 날아드는 단검 둘
  S15(B) { dagger(B, 1, 2, 1, 1), dagger(B, 17, 20, 1, -1); for (let i = 1; i < 4; i++) (B.px(1 - i, 2 - i, SKY[2], 120 - i * 30), B.px(17 - i, 20 + i, SKY[2], 120 - i * 30)); },
  // 회오리 발차기: 감겨 도는 바람결
  S16(B) { for (const o of [0, 3.14]) for (let t = 0; t <= 1; t += 0.02) { const a = o + t * 4.4, r = 4 + t * 7; B.px(12 + Math.cos(a) * r, 12 + Math.sin(a) * r * 0.85, t < 0.5 ? 0x9ae0c8 : 0x5ab098, 90 + t * 120); } },
  // 관통 사격: 대각선으로 꿰뚫는 빛줄기
  S18(B) { for (let i = 0; i < 24; i++) (B.px(i, 23 - i, SKY[3], 200), B.px(i + 1, 23 - i, SKY[1], 90), B.px(i, 22 - i, SKY[1], 90)); },
  // 부채꼴 사격: 퍼져 나가는 화살 셋
  S19(B) {
    for (const a of [-0.55, 0, 0.55]) {
      for (let i = 4; i < 12; i++) B.px(2 + Math.cos(a) * i * 1.7, 12 + Math.sin(a) * i * 1.7, i > 9 ? STEEL[3] : LEA[3], 150 + i * 8);
      const x = 2 + Math.cos(a) * 21, y = 12 + Math.sin(a) * 21;
      B.px(x, y, STEEL[4]), B.px(x - Math.cos(a - 0.6) * 1.4, y - Math.sin(a - 0.6) * 1.4, STEEL[2]), B.px(x - Math.cos(a + 0.6) * 1.4, y - Math.sin(a + 0.6) * 1.4, STEEL[2]);
    }
  },
  // 덫 설치: 바닥에 벌린 이빨 덫
  S20(B) {
    for (let x = 4; x <= 19; x++) (B.px(x, 22, STEEL[0]), B.px(x, 21, STEEL[1]));
    for (let x = 4; x <= 19; x += 2) (B.px(x, 20, STEEL[3]), B.px(x, 19, STEEL[4]));
    B.px(3, 20, STEEL[2]), B.px(20, 20, STEEL[2]), B.px(11, 21, BRASS[2]), B.px(12, 21, BRASS[2]);
  },
  // 어깨 박치기: 부딪힌 자리의 충격 별
  S21(B) {
    for (let k = 0; k < 8; k++) { const a = k * 0.785, r = k % 2 ? 3 : 6; for (let i = 1; i <= r; i++) B.px(18 + Math.cos(a) * i, 12 + Math.sin(a) * i, i < 2 ? 0xffffff : 0xffe8a0, 230 - i * 25); }
  },
  // 처형: 비스듬한 붉은 베기 자국
  S22(B) { for (let i = 2; i < 22; i++) (B.px(i + 1, 23 - i, 0x6a0808, 200), B.px(i, 23 - i, 0xd02020, 230), B.px(i - 1, 23 - i, 0xff6a5a, 120)); },
  // 질풍난무: 둘레 사방에서 그어진 짧은 베기
  S23(B) { for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; for (let i = 8; i <= 11; i++) B.px(12 + Math.cos(a) * i, 12 + Math.sin(a) * i, i === 11 ? SKY[3] : SKY[2], 140 + (i - 8) * 30); } },
  // 무기 투척: 돌아오는 부메랑 궤적
  S24(B) {
    arcPts(12, 12, 10, -2.6, 2.2, (x, y, u) => ((u * 20) | 0) % 2 || B.px(x, y, SKY[2], 100 + u * 120));
    const a = 2.2, x = 12 + Math.cos(a) * 10, y = 12 + Math.sin(a) * 10;
    B.px(x + 1, y - 1, SKY[3]), B.px(x - 1, y - 1, SKY[3]), B.px(x, y, 0xffffff);
  },
  // 멈추지 않는 톱니: 구석에서 도는 놋쇠 톱니바퀴
  B08(B) {
    for (let k = 0; k < 10; k++) { const a = k * 0.628; B.circle(19 + Math.cos(a) * 5, 19 + Math.sin(a) * 5, 1.2, BRASS[1]); }
    B.circle(19, 19, 4.4, BRASS[1]), B.circle(19, 19, 3.4, BRASS[2]), B.circle(19, 19, 1.4, BRASS[0]);
    B.px(17, 17, BRASS[3]);
  },
};
// 잔상 연격: 문양이 그려진 뒤 그 모양을 뒤로 두 겹 비켜 깐다
// 같은 기술 둘: 문양 둘레에 금빛 테 (두 배로 다진 기술)
export function ssSelf(G, front) {
  const S = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && (front[y * 24 + x] >>> 24) >= 180;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (!S(x, y) && (S(x - 1, y) || S(x + 1, y) || S(x, y - 1) || S(x, y + 1))) G.px(x, y, y < 12 ? 0xffe080 : 0xc89428, 230);
  for (const [x, y] of [[3, 3], [20, 20]]) for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) G.px(x + dx, y + dy, dx || dy ? 0xffc040 : 0xffffff, 220);
}
export function ssUnder(B, sec) { sec !== "S17" && (SS[sec] ?? SS.S01)(B); }
export function ssAfter(B, front, sec) {
  if (sec !== "S17") return;
  for (const [dx, a] of [[-6, 110], [-3, 170]]) for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const v = front[y * 24 + x];
    (v >>> 24) > 100 && B.px(x + dx, y, dx < -4 ? 0x6ab0e0 : 0xb8ecff, a);
  }
}
