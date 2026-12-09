// 소리 엔진 하나 (forge/audio.js의 AudioEngine)
import { AudioEngine } from "../forge/audio.js";

// 소리: 새 합성 엔진 (주소에 ?audio=old 를 붙이면 옛 소리로 비교)
export const sound = new AudioEngine();

typeof window !== "undefined" && (window.__audio = sound);
