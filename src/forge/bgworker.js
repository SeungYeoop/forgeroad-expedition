// 지역 배경을 별도 스레드에서 그린다 (그리는 동안 게임이 멈추지 않도록)
import { bgRaw, bgScape } from "./bgjob.js";
import { coverArt } from "./coverart.js";

// 한 구역을 통째로: 하늘 · 세 겹 · 구역 색을 입힌 겹(scape) — m이 없으면 앞의 넷만
self.onmessage = (ev) => {
  if (ev.data.cover) {
    try { const c = coverArt(ev.data.cover); self.postMessage({ cover: c }, c.map((q) => q.data.buffer)); } catch (e) { self.postMessage({ error: String(e) }); }
    return;
  }
  const { key } = ev.data;
  try {
    const out = { key, ...bgRaw(ev.data) };
    self.postMessage(out); // 로딩 화면이 먼저 쓴다 (베껴 보냄 — 아래에서 이어 칠한다)
    const S = bgScape(ev.data, out.raw);
    self.postMessage({ key, end: 1, scape: S }, S ? [...S.g, S.far, S.near].filter(Boolean).map((a) => a.buffer) : []);
  } catch (e) {
    self.postMessage({ key, end: 1, error: String(e?.stack ?? e) });
  }
};
