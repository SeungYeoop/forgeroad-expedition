// 무기+무기 융합 2판 · 전쟁망치 줄 (12/13 밤, docs/plan/ww-remake-1213b.md): 공성 메 · 루체른 해머 · 파일 벙커 · 탄궁 · 투석 쇠뇌 · 포환 망치 · 모루 망치 · 재판봉 · 대장간 망치 · 폭풍 망치
//   손으로 찍은 칸 그림 (글자 = weaponart.js PAL) · wwform.js가 표(T)에 덮어쓴다 · 엔진 독립
import { GT } from "./ww09.js";

const { blank, put, stamp, shaft, wrap, done } = GT;
// 망치 머리: 가운데 (x, y)에 너비 w · 높이 h 쇳덩이 — 윗면 밝고 아랫면 어둡고, 양 끝 면(때리는 면)은 한 줄 더 밝게 · 쇠 띠 줄 bands
const head = (g, x, y, w, h, o = {}) => {
  const m = o.m;
  for (let i = 0; i < w; i++) for (let dy = 0; dy < h; dy++) {
    const face = i === 0 || i === w - 1, c = face ? (dy === 0 || dy === h - 1 ? "3" : dy % 3 ? "1" : "W") : dy === 0 ? "2" : dy === h - 1 ? "5" : dy < h / 2 ? "2" : "4";
    put(g, x + i, y - Math.floor(h / 2) + dy, m?.[c] ?? c);
  }
  for (const bx of o.bands ?? []) for (let dy = 0; dy < h; dy++) put(g, x + bx, y - Math.floor(h / 2) + dy, dy % 2 ? "y" : "z");
};

function siegeMaul() {
  const g = blank(76, 28), y = 14;
  shaft(g, 0, y, 58), wrap(g, 6, y, 10), wrap(g, 34, y, 6);
  // 통나무만 한 쇠 머리 (쇠 띠 셋 · 양 면 테두리 대갈못) — 머리는 자루에 세로로 꽂힘
  head(g, 56, y, 18, 24, { bands: [3, 9, 14] });
  for (const [dx, dy] of [[1, -10], [1, 10], [16, -10], [16, 10], [8, -11], [8, 11]]) put(g, 56 + dx, y + dy, "W");
  return done(g, [12, y]);
}
function lucerne() {
  const g = blank(90, 30), y = 16;
  shaft(g, 0, y, 68), wrap(g, 10, y, 8), wrap(g, 32, y, 6);
  for (let x = 54; x < 68; x++) put(g, x, y - 1, x % 3 ? "3" : "2"), put(g, x, y + 1, "4");
  // 위로 세 갈래 발톱 망치 · 아래로 휜 긴 갈고리 · 앞으로 긴 송곳
  head(g, 66, y, 6, 6);
  for (const dx of [0, 2, 4]) for (let k = 0; k < 6; k++) put(g, 66 + dx + (k > 3 ? 1 : 0), y - 3 - k, k === 5 ? "W" : k % 2 ? "1" : "2"), put(g, 67 + dx, y - 3 - k, k < 4 ? "3" : ".");
  for (let i = 0; i < 12; i++) { const q = (i / 11) * 2.2; put(g, 69 - Math.round(Math.sin(q) * 2) - Math.round(i * 0.35), y + 3 + i, i > 9 ? "W" : i % 2 ? "1" : "2"), put(g, 70 - Math.round(Math.sin(q) * 2) - Math.round(i * 0.35), y + 3 + i, i < 9 ? "4" : "."); }
  for (let i = 0; i < 16; i++) put(g, 72 + i, y, i > 13 ? "W" : i % 4 === 1 ? "1" : "2"), i < 10 && put(g, 72 + i, y + 1, "4");
  return done(g, [14, y]);
}
function pileBunker(fist) {
  const g = blank(46, 20), y = 10;
  stamp(g, 0, 4, fist.rows);
  // 팔뚝 위 굵은 쇠 실린더 (화약 고리 셋 · 증기 구멍) + 앞으로 튀어나온 굵은 말뚝
  for (let x = 2; x < 26; x++) for (let dy = -9; dy <= -4; dy++) put(g, x, y + dy, dy === -9 ? "2" : dy === -4 ? "5" : x % 7 === 3 ? "y" : dy < -6 ? "3" : "4");
  for (const bx of [6, 13, 20]) for (let dy = -9; dy <= -4; dy++) put(g, bx, y + dy, dy % 2 ? "z" : "y");
  put(g, 24, y - 7, "R"), put(g, 24, y - 6, "q");
  for (let x = 26; x < 40; x++) for (let dy = -8; dy <= -5; dy++) put(g, x, y + dy, dy === -8 ? "1" : dy === -5 ? "4" : "2");
  stamp(g, 40, y - 8, ["1W.", "222W", "333.", "4.."]);
  return done(g, [6, y]);
}
function pelletBow(bow) {
  const g = blank(24, 46);
  stamp(g, 4, 3, bow.rows);
  // 시위 가운데 가죽 탄알 주머니 + 쥔 곳 아래 매단 돌 탄알 주머니
  const mid = Math.floor((bow.rows.length + 6) / 2);
  stamp(g, 3, mid - 2, [".ab", "a3b", "a4b", ".ab"]);
  stamp(g, 13, mid + 6, [".dc.", "dccd", "c3dc", ".cd."]);
  return done(g, [15, mid]);
}
function stoneXbow(xb) {
  const g = blank(40, 28), y = 16;
  stamp(g, 0, y - 8, xb.rows);
  // 시위에 건 둥근 돌 탄 (볼트 홈 대신 숟가락 받침)
  stamp(g, 9, y - 3, ["y.....y", ".zyyyz."]);
  stamp(g, 10, y - 8, [".333.", "32223", "3W224", "33244", ".444."]);
  return done(g, [7, y]);
}
function shotHammer() {
  const g = blank(42, 22), y = 11;
  // 짧은 쇠 손잡이 고리 · 사슬 두 마디 · 무거운 쇠 포환 (손잡이로 돌려 던진다)
  stamp(g, 0, y - 3, [".yzy.", "y...y", "z...z", "y...y", ".yzy."]);
  for (let x = 5; x < 20; x++) put(g, x, y, x % 3 ? "3" : "2"), x % 3 === 0 && put(g, x, y - 1, "4");
  for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const r = Math.hypot(dx, dy); if (r > 8.4) continue; put(g, 29 + dx, y + dy, r > 7.6 ? "5" : dx + dy < -7 ? "W" : dx + dy < -2 ? "1" : dx + dy < 4 ? "2" : dx + dy < 9 ? "3" : "4"); }
  return done(g, [2, y]);
}
function anvilHammer() {
  const g = blank(70, 30), y = 15;
  shaft(g, 0, y, 52), wrap(g, 6, y, 9);
  // 모루 모양 머리: 위는 넓은 평판, 앞으로 뾰족한 뿔, 허리는 잘록, 아래는 받침 — 룬 하나
  stamp(g, 50, y - 11, [
    "1111111111111.....",
    "22222222222222111W",
    "2222222222222222..",
    "4333333333333.....",
    "..4333333334......",
    "...43333334.......",
    "...43333334.......",
    "..433333333344....",
    ".43333333333334...",
    "4444444444444444..",
  ]);
  stamp(g, 56, y - 8, ["B.B", ".v.", "B.B"]);
  return done(g, [10, y]);
}
function gavel() {
  const g = blank(56, 24), y = 12;
  // 반들반들한 짙은 나무 손잡이 · 금테 두른 둥근 통 머리 · 머리 옆에 새긴 법전 무늬
  for (let x = 0; x < 34; x++) put(g, x, y - 1, x % 8 === 3 ? "e" : "f"), put(g, x, y, "d"), put(g, x, y + 1, "c");
  stamp(g, 0, y - 2, ["x.", "yz", "zy", "x."]);
  for (let i = 0; i < 18; i++) for (let dy = -9; dy <= 9; dy++) {
    const edge = i < 2 || i > 15, band = i === 3 || i === 14;
    put(g, 34 + i, y + dy, band ? (dy % 2 ? "x" : "y") : edge ? (Math.abs(dy) === 9 ? "c" : dy < -4 ? "e" : "f") : Math.abs(dy) === 9 ? "c" : dy < -5 ? "e" : dy < 4 ? "f" : "d");
  }
  stamp(g, 40, y - 4, ["kkkkk", "klllk", "kmlmk", "klllk", "kkkkk"]);
  return done(g, [5, y]);
}
function forgeHammer() {
  const g = blank(56, 24), y = 12;
  for (let x = 0; x < 38; x++) put(g, x, y - 1, x % 6 === 2 ? "c" : "d"), put(g, x, y, x % 9 === 4 ? "n" : "c"), put(g, x, y + 1, "d");
  wrap(g, 2, y, 9);
  // 대장장이 망치: 한쪽은 평평한 달군 면 (쇳물빛), 반대쪽은 뾰족한 펴는 쐐기
  head(g, 38, y, 12, 14, { m: { W: "O", 1: "o" }, bands: [6] });
  for (let dy = -7; dy <= 6; dy++) put(g, 49, y + dy, Math.abs(dy) > 5 ? "n" : dy % 2 ? "O" : "o");
  stamp(g, 32, y - 5, ["..23", ".234", "2344", ".234", "..23"].map((r) => r));
  for (const [x, yy] of [[52, y - 6], [53, y + 2], [51, y + 8]]) put(g, x, yy, "O");
  return done(g, [7, y]);
}
function stormHammer() {
  const g = blank(62, 30), y = 15;
  for (let x = 0; x < 44; x++) put(g, x, y - 1, x % 2 ? "h" : "T"), put(g, x, y, x % 3 ? "t" : "h"), put(g, x, y + 1, "h");
  wrap(g, 6, y, 8);
  head(g, 42, y, 14, 18, { m: { W: "T", 1: "T", 2: "t", 3: "t", 4: "h", 5: "h" }, bands: [4, 9] });
  // 머리를 감싸 도는 바람 고리 둘
  for (let a = 0; a < 40; a++) { const q = (a / 40) * Math.PI * 2; put(g, 49 + Math.round(Math.cos(q) * 11), y + Math.round(Math.sin(q) * 4) - 11, a % 3 ? "T" : "."), put(g, 49 + Math.round(Math.cos(q) * 11), y + Math.round(Math.sin(q) * 4) + 11, a % 3 === 1 ? "t" : "."); }
  return done(g, [10, y]);
}

export function row07(PT) {
  const R = {};
  const F = (k, name, grip, hits, sp, grid, o) => (R[k] = { name, cls: o.cls ?? "new", grip, hits, sp, grid, ...o });
  F("W07+W07", "공성 메", "pole", ["two.2", "two.1", "two.2"], "quakeTriple", siegeMaul, {
    desc: "통나무만 한 쇠 머리에 쇠 띠 셋을 두른 거대한 메. 크게 내려찍고 → 옆으로 크게 휘두르고 → 다시 크게 내려찍는다. 특수 「지진 삼연타」: 세 번 내려찍을수록 땅 울림이 넓고 세지며, 셋째에는 둘레 땅에서 바위가 솟아 적들을 띄운다",
  });
  F("W07+W08", "루체른 해머", "pole", ["halb.2", "halb.1", "thrust.1"], "lucerneVault", lucerne, {
    desc: "위로 세 갈래 발톱 망치, 아래로 휜 갈고리, 앞으로 긴 송곳을 단 장대 망치. 머리 위에서 내려찍고 → 걸어서 몸 쪽으로 끌어내리고 → 한 발 더 디디며 위로 찌른다. 특수 「장대 넘기」: 망치를 앞 땅에 짚고 장대처럼 몸을 날려 앞 적 머리 위를 넘고, 적 뒤에 내려서며 발톱 망치로 등을 내려찍는다",
  });
  F("W07+W10", "파일 벙커", "claw", ["quick.0", "quick.1", "fin.lunge"], "pileBunker", () => pileBunker(PT.fist), {
    desc: "팔뚝 위에 화약 고리 두른 쇠 실린더를 차고 굵은 말뚝을 내민 주먹 무기. 짧게 내지르고 → 다시 내지르고 → 몸을 던져 깊게 찌른다. 특수 「말뚝 박기」: 0.5초 동안 실린더에 화약을 채운 뒤 앞 적에 주먹을 대고 말뚝을 터뜨려 박는다 — 줄지은 적을 모두 꿰뚫어 멀리 날리고, 나는 반동으로 뒤로 밀린다",
  });
  F("W07+W11", "탄궁", "bow", ["bow.0", "bow.1", "bow.0"], "pelletBarrage", () => pelletBow(PT.bow), {
    kind: "shot", base: "W11", shot: "sling",
    desc: "시위 가운데 가죽 주머니로 돌 탄알을 튕겨 쏘는 활. 어깨에 대고 쏘고 → 반걸음 물러나 쏘고 → 다시 쏜다 — 쏠 때마다 화살 대신 무거운 돌 탄이 날아간다. 특수 「탄알 비」: 1초 동안 돌 탄 여덟 발을 낮게 튕겨 쏘아 땅에 한 번씩 튀며 적의 다리를 치고 (맞은 적은 잠시 비틀거린다), 마지막 큰 탄이 크게 밀어낸다",
  });
  F("W07+W12", "투석 쇠뇌", "bow", ["bow.3", "bow.0", "bow.3"], "boulderShot", () => stoneXbow(PT.xbow), {
    kind: "shot", base: "W12", shot: "sling",
    desc: "볼트 홈 대신 숟가락 받침에 둥근 돌을 거는 쇠뇌. 무릎 꿇고 쏘고 → 어깨에 대고 쏘고 → 다시 무릎 꿇고 쏜다 — 쏠 때마다 볼트 대신 무거운 돌 탄이 날아간다. 특수 「바위 탄」: 큰 바위를 높이 쏘아 앞 땅에 떨어뜨리면 둘레를 울리고, 바위가 앞으로 굴러가며 지나는 적을 깔아뭉갠다",
  });
  F("W07+W13", "포환 망치", "1h", ["meteor.0", "meteor.1", "meteor.2"], "hammerThrow", shotHammer, {
    desc: "쇠 손잡이 고리에 사슬 두 마디로 무거운 쇠 포환을 단 던지는 망치. 짧게 휘둘러 치고 → 크게 돌려 치고 → 머리 위로 돌려 내려친다. 특수 「포환 던지기」: 제자리에서 세 바퀴 점점 빠르게 돌며 둘레를 치고, 놓아 던진 포환이 멀리 떨어져 땅을 울린 뒤 굴러 손으로 돌아온다",
  });
  F("W07+W14", "모루 망치", "pole", ["two.2", "fin.cast", "two.0"], "anvilDrop", anvilHammer, {
    el: "arcane", shot: "arcane",
    desc: "머리가 룬 새긴 모루 모양인 무거운 망치. 크게 내려찍고 → 끝에서 마력탄을 쏘고 → 크게 옆으로 휘두른다. 특수 「모루 낙하」: 망치를 들어 올리면 앞 적 머리 위로 보랏빛 모루가 떨어져 내리꽂히고 (크게 기절), 떨어진 모루가 둘레 땅을 울려 다른 적도 친다",
  });
  F("W07+W15", "재판봉", "1h", ["two.2", "fin.pages", "two.2"], "gavelOrder", gavel, {
    el: "arcane", shot: "pages",
    desc: "금테 두른 둥근 통 머리 옆에 법전 무늬를 새긴 큰 재판봉. 내려치고 → 책장을 부채꼴로 날리고 → 다시 내려친다. 특수 「정숙」: 땅을 세 번 내려칠 때마다 빛 고리가 점점 넓게 퍼져 둘레 적을 치고, 셋째 고리에 닿은 적은 모두 1.5초 동안 굳어 움직이지 못한다",
  });
  F("W07+B01", "대장간 망치", "1h", ["two.2", "axe.0", "two.2"], "forgeStrike", forgeHammer, {
    el: "fire",
    desc: "한쪽 면은 쇳물빛으로 달아오르고 반대쪽은 뾰족한 쐐기인 대장장이 망치. 크게 내려치고 → 어깨 너머로 내려찍고 → 다시 크게 내려친다. 특수 「담금질」: 앞을 모루 삼아 세 번 두드릴 때마다 불똥 부채가 앞으로 튀어 적을 태우고, 넷째에 달군 망치로 크게 내려쳐 불꽃을 터뜨린다",
  });
  F("W07+B10", "폭풍 망치", "pole", ["two.2", "fin.leap", "two.1"], "vacuumSlam", stormHammer, {
    el: "wind",
    desc: "머리를 감싸 바람 고리 둘이 도는 폭풍빛 망치. 크게 내려찍고 → 뛰어올라 내려찍고 → 크게 옆으로 휘두른다. 특수 「진공 강타」: 뛰어올라 내려찍어 바람 고리를 터뜨려 둘레 적을 멀리 밀어내고, 곧 고리가 거꾸로 빨아들여 모인 적들을 한 번 더 내려찍는다",
  });
  return R;
}
