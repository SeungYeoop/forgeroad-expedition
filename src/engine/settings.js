// 입력 상태 · 설정 줄 · 조작 안내
import { save } from "./save.js";
import { sound } from "./sound.js";

export const emptyInput = () => ({
    left: !1,
    right: !1,
    down: !1,
    jump: !1,
    jumpHeld: !1,
    dash: !1,
    attack: !1,
    attackHeld: !1,
    special: !1,
    skills: [!1, !1, !1, !1],
    swap: -1,
    interact: !1,
    aimX: 0,
    aimY: 0,
  }),
  fmtVol = (A) => `${Math.round(A * 100)}%`,
  onOff = (A) => (A ? "켜짐" : "꺼짐"),
  nextVol = (A) => (A >= 1 ? 0 : Math.round((A + 0.25) * 100) / 100);

// 조작 바꾸기 창 여는 함수 (main.js가 forge의 openKeyEditor를 넣는다 · 엔진이 forge를 직접 부르지 않게)
let openKeys = null;
export const setOpenKeys = (f) => (openKeys = f);
// 터치 설정 줄 (main.js가 forge/touch.js의 touchRows를 넣는다): 터치면 "조작: 바꾸기" 자리에 단추 크기 · 진하기 · 조이스틱 · 자동 조준
let extraRows = null;
export const setExtraRows = (f) => (extraRows = f);

export function settingsRows(A) {
  const S = save.data.settings;
  let T = A.scale.isFullscreen;
  const rows = [
    {
      label: () => "조작: 바꾸기",
      apply: () => openKeys?.(A, () => A.panelOpen?.render?.()),
    },
    {
      label: () => `배경음: ${fmtVol(S.music)}`,
      apply: () => {
        ((S.music = nextVol(S.music)), sound.setVolumes(S.music, S.sfx, S.amb ?? 0.7), save.touch());
      },
    },
    {
      label: () => `효과음: ${fmtVol(S.sfx)}`,
      apply: () => {
        ((S.sfx = nextVol(S.sfx)), sound.setVolumes(S.music, S.sfx, S.amb ?? 0.7), save.touch(), sound.play("coin"));
      },
    },
    {
      label: () => `환경음: ${fmtVol(S.amb ?? 0.7)}`,
      apply: () => {
        ((S.amb = nextVol(S.amb ?? 0.7)), sound.setVolumes(S.music, S.sfx, S.amb), save.touch());
      },
    },
    {
      label: () => `화면 흔들림: ${onOff(S.shake)}`,
      apply: () => {
        ((S.shake = !S.shake), save.touch());
      },
    },
    {
      label: () => `피해 숫자: ${onOff(S.damageNumbers)}`,
      apply: () => {
        ((S.damageNumbers = !S.damageNumbers), save.touch());
      },
    },
    {
      label: () => `원소 속성 글자: ${onOff(S.elText)}`,
      apply: () => {
        ((S.elText = !S.elText), save.touch());
      },
    },
    {
      label: () => `적 체력 바: ${onOff(S.enemyHpBars)}`,
      apply: () => {
        ((S.enemyHpBars = !S.enemyHpBars), save.touch());
      },
    },
    {
      label: () => `화면 가리는 앞 배경: ${onOff(S.foreground)}`,
      apply: () => {
        ((S.foreground = !S.foreground), save.touch());
      },
    },
    {
      label: () => `살아 있는 풀 · 흔들림: ${onOff(S.react !== !1)}`,
      apply: () => {
        ((S.react = S.react === !1), save.touch());
      },
    },
    {
      label: () => `빛 그림자: ${onOff(S.shadows !== !1)}`,
      apply: () => {
        ((S.shadows = S.shadows === !1), save.touch());
      },
    },
    {
      label: () => `창 전환 시 자동 일시정지: ${onOff(S.autoPause)}`,
      apply: () => {
        ((S.autoPause = !S.autoPause), save.touch());
      },
    },
    {
      label: () => `전체 화면: ${onOff(T)}`,
      apply: () => {
        try {
          (A.scale.toggleFullscreen(), (T = !T));
        } catch {}
      },
    },
  ];
  const tr = extraRows?.();
  tr && rows.splice(0, 1, ...tr);
  return rows;
}
