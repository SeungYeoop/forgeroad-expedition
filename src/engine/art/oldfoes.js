// 옛 적·보스 도트 그림 (기본 텍스처 e_* · b_* · px*)
import { PixelCanvas, addSheet, addTex, makeFrames, shade } from "../pixel.js";
import { BOSSES, MONSTERS, frTint } from "../data/monsters.js";

const enemyPose = (A) => ({
    f: A,
    idle: A < 2,
    move: A >= 2 && A < 6,
    wind: A === 6,
    atk: A === 7,
    hurt: A === 8,
    m: A >= 2 && A < 6 ? A - 2 : 0,
    b: A < 2 ? A : A >= 2 && A < 6 ? [0, 1, 0, -1][A - 2] : 0,
  }),
  drawEye = (A, S, T, C = 1052688, E = !0) => {
    (A.rect(S, T, 2, 2, C), E && A.px(S, T, 16777215));
  },
  drawEyeSmall = (A, S, T, C) => {
    (A.rect(S, T, 2, 1, C), A.px(S + 1, T, shade(C, 0.6)));
  };

function drawLegRow(A, S, T, C, E, R) {
  T.forEach((h, m) => {
    const t = S.move ? Math.sin(((S.m + m * 1.5) * Math.PI) / 2) * 2 : 0;
    A.rect(h + Math.round(t), C, 2, E - (m % 2 === 0 && t > 0 ? 1 : 0), R);
  });
}

function drawBodyBlob(A, S, T, C, E, R, h) {
  const m = S.move ? [2, 1, -2, -1][S.m] : 0;
  (A.rect(T - 3 + m, C, 3, E, shade(R, -0.2)),
    A.rect(T - 3 + m, C + E, 4, 2, shade(h, -0.2)),
    A.rect(T + 1 - m, C, 3, E, R),
    A.rect(T + 1 - m, C + E, 4, 2, h));
}

const OLD_ENEMY_ART = {
  slime: {
    w: 24,
    h: 18,
    draw: (A, S, T, C) => {
      const E = S.wind ? 3 : S.atk ? -3 : S.move ? [2, -2, 0, 1][S.m] : S.b,
        R = 9 + E * 0.6,
        h = 6 - E * 0.5,
        m = C - 1 - h;
      (A.ellipse(12, m, R, h, 5816384),
        A.ellipse(12, m + 1, R - 1, h - 1, 4761656),
        A.ellipse(10, m - h * 0.4, R * 0.45, h * 0.3, 9496688),
        A.px(8, m - h * 0.5, 16777215),
        drawEye(A, 13, m - 2),
        drawEye(A, 17, m - 2),
        S.hurt && A.line(13, m - 2, 14, m - 1, 1052688),
        A.rect(14, m + 2, 3, 1, 2777120));
    },
  },
  hound: {
    w: 30,
    h: 20,
    draw: (A, S, T, C) => {
      const E = S.wind ? 3 : 0,
        R = S.atk ? 3 : 0,
        h = C - 9 + E;
      (drawLegRow(A, S, [6, 9, 18, 21], C - 6, 6, 6964264),
        A.ellipse(14 + R / 2, h, 9 + R / 2, 4, 9067060),
        A.ellipse(14, h - 2, 7, 2, 11040842),
        A.line(5, h - 1, 1, h - 5 + S.b, 9067060),
        A.line(5, h, 1, h - 4 + S.b, 6964264));
      const m = 22 + R,
        t = h - 4 + E;
      (A.ellipse(m, t, 4, 3, 9067060),
        A.rect(m + 2, t, 5, 3, 9067060),
        A.rect(m + 6, t, 1, 1, 2101264),
        A.poly(
          [
            [m - 3, t - 2],
            [m - 1, t - 6],
            [m, t - 2],
          ],
          6964264,
        ),
        drawEyeSmall(A, m + 1, t - 1, S.wind || S.atk ? 16728096 : 16764992),
        S.atk && (A.rect(m + 2, t + 3, 5, 1, 16777215), A.rect(m + 3, t + 2, 4, 1, 10493984)));
    },
  },
  goblin: {
    w: 22,
    h: 24,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 10, C - 7, 4, 5915688, 3811866);
      const E = C - 15 + Math.max(0, S.b);
      (A.rect(6, E, 9, 8, 9071162),
        A.rect(6, E + 6, 9, 1, 5913114),
        A.ellipse(11, E - 4, 5, 4, 6987840),
        A.poly(
          [
            [5, E - 5],
            [1, E - 8],
            [7, E - 3],
          ],
          6987840,
        ),
        A.poly(
          [
            [16, E - 5],
            [21, E - 8],
            [15, E - 3],
          ],
          6987840,
        ),
        drawEye(A, 12, E - 5, 16769088, !1),
        A.px(13, E - 5, 1052688),
        A.rect(12, E - 2, 4, 1, 2768912),
        S.wind
          ? (A.line(14, E + 1, 17, E - 6, 6987840), A.circle(17 + (S.f % 2), E - 8, 2, 9077880))
          : S.atk
            ? A.line(14, E + 1, 20, E - 1, 6987840)
            : (A.line(14, E + 1, 16, E + 5, 6987840), A.px(16, E + 7, 9077880)));
    },
  },
  sentry: {
    w: 26,
    h: 30,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 11, C - 8, 5, 9077880, 5919816);
      const E = C - 20 + Math.max(0, S.b);
      (A.rect(7, E, 9, 12, 6972504),
        A.rect(7, E, 9, 2, 10130568),
        A.px(11, E + 4, 12630176),
        A.rect(7, E - 8, 9, 8, 9077880),
        A.rect(7, E - 8, 9, 2, 11051152),
        A.rect(12, E - 5, 4, 1, 1052688),
        A.px(14, E - 5, 16752688),
        A.rect(10, E - 10, 3, 2, 10498080));
      const R = S.atk ? 19 : S.wind ? 14 : 16,
        h = S.wind ? E - 4 : E - 1;
      (A.rect(R, h, 6, 15, 8018490),
        A.rect(R, h, 6, 1, 11040842),
        A.rect(R + 5, h, 1, 15, 5913122),
        A.rect(R + 2, h + 5, 2, 5, 13934656),
        A.rect(R + 1, h + 6, 4, 2, 13934656));
    },
  },
  sporecap: {
    w: 24,
    h: 22,
    draw: (A, S, T, C) => {
      const E = S.wind ? 2 : S.atk ? 3 : 0,
        R = !S.idle;
      if (
        (A.rect(9, C - 9, 6, 8, 14209208),
        A.rect(9, C - 9, 2, 8, 12103832),
        R && (A.rect(8 + (S.m % 2), C - 2, 3, 2, 12103832), A.rect(13 - (S.m % 2), C - 2, 3, 2, 12103832)),
        A.ellipse(12, C - 11, 10 + E, 6 + E / 2, 9058976),
        A.ellipse(12, C - 12, 8 + E, 4, 11030720),
        A.rect(3 - E, C - 10, 18 + E * 2, 2, 6957696),
        [
          [7, -14],
          [13, -16],
          [17, -12],
          [10, -11],
        ].forEach(([h, m]) => A.circle(h, C + m, 1, 15257840)),
        R && (drawEye(A, 11, C - 7, 1052688), drawEye(A, 14, C - 7, 1052688)),
        S.atk)
      )
        for (let h = 0; h < 8; h++) A.circle(3 + h * 2.5, C - 18 - (h % 3) * 2, 1, 10145856);
    },
  },
  wasp: {
    w: 22,
    h: 18,
    draw: (A, S, T, C) => {
      const E = S.f % 2 === 0,
        R = S.wind ? 3 : 0;
      (A.ellipse(7 - R / 2, 10 + R, 5, 3, 14725152),
        A.rect(4 - R / 2, 8 + R, 1, 5, 2760720),
        A.rect(7 - R / 2, 8 + R, 1, 5, 2760720),
        S.atk ? A.line(2, 12, 3, 15, 2760720) : A.line(2 - R, 12 + R, 0 + R, 14 + R * 1.5, 2760720),
        A.ellipse(13, 9, 3, 3, 3813408),
        A.ellipse(17, 8, 3, 3, 14725152),
        drawEye(A, 18, 7, 10493984, !1),
        A.line(19, 5, 21, 2, 2760720),
        E ? A.ellipse(12, 3, 5, 2, 13691135, 170) : A.ellipse(10, 7, 5, 2, 13691135, 170),
        A.line(12, 12, 11, 15, 2760720),
        A.line(15, 12, 15, 15, 2760720));
    },
  },
  shaman: {
    w: 22,
    h: 26,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 10, C - 6, 3, 3811866, 2759184);
      const E = C - 17 + Math.max(0, S.b);
      A.poly(
        [
          [4, E + 12],
          [7, E - 1],
          [15, E - 1],
          [18, E + 12],
        ],
        3828266,
      );
      for (let m = 0; m < 5; m++)
        A.poly(
          [
            [4 + m * 3, E + 12],
            [6 + m * 3, E + 8],
            [8 + m * 3, E + 12],
          ],
          5933626,
        );
      (A.ellipse(11, E - 3, 5, 5, 6967360),
        A.rect(8, E - 5, 7, 6, 13152384),
        A.rect(10, E - 3, 1, 2, 1052688),
        A.rect(13, E - 3, 1, 2, 1052688),
        A.rect(9, E, 5, 1, 9052192),
        A.poly(
          [
            [6, E - 6],
            [11, E - 12],
            [16, E - 6],
          ],
          5933626,
        ));
      const R = S.wind ? 17 : 16,
        h = S.wind ? E - 10 : E - 6;
      (A.line(R, C - 1, R, h, 6965802), A.circle(R, h - 2, 2 + (S.wind ? 1 : 0), S.atk || S.wind ? 11599712 : 7389248));
    },
  },
  rotbear: {
    w: 40,
    h: 30,
    draw: (A, S, T, C) => {
      const E = S.wind ? 6 : 0,
        R = S.atk ? 1 : 0;
      drawLegRow(A, S, [8, 12, 25, 29], C - 7, 7, 3811874);
      const h = C - 13 - E * 0.5;
      (A.ellipse(19, h, 13, 8 + E * 0.3, 4864554),
        A.ellipse(17, h - 3, 10, 4, 5917234),
        A.ellipse(12, h - 6, 6, 3, 4880938),
        A.ellipse(22, h - 7, 4, 2, 5937722),
        A.px(15, h - 8, 9490512));
      for (let a = 0; a < 3; a++) A.line(19 + a * 3, h + 2, 19 + a * 3, h + 6, 14209208);
      const m = 31 + R * 3,
        t = h - 4 - E + R * 6;
      (A.ellipse(m, t, 6, 5, 4864554),
        A.rect(m + 3, t, 5, 3, 5917234),
        A.ellipse(m - 3, t - 5, 2, 2, 3811874),
        drawEyeSmall(A, m + 1, t - 2, 12648256),
        S.wind && (A.rect(31, h - 14, 3, 8, 3811874), A.rect(31, h - 16, 4, 2, 14209208)),
        S.atk && (A.rect(34, C - 5, 5, 4, 3811874), A.rect(36, C - 2, 4, 1, 14209208)));
    },
  },
  bat: {
    w: 22,
    h: 16,
    draw: (A, S, T, C) => {
      const E = S.f % 2 === 0 || S.wind;
      (A.ellipse(11, 8, 3, 4, 4864602),
        A.poly(
          [
            [9, 4],
            [10, 1],
            [11, 4],
          ],
          4864602,
        ),
        A.poly(
          [
            [11, 4],
            [12, 1],
            [13, 4],
          ],
          4864602,
        ),
        E
          ? (A.poly(
              [
                [9, 7],
                [1, 1],
                [3, 6],
                [0, 8],
                [8, 10],
              ],
              3811914,
            ),
            A.poly(
              [
                [13, 7],
                [21, 1],
                [19, 6],
                [22, 8],
                [14, 10],
              ],
              3811914,
            ))
          : (A.poly(
              [
                [9, 7],
                [1, 13],
                [4, 11],
                [2, 15],
                [8, 10],
              ],
              3811914,
            ),
            A.poly(
              [
                [13, 7],
                [21, 13],
                [18, 11],
                [20, 15],
                [14, 10],
              ],
              3811914,
            )),
        drawEyeSmall(A, 10, 7, 16724016),
        A.px(13, 7, 16724016),
        S.atk && (A.px(11, 11, 16777215), A.px(12, 11, 16777215)));
    },
  },
  crawler: {
    w: 28,
    h: 18,
    draw: (A, S, T, C) => {
      const E = S.idle;
      (E || drawLegRow(A, S, [7, 11, 16, 20], C - 5, 5, 2761792),
        A.ellipse(14, C - 7, 11, 5, 3814488),
        A.ellipse(13, C - 9, 9, 3, 5130352));
      const R = 6349055;
      (A.poly(
        [
          [8, C - 10],
          [10, C - 17],
          [12, C - 10],
        ],
        R,
      ),
        A.poly(
          [
            [13, C - 11],
            [16, C - 18],
            [18, C - 10],
          ],
          shade(R, -0.2),
        ),
        A.poly(
          [
            [18, C - 10],
            [21, C - 15],
            [22, C - 9],
          ],
          R,
        ),
        A.line(10, C - 16, 11, C - 12, 14745599),
        A.line(16, C - 17, 16, C - 13, 14745599),
        E ||
          (A.ellipse(25, C - 6, 3, 3, 3814488),
          drawEyeSmall(A, 25, C - 7, 6349055),
          S.atk && A.line(27, C - 4, 28, C - 1, 13684960)));
    },
  },
  worm: {
    w: 22,
    h: 34,
    draw: (A, S, T, C) => {
      const E = S.move ? [0, 1, 0, -1][S.m] : S.b,
        R = S.wind ? -3 : S.atk ? 4 : 0;
      for (let t = 0; t < 6; t++) {
        const a = C - 3 - t * 5,
          v = 11 + Math.round(E * (t / 5) + R * (t / 5) * (t / 5));
        (A.ellipse(v, a, 6 - t * 0.3, 3, t % 2 ? 11565706 : 12618394), A.rect(v - 5, a + 1, 10, 1, 9067114));
      }
      const h = 11 + E + R,
        m = C - 31 + (S.wind ? 2 : 0);
      (A.ellipse(h, m, 6, 4, 13671082), A.ellipse(h + 1, m, 3, S.atk ? 3 : 2, 4198432));
      for (let t = -2; t <= 3; t++) A.px(h + t, m - 2, 16777215);
      A.ellipse(11, C - 1, 9, 2, 4864554);
    },
  },
  kobold: {
    w: 20,
    h: 22,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 6, 3, 8018490, 4864546);
      const E = C - 14 + Math.max(0, S.b);
      (A.rect(5, E, 9, 8, 10510378),
        A.rect(5, E + 6, 9, 1, 5913114),
        A.ellipse(10, E - 4, 5, 4, 12614202),
        A.rect(13, E - 3, 4, 3, 12614202),
        A.px(16, E - 3, 1052688),
        drawEye(A, 11, E - 5, 16769088, !1),
        A.rect(5, E - 9, 10, 3, 13676608),
        A.rect(4, E - 7, 12, 1, 10518560),
        A.rect(9, E - 11, 2, 2, 16773280),
        A.px(9, E - 12, 16752672),
        A.line(4, E + 5, 1, E + 7, 12614202),
        A.px(0, E + 8, 12614202),
        S.wind
          ? (A.line(13, E + 1, 15, E - 5, 12614202), A.circle(16, E - 7, 2, 2763316), A.px(17, E - 10, 16752672))
          : S.atk || (A.circle(15, E + 5, 2, 2763316), A.px(16, E + 2, 16752672)));
    },
  },
  scorpion: {
    w: 32,
    h: 20,
    draw: (A, S, T, C) => {
      (drawLegRow(A, S, [8, 11, 15, 18], C - 5, 5, 9069624),
        A.ellipse(14, C - 7, 9, 4, 13146200),
        A.ellipse(14, C - 8, 7, 2, 14727288));
      const E = S.atk ? 1 : 0,
        R = S.wind ? 1 : 0,
        h = E
          ? [
              [6, -7],
              [4, -11],
              [6, -15],
              [12, -17],
              [20, -15],
              [26, -11],
            ]
          : [
              [6, -7],
              [3, -10],
              [3, -14],
              [6, -17],
              [10, -18 - R * 2],
              [13, -16 - R * 2],
            ];
      h.forEach(([t, a], v) => A.circle(t, C + a, (v === h.length - 1, 2), v % 2 ? 11569224 : 13146200));
      const m = h[h.length - 1];
      (A.line(m[0], C + m[1], m[0] + 3, C + m[1] + 2, 4198416),
        A.ellipse(25, C - 8, 3, 2, 13146200),
        A.ellipse(28, C - 10, 2, 2, 11569224),
        A.px(30, C - 11, 9069624),
        A.px(30, C - 9, 9069624),
        drawEyeSmall(A, 22, C - 10, 2101264));
    },
  },
  raider: {
    w: 22,
    h: 28,
    draw: (A, S, T, C) => {
      const E = S.atk ? 3 : S.wind ? -2 : 0;
      drawBodyBlob(A, S, 10, C - 8, 5, 13150328, 6965802);
      const R = C - 18 + Math.max(0, S.b);
      (A.rect(6 + E, R, 9, 10, 6961754),
        A.rect(6 + E, R + 7, 9, 2, 14200928),
        A.ellipse(10 + E, R - 4, 4, 4, 13146216),
        A.rect(6 + E, R - 9, 9, 4, 15261904),
        A.rect(6 + E, R - 3, 9, 3, 2763322),
        A.rect(12 + E, R - 5, 2, 1, 1052688),
        A.line(5 + E, R - 7, 1 + E, R - 2, 15261904),
        S.atk
          ? (A.line(15 + E, R + 2, 21, R + 3, 14212328), A.line(15 + E, R + 3, 21, R + 4, 10528944))
          : S.wind
            ? A.line(6 + E, R + 2, 1, R - 5, 14212328)
            : (A.line(15, R + 3, 19, R - 4, 14212328), A.px(19, R - 5, 14212328)));
    },
  },
  mummy: {
    w: 20,
    h: 30,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 8, 6, 13156512, 11051136);
      const E = C - 19 + Math.max(0, S.b);
      (A.rect(5, E, 9, 11, 13156512), A.ellipse(9, E - 4, 4, 5, 13156512));
      for (let h = 0; h < 6; h++) A.line(5, E - 6 + h * 3, 14, E - 5 + h * 3, 10130040);
      (drawEyeSmall(A, 9, E - 5, S.wind ? 4259792 : 3195040), A.px(12, E - 5, 3195040));
      const R = S.wind ? E - 4 : E + 2;
      if (
        (A.rect(13, R, 6, 2, 13156512),
        A.rect(13, R + 3, 5, 2, 12103824),
        A.line(16, R + 6, 15, R + 10, 10130040),
        S.wind)
      )
        for (let h = 0; h < 4; h++) A.px(15 + h, E - 9 - (h % 2), 4259792);
    },
  },
  scarab: {
    w: 14,
    h: 10,
    draw: (A, S, T, C) => {
      (drawLegRow(A, S, [3, 6, 9], C - 3, 3, 1714730),
        A.ellipse(7, C - 5, 5, 3, 2779754),
        A.line(7, C - 8, 7, C - 3, 1718842),
        A.px(5, C - 7, 8446160),
        A.rect(11, C - 5, 2, 2, 1718842),
        A.px(13, C - 6, 1718842));
    },
  },
  djinn: {
    w: 24,
    h: 28,
    draw: (A, S, T, C) => {
      const E = S.f % 2 ? 1 : -1;
      for (let m = 0; m < 8; m++) {
        const t = C - 2 - m * 1.6;
        A.ellipse(12 + Math.sin(m * 0.9 + S.f) * 2 * E, t, 1 + m * 0.5, 1, m % 2 ? 14200944 : 15255696, 220);
      }
      const R = C - 18;
      (A.ellipse(12, R, 6, 6, 14727288),
        A.ellipse(11, R - 2, 4, 3, 15784096),
        A.ellipse(12, R - 9, 4, 4, 14727288),
        drawEyeSmall(A, 13, R - 10, 4251840),
        A.px(11, R - 10, 4251840),
        A.rect(9, R - 13, 7, 2, 4235408),
        A.px(12, R - 15, 4251840));
      const h = S.wind ? -2 : 0;
      (A.line(7, R - 2, 3 + h, R - 6 - (S.wind ? 4 : 0), 14727288),
        A.line(17, R - 2, 21, R - 6 - (S.wind ? 4 : 0), 14727288),
        (S.wind || S.atk) && A.circle(21, R - 8, 2, 16771232));
    },
  },
  wolf: {
    w: 32,
    h: 22,
    draw: (A, S, T, C) => {
      const E = S.wind ? 3 : 0,
        R = S.atk ? 4 : 0;
      drawLegRow(A, S, [7, 10, 20, 23], C - 7, 7, 8951976);
      const h = C - 10 + E;
      (A.ellipse(15 + R / 2, h, 10 + R / 2, 5, 13161696),
        A.ellipse(15, h - 3, 8, 2, 15266047),
        A.poly(
          [
            [5, h - 2],
            [0, h - 6 + S.b],
            [1, h - 3],
            [5, h + 1],
          ],
          13161696,
        ));
      const m = 25 + R,
        t = h - 5 + E;
      (A.ellipse(m, t, 5, 4, 13161696),
        A.rect(m + 3, t, 5, 3, 14214384),
        A.px(m + 7, t, 2105392),
        A.poly(
          [
            [m - 3, t - 3],
            [m - 1, t - 8],
            [m + 1, t - 3],
          ],
          11057352,
        ),
        A.ellipse(m - 3, t + 2, 3, 3, 16777215),
        drawEyeSmall(A, m + 1, t - 1, 6344959),
        S.atk && (A.rect(m + 3, t + 3, 5, 1, 16777215), A.rect(m + 4, t + 2, 4, 1, 8396848)));
    },
  },
  wisp: {
    w: 20,
    h: 20,
    draw: (A, S, T, C) => {
      const E = S.wind ? 1 : 0;
      (A.poly(
        [
          [10, 3 - E],
          [15 + E, 10],
          [10, 17 + E],
          [5 - E, 10],
        ],
        8440048,
      ),
        A.poly(
          [
            [10, 6],
            [12, 10],
            [10, 14],
            [8, 10],
          ],
          14743807,
        ));
      for (let R = 0; R < 4; R++) {
        const h = S.f * 0.6 + (R * Math.PI) / 2,
          m = 10 + Math.cos(h) * 8,
          t = 10 + Math.sin(h) * 7;
        A.poly(
          [
            [m, t - 2],
            [m + 1, t],
            [m, t + 2],
            [m - 1, t],
          ],
          11593983,
        );
      }
      (A.px(11, 9, 2109520), A.px(9, 9, 2109520));
    },
  },
  yeti: {
    w: 40,
    h: 40,
    draw: (A, S, T, C) => {
      const E = S.wind ? 1 : 0;
      drawBodyBlob(A, S, 20, C - 9, 6, 14213352, 10531008);
      const R = C - 26 + Math.max(0, S.b);
      (A.ellipse(20, R + 6, 12, 11, 15266040), A.ellipse(19, R + 4, 9, 7, 16317695));
      for (let h = 0; h < 6; h++) A.px(11 + h * 3, R + 15, 12635352);
      (A.ellipse(22, R - 6, 7, 6, 15266040),
        A.rect(21, R - 7, 7, 6, 6324400),
        A.rect(21, R - 7, 7, 1, 8429776),
        drawEyeSmall(A, 25, R - 6, 1054760),
        A.rect(22, R - 3, 5, 1, 16777215),
        E
          ? (A.rect(28, R - 16, 5, 14, 15266040), A.rect(8, R - 16, 5, 14, 14213352), A.circle(30, R - 18, 3, 16777215))
          : S.atk
            ? (A.rect(29, R + 6, 6, 10, 15266040), A.rect(30, C - 3, 7, 3, 6324400))
            : (A.rect(29, R + 2, 5, 13, 15266040),
              A.rect(30, R + 14, 4, 3, 6324400),
              A.rect(7, R + 2, 4, 12, 14213352)));
    },
  },
  tortoise: {
    w: 34,
    h: 24,
    draw: (A, S, T, C) => {
      const E = S.wind;
      (E || drawLegRow(A, S, [7, 11, 21, 25], C - 5, 5, 5929104),
        A.ellipse(16, C - 9, 13, 7, 6982312),
        A.ellipse(16, C - 11, 11, 5, 9089232));
      for (let R = 0; R < 4; R++)
        A.poly(
          [
            [7 + R * 6, C - 13],
            [9 + R * 6, C - 21 + (R % 2) * 2],
            [11 + R * 6, C - 13],
          ],
          12644607,
        );
      if ((A.line(8, C - 12, 24, C - 12, 5929104), !E)) {
        const R = S.atk ? 31 : 29;
        (A.ellipse(R, C - 8, 4, 3, 5929104), drawEyeSmall(A, R + 1, C - 9, 8446207));
      }
    },
  },
  pikeman: {
    w: 22,
    h: 32,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 8, 5, 4860450, 2759188);
      const E = C - 20 + Math.max(0, S.b);
      (A.rect(5, E, 9, 12, 10103330),
        A.rect(5, E, 9, 2, 11053232),
        A.rect(8, E + 3, 3, 5, 14200896),
        A.rect(5, E - 8, 9, 8, 11053232),
        A.rect(5, E - 8, 9, 2, 13684952),
        A.rect(10, E - 5, 4, 1, 1052688),
        A.rect(8, E - 11, 2, 3, 12591136));
      const R = S.atk ? 8 : S.wind ? -4 : 0;
      (A.line(0 + R, E + 4, 20 + R, E + 4, 6965802),
        A.poly(
          [
            [20 + R, E + 2],
            [24 + R, E + 4],
            [20 + R, E + 6],
          ],
          13685980,
        ),
        A.rect(14, E - 2, 6, 14, 8006178),
        A.rect(14, E - 2, 6, 1, 14200896),
        A.rect(16, E + 3, 2, 4, 14200896));
    },
  },
  xbowman: {
    w: 22,
    h: 28,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 8, 5, 4860450, 2759188);
      const E = C - 18 + Math.max(0, S.b);
      (A.rect(5, E, 9, 10, 11024938),
        A.rect(5, E + 8, 9, 1, 3811874),
        A.rect(8, E + 2, 3, 3, 15259808),
        A.ellipse(9, E - 4, 4, 4, 14725264),
        A.rect(5, E - 9, 9, 4, 9079448),
        A.rect(4, E - 6, 11, 1, 6974072),
        A.px(11, E - 4, 1052688));
      const R = S.wind || S.atk;
      (A.rect(11, E + (R ? 0 : 3), 8, 2, 5917242),
        A.line(18, E - 3 + (R ? 0 : 3), 18, E + 5 + (R ? 0 : 3), 10123866),
        !S.atk && R && A.rect(12, E - 1, 7, 1, 11581632));
    },
  },
  ballista: {
    w: 36,
    h: 24,
    draw: (A, S, T, C) => {
      (A.circle(8, C - 5, 4, 5913122),
        A.circle(26, C - 5, 4, 5913122),
        A.px(8, C - 5, 10526880),
        A.px(26, C - 5, 10526880),
        A.rect(4, C - 11, 28, 4, 8018490),
        A.rect(4, C - 11, 28, 1, 10123866),
        A.rect(14, C - 16, 6, 6, 6965802));
      const E = S.wind ? 4 : 0;
      (A.line(28, C - 22, 31, C - 15, 9071178),
        A.line(28, C - 8, 31, C - 15, 9071178),
        A.line(29, C - 22, 32, C - 15, 6965802),
        A.line(28, C - 22, 18 - E, C - 15, 14209216),
        A.line(28, C - 8, 18 - E, C - 15, 14209216),
        S.atk ||
          (A.rect(14 - E, C - 16, 20, 2, 5913122),
          A.poly(
            [
              [33 - E, C - 17],
              [36 - E, C - 15],
              [33 - E, C - 13],
            ],
            12634320,
          )),
        A.rect(2, C - 14, 4, 4, 10496544));
    },
  },
  bomber: {
    w: 22,
    h: 28,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 8, 5, 3811874, 2759188);
      const E = C - 18 + Math.max(0, S.b);
      (A.rect(5, E, 9, 10, 6965810),
        A.rect(6, E + 1, 7, 8, 9071178),
        A.rect(5, E + 8, 9, 1, 3811874),
        A.circle(7, E + 4, 1, 2763316),
        A.circle(11, E + 4, 1, 2763316),
        A.ellipse(9, E - 4, 4, 4, 4868690),
        A.rect(10, E - 5, 4, 2, 16748576),
        A.rect(5, E - 9, 9, 3, 10103330),
        S.wind
          ? (A.line(13, E + 1, 15, E - 7, 6965810), A.circle(16, E - 9, 2, 16736288), A.px(16, E - 12, 16769088))
          : S.atk || (A.circle(15, E + 6, 2, 16736288), A.px(15, E + 3, 16769088)));
    },
  },
  banner: {
    w: 24,
    h: 36,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 9, C - 8, 5, 4860450, 2759188);
      const E = C - 20 + Math.max(0, S.b);
      (A.rect(5, E, 9, 12, 10103330),
        A.rect(5, E, 9, 2, 14200896),
        A.rect(5, E - 8, 9, 8, 11053232),
        A.rect(10, E - 5, 4, 1, 1052688));
      const R = S.f % 2;
      (A.line(16, C - 1, 16, 1, 6965802),
        A.px(16, 0, 14200896),
        A.poly(
          [
            [17, 2],
            [23, 3 + R],
            [23, 14 + R],
            [17, 13],
          ],
          S.wind || S.atk ? 14692384 : 11545120,
        ),
        A.circle(20, 8 + R / 2, 2, 14200896),
        A.rect(13, E + 2, 3, 2, 14725264));
    },
  },
  tentacle: {
    w: 20,
    h: 40,
    draw: (A, S, T, C) => {
      if ((A.ellipse(10, C - 2, 9, 2, 2759226), A.ellipse(10, C - 2, 6, 1, 6957728), S.idle)) {
        (A.px(8, C - 3, 13656319), A.px(12, C - 3, 13656319));
        return;
      }
      const E = S.move ? 0.7 : 1,
        R = S.wind ? -5 : S.atk ? 7 : [0, 2, 0, -2][S.m],
        h = Math.round(12 * E);
      for (let a = 0; a < h; a++) {
        const v = a / 11,
          o = 10 + Math.sin(v * 2.2) * R * v,
          n = C - 3 - a * 3;
        (A.circle(o, n, Math.max(1, 4 - v * 3), 5909114), a % 2 && A.px(o + 1, n, 12615904));
      }
      const m = 10 + Math.sin(2.2) * R,
        t = C - 3 - (h - 1) * 3;
      (A.circle(m, t, 2, 8010400), A.px(m, t, 16736511));
    },
  },
  voideye: {
    w: 24,
    h: 24,
    draw: (A, S, T, C) => {
      for (let R = 0; R < 5; R++) {
        const h = Math.PI * 0.6 + R * 0.35,
          m = Math.sin(S.f + R) * 2;
        A.line(12, 12, 12 + Math.cos(h) * 11 + m, 12 + Math.sin(h) * 11, 3807834);
      }
      (A.circle(12, 11, 8, 15259888), A.circle(12, 11, 7, 16314623));
      const E = S.wind ? 0 : 2;
      (A.circle(12 + E, 11, 4, S.wind || S.atk ? 16728256 : 9449680),
        A.circle(12 + E, 11, 2, 1048592),
        A.px(11 + E, 10, 16777215),
        A.line(5, 8, 7, 9, 12599392),
        A.line(17, 15, 19, 16, 12599392));
    },
  },
  stalker: {
    w: 22,
    h: 28,
    draw: (A, S, T, C) => {
      const E = S.atk ? 3 : 0;
      for (let h = 0; h < 4; h++) A.px(4 + h * 4, C - 1 - ((S.f + h) % 3), 3807834);
      (A.poly(
        [
          [5, C - 1],
          [8 + E, C - 20],
          [15 + E, C - 20],
          [17, C - 1],
        ],
        1706538,
      ),
        A.poly(
          [
            [7, C - 5],
            [9 + E, C - 18],
            [13 + E, C - 18],
            [15, C - 5],
          ],
          2759230,
        ),
        A.ellipse(11 + E, C - 23, 4, 4, 1706538),
        drawEyeSmall(A, 12 + E, C - 24, 16728224),
        A.px(10 + E, C - 24, 16728224));
      const R = S.wind ? 18 : S.atk ? 20 : 16;
      for (let h = 0; h < 3; h++) A.line(R, C - 15 + h * 2, R + 4, C - 13 + h * 3, 12624096);
    },
  },
  caller: {
    w: 22,
    h: 32,
    draw: (A, S, T, C) => {
      const E = S.f % 2;
      A.poly(
        [
          [4, C - 2 - E],
          [8, C - 24],
          [14, C - 24],
          [18, C - 2 - E],
        ],
        2759226,
      );
      for (let m = 0; m < 4; m++)
        A.poly(
          [
            [4 + m * 4, C - 2 - E],
            [6 + m * 4, C - 6],
            [8 + m * 4, C - 2 - E],
          ],
          1706538,
        );
      (A.ellipse(11, C - 26, 5, 5, 2759226), A.ellipse(12, C - 25, 3, 3, 656400), drawEyeSmall(A, 12, C - 26, 6356944));
      const R = S.wind ? 18 : 17,
        h = S.wind ? C - 30 : C - 18;
      if ((A.line(15, C - 18, R, h, 5917290), A.circle(R, h + 3, 2, 14209216), A.px(R, h + 3, 6356944), S.wind))
        for (let m = 0; m < 5; m++) A.px(R - 4 + m * 2, h - 2 - (m % 2) * 2, 6356944);
    },
  },
  soul: {
    w: 14,
    h: 14,
    draw: (A, S, T, C) => {
      for (let E = 0; E < 5; E++) A.circle(5 - E * 1.2, 8 + Math.sin(S.f + E) * 1, 3 - E * 0.5, 6344896, 200 - E * 30);
      (A.circle(8, 7, 4, 10551280, 230), drawEyeSmall(A, 8, 6, 1060912), A.px(10, 6, 1060912));
    },
  },
  sentinel: {
    w: 20,
    h: 36,
    draw: (A, S, T, C) => {
      (A.rect(4, C - 6, 12, 6, 6972544),
        A.rect(4, C - 6, 12, 1, 10130608),
        A.poly(
          [
            [5, C - 6],
            [10, C - 28],
            [15, C - 6],
          ],
          5271744,
        ),
        A.poly(
          [
            [8, C - 8],
            [10, C - 24],
            [12, C - 8],
          ],
          9482495,
        ));
      const E = S.f % 2,
        R = C - 32 + E;
      (A.circle(10, R, 3 + (S.wind ? 1 : 0), S.wind || S.atk ? 14741759 : 8429823),
        A.px(10, R, 16777215),
        A.ring(10, R, 5, 1, 6324432, 160));
    },
  },
  phantom: {
    w: 24,
    h: 32,
    draw: (A, S, T, C) => {
      const R = C - 20 + Math.max(0, S.b);
      (A.poly(
        [
          [6, C - 2],
          [8, R + 8],
          [16, R + 8],
          [17, C - 2],
        ],
        5271728,
        150,
      ),
        A.rect(6, R, 10, 10, 6324416, 210),
        A.rect(6, R, 10, 2, 10535167, 210),
        A.rect(9, R + 3, 4, 4, 13689087, 210),
        A.rect(6, R - 8, 10, 8, 6324416, 210),
        A.rect(11, R - 5, 4, 1, 14743807),
        A.rect(9, R - 11, 2, 3, 10535167, 210));
      const h = S.atk ? 1 : 0,
        m = S.wind ? 1 : 0;
      h
        ? (A.line(16, R + 2, 24, R + 4, 14741759), A.line(16, R + 3, 24, R + 5, 10535167))
        : m
          ? (A.line(8, R, 2, R - 10, 14741759), A.line(9, R, 3, R - 10, 10535167))
          : (A.line(17, R + 2, 21, R - 9, 14741759), A.px(17, R + 3, 14200896));
    },
  },
  orb: {
    w: 24,
    h: 24,
    draw: (A, S, T, C) => {
      const E = S.wind ? 8 : 7;
      (A.circle(12, 12, E, 3166368), A.circle(12, 12, E - 2, 6324448), A.circle(11, 10, 2, 14741759));
      for (let R = 0; R < 8; R++) {
        const h = S.f * 0.4 + (R * Math.PI) / 4;
        A.px(12 + Math.cos(h) * 10, 12 + Math.sin(h) * 4, 10535167);
      }
      for (let R = 0; R < 6; R++) {
        const h = -S.f * 0.5 + (R * Math.PI) / 3;
        A.px(12 + Math.cos(h) * 4, 12 + Math.sin(h) * 10, 13676799);
      }
      S.atk && A.ring(12, 12, 11, 1, 16777215);
    },
  },
  gargoyle: {
    w: 28,
    h: 26,
    draw: (A, S, T, C) => {
      const E = S.idle,
        R = 8025216,
        h = 5919840;
      if (E) {
        (A.rect(6, C - 4, 16, 4, h),
          A.ellipse(14, C - 11, 7, 7, R),
          A.poly(
            [
              [7, C - 16],
              [4, C - 22],
              [10, C - 14],
            ],
            h,
          ),
          A.poly(
            [
              [21, C - 16],
              [24, C - 22],
              [18, C - 14],
            ],
            h,
          ),
          A.ellipse(18, C - 17, 4, 3, R),
          A.px(19, C - 18, 3156024),
          A.poly(
            [
              [16, C - 20],
              [17, C - 23],
              [18, C - 20],
            ],
            h,
          ));
        return;
      }
      const m = S.f % 2 === 0;
      (A.poly(
        [
          [10, 12],
          [0, m ? 2 : 18],
          [4, m ? 6 : 14],
          [2, m ? 10 : 20],
          [12, 15],
        ],
        h,
      ),
        A.ellipse(14, 14, 6, 6, R),
        A.ellipse(19, 9, 4, 3, R),
        drawEyeSmall(A, 20, 8, 16736288),
        A.poly(
          [
            [18, 6],
            [19, 2],
            [20, 6],
          ],
          h,
        ),
        A.rect(11, 19, 2, 4, h),
        A.rect(16, 19, 2, 4, h),
        S.atk && A.line(17, 20, 22, 24, 13684952));
    },
  },
  golden: {
    w: 22,
    h: 24,
    draw: (A, S, T, C) => {
      drawBodyBlob(A, S, 10, C - 7, 4, 5915688, 3811866);
      const E = C - 15 + Math.max(0, S.b);
      (A.ellipse(6, E + 2, 6, 6, 12619824),
        A.ellipse(5, E, 3, 2, 16769120),
        A.px(4, E - 4, 16777215),
        A.rect(4, E - 5, 4, 1, 9068576),
        A.rect(8, E, 8, 8, 9071162),
        A.ellipse(13, E - 4, 5, 4, 14729280),
        A.poly(
          [
            [17, E - 5],
            [21, E - 8],
            [16, E - 3],
          ],
          14729280,
        ),
        drawEye(A, 14, E - 5),
        A.rect(14, E - 2, 3, 1, 9068576),
        A.px(18, E - 9 + (S.f % 2), 16777215));
    },
  },
};

export function bakeEnemyTex(A) {
  for (const [S, T] of Object.entries(OLD_ENEMY_ART)) {
    const C = makeFrames(9, T.w, T.h, (E, R) => T.draw(E, enemyPose(R), T.w, T.h));
    addSheet(A, `e_${S}`, C, T.w, T.h);
  }
  for (const d of MONSTERS) {
    const T = d.sprite && OLD_ENEMY_ART[d.sprite];
    if (!T) continue;
    const C = makeFrames(9, T.w, T.h, (E, R) => T.draw(E, enemyPose(R), T.w, T.h));
    (frTint(C, d.tint, d.amt), addSheet(A, `e_${d.id}`, C, T.w, T.h));
  }
}

Object.fromEntries(Object.entries(OLD_ENEMY_ART).map(([A, S]) => [A, { w: S.w, h: S.h }]));

const bossPose = (A) => ({
    f: A,
    idle: A < 2,
    move: A === 2 || A === 3,
    wind: A === 4,
    atk: A === 5,
    sp: A === 6,
    hurt: A === 7,
    b: A % 2,
  }),
  OLD_BOSS_ART = {
    golem: {
      w: 72,
      h: 66,
      draw: (A, S, T, C) => {
        const t = S.move ? (S.f === 2 ? 2 : -2) : 0;
        (A.rect(22 + t, C - 14, 10, 14, 5920328),
          A.rect(40 - t, C - 14, 10, 14, 9077872),
          A.rect(21 + t, C - 3, 12, 3, 5920328),
          A.rect(39 - t, C - 3, 12, 3, 5920328));
        const a = C - 40 + (S.atk ? 4 : 0) + S.b * (S.idle ? 1 : 0),
          v = S.sp ? 6 : 0;
        (A.ellipse(36 + v, a + 10, 18, 16, 9077872),
          A.ellipse(34 + v, a + 6, 14, 10, 11578004),
          A.rect(26 + v, a + 18, 20, 4, 5920328),
          A.ellipse(25 + v, a - 2, 7, 3, 5933626),
          A.px(22 + v, a - 4, 9490528),
          A.ellipse(44 + v, a + 20, 5, 2, 5933626));
        const o = S.wind || S.sp ? 16765024 : 6349055;
        (A.circle(36 + v, a + 10, 4, shade(o, -0.3)),
          A.circle(36 + v, a + 10, 2, o),
          A.px(36 + v, a + 9, 16777215),
          A.rect(40 + v, a - 14, 14, 11, 9077872),
          A.rect(40 + v, a - 14, 14, 2, 11578004),
          A.rect(46 + v, a - 10, 6, 2, 1052688),
          A.rect(48 + v, a - 10, 3, 2, o),
          S.wind
            ? (A.rect(14, a - 26, 10, 26, 9077872),
              A.rect(52, a - 26, 10, 26, 9077872),
              A.rect(12, a - 32, 14, 9, 5920328),
              A.rect(50, a - 32, 14, 9, 5920328))
            : S.atk
              ? (A.rect(10, a + 14, 12, 18, 9077872),
                A.rect(54, a + 14, 12, 18, 9077872),
                A.rect(8, C - 8, 16, 8, 5920328),
                A.rect(52, C - 8, 16, 8, 5920328))
              : (A.rect(14 + v, a, 9, 24, 5920328),
                A.rect(52 + v, a, 9, 24, 9077872),
                A.rect(12 + v, a + 22, 12, 9, 5920328),
                A.rect(51 + v, a + 22, 12, 9, 9077872),
                A.rect(51 + v, a + 22, 12, 2, 11578004)),
          S.hurt && A.line(30, a + 2, 38, a + 14, 2762784));
      },
    },
    rotlord: {
      w: 72,
      h: 76,
      draw: (A, S, T, C) => {
        for (let v = 0; v < 6; v++) {
          const o = 20 + v * 6 + (S.move ? (v % 2 ? 2 : -2) : 0);
          (A.line(o, C - 10, o - 4 + v * 2, C - 1, 2760728), A.line(o + 1, C - 10, o - 3 + v * 2, C - 1, 4864554));
        }
        const t = C - 48;
        (A.poly(
          [
            [22, C - 8],
            [26, t],
            [46, t],
            [52, C - 8],
          ],
          4864554,
        ),
          A.poly(
            [
              [28, C - 10],
              [30, t + 4],
              [36, t + 4],
              [34, C - 10],
            ],
            2760728,
          ));
        for (let v = 0; v < 5; v++) A.line(28 + v * 5, t + 6, 26 + v * 5, C - 12, shade(4864554, -0.2));
        (A.ellipse(42, t + 14, 3, 2, 1050632),
          A.ellipse(34, t + 14, 3, 2, 1050632),
          A.px(42, t + 14, 10551104),
          A.px(34, t + 14, 10551104),
          A.poly(
            [
              [32, t + 22],
              [44, t + 22],
              [41, t + 28 + (S.atk ? 3 : 0)],
              [35, t + 28 + (S.atk ? 3 : 0)],
            ],
            1050632,
          ));
        for (let v = 0; v < 4; v++) A.px(34 + v * 3, t + 22, 14209200);
        for (let v = 0; v < 7; v++) {
          const o = 18 + v * 7;
          (A.line(36, t + 2, o, t - 14 - (v % 2) * 6, 4864554), A.circle(o, t - 15 - (v % 2) * 6, 3, 4880938));
        }
        (A.circle(24, t - 20, 3, 11549312),
          A.circle(50, t - 22, 3, 11549312),
          A.px(24, t - 20, 16769120),
          A.px(50, t - 22, 16769120));
        const a = S.wind ? -18 : S.atk ? 8 : 0;
        if (
          (A.thickLine(24, t + 10, 8, t + 20 + a, 4, 4864554),
          A.thickLine(50, t + 10, 64, t + 20 + a, 4, 4864554),
          A.line(8, t + 20 + a, 2, t + 26 + a, 4880938),
          A.line(64, t + 20 + a, 70, t + 26 + a, 4880938),
          S.sp || S.wind)
        )
          for (let v = 0; v < 10; v++) A.px(10 + v * 6, t - 4 + ((v * 7) % 12), 10551104);
      },
    },
    devourer: {
      w: 64,
      h: 80,
      draw: (A, S, T, C) => {
        const m = S.idle ? S.b * 2 - 1 : S.move ? (S.f === 2 ? 3 : -3) : 0,
          t = S.atk ? 8 : S.wind ? -6 : 0,
          a = S.sp ? 4 : 9;
        (A.ellipse(32, C - 3, 22, 4, 3811874), A.ellipse(32, C - 4, 16, 2, 5917242));
        for (let i = 0; i < a; i++) {
          const e = i / 8,
            r = 30 + m * e + t * e * e,
            l = C - 6 - i * 7;
          (A.ellipse(r, l, 13 - e * 3, 6, i % 2 ? 9067114 : 11565706),
            A.rect(r - 12 + e * 3, l + 2, 24 - e * 6, 2, 5913162),
            i % 2 && A.px(r + 8, l - 2, 14198968));
        }
        const v = (a - 1) / 8,
          o = 30 + m * v + t * v * v + (S.atk ? 6 : 0),
          n = C - 6 - (a - 1) * 7 - 8;
        (A.ellipse(o, n, 14, 11, 11565706), A.ellipse(o + 4, n, 9, S.atk || S.wind ? 8 : 5, 2755092));
        for (let i = 0; i < 8; i++) {
          const e = (i / 8) * Math.PI * 2;
          A.px(o + 4 + Math.cos(e) * 8, n + Math.sin(e) * (S.atk ? 7 : 4), 16773344);
        }
        (A.circle(o - 8, n - 6, 2, 16752672), A.circle(o - 4, n - 9, 1, 16752672));
      },
    },
    executioner: {
      w: 72,
      h: 68,
      draw: (A, S, T, C) => {
        const t = S.move ? (S.f === 2 ? 2 : -2) : 0;
        (A.rect(24 + t, C - 12, 7, 12, 6961698), A.rect(36 - t, C - 12, 7, 12, 6961698));
        const a = C - 44 + (S.atk ? 3 : 0);
        (A.poly(
          [
            [18, C - 10],
            [22, a],
            [44, a],
            [48, C - 10],
          ],
          11037242,
        ),
          A.rect(22, a + 14, 22, 3, 14729344),
          A.rect(30, a + 2, 6, 12, 6961698),
          A.rect(24, a - 4, 18, 6, 11579576),
          A.rect(24, a - 4, 18, 1, 14737640),
          A.rect(27, a - 16, 12, 12, 3811874),
          A.rect(27, a - 18, 12, 4, 14729344),
          A.rect(33, a - 11, 5, 2, 16728096),
          A.poly(
            [
              [27, a - 18],
              [33, a - 26],
              [39, a - 18],
            ],
            6961698,
          ));
        const v = S.wind ? -2.2 : S.atk ? 0.35 : S.sp ? -0.8 : -1.2,
          o = 44,
          n = a + 6,
          i = o + Math.cos(v) * 30,
          e = n + Math.sin(v) * 30;
        A.thickLine(o - Math.cos(v) * 6, n - Math.sin(v) * 6, o, n, 3, 4864554);
        const r = -Math.sin(v),
          l = Math.cos(v);
        if (
          (A.poly(
            [
              [o, n],
              [i, e],
              [i + r * 10, e + l * 10],
              [o + r * 7, n + l * 7],
            ],
            11579576,
          ),
          A.line(o, n, i, e, 15263984),
          A.line(o + r * 7, n + l * 7, i + r * 10, e + l * 10, 6974068),
          A.thickLine(22, a + 2, 14, a + 14, 3, 11037242),
          S.sp)
        )
          for (let s = 0; s < 12; s++) A.px(4 + s * 5, 10 + ((s * 13) % 40), 14729344);
      },
    },
    frostknight: {
      w: 60,
      h: 60,
      draw: (A, S, T, C) => {
        const t = S.move ? (S.f === 2 ? 2 : -2) : 0,
          a = C - 38 + (S.atk ? 2 : 0);
        (A.poly(
          [
            [18, a + 2],
            [24, a + 2],
            [16 - t, C - 4],
            [8 - t, C - 6],
          ],
          2771594,
        ),
          A.rect(22 + t, C - 14, 6, 14, 5933744),
          A.rect(31 - t, C - 14, 6, 14, 10143976),
          A.rect(30 - t, C - 3, 8, 3, 5933744),
          A.rect(20, a, 18, 16, 10143976),
          A.rect(20, a, 18, 3, 14742783),
          A.rect(27, a + 4, 4, 8, 14742783),
          A.rect(20, a + 14, 18, 2, 5933744),
          A.rect(16, a - 2, 7, 5, 14742783),
          A.rect(35, a - 2, 7, 5, 14742783),
          A.rect(22, a - 14, 14, 13, 10143976),
          A.rect(22, a - 14, 14, 2, 14742783),
          A.rect(29, a - 9, 6, 2, 1060944),
          A.rect(31, a - 9, 3, 2, 8450303));
        for (let i = 0; i < 5; i++)
          A.poly(
            [
              [22 + i * 3, a - 14],
              [23 + i * 3, a - 20 - (i % 2) * 3],
              [25 + i * 3, a - 14],
            ],
            12644607,
          );
        const v = S.wind ? -2.4 : S.atk ? 0.2 : S.sp ? 0 : -0.9,
          o = 40,
          n = a + 8;
        if (
          (A.thickLine(o, n, o + Math.cos(v) * 26, n + Math.sin(v) * 26, 3, 12644607),
          A.line(o, n, o + Math.cos(v) * 26, n + Math.sin(v) * 26, 16777215),
          A.thickLine(
            o - Math.cos(v) * 4 - Math.sin(v) * 4,
            n - Math.sin(v) * 4 + Math.cos(v) * 4,
            o - Math.cos(v) * 4 + Math.sin(v) * 4,
            n - Math.sin(v) * 4 - Math.cos(v) * 4,
            2,
            4876954,
          ),
          S.sp)
        )
          for (let i = 0; i < 6; i++)
            A.poly(
              [
                [44 + i * 2, C - 1],
                [46 + i * 2, C - 10 - i],
                [48 + i * 2, C - 1],
              ],
              10543359,
            );
      },
    },
    warlord: {
      w: 64,
      h: 64,
      draw: (A, S, T, C) => {
        const t = S.move ? (S.f === 2 ? 2 : -2) : 0;
        (A.rect(22 + t, C - 13, 8, 13, 3811874),
          A.rect(34 - t, C - 13, 8, 13, 3811874),
          A.rect(21 + t, C - 3, 10, 3, 9079448),
          A.rect(33 - t, C - 3, 10, 3, 9079448));
        const a = C - 42;
        if (
          (A.rect(18, a, 28, 22, 10103330),
          A.rect(18, a, 28, 3, shade(10103330, 0.3)),
          A.rect(30, a + 4, 4, 14, 14200896),
          A.rect(18, a + 18, 28, 3, 5904916),
          A.rect(12, a - 3, 12, 8, 9079448),
          A.rect(40, a - 3, 12, 8, 9079448),
          A.rect(12, a - 3, 12, 2, 12632264),
          A.rect(40, a - 3, 12, 2, 12632264),
          A.rect(24, a - 16, 16, 14, 9079448),
          A.rect(24, a - 16, 16, 2, 12632264),
          A.rect(32, a - 11, 7, 2, 1052688),
          A.px(36, a - 11, 16736288),
          A.poly(
            [
              [30, a - 16],
              [32, a - 26],
              [34, a - 16],
            ],
            14688288,
          ),
          A.rect(24, a - 4, 16, 2, 14200896),
          S.sp)
        )
          (A.thickLine(44, a + 4, 52, a - 10, 3, 10103330),
            A.poly(
              [
                [50, a - 12],
                [58, a - 20],
                [60, a - 14],
              ],
              15259824,
            ));
        else {
          const o = S.wind ? -2.3 : S.atk ? 0.4 : -0.6,
            n = 48,
            i = a + 8,
            e = n + Math.cos(o) * 18,
            r = i + Math.sin(o) * 18;
          (A.thickLine(n, i, e, r, 2, 4864554), A.circle(e, r, 5, 9079448), A.px(e - 1, r - 1, 12632264));
          for (let l = 0; l < 4; l++)
            A.px(e + Math.cos(l * 1.6) * 7, r + Math.sin(l * 1.6) * 7, l % 2 ? 16736288 : 16764992);
        }
        const v = (S.sp, 6);
        (A.rect(v, a + 2, 12, 26, 5904916),
          A.rect(v + 1, a + 3, 10, 24, 10103330),
          A.rect(v + 5, a + 6, 2, 16, 14200896),
          A.rect(v + 2, a + 12, 8, 2, 14200896));
      },
    },
    matriarch: {
      w: 76,
      h: 76,
      draw: (A, S, T, C) => {
        for (let t = 0; t < 10; t++) {
          const a = (t / 10) * Math.PI * 2 + S.f * 0.15;
          let v = 38,
            o = 38;
          for (let n = 0; n < 6; n++) {
            const i = 38 + Math.cos(a + Math.sin(n * 0.8 + S.f) * 0.3) * (18 + n * 3),
              e = 38 + Math.sin(a + Math.sin(n * 0.8 + S.f) * 0.3) * (18 + n * 3);
            (A.thickLine(v, o, i, e, Math.max(1, 4 - n * 0.6), n % 2 ? 4856426 : 3805264), (v = i), (o = e));
          }
        }
        (A.circle(38, 38, 18, 2755130), A.circle(38, 38, 16, 15259888), A.circle(35, 34, 10, 16446719));
        for (let t = 0; t < 6; t++) {
          const a = t * 1.1;
          A.line(38 + Math.cos(a) * 14, 38 + Math.sin(a) * 14, 38 + Math.cos(a) * 9, 38 + Math.sin(a) * 9, 12599408);
        }
        const h = S.wind || S.atk ? 16728224 : S.sp ? 4259792 : 9449680,
          m = S.atk ? 4 : 2;
        (A.circle(38 + m, 38, 8, h),
          A.circle(38 + m, 38, S.wind ? 2 : 4, 524296),
          A.px(38 + m - 2, 35, 16777215),
          A.px(38 + m - 3, 35, 16777215),
          S.hurt && A.line(28, 26, 32, 32, 6291504));
      },
    },
    king: {
      w: 56,
      h: 70,
      draw: (A, S, T, C) => {
        const t = S.b * 2;
        A.poly(
          [
            [14, C - 6 - t],
            [20, C - 46],
            [36, C - 46],
            [42, C - 6 - t],
          ],
          2767482,
        );
        for (let i = 0; i < 5; i++)
          A.poly(
            [
              [14 + i * 6, C - 6 - t],
              [17 + i * 6, C - 14 - t],
              [20 + i * 6, C - 6 - t],
            ],
            1712720,
          );
        (A.rect(26, C - 44, 4, 30, 14729280), A.rect(18, C - 48, 20, 6, 5909098), A.rect(18, C - 48, 20, 1, 14729280));
        const a = C - 60;
        (A.ellipse(28, a, 7, 8, 14736584),
          A.rect(28, a - 1, 3, 3, 1052696),
          A.rect(24, a - 1, 3, 3, 1052696),
          A.px(29, a, 8438015),
          A.px(25, a, 8438015),
          A.rect(25, a + 5, 7, 1, 1052696));
        for (let i = 0; i < 3; i++) A.px(26 + i * 2, a + 5, 14736584);
        (A.rect(20, a - 9, 16, 3, 14729280),
          [20, 25, 30, 35].forEach((i) =>
            A.poly(
              [
                [i, a - 9],
                [i + 1, a - 15],
                [i + 2, a - 9],
              ],
              14729280,
            ),
          ),
          A.px(28, a - 8, 16724032));
        const v = S.wind ? -6 : S.atk ? 4 : 0;
        A.thickLine(38, C - 42, 44 + v, C - 50 + (S.wind ? -8 : 0), 3, 2767482);
        const o = 46 + v,
          n = C - 30;
        if (
          (A.line(o, n + 26, o, n - 30 + (S.wind ? -6 : 0), 6969914),
          A.circle(o, n - 33 + (S.wind ? -6 : 0), 4, 8429823),
          A.px(o - 1, n - 34 + (S.wind ? -6 : 0), 16777215),
          S.sp)
        )
          for (let i = 0; i < 6; i++) {
            const e = i * 1.05 + S.f;
            A.circle(28 + Math.cos(e) * 22, a + 20 + Math.sin(e) * 14, 2, 8429823);
          }
      },
    },
    warden: {
      w: 72,
      h: 80,
      draw: (A, S, T, C) => {
        const t = S.b * 2,
          a = 36,
          v = 40 - t;
        (A.poly(
          [
            [a - 16, v - 8],
            [a, v - 30],
            [a + 16, v - 8],
            [a + 12, v + 22],
            [a, v + 30],
            [a - 12, v + 22],
          ],
          1060910,
        ),
          A.poly(
            [
              [a - 12, v - 6],
              [a, v - 24],
              [a + 12, v - 6],
              [a + 9, v + 18],
              [a, v + 24],
              [a - 9, v + 18],
            ],
            2124388,
          ),
          A.line(a, v - 24, a, v + 24, 4247744),
          A.line(a - 12, v - 6, a + 12, v - 6, 4247744),
          A.circle(a, v, S.wind || S.sp ? 7 : 5, 9060607),
          A.circle(a, v, 2, 16777215),
          A.poly(
            [
              [a - 6, v - 30],
              [a, v - 40],
              [a + 6, v - 30],
            ],
            4247744,
          ),
          A.rect(a - 4, v - 34, 8, 2, 1052688),
          A.rect(a + 1, v - 34, 2, 2, 9060607));
        for (let o = 0; o < 6; o++) {
          const n = (o / 6) * Math.PI * 2 + S.f * 0.25,
            i = S.atk ? 34 : 28,
            e = a + Math.cos(n) * i,
            r = v + Math.sin(n) * i * 0.8;
          A.poly(
            [
              [e, r - 5],
              [e + 3, r],
              [e, r + 5],
              [e - 3, r],
            ],
            o % 2 ? 4247744 : 8454128,
          );
        }
      },
    },
  };

export function bakeBossTex(A) {
  for (const [S, T] of Object.entries(OLD_BOSS_ART)) {
    const C = makeFrames(8, T.w, T.h, (E, R) => T.draw(E, bossPose(R), T.w, T.h));
    addSheet(A, `b_${S}`, C, T.w, T.h);
  }
  for (const d of BOSSES) {
    const T = d.sprite && OLD_BOSS_ART[d.sprite];
    if (!T) continue;
    const C = makeFrames(8, T.w, T.h, (E, R) => T.draw(E, bossPose(R), T.w, T.h));
    (frTint(C, d.tint, d.amt), addSheet(A, `b_${d.id}`, C, T.w, T.h));
  }
}

export const BOSS_SIZES = Object.fromEntries(Object.entries(OLD_BOSS_ART).map(([A, S]) => [A, { w: S.w, h: S.h }]));

export function bakeMiscTex(A) {
  (addTex(
    A,
    "px1",
    (() => {
      const C = new PixelCanvas(2, 2);
      return (C.rect(0, 0, 2, 2, 16777215), C);
    })(),
  ),
    addTex(
      A,
      "px3",
      (() => {
        const C = new PixelCanvas(3, 3);
        return (C.rect(0, 0, 3, 3, 16777215), C);
      })(),
    ),
    addTex(
      A,
      "soft",
      (() => {
        const C = new PixelCanvas(8, 8);
        return (
          C.circle(4, 4, 3.5, 16777215, 90),
          C.circle(4, 4, 2.5, 16777215, 160),
          C.circle(4, 4, 1.2, 16777215),
          C
        );
      })(),
    ),
    addTex(
      A,
      "spark",
      (() => {
        const C = new PixelCanvas(7, 7);
        return (C.line(3, 0, 3, 6, 16777215), C.line(0, 3, 6, 3, 16777215), C.px(3, 3, 16777215), C);
      })(),
    ),
    addTex(
      A,
      "leaf",
      (() => {
        const C = new PixelCanvas(5, 4);
        return (C.rect(1, 0, 3, 4, 16777215), C.rect(0, 1, 5, 2, 16777215), C);
      })(),
    ),
    addTex(
      A,
      "flake",
      (() => {
        const C = new PixelCanvas(5, 5);
        return (
          C.px(2, 0, 16777215),
          C.px(2, 4, 16777215),
          C.px(0, 2, 16777215),
          C.px(4, 2, 16777215),
          C.rect(1, 1, 3, 3, 16777215),
          C
        );
      })(),
    ),
    addTex(
      A,
      "shadow",
      (() => {
        const C = new PixelCanvas(24, 6);
        return (C.ellipse(12, 3, 11, 2.5, 0, 90), C);
      })(),
    ),
    addSheet(
      A,
      "coin",
      makeFrames(
        6,
        8,
        8,
        (C, E) => {
          const R = [3.5, 2.8, 1.5, 0.6, 1.5, 2.8][E];
          (C.ellipse(4, 4, R, 3.5, 15773728),
            C.ellipse(4, 4, Math.max(0.3, R - 1), 2.5, 16769120),
            R > 1 && C.px(4 - Math.floor(R / 2), 2, 16777215));
        },
        6963216,
      ),
      8,
      8,
    ),
    addSheet(
      A,
      "coinbig",
      makeFrames(
        6,
        12,
        12,
        (C, E) => {
          const R = [5.5, 4.5, 2.5, 1, 2.5, 4.5][E];
          (C.ellipse(6, 6, R, 5.5, 15773728),
            C.ellipse(6, 6, Math.max(0.3, R - 1.5), 4, 16769120),
            R > 2 && (C.rect(5, 4, 2, 4, 13668368), C.px(6 - Math.floor(R / 2), 3, 16777215)));
        },
        6963216,
      ),
      12,
      12,
    ),
    addSheet(
      A,
      "explode",
      makeFrames(
        7,
        48,
        48,
        (C, E) => {
          const R = 6 + E * 3.5;
          (E < 5 && C.circle(24, 24, R, E < 2 ? 16777215 : 16765024, 255 - E * 35),
            E > 0 && C.ring(24, 24, R + 2, 3, E < 3 ? 16752688 : 12603424, 255 - E * 30));
          for (let h = 0; h < 8; h++) {
            const m = h * 0.785 + E * 0.1;
            C.circle(
              24 + Math.cos(m) * (R + 4),
              24 + Math.sin(m) * (R + 4),
              Math.max(0.5, 3 - E * 0.4),
              5917258,
              200 - E * 25,
            );
          }
        },
        null,
      ),
      48,
      48,
    ),
    addSheet(
      A,
      "hitspark",
      makeFrames(
        4,
        20,
        20,
        (C, E) => {
          const R = 3 + E * 2.5;
          for (let h = 0; h < 6; h++) {
            const m = h * 1.047 + 0.3;
            C.line(
              10 + Math.cos(m) * (R - 2),
              10 + Math.sin(m) * (R - 2),
              10 + Math.cos(m) * R,
              10 + Math.sin(m) * R,
              16777215,
              255 - E * 50,
            );
          }
          E < 2 && C.circle(10, 10, 3 - E, 16777215);
        },
        null,
      ),
      20,
      20,
    ),
    addSheet(
      A,
      "ring",
      makeFrames(
        6,
        64,
        64,
        (C, E) => {
          const R = 8 + E * 4.5;
          C.ring(32, 32, R, 3 - E * 0.3, 16777215, 255 - E * 38);
        },
        null,
      ),
      64,
      64,
    ),
    addSheet(
      A,
      "shockwave",
      makeFrames(
        4,
        24,
        30,
        (C, E) => {
          for (let R = 0; R < 30; R++) {
            const h = Math.max(1, Math.round(7 * Math.sin((R / 29) * Math.PI)));
            (C.rect(14 - h, R, h + 2, 1, 15784096, 220), C.px(15 + (E % 2), R, 16777215));
          }
          for (let R = 0; R < 4; R++) C.circle(6 + R * 3 - E, 27 - ((R * 5 + E * 3) % 12), 1.5, 13152392, 200);
        },
        null,
      ),
      24,
      30,
    ),
    addSheet(
      A,
      "iceburst",
      makeFrames(
        5,
        96,
        96,
        (C, E) => {
          const R = 12 + E * 8;
          (C.ring(48, 48, R, 4, 10545407, 230 - E * 40), C.ring(48, 48, R - 5, 2, 16777215, 160 - E * 30));
          for (let h = 0; h < 10; h++) {
            const m = h * 0.628,
              t = 48 + Math.cos(m) * R,
              a = 48 + Math.sin(m) * R;
            C.poly(
              [
                [t, a - 4],
                [t + 2, a],
                [t, a + 4],
                [t - 2, a],
              ],
              14743807,
              230 - E * 40,
            );
          }
        },
        null,
      ),
      96,
      96,
    ),
    addSheet(
      A,
      "flame",
      makeFrames(
        4,
        14,
        22,
        (C, E) => {
          const R = 16 + (E % 2) * 3;
          (C.poly(
            [
              [2, 21],
              [7, 21 - R],
              [12, 21],
            ],
            16732176,
          ),
            C.poly(
              [
                [4, 21],
                [7 + (E % 2 ? 1 : -1), 24 - R],
                [10, 21],
              ],
              16752672,
            ),
            C.poly(
              [
                [6, 21],
                [7, 21 - R * 0.45],
                [8, 21],
              ],
              16773280,
            ));
        },
        null,
      ),
      14,
      22,
    ),
    addSheet(
      A,
      "rockspike",
      makeFrames(4, 16, 32, (C, E) => {
        const R = [10, 24, 30, 22][E];
        (C.poly(
          [
            [2, 31],
            [8, 31 - R],
            [14, 31],
          ],
          10127984,
        ),
          C.poly(
            [
              [8, 31 - R],
              [14, 31],
              [10, 31],
            ],
            6969928,
          ),
          C.line(6, 28, 8, 32 - R, 13154456));
      }),
      16,
      32,
    ),
    addSheet(
      A,
      "icespike",
      makeFrames(4, 16, 36, (C, E) => {
        const R = [12, 28, 34, 26][E];
        (C.poly(
          [
            [3, 35],
            [8, 35 - R],
            [13, 35],
          ],
          9492735,
        ),
          C.line(7, 33, 8, 36 - R, 16777215),
          C.poly(
            [
              [8, 35 - R],
              [13, 35],
              [10, 35],
            ],
            5279936,
          ));
      }),
      16,
      36,
    ),
    addSheet(
      A,
      "vine",
      makeFrames(4, 16, 40, (C, E) => {
        const R = [10, 30, 38, 28][E];
        for (let h = 0; h < R; h++) {
          const m = 8 + Math.sin(h * 0.3) * 3;
          C.rect(m - 2, 39 - h, 4, 1, h % 5 === 0 ? 9097296 : 4885034);
        }
        C.poly(
          [
            [5, 39 - R + 4],
            [8, 39 - R - 3],
            [11, 39 - R + 4],
          ],
          6991936,
        );
      }),
      16,
      40,
    ),
    addSheet(
      A,
      "tentacle_up",
      makeFrames(4, 18, 48, (C, E) => {
        const R = [12, 34, 46, 30][E];
        for (let h = 0; h < R; h++) {
          const m = h / 46;
          C.rect(9 + Math.sin(h * 0.18) * 3 - (5 - m * 4), 47 - h, (5 - m * 4) * 2, 1, h % 4 ? 5909114 : 10115776);
        }
      }),
      18,
      48,
    ),
    addTex(
      A,
      "lightning",
      (() => {
        const C = new PixelCanvas(8, 8);
        return (C.rect(2, 0, 4, 8, 16775344), C.rect(3, 0, 2, 8, 16777215), C);
      })(),
    ),
    addSheet(
      A,
      "portalfx",
      makeFrames(4, 32, 48, (C, E) => {
        (C.ellipse(16, 24, 12, 21, 4247744, 120), C.ellipse(16, 24, 9, 17, 1054760));
        for (let R = 0; R < 6; R++) {
          const h = R + E * 0.5;
          C.px(16 + Math.cos(h) * 8, 24 + Math.sin(h) * 15, 8454128);
        }
      }),
      32,
      48,
    ),
    addTex(
      A,
      "warn",
      (() => {
        const C = new PixelCanvas(32, 6);
        for (let E = 0; E < 32; E++) for (let R = 0; R < 6; R++) ((E + R) >> 1) % 2 === 0 && C.px(E, R, 16724e3, 200);
        return (C.rect(0, 0, 32, 1, 16777215), C);
      })(),
    ),
    addTex(
      A,
      "warncircle",
      (() => {
        const C = new PixelCanvas(64, 64);
        return (C.ring(32, 32, 31, 2, 16724e3, 220), C.circle(32, 32, 29, 16724e3, 50), C);
      })(),
    ),
    addTex(
      A,
      "beam",
      (() => {
        const C = new PixelCanvas(16, 12);
        return (C.rect(0, 2, 16, 8, 13656319, 200), C.rect(0, 4, 16, 4, 16769279), C);
      })(),
    ));
  const S = (C, E, R, h) =>
    addSheet(
      A,
      C,
      makeFrames(2, 22, 18, (m, t) => {
        (m.rect(1, 8, 20, 10, E),
          m.rect(1, 8, 20, 1, shade(E, 0.3)),
          m.rect(1, 12, 20, 2, R),
          m.rect(9, 11, 4, 5, R),
          m.px(10, 13, h),
          m.px(11, 13, h),
          m.rect(1, 8, 2, 10, R),
          m.rect(19, 8, 2, 10, R),
          t === 0
            ? (m.rect(1, 2, 20, 6, shade(E, 0.1)),
              m.rect(1, 2, 20, 1, shade(E, 0.4)),
              m.rect(1, 6, 20, 2, R),
              m.rect(9, 5, 4, 3, R))
            : (m.poly(
                [
                  [1, 8],
                  [3, 0],
                  [21, 0],
                  [21, 8],
                ],
                shade(E, -0.2),
              ),
              m.rect(3, 0, 18, 1, R),
              m.rect(3, 7, 16, 2, 16769120),
              m.px(8, 6, 16777215),
              m.px(14, 6, 16777215)));
      }),
      22,
      18,
    );
  (S("chest", 9067050, 5917242, 12632256),
    S("chest_rare", 3824288, 14200896, 8446207),
    S("chest_epic", 6957706, 16764992, 16736511),
    addSheet(
      A,
      "altar",
      makeFrames(4, 28, 32, (C, E) => {
        (C.rect(4, 24, 20, 8, 8025216),
          C.rect(4, 24, 20, 2, 11051696),
          C.rect(7, 14, 14, 10, 6972528),
          C.rect(7, 14, 14, 1, 10130592),
          C.rect(2, 12, 24, 3, 9077904),
          C.px(13, 18, 16765024),
          C.px(14, 18, 16765024));
        const R = [0, 1, 2, 1][E];
        (C.circle(14, 6 - R, 3, 16769152, 230), C.circle(14, 6 - R, 5, 16765024, 70), C.px(13, 5 - R, 16777215));
      }),
      28,
      32,
    ),
    addSheet(
      A,
      "shrine_deal",
      makeFrames(4, 26, 36, (C, E) => {
        (C.rect(5, 28, 16, 8, 3809328),
          C.poly(
            [
              [7, 28],
              [9, 6],
              [17, 6],
              [19, 28],
            ],
            5909056,
          ),
          C.rect(6, 4, 14, 3, 8010320),
          C.circle(13, 16, 4, 2099216),
          C.circle(13, 16, 2, E % 2 ? 16724048 : 12591168),
          C.px(12, 15, 16752816));
        for (let R = 0; R < 3; R++) C.px(9 + R * 4, 30 + ((E + R) % 2), 10489904);
      }),
      26,
      36,
    ),
    addSheet(
      A,
      "spring",
      makeFrames(4, 40, 20, (C, E) => {
        (C.ellipse(20, 15, 18, 5, 5925498), C.ellipse(20, 14, 15, 3.5, 5292256), C.ellipse(16, 13, 5, 1, 12646655));
        for (let R = 0; R < 3; R++) C.px(10 + R * 9 + E, 10 - ((E + R) % 3), 12648432);
        (C.rect(2, 10, 4, 8, 9077880), C.rect(34, 10, 4, 8, 9077880));
      }),
      40,
      20,
    ),
    addTex(
      A,
      "orevein",
      (() => {
        const C = new PixelCanvas(26, 24);
        C.ellipse(13, 15, 12, 9, 5129824);
        for (const [E, R] of [
          [7, 12],
          [14, 9],
          [18, 15],
          [10, 18],
        ])
          (C.poly(
            [
              [E - 2, R + 2],
              [E, R - 4],
              [E + 2, R + 2],
            ],
            16764992,
          ),
            C.px(E, R - 2, 16777215));
        return (C.outline(), C);
      })(),
    ),
    addTex(
      A,
      "icebox",
      (() => {
        const C = new PixelCanvas(26, 30);
        return (
          C.rect(1, 1, 24, 29, 9490672, 200),
          C.rect(1, 1, 24, 2, 16777215),
          C.line(4, 6, 10, 20, 16777215, 200),
          C.rect(8, 10, 10, 16, 6969930, 150),
          C.circle(13, 9, 4, 14725264, 150),
          C.outline(3166320),
          C
        );
      })(),
    ),
    addTex(
      A,
      "relic",
      (() => {
        const C = new PixelCanvas(28, 14);
        return (
          C.ellipse(14, 10, 13, 4, 13146200),
          C.ellipse(14, 9, 11, 3, 14727288),
          C.rect(10, 2, 8, 7, 3842192),
          C.rect(12, 0, 4, 3, 16764992),
          C.px(13, 4, 16777215),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "armory",
      (() => {
        const C = new PixelCanvas(30, 30);
        (C.rect(2, 4, 26, 26, 5913122), C.rect(2, 4, 26, 2, 9071178));
        for (let E = 0; E < 4; E++) (C.line(6 + E * 6, 8, 6 + E * 6, 26, 10528944), C.px(6 + E * 6, 7, 16777215));
        return (C.rect(2, 20, 26, 2, 3811866), C.outline(), C);
      })(),
    ),
    addSheet(
      A,
      "riftgate",
      makeFrames(4, 30, 44, (C, E) => {
        (C.ellipse(15, 22, 11, 20, 6299808, 160), C.ellipse(15, 22, 8, 16, 1048600));
        for (let R = 0; R < 8; R++) {
          const h = R * 0.785 + E * 0.4;
          C.px(15 + Math.cos(h) * 9, 22 + Math.sin(h) * 18, 13668607);
        }
      }),
      30,
      44,
    ),
    addSheet(
      A,
      "rune",
      makeFrames(2, 16, 16, (C, E) => {
        (C.ring(8, 8, 7, 1, E ? 12638463 : 6324416),
          C.poly(
            [
              [8, 3],
              [12, 8],
              [8, 13],
              [4, 8],
            ],
            E ? 16777215 : 8425664,
          ));
      }),
      16,
      16,
    ),
    addTex(
      A,
      "banner_elite",
      (() => {
        const C = new PixelCanvas(16, 40);
        return (
          C.rect(2, 0, 2, 40, 4864554),
          C.poly(
            [
              [4, 2],
              [15, 4],
              [15, 20],
              [9, 17],
              [4, 20],
            ],
            9050650,
          ),
          C.circle(9, 10, 3, 15261904),
          C.px(8, 10, 1052688),
          C.px(10, 10, 1052688),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "wagon",
      (() => {
        const C = new PixelCanvas(48, 28);
        return (
          C.rect(4, 8, 36, 12, 8018490),
          C.rect(4, 8, 36, 2, 10123866),
          C.poly(
            [
              [4, 8],
              [10, 0],
              [34, 0],
              [40, 8],
            ],
            14207136,
          ),
          C.circle(10, 22, 5, 4864554),
          C.circle(34, 23, 5, 4864554),
          C.px(10, 22, 10132122),
          C.px(34, 23, 10132122),
          C.line(40, 16, 47, 20, 5917242),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "record_flag",
      (() => {
        const C = new PixelCanvas(14, 40);
        return (
          C.rect(1, 0, 2, 40, 14209216),
          C.poly(
            [
              [3, 1],
              [13, 5],
              [3, 10],
            ],
            16764992,
          ),
          C.px(5, 5, 16777215),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "milestone_post",
      (() => {
        const C = new PixelCanvas(12, 28);
        return (
          C.rect(5, 6, 2, 22, 6965802),
          C.rect(0, 0, 12, 8, 9071170),
          C.rect(0, 0, 12, 1, 11045466),
          C.outline(),
          C
        );
      })(),
    ),
    addSheet(
      A,
      "gate",
      makeFrames(2, 16, 96, (C, E) => {
        for (let R = 0; R < 96; R += 8)
          (C.rect(1, R, 14, 7, E ? 10113088 : 5920872), C.rect(1, R, 14, 1, E ? 12611680 : 9078944));
        for (let R = 3; R < 16; R += 5) C.rect(R, 0, 2, 96, 2762800);
      }),
      16,
      96,
    ),
    addTex(
      A,
      "spikes",
      (() => {
        const C = new PixelCanvas(16, 8);
        for (let E = 0; E < 4; E++)
          (C.poly(
            [
              [E * 4, 8],
              [E * 4 + 2, 0],
              [E * 4 + 4, 8],
            ],
            12632264,
          ),
            C.line(E * 4 + 2, 1, E * 4 + 2, 7, 16777215));
        return (C.outline(), C);
      })(),
    ),
    addSheet(
      A,
      "pool_poison",
      makeFrames(
        4,
        16,
        6,
        (C, E) => {
          (C.rect(0, 1, 16, 5, 5937696, 220),
            C.rect(0, 1, 16, 1, 10543168),
            C.circle((E * 4 + 3) % 16, 3, 1, 13696896));
        },
        null,
      ),
      16,
      6,
    ),
    addSheet(
      A,
      "pool_void",
      makeFrames(
        4,
        16,
        6,
        (C, E) => {
          (C.rect(0, 1, 16, 5, 3803738, 230), C.rect(0, 1, 16, 1, 11559167), C.px((E * 5 + 2) % 16, 2, 16765183));
        },
        null,
      ),
      16,
      6,
    ),
    addTex(
      A,
      "quicksand",
      (() => {
        const C = new PixelCanvas(16, 6);
        C.rect(0, 0, 16, 6, 11567176, 230);
        for (let E = 0; E < 16; E += 3) C.px(E, 1 + (E % 2), 14198888);
        return C;
      })(),
    ),
    addTex(
      A,
      "icefloor",
      (() => {
        const C = new PixelCanvas(16, 4);
        return (C.rect(0, 0, 16, 4, 12118271, 210), C.rect(0, 0, 16, 1, 16777215), C.line(2, 2, 6, 2, 16777215), C);
      })(),
    ),
    addTex(
      A,
      "stalactite",
      (() => {
        const C = new PixelCanvas(12, 22);
        return (
          C.poly(
            [
              [0, 0],
              [6, 22],
              [12, 0],
            ],
            6972544,
          ),
          C.line(4, 0, 6, 18, 10130608),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "icicle",
      (() => {
        const C = new PixelCanvas(10, 22);
        return (
          C.poly(
            [
              [0, 0],
              [5, 22],
              [10, 0],
            ],
            10541296,
          ),
          C.line(3, 0, 5, 18, 16777215),
          C.outline(3166320),
          C
        );
      })(),
    ),
    addTex(
      A,
      "firevent",
      (() => {
        const C = new PixelCanvas(16, 6);
        return (
          C.rect(1, 1, 14, 5, 3816e3),
          C.rect(3, 2, 10, 2, 1050632),
          C.px(5, 2, 16736288),
          C.px(10, 3, 16736288),
          C.outline(),
          C
        );
      })(),
    ),
    addTex(
      A,
      "arrowtrap",
      (() => {
        const C = new PixelCanvas(16, 16);
        return (
          C.rect(0, 0, 16, 16, 6969940),
          C.rect(0, 0, 16, 1, 10128004),
          C.rect(5, 6, 11, 4, 2101264),
          C.circle(4, 8, 2, 12595232),
          C.outline(),
          C
        );
      })(),
    ),
    addSheet(
      A,
      "runetrap",
      makeFrames(
        2,
        20,
        8,
        (C, E) => {
          (C.ellipse(10, 5, 9, 2.5, E ? 10535167 : 5271744, 220),
            C.poly(
              [
                [10, 2],
                [13, 5],
                [10, 8],
                [7, 5],
              ],
              E ? 16777215 : 9480447,
            ));
        },
        null,
      ),
      20,
      8,
    ));
  const T = (C, E, R, h, m = !0) => {
    const t = new PixelCanvas(E, R);
    (h(t), m && t.outline(), addTex(A, C, t));
  };
  (T(
    "d_grass",
    10,
    7,
    (C) => {
      for (let E = 0; E < 5; E++) C.line(1 + E * 2, 6, E * 2 + (E % 2 ? 2 : 0), 1 + (E % 3), 7389248);
    },
    !1,
  ),
    T("d_flower", 7, 9, (C) => {
      (C.line(3, 8, 3, 3, 4885034), C.circle(3, 2, 2, 15786080), C.px(3, 2, 14704672));
    }),
    T("d_rock", 14, 8, (C) => {
      (C.ellipse(7, 5, 6, 3.5, 9077880), C.ellipse(6, 4, 3, 1.5, 11578010));
    }),
    T("d_ruin", 16, 30, (C) => {
      (C.rect(3, 4, 10, 26, 10130568),
        C.rect(1, 0, 14, 5, 11578010),
        C.rect(3, 4, 2, 26, 8025192),
        C.line(8, 8, 10, 14, 6972504),
        C.rect(10, 0, 5, 3, 0, 0));
    }),
    T("d_tree", 34, 54, (C) => {
      (C.rect(14, 26, 6, 28, 6964264),
        C.rect(14, 26, 2, 28, 9067060),
        C.circle(17, 18, 13, 4885050),
        C.circle(9, 24, 8, 3832362),
        C.circle(25, 24, 9, 3832362),
        C.circle(14, 13, 5, 6990410));
    }),
    T("d_darktree", 30, 64, (C) => {
      (C.rect(12, 10, 7, 54, 2760728),
        C.line(15, 22, 4, 8, 2760728),
        C.line(16, 16, 27, 4, 2760728),
        C.line(14, 36, 3, 30, 2760728),
        C.circle(4, 8, 4, 1980954),
        C.circle(26, 5, 5, 1980954),
        C.circle(15, 7, 6, 2507818),
        C.px(14, 30, 10543168));
    }),
    T("d_mushroom", 12, 12, (C) => {
      (C.rect(5, 6, 3, 6, 14209208), C.ellipse(6, 5, 5, 3, 9058976), C.px(4, 4, 15257840), C.px(8, 4, 15257840));
    }),
    T("d_glowshroom", 8, 10, (C) => {
      (C.rect(3, 5, 2, 5, 12638400), C.ellipse(4, 4, 3.5, 2.5, 6348960), C.px(3, 3, 14745584));
    }),
    T("d_crystal", 14, 18, (C) => {
      (C.poly(
        [
          [2, 18],
          [4, 6],
          [7, 18],
        ],
        4243680,
      ),
        C.poly(
          [
            [6, 18],
            [9, 0],
            [12, 18],
          ],
          6349055,
        ),
        C.line(9, 3, 9, 15, 14745599));
    }),
    T("d_stalag", 12, 20, (C) => {
      (C.poly(
        [
          [0, 20],
          [6, 0],
          [12, 20],
        ],
        5129824,
      ),
        C.line(5, 4, 4, 18, 6972032));
    }),
    T("d_cactus", 16, 26, (C) => {
      (C.rect(6, 4, 4, 22, 4885050),
        C.rect(6, 4, 1, 22, 6990410),
        C.rect(1, 10, 5, 3, 4885050),
        C.rect(1, 6, 3, 6, 4885050),
        C.rect(10, 13, 5, 3, 4885050),
        C.rect(12, 9, 3, 6, 4885050),
        C.px(8, 2, 15753344));
    }),
    T("d_bones", 16, 8, (C) => {
      (C.ellipse(4, 5, 3, 2.5, 15261896),
        C.px(3, 5, 3156e3),
        C.line(7, 6, 15, 4, 15261896),
        C.line(9, 7, 14, 7, 14209208));
    }),
    T("d_pillar_sand", 14, 34, (C) => {
      (C.rect(2, 4, 10, 30, 14200952), C.rect(0, 0, 14, 5, 15255696), C.rect(2, 4, 2, 30, 12095576));
      for (let E = 10; E < 34; E += 7) C.rect(2, E, 10, 1, 12095576);
    }),
    T("d_pine", 24, 44, (C) => {
      C.rect(10, 36, 4, 8, 5914672);
      for (let E = 0; E < 4; E++) {
        const R = 11 - E * 2.3,
          h = 38 - E * 9;
        (C.poly(
          [
            [12 - R, h],
            [12, h - 12],
            [12 + R, h],
          ],
          2775626,
        ),
          C.line(12 - R, h, 12, h - 3, 16777215));
      }
    }),
    T("d_snowrock", 18, 10, (C) => {
      (C.ellipse(9, 6, 8, 4, 8951976), C.ellipse(9, 3.5, 7, 2, 16777215));
    }),
    T("d_torch", 8, 22, (C) => {
      (C.rect(3, 8, 2, 14, 4864554),
        C.rect(2, 6, 4, 3, 6972528),
        C.poly(
          [
            [2, 6],
            [4, 0],
            [6, 6],
          ],
          16744480,
        ),
        C.px(4, 3, 16773280));
    }),
    T("d_bannerpole", 14, 40, (C) => {
      (C.rect(2, 0, 2, 40, 3811874),
        C.poly(
          [
            [4, 2],
            [13, 2],
            [13, 22],
            [8, 18],
            [4, 22],
          ],
          10103330,
        ),
        C.circle(8, 9, 2, 14200896));
    }),
    T("d_barrel", 12, 14, (C) => {
      (C.rect(1, 1, 10, 13, 8018490),
        C.rect(1, 4, 10, 1, 4868690),
        C.rect(1, 10, 10, 1, 4868690),
        C.rect(1, 1, 10, 1, 10123866));
    }),
    T("d_voidcrystal", 14, 22, (C) => {
      (C.poly(
        [
          [2, 22],
          [5, 6],
          [8, 22],
        ],
        9060560,
      ),
        C.poly(
          [
            [6, 22],
            [10, 0],
            [13, 22],
          ],
          11559167,
        ),
        C.line(10, 3, 10, 18, 15782143));
    }),
    T("d_tendril", 10, 26, (C) => {
      for (let E = 0; E < 26; E++)
        C.rect(5 + Math.sin(E * 0.35) * 3 - (1 + (26 - E) / 12), E, 2 + (26 - E) / 6, 1, 3807818);
    }),
    T("d_statue", 16, 36, (C) => {
      (C.rect(2, 30, 12, 6, 10130592),
        C.rect(5, 12, 6, 18, 13156560),
        C.circle(8, 8, 4, 13156560),
        C.line(10, 14, 14, 6, 13156560),
        C.rect(5, 12, 1, 18, 11051184));
    }),
    T("d_column", 14, 44, (C) => {
      (C.rect(2, 4, 10, 36, 14209208), C.rect(0, 0, 14, 5, 15261896), C.rect(0, 40, 14, 4, 15261896));
      for (let E = 4; E < 12; E += 3) C.line(E, 6, E, 38, 12103832);
      C.rect(0, 4, 14, 1, 12623936);
    }),
    T("d_lamp_arcane", 10, 24, (C) => {
      (C.rect(4, 8, 2, 16, 5919848), C.circle(5, 5, 4, 6324432), C.circle(5, 5, 2, 13689087));
    }));
}
