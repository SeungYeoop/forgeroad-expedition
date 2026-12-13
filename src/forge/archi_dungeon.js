// 길드 던전 네 가지 + 승급 결투장 (2026-11-30) — 작은 구역(가로 320칸 · 입구 줄 600)
//   옛 지하 묘지(벽돌) · 가라앉은 예배당(돌 · 물) · 버려진 쇠광맥(나무 버팀 · 승강기) · 짐승 굴(깎은 자연 동굴)
//   공통: 왼쪽 입구 → 아래로 내려가 굽이굽이(갈림길 · 보물방 · 쉼터 · 비밀) → 오른쪽 주인 방 → 오른쪽 출구
//   방마다 속이 다르다 (기둥 · 구덩이 다리 · 발코니 · 물 · 무너진 바닥 · 석관 · 사슬 · 계단)
import { rng } from "./noise.js";
import { cavefield, ledges } from "./cavefield.js";

const EN = 600;
const hashS = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
// 방 하나: [x0, x1) 바닥 f, 높이 h
function tools(K, T, seed) {
  const R = rng(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pr = (x, f, i = 0) => K.prop(x, f, T.props[(i + ri(0, 9)) % T.props.length]);
  const ledge = (a, b, f, side) => { K.rock(a, f, b, f + 2); for (let k = 0; k < 2; k++) { const c = 3 * (k + 1); side < 0 ? K.rock(a, f + 2 + k, b - c, f + 3 + k) : side > 0 ? K.rock(a + c, f + 2 + k, b, f + 3 + k) : k === 0 && K.rock(a + 2, f + 2, b - 2, f + 3); } };
  const room = (x0, x1, f, h, kind, role, o = {}) => {
    const w = x1 - x0, cx = (x0 + x1) >> 1, top = f - h;
    K.air(x0, top, x1, f), K.wall(x0, top, x1, f, o.wall ?? T.wall);
    T.mat && K.mat(x0 - 3, top - 3, x1 + 3, f + 3, T.mat);
    role && K.tag(x0, top, x1, f, role, o.ex);
    K.struct(o.name ?? kind, role ?? "pass", x0, top, x1, f);
    switch (kind) {
      case "pillars": for (let x = x0 + ri(7, 10); x < x1 - 6; x += ri(12, 17)) (K.wall(x, top + 3, x + 2, f, "stem"), K.wall(x - 1, top + 2, x + 3, top + 3, "stem"), K.rock(x - 1, top, x + 3, top + 2 + ri(0, 1))); pr(cx, f); break;
      case "pit": { const a = x0 + Math.round(w * 0.28), b = x1 - Math.round(w * 0.28), d = 9; K.air(a, f, b, f + d), K.wall(a, f, b, f + d, T.wall), T.mat && K.mat(a - 3, f, b + 3, f + d + 3, T.mat); const m = (a + b) >> 1; K.crumble(a, m - 3, f), K.crumble(m + 3, b, f), K.rock(m - 3, f, m + 3, f + d); K.ladder(a + 2, f, f + d), K.ladder(b - 3, f, f + d); pr(m - 8, f + d, 1); break; }
      case "balcony": ledge(x0, x0 + Math.round(w * 0.24), f - 9, -1), ledge(x1 - Math.round(w * 0.24), x1, f - 9, 1), h > 27 && ledge(cx - 9, cx + 9, f - 18, 0), pr(cx - 6, f), pr(x0 + 4, f - 9, 2); break;
      case "cistern": { const a = x0 + 7, b = x1 - 7, d = 11; K.air(a, f, b, f + d), K.water(a, f + 1, b, f + d), K.wall(a, f, b, f + d, T.wall), T.mat && K.mat(a - 3, f, b + 3, f + d + 3, T.mat); for (let x = a + 5; x < b - 6; x += ri(9, 13)) K.rock(x, f, x + 4, f + d); pr(x0 + 3, f); break; }
      case "coffins": for (let x = x0 + 6, i = 0; x < x1 - 9; x += ri(13, 18), i++) { const t = 2 + (i % 3); K.rock(x, f - t, x + 7, f), K.wall(x + 1, f - t - 7, x + 6, f - t, "wood"), K.prop(x + 3, f - t, i % 2 ? "p_skulls" : "p_bones"); } break;
      case "collapse": for (let k = 0; k < 4; k++) { const x = x0 + 4 + Math.round((w - 12) * R()), t = ri(1, 4); K.rock(x, f - t, x + ri(4, 8), f); K.rock(x - 3, top, x + ri(3, 9), top + ri(2, 5)); } K.prop(cx, f, "p_rubble"); break;
      case "steps": { const n = 4, s = Math.floor(w / (n + 1)); for (let i = 1; i <= n; i++) K.rock(o.down ? x0 : x0 + i * s, f - (o.down ? (n - i + 1) : i) * 2, o.down ? x0 + (n - i + 1) * s : x1, f); pr(o.down ? x1 - 5 : x0 + 4, f); break; }
      case "vault": for (const u of w > 34 ? [0.28, 0.72] : [0.5]) { const p = x0 + Math.round(w * u); K.rock(p - 4, f - 2, p + 4, f); pr(p - 7, f); } K.prop(cx, f, "p_crates"); break;
      case "shrine": K.wall(cx - 9, top + 4, cx - 7, f, "stem"), K.wall(cx + 7, top + 4, cx + 9, f, "stem"), K.heal(cx - 4, cx + 4, f - 3, f), K.prop(x0 + 4, f, "p_lamp"), K.prop(x1 - 5, f, "p_lamp"); break;
      case "chains": for (let x = x0 + 8, i = 0; x < x1 - 8; x += ri(11, 15), i++) (K.rope(x, top, f - 6 - (i % 3) * 3), K.prop(x + 4, f, "p_chain")); ledge(x1 - 11, x1, f - 12, 1); break;
      case "bridge": { const y = f - 12; K.plank(x0 + 4, x1 - 4, y), K.ladder(x0 + 3, y, f), K.crumble(cx - 6, cx + 6, f - 21 > top + 4 ? f - 21 : y - 5); pr(cx + 8, f); K.prop(cx - 10, f, "p_rubble"); break; }
      case "alcoves": for (const [u, t] of [[0.06, 8], [0.36, 13], [0.66, 8]]) { const a = x0 + Math.round(w * u); ledge(a, a + 10, f - t, 0), K.wall(a, f - t - 8, a + 10, f - t, "wood"), K.prop(a + 5, f - t, "p_bones"); } break;
      case "forge": K.rock(cx - 8, f - 3, cx + 8, f), K.prop(cx, f - 3, "p_anvil"), K.prop(x0 + 4, f, "p_brazier"), K.prop(x1 - 5, f, "p_cart"), K.wall(cx - 12, top + 5, cx - 10, f, "stem"), K.wall(cx + 10, top + 5, cx + 12, f, "stem"); break;
    }
    return { x0, x1, f, h, top, cx };
  };
  const hall = (x0, x1, f, h = 12) => (K.hall(x0, x1, f, h), K.wall(x0, f - h, x1, f, T.wall), T.mat && K.mat(x0 - 2, f - h - 3, x1 + 2, f + 3, T.mat));
  const shaft = (x, fu, fd, how, w = 9) => {
    K.air(x - (w >> 1), fu, x + w - (w >> 1), fd), K.wall(x - (w >> 1), fu - 2, x + w - (w >> 1), fd, T.wall), T.mat && K.mat(x - (w >> 1) - 3, fu, x + w - (w >> 1) + 3, fd + 2, T.mat);
    if (how === "ladder") K.ladder(x, fu, fd);
    else if (how === "rope") K.rope(x, fu - 8, fd);
    else if (how === "vine") K.vine(x - 1, x + 2, fu - 4, fd);
    else if (how === "lift") K.lift(x - 3, x + 3, fu, fd);
    else if (how === "crumble") (K.crumble(x - (w >> 1), x + w - (w >> 1), fu), K.ladder(x + (w >> 1) - 1, fu, fd));
  };
  // 주인 방: 넓은 홀 + 발코니 + 기둥 (이름표 lair)
  const lair = (x0, x1, f, h, name) => { room(x0, x1, f, h, "", "sanctum", { name, ex: { lair: 1 } }); const cx = (x0 + x1) >> 1; for (let x = x0 + 9; x < x1 - 8; x += 14) K.wall(x, f - h + 4, x + 3, f, "stem"); K.rock(x0 + 4, f - h, x0 + 12, f - h + 3), K.rock(x1 - 12, f - h, x1 - 4, f - h + 3); ledge(x0, x0 + 13, f - 10, -1), ledge(x1 - 13, x1, f - 10, 1), ledge(x0, x0 + 7, f - 20, -1), ledge(x1 - 7, x1, f - 20, 1); K.prop(cx - 22, f, "p_brazier"), K.prop(cx + 22, f, "p_brazier"), K.prop(cx - 8, f, "p_skulls"), K.prop(cx + 30, f, "p_bones"); };
  return { R, ri, pr, ledge, room, hall, shaft, lair };
}
// ── 1. 옛 지하 묘지 ──
function crypt(K) {
  const T = { wall: "brick", mat: "brick", props: ["p_bones", "p_skulls", "p_lamp", "p_rubble", "p_banner"] }, t = tools(K, T, 0xc1a1);
  t.hall(0, 26, EN, 13);
  t.room(22, 66, EN, 24, "pillars", "arena", { name: "묘지 문간" });
  t.room(72, 108, EN - 4, 20, "coffins", null, { name: "석관 회랑" }), t.hall(64, 74, EN, 10), K.rock(72, EN - 4, 74, EN), t.hall(66, 73, EN - 0, 10);
  t.room(116, 150, EN - 4, 30, "balcony", "arena", { name: "울음 홀" }), t.hall(106, 118, EN - 4, 10);
  t.room(158, 184, EN - 16, 18, "vault", "treasure", { name: "봉헌 금고" }), t.hall(148, 160, EN - 16, 9), K.ladder(147, EN - 16, EN - 4);
  // 아래 1층
  t.shaft(44, EN, EN + 40, "ladder"), t.shaft(133, EN - 4, EN + 40, "crumble", 11);
  t.room(10, 58, EN + 40, 22, "collapse", "arena", { name: "무너진 납골당" });
  t.room(64, 96, EN + 40, 17, "coffins", null, { name: "기사의 무덤" }), t.hall(56, 66, EN + 40, 9);
  t.room(104, 146, EN + 40, 26, "pit", "arena", { name: "뼈 구덩이" }), t.hall(94, 106, EN + 40, 10);
  t.room(154, 192, EN + 36, 22, "alcoves", "arena", { name: "벽감 방" }), t.hall(144, 156, EN + 40, 10), K.rock(152, EN + 36, 156, EN + 40);
  t.room(200, 222, EN + 36, 16, "shrine", "rest", { name: "촛불 사당" }), t.hall(190, 202, EN + 36, 9);
  // 아래 2층
  t.shaft(26, EN + 40, EN + 82, "rope"), t.shaft(174, EN + 36, EN + 82, "ladder");
  t.room(6, 48, EN + 82, 24, "cistern", "arena", { name: "검은 물 묘실" });
  t.room(56, 92, EN + 82, 28, "chains", "arena", { name: "사슬 방" }), t.hall(46, 58, EN + 82, 10);
  t.room(100, 124, EN + 78, 15, "vault", "treasure", { name: "왕자의 무덤" }), t.hall(90, 102, EN + 82, 9), K.rock(99, EN + 78, 102, EN + 82);
  t.room(134, 190, EN + 82, 32, "pillars", "arena", { name: "죽은 왕들의 홀" }), t.hall(122, 136, EN + 78, 9), K.rock(132, EN + 80, 136, EN + 82);
  t.room(198, 236, EN + 82, 20, "steps", null, { name: "올라가는 계단" }), t.hall(188, 200, EN + 82, 10);
  t.shaft(242, EN + 24, EN + 74, "lift"), t.hall(234, 248, EN + 74, 10);
  t.room(222, 262, EN + 24, 18, "coffins", "arena", { name: "문지기 무덤" });
  t.shaft(228, EN, EN + 24, "ladder");
  t.lair(206, 296, EN, 42, "납골당의 주인");
  t.hall(294, 320, EN, 13);
  K.crack(252, EN + 62, 255, EN + 74), t.room(255, 280, EN + 74, 14, "vault", "treasure", { name: "숨은 금고" });
}
// ── 2. 가라앉은 예배당 ──
function chapel(K) {
  const T = { wall: "brick", mat: "brick", props: ["p_lamp", "p_banner", "p_rubble", "p_crates", "p_brazier"] }, t = tools(K, T, 0xc4a9);
  t.hall(0, 20, EN, 14);
  t.room(16, 74, EN, 36, "balcony", "arena", { name: "큰 신도석" });
  t.room(80, 110, EN + 4, 20, "steps", null, { name: "성가대 계단", down: 1 }), t.hall(72, 82, EN, 11), K.rock(78, EN, 80, EN + 4);
  t.room(118, 166, EN + 4, 28, "cistern", "arena", { name: "잠긴 세례당" }), t.hall(108, 120, EN + 4, 11);
  t.room(174, 196, EN - 4, 16, "shrine", "rest", { name: "기도실" }), t.hall(164, 176, EN + 4, 10), K.rock(172, EN - 4, 176, EN + 4), K.rock(169, EN, 172, EN + 4);
  t.room(80, 120, EN - 36, 20, "alcoves", "arena", { name: "종루 밑" }), t.shaft(62, EN - 36, EN, "ladder"), t.hall(56, 82, EN - 36, 10);
  t.room(128, 156, EN - 40, 16, "vault", "treasure", { name: "성물고" }), t.hall(118, 130, EN - 36, 10), K.rock(126, EN - 40, 130, EN - 36);
  t.room(164, 194, EN - 40, 22, "chains", null, { name: "종 사슬 방" }), t.hall(154, 166, EN - 40, 9), t.shaft(188, EN - 40, EN - 4, "rope");
  t.shaft(30, EN, EN + 44, "lift"), t.shaft(142, EN + 15, EN + 46, "ladder");
  t.room(8, 60, EN + 44, 26, "pit", "arena", { name: "무너진 회랑" });
  t.room(68, 104, EN + 44, 18, "pillars", null, { name: "서고 터" }), t.hall(58, 70, EN + 44, 10);
  t.room(112, 168, EN + 46, 24, "bridge", "arena", { name: "물 위 다리" }), t.hall(102, 114, EN + 44, 10), K.rock(110, EN + 44, 112, EN + 46);
  t.room(176, 200, EN + 42, 15, "vault", "treasure", { name: "봉헌함 방" }), t.hall(166, 178, EN + 46, 9), K.rock(174, EN + 42, 178, EN + 46);
  t.shaft(86, EN + 44, EN + 88, "vine"), t.shaft(152, EN + 46, EN + 88, "crumble", 11);
  t.room(30, 76, EN + 88, 24, "cistern", "arena", { name: "지하 저수조" });
  t.room(82, 130, EN + 88, 30, "balcony", "arena", { name: "숨은 예배당" }), t.hall(74, 84, EN + 88, 10);
  t.room(138, 178, EN + 88, 20, "collapse", "arena", { name: "부러진 기둥 방" }), t.hall(128, 140, EN + 88, 11);
  t.room(186, 226, EN + 84, 22, "forge", null, { name: "종 만드는 곳" }), t.hall(176, 188, EN + 88, 10), K.rock(184, EN + 84, 188, EN + 88);
  t.shaft(232, EN + 34, EN + 84, "lift"), t.hall(224, 238, EN + 84, 10);
  t.room(214, 258, EN + 34, 20, "pillars", "arena", { name: "수도원장의 방" });
  t.shaft(222, EN, EN + 34, "ladder");
  t.lair(204, 298, EN, 46, "예배당의 주인");
  t.hall(296, 320, EN, 13);
  K.crack(258, EN + 24, 261, EN + 34), t.room(261, 284, EN + 34, 14, "vault", "treasure", { name: "사제의 은닉처" });
}
// ── 3. 버려진 쇠광맥 ──
function mine(K) {
  const T = { wall: "wood", mat: null, props: ["p_cart", "p_crates", "p_lamp", "p_ore", "p_rubble", "p_drill"] }, t = tools(K, T, 0x31fe);
  t.hall(0, 30, EN, 11);
  t.room(26, 60, EN, 18, "forge", null, { name: "갱구 작업장" });
  t.room(68, 124, EN - 6, 24, "bridge", "arena", { name: "광차 다리" }), t.hall(58, 70, EN, 10), K.rock(66, EN - 3, 70, EN), K.rock(68, EN - 6, 70, EN - 3);
  t.room(132, 160, EN - 6, 16, "collapse", null, { name: "막힌 갱" }), t.hall(122, 134, EN - 6, 9);
  t.room(168, 194, EN - 2, 18, "shrine", "rest", { name: "광부 쉼터" }), t.hall(158, 170, EN - 6, 9), K.air(166, EN - 12, 170, EN - 2);
  t.room(60, 100, EN - 44, 18, "alcoves", "arena", { name: "위 광맥" }), t.shaft(84, EN - 44, EN - 30, "ladder");
  t.room(108, 134, EN - 48, 14, "vault", "treasure", { name: "감독관 금고" }), t.hall(98, 110, EN - 44, 9), K.rock(106, EN - 48, 110, EN - 44);
  t.shaft(40, EN, EN + 38, "lift"), t.shaft(146, EN - 6, EN + 38, "ladder");
  t.room(6, 56, EN + 38, 20, "chains", "arena", { name: "승강기 바닥" });
  t.room(64, 110, EN + 42, 26, "pit", "arena", { name: "함몰 구덩이" }), t.hall(54, 66, EN + 38, 10), K.air(62, EN + 32, 66, EN + 42);
  t.room(118, 158, EN + 38, 18, "steps", null, { name: "비탈 갱" }), t.hall(108, 120, EN + 42, 10), K.rock(116, EN + 40, 120, EN + 42);
  t.room(166, 198, EN + 30, 20, "pillars", "arena", { name: "버팀목 방" }), t.hall(156, 168, EN + 30, 10);
  t.shaft(20, EN + 38, EN + 78, "rope"), t.shaft(88, EN + 51, EN + 80, "ladder"), t.shaft(184, EN + 30, EN + 78, "ladder");
  t.room(8, 50, EN + 78, 22, "cistern", "arena", { name: "물 찬 갱" });
  t.room(58, 112, EN + 80, 22, "collapse", "arena", { name: "웜이 지나간 굴" }), t.hall(48, 60, EN + 78, 10), K.rock(56, EN + 78, 58, EN + 80);
  t.room(120, 144, EN + 76, 15, "vault", "treasure", { name: "은맥 창고" }), t.hall(110, 122, EN + 80, 10), K.rock(118, EN + 76, 122, EN + 80);
  t.room(152, 204, EN + 78, 28, "balcony", "arena", { name: "큰 채굴장" }), t.hall(142, 154, EN + 76, 10), K.rock(150, EN + 76, 152, EN + 78);
  t.room(212, 240, EN + 78, 18, "forge", null, { name: "녹은 쇠 방" }), t.hall(202, 214, EN + 78, 11);
  t.shaft(246, EN + 30, EN + 78, "lift"), t.hall(238, 252, EN + 78, 10);
  t.room(226, 264, EN + 30, 18, "alcoves", "arena", { name: "마지막 막장" });
  t.shaft(232, EN, EN + 30, "ladder");
  t.lair(208, 294, EN, 38, "광맥의 주인");
  t.hall(292, 320, EN, 12);
  K.crack(264, EN + 20, 267, EN + 30), t.room(267, 288, EN + 30, 13, "vault", "treasure", { name: "묻힌 짐수레" });
}
// ── 4. 짐승 굴 (깎은 자연 동굴) ──
function den(K) {
  const rooms = [
    { x: 24, y: 588, rx: 26, ry: 15, f: EN, s: 3 }, { x: 72, y: 582, rx: 24, ry: 20, f: EN - 2, s: 7 }, { x: 122, y: 576, rx: 26, ry: 18, f: EN - 8, s: 9, pool: 9 }, { x: 170, y: 570, rx: 22, ry: 16, f: EN - 16, s: 13 },
    { x: 96, y: 546, rx: 20, ry: 12, f: EN - 44, s: 17 }, { x: 150, y: 540, rx: 18, ry: 11, f: EN - 50, s: 19 },
    { x: 34, y: 628, rx: 28, ry: 17, f: EN + 40, s: 23 }, { x: 88, y: 630, rx: 22, ry: 15, f: EN + 42, s: 27 }, { x: 138, y: 634, rx: 28, ry: 19, f: EN + 48, s: 31, pool: 11, poolD: 8 }, { x: 188, y: 626, rx: 18, ry: 13, f: EN + 36, s: 37 },
    { x: 28, y: 672, rx: 24, ry: 15, f: EN + 84, s: 41, pool: 8 }, { x: 78, y: 676, rx: 26, ry: 18, f: EN + 90, s: 43 }, { x: 132, y: 682, rx: 24, ry: 16, f: EN + 94, s: 47 }, { x: 184, y: 674, rx: 30, ry: 22, f: EN + 92, s: 53 }, { x: 234, y: 664, rx: 18, ry: 14, f: EN + 76, s: 59 },
    { x: 244, y: 626, rx: 20, ry: 13, f: EN + 36, s: 61 }, { x: 252, y: 576, rx: 46, ry: 30, f: EN, s: 67, head: 14 }, { x: 306, y: 590, rx: 16, ry: 13, f: EN, s: 71 },
  ];
  const tunnels = [
    { p: [[0, 594], [30, 594]], r: 7 }, { p: [[40, 592], [60, 590]], r: 7 }, { p: [[84, 590], [108, 584]], r: 6 }, { p: [[140, 580], [156, 576]], r: 6, s: 5 }, { p: [[78, 568], [90, 550]], r: 6, s: 8 }, { p: [[110, 548], [138, 544]], r: 5 },
    { p: [[26, 598], [20, 612], [28, 626]], r: 6, s: 14 }, { p: [[52, 632], [72, 634]], r: 6 }, { p: [[104, 634], [118, 638]], r: 6 }, { p: [[158, 636], [174, 630]], r: 6, s: 4 }, { p: [[122, 590], [132, 608], [138, 622]], r: 6, s: 22 },
    { p: [[36, 638], [26, 654], [28, 668]], r: 6, s: 18 }, { p: [[44, 678], [62, 682]], r: 6 }, { p: [[98, 684], [114, 688]], r: 6 }, { p: [[150, 688], [164, 686]], r: 7 }, { p: [[204, 682], [222, 672]], r: 6, s: 6 }, { p: [[186, 634], [190, 650], [186, 662]], r: 6, s: 25 },
    { p: [[238, 660], [246, 646], [244, 632]], r: 6, s: 28 }, { p: [[240, 622], [232, 608], [230, 594]], r: 6, s: 33 }, { p: [[290, 594], [320, 594]], r: 7 },
  ];
  cavefield(K, { rooms, tunnels, smooth: 3 });
  for (const c of rooms) K.wall(c.x - c.rx - 4, c.y - c.ry - 4, c.x + c.rx + 4, c.f + 10, "rock");
  for (const t of tunnels) for (const [x, y] of t.p) K.wall(x - 10, y - 10, x + 10, y + 10, "rock");
  // 높은 방의 바위 턱 (한 번 뛰기 간격)
  for (const i of [1, 2, 6, 8, 11, 13]) ledges(K, rooms[i], { gap: 8, w: 15 + (i % 3) * 3, top: 12 });
  // 세로 길: 덩굴 · 밧줄 · 사다리 (다 다르게)
  for (const [x, a, b] of [[90, EN - 44, EN - 2], [22, EN, EN + 40], [134, EN - 8, EN + 48], [27, EN + 40, EN + 84], [188, EN + 36, EN + 92], [245, EN + 36, EN + 76], [231, EN, EN + 36]]) for (let y = a - 2; y < b; y++) { const w = 4 + ((y * 7 + x) % 5 < 2 ? 1 : 0); K.air(x - w, y, x + w + 1, y + 1); }
  K.vine(88, 91, EN - 48, EN - 4), K.rope(22, EN + 2, EN + 40), K.vine(133, 136, EN - 6, EN + 46), K.ladder(27, EN + 42, EN + 84), K.rope(188, EN + 38, EN + 90), K.ladder(245, EN + 38, EN + 74), K.ladder(231, EN + 1, EN + 35), K.ladder(163, EN - 14, EN - 6);
  const tag = (i, role, name, ex) => { const c = rooms[i]; K.tag(c.x - c.rx, c.y - c.ry, c.x + c.rx, c.f, role, ex), K.struct(name, role, c.x - c.rx, c.y - c.ry, c.x + c.rx, c.f); };
  tag(1, "arena", "뼈 무더기 굴"), tag(3, "rest", "마른 둥지"), tag(5, "treasure", "까치 굴"), tag(6, "arena", "새끼 굴"), tag(8, "arena", "젖은 공동"), tag(9, "treasure", "먹이 창고"), tag(11, "arena", "긁힌 방"), tag(13, "arena", "큰 잠자리"), tag(14, "rest", "찬 샘"), tag(15, "arena", "파수 굴"), tag(16, "sanctum", "굴의 주인", { lair: 1 });
  for (const [i, k] of [[0, "p_bones"], [1, "p_skulls"], [4, "p_bones"], [5, "p_crates"], [6, "p_bones"], [9, "p_crates"], [11, "p_skulls"], [13, "p_bones"], [15, "p_rubble"], [16, "p_skulls"], [16, "p_bones"]]) K.prop(rooms[i].x + (k.length % 5) * 3 - 6, rooms[i].f, k);
  K.heal(rooms[14].x - 4, rooms[14].x + 4, rooms[14].f - 3, rooms[14].f);
}
// ── 승급 결투장: 모래 마당 + 목책 + 두 층 관중석 ──
function duel(K) {
  const f = EN, x0 = 96, x1 = 224;
  K.hall(0, x0, f, 12), K.wall(0, f - 12, x0, f, "wood"), K.hall(x1, 320, f, 12), K.wall(x1, f - 12, 320, f, "wood");
  K.air(x0, f - 50, x1, f), K.wall(x0, f - 50, x1, f, "wood");
  K.mat(x0 - 3, f - 54, x1 + 3, f + 4, "wood");
  for (let x = x0 + 10; x < x1 - 8; x += 18) (K.wall(x, f - 46, x + 3, f, "stem"), K.wall(x - 1, f - 47, x + 4, f - 45, "stem"));
  // 양옆 관중석 (높아서 싸움 자리와 나뉜다)
  for (const [a, b, y] of [[x0, x0 + 28, f - 20], [x1 - 28, x1, f - 20], [x0, x0 + 18, f - 34], [x1 - 18, x1, f - 34]]) { K.rock(a, y, b, y + 2); for (let k = 0; k < 2; k++) a === x0 ? K.rock(a, y + 2 + k, b - 4 * (k + 1), y + 3 + k) : K.rock(a + 4 * (k + 1), y + 2 + k, b, y + 3 + k); }
  for (const x of [x0 + 6, x1 - 6]) K.prop(x, f, "p_brazier");
  for (const x of [x0 + 18, x1 - 18]) K.prop(x, f, "p_rack");
  for (const x of [x0 + 4, x1 - 4]) K.prop(x, f - 34, "p_banner");
  K.tag(x0, f - 50, x1, f, "sanctum", { lair: 1 }), K.struct("결투장", "arena", x0, f - 50, x1, f);
}
// 시험장 (테스트 모드): 끝에서 끝까지 평평한 바닥 위로 하늘까지 트인 빈 자리 — 매트릭스풍 검은 평지 (그림은 testlab.js가 검은 벽 · 검은 땅 + 초록 빛 몇 점으로 덮는다)
function arena(K) {
  const W = K.NX; // 구역 폭 그대로 (zones.js ARENA_W 조각)
  K.air(0, 14, W, EN);
  K.tag(0, EN - 60, W, EN, "sanctum", { lair: 1 }), K.struct("시험장", "arena", 0, EN - 60, W, EN);
}
export const DUNGEON_KIND = ["옛 지하 묘지", "가라앉은 예배당", "버려진 쇠광맥", "짐승 굴"];
export const dungeonKind = (zid) => hashS(zid) % 4;
export function dungeonArchi(z) {
  if (z?.kind !== "dungeon") return null;
  return z.id === "d_arena" ? arena : z.id === "d_duel" ? duel : [crypt, chapel, mine, den][dungeonKind(z.id.slice(2))];
}
