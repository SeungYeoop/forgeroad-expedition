// 옛 지역 id → 배경 테마 표 · 칠할 수 있는 배경인지(paintable)
const THEME = {
  ashvillage: "plains", mistwood: "forest", echomine: "cave", rotmarsh: "marsh", blazefort: "fortress", frostgorge: "snow",
  glassdesert: "desert", thunderspire: "spire", crystalsanctum: "crystal", skyruins: "sky", shadowcapital: "abyss", forgeheart: "forge",
};
export const paintable = (id) => !!THEME[id] || /^fr_c_|^corr/.test(id ?? "");


