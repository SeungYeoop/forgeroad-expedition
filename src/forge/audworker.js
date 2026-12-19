// 소리 엔진이 켜질 때 쓸 잡음 · 잔향을 별도 스레드에서 미리 계산한다 (시작 단추를 눌렀을 때 멈칫하지 않게)
import { IR_MAIN, irData, noiseData } from "./audcore.js";

self.onmessage = () => {
  const put = (key, sr, chs) => self.postMessage({ key, sr, chs }, chs.map((c) => c.buffer));
  for (const [kind, sec, ch] of [["white", 2, 1], ["white", 4, 2], ["brown", 5, 2], ["pink", 4, 2]]) put(`${kind}${sec}`, 48000, noiseData(48000, sec, ch, kind));
  for (const sr of [48000, 44100]) put(`ir${IR_MAIN[0]}@${sr}`, sr, irData(sr, ...IR_MAIN));
  self.postMessage({ end: 1 });
};
