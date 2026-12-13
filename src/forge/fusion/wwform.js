// 무기+무기 융합 형태 (12/13 견본): 두 무기를 녹여 아예 새 무기 한 자루로 — 그림 · 동작 계열 · 우클릭 특수가 모두 새것
//   형태가 있는 쌍은 옛 "혼 무기가 마지막 타에 나타나기"(ww.js) 대신 이것을 쓴다 (defs.js · art.js · glue/items.js · hero.js · formsp.js)
//   base = 엔진 원형을 빌릴 무기(판정 틀 · 이동) · pows · spd = 콤보 위력 · 속도 · fam = heroatk3.js 계열 · 판정 balance.js ART_HIT[키] · 특수 수치 SPECIAL[키]
//   그림 글자 = weaponart.js PAL (쇠 W1~5 · 청동 xyz · 가죽 abcd · 나무 ef)
//   엔진 독립 (노드에서 열린다)

// ── 그림 만들기 도우미 ──
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));
const put = (g, x, y, c) => y >= 0 && y < g.length && x >= 0 && x < g[0].length && (g[y][x] = c);
const stamp = (g, x0, y0, rows) => rows.forEach((r, y) => [...r].forEach((c, x) => c !== " " && c !== "." && put(g, x0 + x, y0 + y, c)));

// 사복검: 장검 자루 + 마디 날 다섯 (마디마다 등에 톱니, 마디 사이로 속 사슬이 보인다)
function snakeGrid() {
  const g = blank(42, 12);
  stamp(g, 0, 0, [
    "...........xy",
    "...x.......yz",
    "..xyx......yz",
    "..yzy......yz2",
    ".xyzzxbababyz2",
    "..yzyybcbcbyz3",
    "..zyzydcdcdyz3",
    "...z.......yz3",
    "...........zz",
  ].map((r) => r));
  // 마디: 5칸 간격, 4칸 날 + 1칸 틈(속 사슬)
  const P = ["1...", "21..", "W111", "2445", "4544", "3554", "3222"];
  for (let i = 0; i < 5; i++) {
    const x = 14 + i * 5;
    stamp(g, x, 1, P);
    put(g, x + 4, 5, "5");
  }
  // 끝: 뾰족
  stamp(g, 38, 3, ["1..", "22.", "41W", "33.", "3.."]);
  return { rows: g.map((r) => r.join("")), hand: [8, 5] };
}

// 미늘창: 물푸레 장대 + 창끝 + 아래로 반달 도끼날(날은 아래) + 위로 뒤를 향한 갈고리 미늘
function halberdGrid() {
  const g = blank(62, 22);
  const shaft = [
    ".24eefeeeeeeeababababafeeeeefeeeeeeefeeeeeee",
    ".34ffffbfffffcbcbcbcbcfbffffffbfbbfffbffffff",
    ".34ccdcdcdccccdcdcdcdcddcdccdcdcccdcdccdcccc",
  ];
  stamp(g, 0, 8, shaft);
  // 쇠 목(물미 쇠띠) + 창끝 (가운데 줄 9)
  stamp(g, 42, 6, [
    "....1.............",
    "..y1y1....11......",
    "y4344431111111....",
    "24344432W11W11W11W",
    "34344433333333....",
    "..y3y3....33......",
    "....3.............",
  ]);
  // 위 미늘: 쇠 목에서 위로 솟아 뒤(자루 쪽)로 굽은 갈고리
  stamp(g, 39, 1, [
    "21....",
    "3321..",
    "..4321",
    "...432",
    "....43",
    "....44",
  ]);
  // 아래 도끼날: 쇠 목 아래로 뒤는 곧고 앞으로 벌어지는 넓은 날, 날(밝은 줄)은 아래
  stamp(g, 43, 11, [
    "4333.......",
    "43334......",
    "432234.....",
    "4322234....",
    "43222234...",
    "432221234..",
    "4322212223.",
    "41111111113",
    ".4W111W11W.",
  ]);
  return { rows: g.map((r) => r.join("")), hand: [17, 9] };
}

// 유성추: 손에 감는 가죽 고리 + 굵은 사슬 + 가시 박힌 쇠공 (아이콘 · 가방 그림. 휘두를 때 공 · 사슬은 flexwpn.js가 그린다)
function meteorGrid() {
  const g = blank(32, 17);
  stamp(g, 0, 6, [
    ".bab.",
    "ac.cb",
    "bc.da",
    ".bab.",
  ]);
  // 사슬: 고리 하나 = 가로 3칸 · 세로 3칸 번갈아
  for (let i = 0; i < 5; i++) {
    const x = 5 + i * 3;
    i % 2 ? stamp(g, x, 7, [".2.", "3.3", ".4."]) : stamp(g, x, 8, ["234"]);
  }
  // 쇠공 (반지름 5, 가운데 25,8) + 가시 8개
  const cx = 25, cy = 8;
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    const d = Math.hypot(x, y);
    if (d > 5.2) continue;
    const l = -x - y; // 왼위가 밝다
    put(g, cx + x, cy + y, d > 4.3 ? "5" : l > 4 ? "1" : l > 1 ? "2" : l > -3 ? "3" : "4");
  }
  put(g, cx - 2, cy - 2, "W");
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, x1 = Math.round(cx + Math.cos(a) * 6), y1 = Math.round(cy + Math.sin(a) * 6), x2 = Math.round(cx + Math.cos(a) * 7), y2 = Math.round(cy + Math.sin(a) * 7);
    put(g, x1, y1, "2"), put(g, x2, y2, k % 2 ? "3" : "1");
  }
  return { rows: g.map((r) => r.join("")), hand: [2, 7] };
}

export const WW_FORM = {
  "W01+W09": {
    name: "사복검",
    desc: "장검의 날이 다섯 마디로 갈라져 속 사슬로 이어진 검. 두 번은 곧은 검으로 베고, 세 번째에 날이 풀려 채찍처럼 멀리 후려친 뒤 다시 한 자루로 맞물린다. 특수 「뱀 회오리」: 날을 풀어 머리 위로 두 바퀴 휘돌려 둘레를 모두 베고, 마지막에 앞으로 길게 뻗어 꿰뚫는다",
    base: "W01", pows: [1, 1.1, 1.8], spd: 1, fam: "snake", grid: snakeGrid, mat: "steel",
  },
  "W05+W06": {
    name: "미늘창",
    desc: "창끝 아래에 반달 도끼날, 위에 갈고리 미늘을 단 장대 무기. 멀리 찌르고 → 미늘로 걸어 내 앞으로 끌어당기고 → 머리 위에서 도끼날로 내려찍어 땅을 쪼갠다. 특수 「걸어 메치기」: 멀리 있는 적을 미늘로 걸어 공중으로 끌어 올린 뒤 도끼날로 땅에 메친다",
    base: "W05", pows: [0.9, 1.1, 2.1], spd: 0.95, fam: "halb", grid: halberdGrid, mat: "steel",
  },
  "W07+W16": {
    name: "유성추",
    desc: "사슬 끝에 가시 쇠공을 단 무기. 쇠공을 옆으로 크게 돌려 치고 → 머리 위로 넘겨 앞 땅을 내리찍어 둘레를 흔들고 → 머리 위에서 두 바퀴 돌려 앞으로 곧게 던졌다 감아 들인다. 특수 「유성 낙하」: 쇠공을 하늘 높이 던져 올려 겨눈 자리에 운석처럼 떨어뜨린다",
    base: "W07", pows: [1.1, 1.6, 1.9], spd: 0.9, fam: "meteor", grid: meteorGrid, mat: "steel",
  },
};
export const formOf = (key) => (key ? WW_FORM[key] ?? null : null);
