// 화면 크기 · 칸 · 월드 줄 수 · 글꼴 · 글자 색
const __defProp = Object.defineProperty;

export const defField = (obj, key, value) =>
  key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : (obj[key] = value);

export const GAME_W = 640,
  GAME_H = 360,
  TILE = 16,
  CHUNK_TILES = 32,
  CHUNK_PX = CHUNK_TILES * TILE,
  TOPR = 250,
  UGR = 222,
  WORLD_ROWS = 56 + TOPR + UGR,
  WORLD_PX_H = WORLD_ROWS * TILE,
  OREF = (56 + TOPR) * TILE,
  DIST_OFS = 6,
  REBASE_AT = 40 * CHUNK_PX,
  REBASE_CHUNKS = 32,
  FONT_BODY = "Galmuri11",
  FONT_SMALL = "Galmuri9",
  FONT_TINY = "Galmuri7",
  FONT_BIG = "Galmuri14",
  INK = {
    text: "#2a1709",
    textDim: "#5c3d22",
    gold: "#8a4c00",
    red: "#981c10",
    green: "#1d6418",
    blue: "#183f88",
    purple: "#621a92",
    orange: "#9a4606",
  },
  // 게임 화면 위에 바로 뜨는 글자(테두리 있음)는 밝은 원래 색을 쓴다
  qLight = { "#2a1709": "#f2e6c4", "#5c3d22": "#a89d82", "#8a4c00": "#ffd84a", "#981c10": "#ff5a4a", "#1d6418": "#7be36a", "#183f88": "#6ab8ff", "#621a92": "#c58aff", "#9a4606": "#ffa040" };
