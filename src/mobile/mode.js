// 화면 갈래: 지금 모바일 UI를 쓰나 PC UI를 쓰나 (창마다 그리기 직전에 묻는다 · 주소에 ?ui=mobile · ?ui=pc 로 고정)
import { TOUCH } from "../forge/touch.js";

const force = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("ui");
export const isMobile = () => (force === "pc" ? !1 : force === "mobile" || TOUCH.active);
