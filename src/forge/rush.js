// 급함 손잡이: 새 구역에 들어가는 동안 안 급한 뒤 작업(이웃 구역 그림 · 소품 미리 그리기)을 세워 둔다
//   미리 만들기가 스레드를 다 차지해 지금 필요한 설계 · 그림이 몇 초씩 밀리던 것 (12/19)
const KICK = [];
let until = 0, T = 0;
export const RUSH = { get on() { return until > performance.now(); } };
// 풀리면 다시 움직일 줄
export const onCalm = (f) => void KICK.push(f);
export const calm = () => { until = 0; clearTimeout(T); kick(); };
// 로딩이 어떤 까닭으로 끝나지 않아도 max 뒤에는 풀린다
export const rush = (max = 25000) => { until = performance.now() + max; clearTimeout(T); T = setTimeout(calm, max + 20); };

// 폰 (손가락으로 쓰는 기기): 한 장면에 올리는 그림 수를 줄인다 (terrain.js)
export const PHONE = typeof matchMedia === "function" && typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && matchMedia("(pointer: coarse)").matches;
// 폰에서 뒤 작업을 하나씩만 · 쉬엄쉬엄 돌려 봤더니 오히려 탐험이 1.6배 느려졌다 (소품을 미리 못 그려 화면 스레드가 그린다) — 조이지 않는다 (12/19)
function kick() {
  for (const f of KICK) f();
}
