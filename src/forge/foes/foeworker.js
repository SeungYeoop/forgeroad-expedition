// 몬스터 그림을 별도 스레드에서 렌더한다 (여러 스레드가 프레임을 나눠 굽는다: part번째 = 프레임 순서 % parts) · thumb = 대기 첫 장 한 장만 (테스트 모드 썸네일)
import { MODELS } from "./models.js";
import { sheetLayout, renderFrame } from "./sheet.js";

self.onmessage = (ev) => {
  const { id, part = 0, parts = 1, thumb } = ev.data;
  const spec = MODELS[id];
  if (!spec) return void self.postMessage({ id, part, thumb, error: "no model" });
  try {
    if (thumb) {
      const nm = spec.anims.idle ? "idle" : Object.keys(spec.anims)[0], buf = renderFrame(spec, id, nm, 0, spec.anims[nm][0]);
      return void self.postMessage({ id, thumb: 1, fw: spec.fw, fh: spec.fh, buf }, [buf.buffer]);
    }
    const L = sheetLayout(spec), mine = L.list.filter((q, i) => i % parts === part), n = L.fw * L.fh;
    const buf = new Uint32Array(mine.length * n);
    mine.forEach((q, i) => buf.set(renderFrame(spec, id, q.nm, q.k, q.n), i * n));
    self.postMessage({ id, part, idx: mine.map((q) => q.f), buf }, [buf.buffer]);
  } catch (e) {
    self.postMessage({ id, part, thumb, error: String(e) });
  }
};
