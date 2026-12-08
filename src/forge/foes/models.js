// 모든 몬스터 3D 모델 (id → 모델). 워커와 본 스레드가 같이 쓴다.
// 옛 지역 몬스터 모델은 지웠다. 보스(1~7지역)만 남는다
import { grayburn } from "./boss0.js";
import { elkharn } from "./m1.js";
import { grauk } from "./m2.js";
import { globrak } from "./m3.js";
import { ignar } from "./m4.js";
import { kryos } from "./m5.js";
import { sahar } from "./m6.js";
import { pxSlime, pxSlimeMini } from "./pg0.js";
import { pxGoblin } from "./pgob.js";
import { pxWolf, pxBoar, pxWasp, pxMandrake } from "./pgm2.js";
import { pxOgre, pxCentaur } from "./pgl.js";
import { pxHarr } from "./pharr.js";
import { pxEik } from "./peik.js";
import { pxMiko } from "./pmiko.js";
import { pxOs } from "./pos.js";
import { pxBog, pxHag, pxDoll } from "./pbog.js";
import { pxMord } from "./pmord.js";
import { pxLumen, pxBloom } from "./plumen.js";
import { pxIrsa } from "./pirsa.js";
import { pxSiana } from "./psiana.js";
import { pxMaw, pxBrazier } from "./pmaw.js";
import { pxNok } from "./pnok.js";
import { pxAmor } from "./pamor.js";
import { pxAran, pxSilk } from "./paran.js";
import { pxFen, pxFenBell } from "./pfen.js";
import { pxIre, pxMirror } from "./pire.js";
import { pxZahar } from "./pzahar.js";
import { pxRod } from "./prod.js";
import { pxBalta } from "./pbalta.js";
import { pxEda, pxKnot } from "./peda.js";
import { pxVolg } from "./pvolg.js";
import { pxGrim } from "./pgrim.js";
import { pxQueen } from "./pqueen.js";
import { pxOrn } from "./porn.js";
import { pxSair } from "./psair.js";

import { NEW_MODELS } from "./newmodels.js";

export const MODELS = {
  frb0: grayburn, frb1: elkharn, frb2: grauk, frb3: globrak, frb4: ignar, frb5: kryos, frb6: sahar,
  gm_slime: pxSlime, gm_slime_mini: pxSlimeMini, gm_goblin: pxGoblin, gm_wolf: pxWolf, gm_boar: pxBoar, gm_wasp: pxWasp, gm_mandrake: pxMandrake, gm_ogre: pxOgre, gm_centaur: pxCentaur, gb_harr: pxHarr, gb_eik: pxEik, gb_miko: pxMiko, gb_os: pxOs, gb_bog: pxBog, gb_boghag: pxHag, gb_bogdoll: pxDoll, gb_mord: pxMord, gb_lumen: pxLumen, gb_lumenbud: pxBloom, gb_irsa: pxIrsa, gb_siana: pxSiana, gb_maw: pxMaw, gb_mawbrazier: pxBrazier, gb_nok: pxNok, gb_amor: pxAmor, gb_aran: pxAran, gb_aransilk: pxSilk, gb_fen: pxFen, gb_fenbell: pxFenBell, gb_ire: pxIre, gb_iremirror: pxMirror, gb_ireecho: pxIre, gb_zahar: pxZahar, gb_zaharecho: pxZahar, gb_rod: pxRod, gb_balta: pxBalta, gb_eda: pxEda, gb_edaknot: pxKnot, gb_volg: pxVolg, gb_grim: pxGrim, gb_queen: pxQueen, gb_orn: pxOrn, gb_sair: pxSair,
  ...NEW_MODELS,
};
