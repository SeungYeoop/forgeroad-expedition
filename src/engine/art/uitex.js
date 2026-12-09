// UI 판·단추 텍스처 · 옛 거점 건물 · 특성 아이콘 · 카드
import { PixelCanvas, addSheet, addTex, makeFrames, shade } from "../pixel.js";
import { ARMORS, bakeNpcSheet } from "../data/armors.js";
import { SKILLS } from "../data/skills.js";

function panelPix(A, S, T, C, E, R) {
  const h = new PixelCanvas(A, S);
  return (
    h.rect(1, 1, A - 2, S - 2, T),
    h.rect(1, 0, A - 2, 1, C),
    h.rect(1, S - 1, A - 2, 1, C),
    h.rect(0, 1, 1, S - 2, C),
    h.rect(A - 1, 1, 1, S - 2, C),
    h.rect(2, 1, A - 4, 1, E),
    h.rect(1, 2, 1, S - 4, E),
    h.rect(2, S - 2, A - 4, 1, shade(T, -0.35)),
    h.rect(A - 2, 2, 1, S - 4, shade(T, -0.35)),
    R !== void 0 &&
      (h.rect(3, 3, A - 6, 1, R),
      h.rect(3, S - 4, A - 6, 1, R),
      h.rect(3, 3, 1, S - 6, R),
      h.rect(A - 4, 3, 1, S - 6, R)),
    h
  );
}

export function bakeUiTex(A) {
  (addTex(A, "ui_panel", panelPix(24, 24, 1906723, 657420, 5917242, 3813440)),
    addTex(A, "ui_panel_gold", panelPix(24, 24, 2300952, 657420, 11569728, 6967344)),
    addTex(A, "ui_inner", panelPix(16, 16, 2761523, 1183254, 4076616)),
    addTex(A, "ui_inner_sel", panelPix(16, 16, 3813448, 14200912, 5917290)),
    addTex(A, "ui_btn", panelPix(16, 14, 5914672, 1314314, 10121296)),
    addTex(A, "ui_btn_hi", panelPix(16, 14, 8017976, 1314314, 13672544)),
    addTex(A, "ui_btn_off", panelPix(16, 14, 3420206, 1314314, 4867138)),
    addTex(A, "ui_btn_green", panelPix(16, 14, 3037744, 660490, 6332496)),
    addTex(A, "ui_btn_green_hi", panelPix(16, 14, 3832378, 660490, 9490544)),
    addTex(A, "ui_slot", panelPix(22, 22, 2301226, 657420, 4866128, 3156026)),
    addTex(A, "ui_slot_sel", panelPix(22, 22, 3024440, 16765024, 9072720)),
    addTex(A, "ui_bar", panelPix(16, 8, 1314324, 657420, 3813440)),
    addTex(A, "ui_tooltip", panelPix(12, 12, 1314842, 657420, 6969930)),
    addTex(
      A,
      "icon_gold",
      (() => {
        const E = new PixelCanvas(9, 9);
        return (
          E.circle(4, 4, 3.5, 15773728),
          E.circle(4, 4, 2, 16769120),
          E.px(3, 2, 16777215),
          E.outline(6963216),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_heart",
      (() => {
        const E = new PixelCanvas(9, 8);
        return (
          E.circle(2.5, 2.5, 2.2, 14692416),
          E.circle(6, 2.5, 2.2, 14692416),
          E.poly(
            [
              [0, 3],
              [4.5, 8],
              [9, 3],
            ],
            14692416,
          ),
          E.px(2, 1, 16756912),
          E.outline(),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_flag",
      (() => {
        const E = new PixelCanvas(8, 10);
        return (
          E.rect(0, 0, 1, 10, 14209216),
          E.poly(
            [
              [1, 0],
              [8, 2.5],
              [1, 5],
            ],
            16764992,
          ),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_skull",
      (() => {
        const E = new PixelCanvas(9, 9);
        return (
          E.circle(4, 3.5, 3.5, 15261904),
          E.rect(2, 6, 5, 3, 15261904),
          E.px(3, 3, 1052688),
          E.px(5, 3, 1052688),
          E.px(3, 7, 1052688),
          E.px(5, 7, 1052688),
          E.outline(),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_crown",
      (() => {
        const E = new PixelCanvas(10, 8);
        return (
          E.rect(0, 4, 10, 4, 16764992),
          E.poly(
            [
              [0, 4],
              [0, 0],
              [3, 3],
              [5, 0],
              [7, 3],
              [10, 0],
              [10, 4],
            ],
            16764992,
          ),
          E.px(5, 5, 16724032),
          E.outline(),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_lock",
      (() => {
        const E = new PixelCanvas(9, 10);
        return (
          E.ring(4.5, 3.5, 3, 1, 11579576),
          E.rect(1, 4, 8, 6, 14200912),
          E.px(4, 6, 3153936),
          E.px(4, 7, 3153936),
          E.outline(),
          E
        );
      })(),
    ),
    addTex(
      A,
      "icon_check",
      (() => {
        const E = new PixelCanvas(9, 8);
        return (
          E.line(1, 4, 3, 6, 7397488),
          E.line(3, 6, 8, 1, 7397488),
          E.line(1, 5, 3, 7, 4235328),
          E.line(3, 7, 8, 2, 4235328),
          E
        );
      })(),
    ),
    addTex(
      A,
      "ui_key",
      (() => {
        const E = panelPix(13, 13, 15261904, 3156016, 16777215);
        return (E.rect(1, 10, 11, 2, 11051152), E);
      })(),
    ),
    addTex(
      A,
      "ui_key_wide",
      (() => {
        const E = panelPix(28, 13, 15261904, 3156016, 16777215);
        return (E.rect(1, 10, 26, 2, 11051152), E);
      })(),
    ));
  const S = (E, R) => {
    const h = new PixelCanvas(12, 12);
    (R(h), h.outline(), addTex(A, `icon_st_${E}`, h));
  };
  (S("maxHp", (E) => {
    (E.circle(3.5, 4, 3, 14692416),
      E.circle(8, 4, 3, 14692416),
      E.poly(
        [
          [0.5, 5],
          [6, 11],
          [11.5, 5],
        ],
        14692416,
      ),
      E.px(3, 3, 16761024));
  }),
    S("atk", (E) => {
      (E.line(1, 10, 9, 2, 13687008),
        E.line(2, 10, 10, 2, 10528944),
        E.line(2, 7, 5, 10, 12619840),
        E.px(10, 1, 16777215));
    }),
    S("def", (E) => {
      (E.poly(
        [
          [1, 1],
          [10, 1],
          [10, 6],
          [5.5, 11],
          [1, 6],
        ],
        6324400,
      ),
        E.rect(5, 2, 1, 8, 13687024),
        E.rect(2, 4, 8, 1, 13687024));
    }),
    S("moveSpeed", (E) => {
      (E.poly(
        [
          [1, 8],
          [7, 8],
          [10, 10],
          [1, 10],
        ],
        9067066,
      ),
        E.rect(2, 3, 5, 6, 9067066),
        E.line(0, 3, 0, 6, 16777215),
        E.line(9, 4, 11, 4, 16777215));
    }),
    S("attackSpeed", (E) => {
      (E.line(1, 10, 6, 1, 13687008),
        E.line(5, 10, 10, 1, 13687008),
        E.line(3, 3, 3, 3, 16769120),
        E.px(8, 7, 16769120));
    }),
    S("critChance", (E) => {
      (E.ring(6, 6, 5, 1, 16732224), E.ring(6, 6, 2.5, 1, 16732224), E.px(6, 6, 16777215));
    }),
    S("critDamage", (E) => {
      (E.poly(
        [
          [6, 0],
          [8, 4],
          [12, 5],
          [8, 7],
          [9, 12],
          [6, 9],
          [2, 11],
          [4, 7],
          [0, 5],
          [4, 4],
        ],
        16752672,
      ),
        E.px(6, 5, 16777215));
    }),
    S("skillPower", (E) => {
      (E.poly(
        [
          [6, 0],
          [11, 6],
          [6, 12],
          [1, 6],
        ],
        8413408,
      ),
        E.poly(
          [
            [6, 3],
            [8, 6],
            [6, 9],
            [4, 6],
          ],
          13680895,
        ));
    }),
    S("healEff", (E) => {
      (E.rect(4, 1, 4, 10, 6344800), E.rect(1, 4, 10, 4, 6344800), E.px(5, 2, 13696976));
    }),
    S("goldGain", (E) => {
      (E.circle(6, 6, 5, 15773728), E.circle(6, 6, 3, 16769120), E.rect(5, 3, 2, 6, 13668368));
    }));
  const T = (E, R, h) => {
    const m = new PixelCanvas(20, 20);
    (m.rect(0, 0, 20, 20, shade(R, -0.55)), m.rect(1, 1, 18, 18, shade(R, -0.35)), h(m), addTex(A, `icon_s_${E}`, m));
  };
  (T("shockwave", 14729344, (E) => {
    for (let R = 0; R < 3; R++) E.ring(4 + R * 4, 15, 4 + R * 2, 1, R === 2 ? 16777215 : 14729344);
    E.rect(1, 16, 18, 3, 9071170);
  }),
    T("fireburst", 16738848, (E) => {
      (E.circle(10, 10, 6, 16732176), E.circle(10, 10, 4, 16752672), E.circle(10, 10, 2, 16773280));
      for (let R = 0; R < 8; R++) {
        const h = R * 0.785;
        E.px(10 + Math.cos(h) * 8, 10 + Math.sin(h) * 8, 16765024);
      }
    }),
    T("shadowdash", 9064656, (E) => {
      for (let R = 0; R < 4; R++) E.rect(2 + R * 3, 8, 4, 4, 5909136 + R * 1052688);
      E.poly(
        [
          [12, 5],
          [18, 10],
          [12, 15],
        ],
        13672703,
      );
    }),
    T("iceWave", 8442111, (E) => {
      (E.poly(
        [
          [10, 2],
          [12, 8],
          [18, 10],
          [12, 12],
          [10, 18],
          [8, 12],
          [2, 10],
          [8, 8],
        ],
        10545407,
      ),
        E.circle(10, 10, 2, 16777215));
    }),
    T("heal", 7397488, (E) => {
      (E.rect(8, 3, 4, 14, 6348896),
        E.rect(3, 8, 14, 4, 6348896),
        E.rect(9, 4, 2, 12, 13696976),
        E.rect(4, 9, 12, 2, 13696976));
    }),
    T("lightning", 16773216, (E) => {
      (E.poly(
        [
          [11, 1],
          [5, 11],
          [9, 11],
          [7, 19],
          [15, 8],
          [11, 8],
          [14, 1],
        ],
        16773216,
      ),
        E.line(11, 2, 7, 10, 16777215));
    }),
    T("blades", 12636384, (E) => {
      for (let R = 0; R < 3; R++) {
        const h = R * 2.09,
          m = 10 + Math.cos(h) * 5.5,
          t = 10 + Math.sin(h) * 5.5;
        E.poly(
          [
            [m, t - 3],
            [m + 3, t],
            [m, t + 3],
            [m - 3, t],
          ],
          14741759,
        );
      }
      E.ring(10, 10, 7, 1, 8425632);
    }),
    T("fissure", 11567184, (E) => {
      (E.rect(1, 14, 18, 5, 6965802),
        E.poly(
          [
            [3, 14],
            [5, 6],
            [7, 14],
          ],
          13152392,
        ),
        E.poly(
          [
            [8, 14],
            [11, 3],
            [14, 14],
          ],
          14205080,
        ),
        E.poly(
          [
            [14, 14],
            [16, 8],
            [18, 14],
          ],
          13152392,
        ),
        E.line(1, 16, 18, 15, 2101256));
    }),
    T("berserk", 16724016, (E) => {
      (E.circle(10, 10, 6, 12591136),
        E.poly(
          [
            [5, 6],
            [8, 9],
            [5, 10],
          ],
          16769248,
        ),
        E.poly(
          [
            [15, 6],
            [12, 9],
            [15, 10],
          ],
          16769248,
        ),
        E.rect(7, 13, 6, 2, 3147784),
        E.poly(
          [
            [4, 4],
            [2, 0],
            [7, 3],
          ],
          15261896,
        ),
        E.poly(
          [
            [16, 4],
            [18, 0],
            [13, 3],
          ],
          15261896,
        ));
    }),
    T("vampstrike", 13639760, (E) => {
      (E.line(3, 17, 15, 3, 13687008),
        E.line(4, 17, 16, 3, 10528944),
        E.circle(14, 14, 3, 13639760),
        E.poly(
          [
            [14, 9],
            [16, 13],
            [12, 13],
          ],
          13639760,
        ),
        E.px(13, 13, 16752816));
    }));
  for (const E of SKILLS) A.textures.exists(`icon_s_${E.id}`) || T(E.id, E.color, () => {});
  for (const E of ARMORS) {
    const R = new PixelCanvas(20, 20),
      h = E.look;
    if (
      (R.rect(5, 6, 10, 11, h.body),
      R.rect(5, 6, 10, 2, shade(h.body, 0.3)),
      R.rect(5, 14, 10, 2, h.trim),
      R.rect(5, 6, 1, 11, shade(h.body, -0.3)),
      R.rect(2, 5, 4, 4, h.trim),
      R.rect(14, 5, 4, 4, h.trim),
      R.rect(8, 3, 4, 3, shade(h.body, -0.2)),
      h.shoulder === "spike" &&
        (R.px(3, 3, 14737632), R.px(16, 3, 14737632), R.px(3, 4, 14737632), R.px(16, 4, 14737632)),
      h.shoulder === "plate" &&
        (R.rect(1, 4, 6, 5, h.body),
        R.rect(13, 4, 6, 5, h.body),
        R.rect(1, 4, 6, 1, shade(h.body, 0.4)),
        R.rect(13, 4, 6, 1, shade(h.body, 0.4))),
      h.shoulder === "fur" && (R.rect(1, 4, 6, 4, 14207144), R.rect(13, 4, 6, 4, 14207144)),
      h.glow !== void 0 && R.rect(9, 9, 2, 2, h.glow),
      h.cape !== void 0 && R.rect(5, 17, 10, 2, h.cape),
      E.id === "chain")
    )
      for (let m = 8; m < 14; m++) for (let t = 6 + (m % 2); t < 15; t += 2) R.px(t, m, shade(h.body, -0.2));
    (E.id === "thorns" && (R.px(7, 10, 14737632), R.px(12, 12, 14737632), R.px(10, 8, 14737632)),
      R.outline(),
      addTex(A, `icon_a_${E.id}`, R));
  }
  const C = (E, R, h) => {
    const m = new PixelCanvas(10, 10);
    (m.rect(0, 0, 10, 10, shade(R, -0.6)), h(m), addTex(A, `icon_b_${E}`, m));
  };
  (C("atk", 16732224, (E) => {
    (E.line(1, 8, 8, 1, 16765120), E.px(8, 1, 16777215));
  }),
    C("crit", 16752672, (E) => {
      (E.ring(5, 5, 4, 1, 16760928), E.px(5, 5, 16777215));
    }),
    C("speed", 6340863, (E) => {
      (E.line(1, 3, 7, 3, 12642559), E.line(2, 6, 8, 6, 12642559));
    }),
    C("regen", 6348896, (E) => {
      (E.rect(4, 1, 2, 8, 12648384), E.rect(1, 4, 8, 2, 12648384));
    }),
    C("berserk", 16724016, (E) => {
      E.circle(5, 5, 3, 16744576);
    }),
    C("poison", 8441920, (E) => {
      (E.circle(5, 6, 3, 10543200), E.px(5, 2, 10543200));
    }),
    C("burn", 16736288, (E) => {
      E.poly(
        [
          [2, 9],
          [5, 1],
          [8, 9],
        ],
        16752704,
      );
    }),
    C("chill", 8442111, (E) => {
      (E.line(5, 1, 5, 8, 14743807), E.line(1, 5, 8, 5, 14743807));
    }),
    C("curse", 10502399, (E) => {
      (E.circle(5, 5, 3, 13668607), E.px(5, 5, 2097200));
    }),
    C("shield", 8425648, (E) => {
      E.poly(
        [
          [1, 1],
          [8, 1],
          [8, 5],
          [4.5, 9],
          [1, 5],
        ],
        12636400,
      );
    }),
    C("gold", 15773728, (E) => {
      E.circle(5, 5, 3, 16769120);
    }),
    addSheet(
      A,
      "dummy",
      makeFrames(2, 20, 32, (E, R) => {
        const h = R ? 2 : 0;
        (E.rect(9, 20, 2, 12, 6965802),
          E.rect(5, 30, 10, 2, 4864554),
          E.rect(4 + h, 9, 12, 13, 13150320),
          E.rect(4 + h, 13, 12, 1, 9071170),
          E.rect(4 + h, 18, 12, 1, 9071170),
          E.circle(10 + h, 5, 4.5, 14203008),
          E.px(8 + h, 4, 3811866),
          E.px(12 + h, 4, 3811866),
          E.rect(0 + h, 11, 20, 3, 12097632),
          E.ring(10 + h, 15, 3, 1, 12595248));
      }),
      20,
      32,
    ));
}

function drawRoof(A, S, T, C, E, R) {
  A.poly(
    [
      [S - 4, T + E],
      [S + C / 2, T],
      [S + C + 4, T + E],
    ],
    R,
  );
  for (let h = 0; h < E; h += 4)
    A.line(S - 4 + (h * (C / 2 + 4)) / E, T + E - h, S + C + 4 - (h * (C / 2 + 4)) / E, T + E - h, shade(R, -0.2));
  A.line(S - 4, T + E, S + C / 2, T, shade(R, 0.3));
}

function drawWall(A, S, T, C, E, R, h = !1) {
  if ((A.rect(S, T, C, E, R), h))
    for (let m = 0; m < E; m += 6) {
      A.rect(S, T + m, C, 1, shade(R, -0.25));
      for (let t = (m / 6) % 2 ? 4 : 0; t < C; t += 10) A.rect(S + t, T + m, 1, 6, shade(R, -0.25));
    }
  else {
    for (let m = 0; m < C; m += 6) A.rect(S + m, T, 1, E, shade(R, -0.18));
    (A.rect(S, T, 3, E, shade(R, -0.3)), A.rect(S + C - 3, T, 3, E, shade(R, -0.3)));
  }
}

function drawDoor(A, S, T, C, E) {
  (A.rect(S, T, C, E, 3810328),
    A.rect(S + 1, T + 1, C - 2, E - 1, 5913124),
    A.rect(S + C / 2, T + 1, 1, E - 1, 3810328),
    A.px(S + C - 3, T + E / 2, 14200896));
}

function drawWindow(A, S, T, C = 16765040) {
  (A.rect(S, T, 8, 8, 2759184),
    A.rect(S + 1, T + 1, 6, 6, C),
    A.rect(S + 4, T + 1, 1, 6, 2759184),
    A.rect(S + 1, T + 4, 6, 1, 2759184));
}

export function bakeHubTex(A) {
  (addTex(
    A,
    "hub_forge",
    (() => {
      const S = new PixelCanvas(120, 100);
      return (
        S.rect(84, 4, 12, 40, 6972528),
        S.rect(84, 4, 12, 3, 9077904),
        drawWall(S, 10, 44, 92, 56, 8025216, !0),
        drawRoof(S, 10, 24, 92, 22, 6961706),
        S.rect(24, 64, 30, 30, 2101264),
        S.rect(26, 66, 26, 28, 12599312),
        S.rect(30, 72, 18, 22, 16744480),
        S.rect(34, 80, 10, 14, 16765024),
        S.rect(22, 62, 34, 3, 4867152),
        drawDoor(S, 70, 70, 16, 30),
        S.rect(60, 50, 34, 10, 5913122),
        S.rect(62, 52, 30, 6, 9071170),
        S.line(68, 55, 74, 53, 10528944),
        S.line(76, 56, 86, 52, 10528944),
        S.rect(82, 51, 4, 3, 6974068),
        S.outline(),
        S
      );
    })(),
  ),
    addTex(
      A,
      "hub_anvil",
      (() => {
        const S = new PixelCanvas(22, 14);
        return (
          S.rect(2, 0, 18, 4, 4868692),
          S.rect(0, 0, 4, 2, 4868692),
          S.rect(2, 0, 18, 1, 8026760),
          S.rect(7, 4, 8, 5, 3816004),
          S.rect(4, 9, 14, 5, 5913122),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_armory",
      (() => {
        const S = new PixelCanvas(110, 96);
        return (
          drawWall(S, 8, 40, 94, 56, 10123866),
          drawRoof(S, 8, 18, 94, 24, 3824250),
          drawDoor(S, 46, 66, 18, 30),
          drawWindow(S, 18, 56),
          drawWindow(S, 82, 56),
          S.poly(
            [
              [48, 40],
              [62, 40],
              [62, 52],
              [55, 60],
              [48, 52],
            ],
            6324400,
          ),
          S.rect(54, 41, 2, 16, 14209216),
          S.rect(49, 46, 12, 2, 14209216),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_armorstand",
      (() => {
        const S = new PixelCanvas(20, 34);
        return (
          S.rect(9, 10, 2, 22, 5913122),
          S.rect(4, 32, 12, 2, 4864554),
          S.rect(4, 10, 12, 12, 10528952),
          S.rect(4, 10, 12, 2, 13687008),
          S.rect(1, 9, 5, 4, 8423576),
          S.rect(14, 9, 5, 4, 8423576),
          S.rect(6, 2, 8, 8, 9476776),
          S.rect(9, 5, 4, 1, 1052688),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_training",
      (() => {
        const S = new PixelCanvas(120, 70);
        for (let T = 0; T < 120; T += 12) (S.rect(T + 2, 40, 4, 30, 8018490), S.rect(T + 2, 40, 4, 2, 10123866));
        (S.rect(0, 46, 120, 3, 9071170),
          S.rect(0, 58, 120, 3, 9071170),
          S.rect(14, 10, 40, 4, 5913122),
          S.rect(14, 36, 40, 4, 5913122),
          S.rect(14, 10, 3, 30, 5913122),
          S.rect(51, 10, 3, 30, 5913122));
        for (let T = 0; T < 4; T++)
          (S.line(22 + T * 8, 4, 22 + T * 8, 38, T % 2 ? 9067050 : 11581636), S.px(22 + T * 8, 3, 16777215));
        return (
          S.rect(80, 14, 30, 16, 9071170),
          S.rect(80, 14, 30, 2, 11045466),
          S.rect(94, 30, 3, 14, 5913122),
          S.line(86, 20, 104, 20, 3811866),
          S.line(86, 24, 100, 24, 3811866),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_magetower",
      (() => {
        const S = new PixelCanvas(80, 150);
        (drawWall(S, 16, 50, 48, 100, 6972544, !0),
          S.rect(12, 46, 56, 6, 5919856),
          S.poly(
            [
              [10, 48],
              [40, 0],
              [70, 48],
            ],
            4860538,
          ),
          S.line(10, 48, 40, 0, 8018608));
        for (let T = 0; T < 4; T++) S.px(30 + T * 6, 30 + (T % 2) * 6, 16769152);
        return (
          S.circle(40, 4, 4, 8446207),
          S.px(39, 3, 16777215),
          drawWindow(S, 36, 70, 11575551),
          drawWindow(S, 36, 100, 11575551),
          drawDoor(S, 32, 124, 16, 26),
          S.poly(
            [
              [4, 150],
              [8, 132],
              [12, 150],
            ],
            6340832,
          ),
          S.poly(
            [
              [68, 150],
              [72, 128],
              [76, 150],
            ],
            8413408,
          ),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_wardrobe",
      (() => {
        const S = new PixelCanvas(100, 90);
        return (
          drawWall(S, 6, 36, 88, 54, 11045466),
          drawRoof(S, 6, 14, 88, 24, 8006186),
          S.rect(18, 50, 26, 40, 5913122),
          S.rect(20, 52, 22, 36, 8015920),
          S.rect(30, 52, 2, 36, 5913122),
          S.px(28, 70, 14200896),
          S.px(33, 70, 14200896),
          drawDoor(S, 60, 62, 16, 28),
          drawWindow(S, 80, 50),
          S.rect(4, 30, 3, 26, 3811874),
          S.poly(
            [
              [7, 32],
              [20, 34],
              [20, 48],
              [7, 46],
            ],
            2779722,
          ),
          S.circle(13, 40, 2, 14200896),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_board",
      (() => {
        const S = new PixelCanvas(56, 54);
        (S.rect(6, 24, 4, 30, 5913122),
          S.rect(46, 24, 4, 30, 5913122),
          S.rect(0, 4, 56, 32, 8018490),
          S.rect(2, 6, 52, 28, 10517072),
          S.rect(0, 4, 56, 2, 10123866),
          S.poly(
            [
              [-2, 6],
              [28, -4],
              [58, 6],
            ],
            5913130,
          ));
        const T = [
          [6, 9, 15788240],
          [20, 12, 15261896],
          [34, 8, 16314592],
          [42, 18, 14735552],
          [10, 21, 15788240],
        ];
        for (const [C, E, R] of T)
          (S.rect(C, E, 10, 11, R),
            S.px(C + 4, E, 12595248),
            S.line(C + 2, E + 4, C + 7, E + 4, 9076848),
            S.line(C + 2, E + 6, C + 6, E + 6, 9076848));
        return (S.rect(22, 25, 12, 6, 16764992), S.rect(23, 26, 10, 4, 16771200), S.outline(), S);
      })(),
    ),
    addTex(
      A,
      "hub_gate",
      (() => {
        const S = new PixelCanvas(96, 130);
        (drawWall(S, 0, 20, 20, 110, 8025216, !0), drawWall(S, 76, 20, 20, 110, 8025216, !0), S.rect(0, 10, 96, 14, 6972528));
        for (let T = 0; T < 96; T += 10) S.rect(T, 4, 6, 8, 6972528);
        (S.rect(0, 10, 96, 2, 10130592), S.rect(20, 24, 56, 106, 1709088), S.rect(22, 26, 52, 104, 2767402));
        for (let T = 24; T < 74; T += 8) S.rect(T, 26, 3, 100, 5913122);
        return (
          S.rect(22, 26, 52, 3, 3811874),
          S.rect(40, 12, 16, 10, 9071170),
          S.line(43, 17, 53, 17, 3811866),
          S.poly(
            [
              [50, 14],
              [54, 17],
              [50, 20],
            ],
            3811866,
          ),
          S.outline(),
          S
        );
      })(),
    ),
    addSheet(
      A,
      "hub_torch",
      makeFrames(4, 10, 26, (S, T) => {
        (S.rect(4, 10, 2, 16, 4864554), S.rect(2, 8, 6, 3, 6972528));
        const C = [7, 8, 6, 8][T];
        (S.poly(
          [
            [2, 9],
            [5, 9 - C],
            [8, 9],
          ],
          16740384,
        ),
          S.poly(
            [
              [3, 9],
              [5 + (T % 2 ? 1 : -1), 10 - C * 0.7],
              [7, 9],
            ],
            16760896,
          ),
          S.px(5, 7, 16773312));
      }),
      10,
      26,
    ),
    addSheet(
      A,
      "hub_smoke",
      makeFrames(
        4,
        16,
        16,
        (S, T) => {
          S.circle(8, 8, 3 + T, 9077904, 160 - T * 35);
        },
        null,
      ),
      16,
      16,
    ),
    addTex(
      A,
      "hub_well",
      (() => {
        const S = new PixelCanvas(32, 34);
        return (
          S.rect(2, 20, 28, 14, 9077880),
          S.rect(2, 20, 28, 2, 11578010),
          S.rect(4, 2, 3, 20, 5913122),
          S.rect(25, 2, 3, 20, 5913122),
          S.poly(
            [
              [0, 4],
              [16, -4],
              [32, 4],
            ],
            6961706,
          ),
          S.rect(14, 4, 4, 8, 8018490),
          S.outline(),
          S
        );
      })(),
    ),
    addTex(
      A,
      "hub_crates",
      (() => {
        const S = new PixelCanvas(30, 22);
        return (
          S.rect(0, 8, 16, 14, 9071170),
          S.rect(0, 8, 16, 2, 11045466),
          S.line(0, 8, 16, 22, 5913122),
          S.rect(14, 0, 14, 22, 8018490),
          S.rect(14, 0, 14, 2, 10123866),
          S.line(14, 0, 28, 22, 4864546),
          S.outline(),
          S
        );
      })(),
    ),
    bakeNpcSheet(A, "npc_smith", { body: 6965810, trim: 3811866, dark: 3816004, shoulder: "none", helm: "bandana" }),
    bakeNpcSheet(A, "npc_armorer", { body: 9081504, trim: 5922928, dark: 3816008, shoulder: "plate", helm: "cap" }),
    bakeNpcSheet(A, "npc_trainer", { body: 10107434, trim: 3811866, dark: 4860450, shoulder: "fur", helm: "none" }),
    bakeNpcSheet(A, "npc_mage", {
      body: 4860538,
      trim: 13676608,
      dark: 2759242,
      shoulder: "orb",
      helm: "hood",
      glow: 8429823,
      skirt: !0,
    }),
    bakeNpcSheet(A, "npc_quarter", {
      body: 2779722,
      trim: 14200896,
      dark: 2767402,
      shoulder: "pad",
      helm: "none",
      cape: 6957610,
    }),
    bakeNpcSheet(A, "npc_scribe", { body: 11575424, trim: 6965802, dark: 5917242, shoulder: "none", helm: "cap", skirt: !0 }));
}

const WHITE = 16777215,
  LIGHT_GREY = 13158600,
  GREY = 9079434,
  PERK_ICON_ART = {
    sword: (A) => {
      (A.line(3, 12, 12, 3, WHITE), A.line(4, 12, 12, 4, LIGHT_GREY), A.line(2, 9, 6, 13, GREY), A.rect(1, 12, 2, 2, GREY));
    },
    heart: (A) => {
      (A.circle(4.5, 5, 3, WHITE),
        A.circle(9.5, 5, 3, WHITE),
        A.poly(
          [
            [1.5, 6],
            [7, 13],
            [12.5, 6],
          ],
          WHITE,
        ),
        A.px(4, 4, 16777215),
        A.rect(8, 9, 2, 1, LIGHT_GREY));
    },
    bolt: (A) => {
      (A.poly(
        [
          [8, 1],
          [3, 8],
          [7, 8],
          [5, 14],
          [11, 6],
          [7, 6],
          [9, 1],
        ],
        WHITE,
      ),
        A.line(7, 8, 5, 13, LIGHT_GREY));
    },
    flame: (A) => {
      (A.poly(
        [
          [7, 1],
          [12, 8],
          [10, 13],
          [4, 13],
          [2, 8],
          [5, 5],
          [6, 8],
        ],
        WHITE,
      ),
        A.poly(
          [
            [7, 7],
            [9, 10],
            [8, 13],
            [6, 13],
            [5, 10],
          ],
          LIGHT_GREY,
        ));
    },
    frost: (A) => {
      (A.line(7, 1, 7, 13, WHITE),
        A.line(1, 7, 13, 7, WHITE),
        A.line(3, 3, 11, 11, LIGHT_GREY),
        A.line(11, 3, 3, 11, LIGHT_GREY),
        A.circle(7, 7, 1.5, WHITE));
    },
    poison: (A) => {
      (A.poly(
        [
          [7, 2],
          [11, 8],
          [7, 13],
          [3, 8],
        ],
        WHITE,
      ),
        A.circle(7, 9, 3.5, WHITE),
        A.circle(6, 9, 1, GREY),
        A.circle(11.5, 3, 1.3, LIGHT_GREY),
        A.px(2, 4, LIGHT_GREY));
    },
    boot: (A) => {
      (A.rect(4, 2, 5, 8, WHITE), A.rect(4, 9, 9, 4, WHITE), A.rect(4, 12, 9, 1, GREY), A.rect(4, 4, 5, 1, LIGHT_GREY));
    },
    clock: (A) => {
      (A.circle(7, 7, 5.5, WHITE), A.ring(7, 7, 5.5, 1, GREY), A.line(7, 7, 7, 3, GREY), A.line(7, 7, 10, 8, GREY));
    },
    shield: (A) => {
      (A.poly(
        [
          [2, 2],
          [12, 2],
          [12, 7],
          [7, 13],
          [2, 7],
        ],
        WHITE,
      ),
        A.poly(
          [
            [7, 3],
            [11, 3],
            [11, 7],
            [7, 11.5],
          ],
          LIGHT_GREY,
        ));
    },
    coin: (A) => {
      (A.circle(7, 7, 5.5, WHITE), A.ring(7, 7, 5.5, 1, LIGHT_GREY), A.rect(6, 4, 2, 6, GREY));
    },
    skull: (A) => {
      (A.circle(7, 6, 5, WHITE),
        A.rect(4, 9, 6, 4, WHITE),
        A.rect(4, 5, 2, 2, 2105376),
        A.rect(8, 5, 2, 2, 2105376),
        A.px(7, 8, GREY),
        A.px(5, 12, GREY),
        A.px(7, 12, GREY));
    },
    star: (A) => {
      (A.poly(
        [
          [7, 1],
          [8.8, 5.5],
          [13.5, 5.5],
          [9.6, 8.4],
          [11, 13],
          [7, 10.2],
          [3, 13],
          [4.4, 8.4],
          [0.5, 5.5],
          [5.2, 5.5],
        ],
        WHITE,
      ),
        A.circle(7, 7.5, 1.2, LIGHT_GREY));
    },
    eye: (A) => {
      (A.ellipse(7, 7, 6, 3.5, WHITE), A.circle(7, 7, 2.5, GREY), A.circle(7, 7, 1, 2105376), A.px(6, 6, WHITE));
    },
    wing: (A) => {
      (A.poly(
        [
          [2, 12],
          [3, 6],
          [7, 2],
          [13, 1],
          [10, 5],
          [12, 6],
          [8, 9],
          [9, 10],
          [5, 12],
        ],
        WHITE,
      ),
        A.line(3, 11, 10, 4, LIGHT_GREY));
    },
    orb: (A) => {
      (A.circle(7, 7, 4.5, WHITE), A.ring(7, 7, 6.5, 1, LIGHT_GREY), A.circle(5.5, 5.5, 1.3, 16777215), A.circle(8.5, 9, 1.2, GREY));
    },
    fang: (A) => {
      (A.poly(
        [
          [2, 2],
          [6, 2],
          [4, 12],
        ],
        WHITE,
      ),
        A.poly(
          [
            [8, 2],
            [12, 2],
            [10, 12],
          ],
          WHITE,
        ),
        A.rect(1, 1, 12, 2, LIGHT_GREY));
    },
    crit: (A) => {
      (A.poly(
        [
          [7, 0],
          [8.5, 5.5],
          [14, 7],
          [8.5, 8.5],
          [7, 14],
          [5.5, 8.5],
          [0, 7],
          [5.5, 5.5],
        ],
        WHITE,
      ),
        A.circle(7, 7, 1.5, LIGHT_GREY));
    },
    book: (A) => {
      (A.rect(2, 2, 10, 11, WHITE), A.rect(2, 2, 2, 11, GREY), A.rect(5, 5, 6, 1, LIGHT_GREY), A.rect(5, 8, 5, 1, LIGHT_GREY));
    },
    drop: (A) => {
      (A.poly(
        [
          [7, 1],
          [11.5, 8],
          [7, 13.5],
          [2.5, 8],
        ],
        WHITE,
      ),
        A.circle(7, 9, 4.2, WHITE),
        A.circle(5.5, 9, 1.2, 16777215),
        A.circle(8.5, 10.5, 1, LIGHT_GREY));
    },
    wave: (A) => {
      (A.ring(4, 7, 7, 2.5, WHITE), A.rect(0, 0, 4, 14, 0, 0));
      for (let S = 0; S < 14; S++) for (let T = 0; T < 4; T++) A.clearPx(T, S);
      A.line(5, 2, 5, 12, LIGHT_GREY);
    },
    crown: (A) => {
      (A.poly(
        [
          [1, 12],
          [1, 4],
          [4, 8],
          [7, 2],
          [10, 8],
          [13, 4],
          [13, 12],
        ],
        WHITE,
      ),
        A.rect(1, 10, 13, 2, LIGHT_GREY),
        A.px(7, 6, GREY));
    },
    feather: (A) => {
      (A.poly(
        [
          [11, 1],
          [13, 3],
          [5, 11],
          [3, 11],
          [3, 9],
        ],
        WHITE,
      ),
        A.line(2, 12, 11, 3, GREY),
        A.line(1, 13, 3, 11, LIGHT_GREY));
    },
    moon: (A) => {
      A.circle(7, 7, 6, WHITE);
      for (let S = 0; S < 14; S++) for (let T = 0; T < 14; T++) (T - 10) ** 2 + (S - 5) ** 2 < 25 && A.clearPx(T, S);
      (A.px(3, 6, LIGHT_GREY), A.px(5, 10, LIGHT_GREY));
    },
    fist: (A) => {
      (A.rect(3, 4, 9, 8, WHITE),
        A.rect(3, 4, 9, 1, LIGHT_GREY),
        A.line(6, 4, 6, 7, GREY),
        A.line(9, 4, 9, 7, GREY),
        A.rect(1, 6, 3, 4, WHITE),
        A.rect(4, 12, 7, 1, GREY));
    },
  };

function cardPix(A, S, T) {
  const R = new PixelCanvas(24, 24);
  return (
    R.rect(1, 1, 22, 22, A),
    R.rect(1, 0, 22, 1, 657420),
    R.rect(1, 23, 22, 1, 657420),
    R.rect(0, 1, 1, 22, 657420),
    R.rect(23, 1, 1, 22, 657420),
    R.rect(1, 1, 22, 2, S),
    R.rect(1, 1, 2, 22, S),
    R.rect(21, 1, 2, 22, S),
    R.rect(1, 21, 22, 2, S),
    R.rect(3, 3, 18, 1, T),
    R.rect(3, 3, 1, 18, T),
    R.rect(4, 20, 16, 1, shade(A, -0.3)),
    R
  );
}

export function bakePerkTex(A) {
  for (const [T, C] of Object.entries(PERK_ICON_ART)) {
    const E = new PixelCanvas(14, 14);
    (C(E), E.outline(1314328), addTex(A, `perk_${T}`, E));
  }
  const S = [
    ["common", 9076848, 2761776],
    ["rare", 4886752, 1845312],
    ["epic", 10510560, 2759744],
    ["legendary", 15765552, 3810324],
  ];
  for (const [T, C, E] of S) {
    addTex(A, `ui_card_${T}`, cardPix(E, C, shade(C, 0.4)));
    const R = new PixelCanvas(18, 18);
    (R.rect(1, 1, 16, 16, E), R.ring(9, 9, 9, 1.5, C), R.rect(0, 0, 18, 18, 0, 0));
    for (const [h, m] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [17, 0],
      [16, 0],
      [17, 1],
      [0, 17],
      [1, 17],
      [0, 16],
      [17, 17],
      [16, 17],
      [17, 16],
    ])
      R.clearPx(h, m);
    (R.rect(1, 1, 16, 1, C),
      R.rect(1, 16, 16, 1, C),
      R.rect(1, 1, 1, 16, C),
      R.rect(16, 1, 1, 16, C),
      addTex(A, `perkbadge_${T}`, R));
  }
}
