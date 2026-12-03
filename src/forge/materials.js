// 몬스터 재질 (품질 계획 ② 2-2): 맞을 때 섬광 · 파편 · 땅 흔적, 죽을 때 모양(2-3)이 재질을 따른다
//   flesh 살·가죽 · armor 갑옷·쇠 · stone 돌·수정·유리 · bone 뼈 · slime 점액 · plant 식물·나무 · shell 껍질(벌레·게) · spirit 혼·불·빛
//   몬스터 288종을 이름 · 설명으로 하나씩 정했다. 적지 않은 종은 살
const L = (mat, ids) => ids.split(/\s+/).filter(Boolean).map((id) => [id, mat]);
export const MAT_OF = Object.fromEntries([
  ...L("slime", `gm_slime gs_jelly ah_ooze bd_marrow md_prism sc_jelly sc_slug ds_drop wc_eggsac bd_maggot`),
  ...L("plant", `gm_mandrake mb_thorn gs_sprout rh_hand rh_shroom rh_balloon rh_king rh_heart rh_deer gb_pot gb_flytrap
    sc_puff sc_capling sc_matriarch iv_gasshroom ds_moss lc_guardian bf_effigy bf_lotus bk_willow mh_stump mh_dryad mh_leaves
    mh_scarecrow gs_knight`),
  ...L("stone", `sb_lizard sb_statue sb_warden sb_jar sb_rune sb_gargoyle iv_oregolem ds_mimic ds_giant rh_clod gb_golem gb_vine
    gb_shard ms_abbot dm_sphinx dm_disc gl_lens sg_mask sg_colossus sg_soldier sg_general sg_fossil md_turtle sb_mason`),
  ...L("armor", `iv_drill gb_gardener af_brazier af_jailer ms_bellguard ah_footman ah_bulwark ah_xbow ah_banner ah_lancer ah_clock
    ah_helm mr_diver md_shield mh_dullahan wc_drider sw_executioner`),
  ...L("bone", `gl_vulture gl_skel bk_skulllamp bd_mammoth bd_spine bd_colossus sg_ptero sg_trex bf_mummy wc_husk`),
  ...L("shell", `gm_wasp gm_queen mb_beetle mb_moth mb_mantis mb_crayfish gs_ladybug lc_spider lc_butterfly iv_moth iv_pillbug
    iv_rustbug iv_scorpion ds_beetle ds_centipede gb_moth gb_bee gb_snail sc_beetle ah_dfly dm_beetle dm_locust bf_mosquito
    bf_strider gl_ant gl_crab gl_solifuge gl_antlion sg_tick sg_ammonite sg_pangolin mr_cricket mr_nymph mr_waterbug mr_placoderm
    wc_jumper wc_harvestman wc_trapdoor wc_tarantula wc_silverfish wc_pupa mh_stick md_horseshoe sw_urchin sw_brittle rh_snail
    ms_beetle bd_bloatfly`),
  ...L("spirit", `mb_firefly gs_raincloud gs_pinwheel sb_ghost lc_amber iv_ghost ds_echo rh_wraith gb_prism af_ashling af_cinder
    af_wraith af_censer af_shackle af_phoenix ms_flag ms_kite ms_scroll ms_sage sc_spore sc_wisp ah_herald dm_mirage dm_glass
    dm_djinn gl_orb sw_watcher sw_puppet sw_double sw_singular sw_reaper`),
]);
export const MATS = ["flesh", "armor", "stone", "bone", "slime", "plant", "shell", "spirit"];
// 적 하나의 재질: 몬스터 id → 표, 보스 · 옛 원형은 원형 이름으로 어림
const TPL = { sentinel: "stone", sentry: "armor", gargoyle: "stone", wisp: "spirit", phantom: "spirit", djinn: "spirit", voideye: "spirit",
  scarab: "shell", wasp: "shell", scorpion: "shell", crawler: "shell", tortoise: "shell", sporecap: "plant", mummy: "bone", tentacle: "flesh" };
export function matOf(T) {
  if (!T) return "flesh";
  if (T.mat) return T.mat;
  const id = T.def?.id;
  return (T.mat = MAT_OF[id] ?? (T.def?.foe ? "flesh" : TPL[id] ?? TPL[T.def?.tpl] ?? "flesh"));
}
