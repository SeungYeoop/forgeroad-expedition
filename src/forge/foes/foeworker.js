// 몬스터 그림을 별도 스레드에서 렌더한다 (여러 스레드가 프레임을 나눠 굽는다: part번째 = 프레임 순서 % parts)
import { MODELS } from "./models.js";
import { sheetLayout, renderFrame } from "./sheet.js";

self.onmessage = (ev) => {
  const { id, part = 0, parts = 1 } = ev.data;
  const spec = MODELS[id];
  if (!spec) return void self.postMessage({ id, part, error: "no model" });
  try {
    const L = sheetLayout(spec), mine = L.list.filter((q, i) => i % parts === part), n = L.fw * L.fh;
    const buf = new Uint32Array(mine.length * n);
    mine.forEach((q, i) => buf.set(renderFrame(spec, id, q.nm, q.k, q.n), i * n));
    self.postMessage({ id, part, idx: mine.map((q) => q.f), buf }, [buf.buffer]);
  } catch (e) {
    self.postMessage({ id, part, error: String(e) });
  }
};
