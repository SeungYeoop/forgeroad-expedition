// 속성마다 8단계 색 [어둠 → 밝음]. 이펙트 굽기(tools/fxbake.mjs) 전용 — 게임의 PAL5(forge/pfx.js)와 같은 색조
export const PAL8 = {
  fire: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff6c8"],
  ice: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"],
  lightning: ["#24124e", "#4a2a9a", "#8a5ad8", "#d8a83a", "#ffd83a", "#fff07a", "#fffbd0", "#ffffff"],
  poison: ["#1c1430", "#23402a", "#2f6a2c", "#4a9a2e", "#7cc838", "#b0ec50", "#dcff88", "#f8ffd8"],
  dark: ["#0c0418", "#24083e", "#481474", "#7030b0", "#9a58e0", "#c490ff", "#e6ccff", "#faf2ff"],
  light: ["#4a2a08", "#8a5616", "#c88a24", "#f0b83a", "#ffd868", "#ffeca4", "#fff8dc", "#ffffff"],
  earth: ["#1e140c", "#3e2a1a", "#624428", "#8a6640", "#b48c5c", "#d8b888", "#f0dcb4", "#fff6e0"],
  wind: ["#0e3030", "#1a5450", "#2e8474", "#54b89a", "#8ee0bc", "#c4f6dc", "#ecfff6", "#ffffff"],
  arcane: ["#16103e", "#2c2474", "#4a44b4", "#6e6ae8", "#9a98ff", "#c8c8ff", "#ecebff", "#ffffff"],
  phys: ["#22060a", "#4a0c12", "#7a1620", "#a82a2a", "#d05040", "#ee8a6a", "#ffc8ac", "#fff0e4"],
  steel: ["#1a1e2c", "#3a4258", "#66708c", "#98a4bc", "#c8d2e2", "#e4ecf6", "#f6fafe", "#ffffff"],
};
export const ELS = ["fire", "ice", "lightning", "poison", "dark", "light", "earth", "wind", "arcane", "phys"];
