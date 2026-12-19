// 급함 손잡이: 새 구역에 들어가는 동안 안 급한 뒤 작업(이웃 구역 그림 · 소품 미리 그리기)을 세워 둔다
//   미리 만들기가 스레드를 다 차지해 지금 필요한 설계 · 그림이 몇 초씩 밀리던 것 (12/19)
const KICK = [];
let until = 0, T = 0;
export const RUSH = { get on() { return until > performance.now(); } };
// 풀리면 다시 움직일 줄
export const onCalm = (f) => void KICK.push(f);
export const calm = () => { until = 0; clearTimeout(T); for (const f of KICK) f(); };
// 로딩이 어떤 까닭으로 끝나지 않아도 max 뒤에는 풀린다
export const rush = (max = 25000) => { until = performance.now() + max; clearTimeout(T); T = setTimeout(calm, max + 20); };
