// 길드 창에 서는 사람 (접수원 · 감정사): 판매소 상인처럼 게임 속 사람 그림(char.js)을 그대로 키워 쓴다
//   따로 그린 초상(사실풍 · 귀여운 풍)은 게임과 어울리지 않아 쓰지 않는다 (2026-11-30)
export const clerkKey = () => "npc_clerk";
export const appraiserKey = () => "npc_apprais";
export function place(h, key, x, y, depth, k = 2.5) {
  const s = h.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setScale(k).setDepth(depth);
  h.anims.exists(key + "_idle") && s.play(key + "_idle");
  return s;
}
