// 가림막 뒤에서 끝내기 (12/20): 거점 · 탐험에 막 들어간 몇 초 동안 몰리던 일(주인공 무기 자세 굽기 · 소리 풀기 · 다음 구역 준비 시작)을
//   안개(dreamgate.js) · 로딩 화면(zonesys.js loadGate)이 덮고 있는 동안 몰아서 하고, 장면이 매끈하게 도는 것을 본 뒤에 걷는다
export const SET = { on: !1 }; // 켜져 있으면 화면이 가려진 상태 — 뒷일을 크게 잡아도 된다

// left() = 남은 일 수. 남은 일이 없고 고른 장면이 이어지면 참 · cap(ms)이 지나면 무조건 참
export function settler(left, cap) {
  let t0 = 0, last = 0, good = 0;
  return () => {
    const n = performance.now(), d = n - last;
    last = n;
    t0 ||= n;
    good = left() === 0 && d < 45 ? good + 1 : 0;
    return good >= 5 || n - t0 > cap;
  };
}
