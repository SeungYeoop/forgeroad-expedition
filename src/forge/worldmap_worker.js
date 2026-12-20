// 세계 지도 바탕을 뒤에서 만든다 (본 화면이 멈추지 않게): 미리 구운 파일(url)이 있으면 받아서 풀고, 없거나 안 되면 직접 굽는다
import { MW, MH, buildStatic } from "./worldmap_gen.js";

async function load({ url, info }) {
  const im = await createImageBitmap(await (await fetch(url)).blob()), n = MW * MH;
  if (im.width !== MW || im.height !== MH * 2) throw new Error("size");
  const g = new OffscreenCanvas(MW, MH * 2).getContext("2d", { willReadFrequently: !0 });
  g.drawImage(im, 0, 0);
  // 위: 색 · 아래: 지역 번호 (빨강 = 번호 + 1)
  const D = g.getImageData(0, 0, MW, MH * 2).data, buf = new Int32Array(n), L = new Int16Array(n);
  for (let i = 0, j = 0, k = n * 4; i < n; i++, j += 4, k += 4) (buf[i] = (D[j] << 16) | (D[j + 1] << 8) | D[j + 2]), (L[i] = D[k] - 1);
  return { buf, L, ...info, W: MW, H: MH };
}
self.onmessage = async (ev) => {
  try {
    const d = ev.data, r = (d.url && d.info && (await load(d).catch(() => null))) || buildStatic(d.pals);
    self.postMessage(r, [r.buf.buffer, r.L.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
