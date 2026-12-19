// 지형 픽셀 계산 전용 작업 스레드 (칸 지형은 terrain.js pixSteps, 자연 지형은 terrfine.js pixFine)
import { blank, pixSteps, premul } from "./terrain.js";
import { pixFine, cropBand } from "./terrfine.js";
import { paintProp } from "./natprops.js";
import { finishRGBA } from "./paintfx.js";
import { paintGate } from "./gateart.js";

self.onmessage = (ev) => {
  // 화면 스레드가 쓸 소품 그림 (react.js · breaks.js) — 여러 장을 한 번에
  if (ev.data.props) return void self.postMessage({ props: ev.data.props.map((a) => { try { return paintProp(...a); } catch (e) { return null; } }) });
  // 구역을 잇는 문 (zonegate.js)
  if (ev.data.gate) {
    let g = null;
    try { g = paintGate(ev.data.gate); } catch (e) { console.warn("gate", e); }
    return void self.postMessage({ gate: g }, g ? [g.rock.buffer, g.ins.buffer, g.sw.buffer, g.rune.buffer] : []);
  }
  // 쉴 때 받은 소품 그림 미리 그리기 (캐시만 채운다)
  if (ev.data.warm) {
    const pal = ev.data.pal;
    for (const p of ev.data.warm) {
      try {
        paintProp(p.k, p.s, p.v, p.acc != null ? { ...pal, acc: p.acc } : pal, p.sc ?? 1, p.g ?? 0, p.ext ? { h: p.s, w: p.v } : null);
      } catch (e) {}
    }
    self.postMessage({ warmDone: 1 });
    return;
  }
  const { id, codes, CW, ROWS, margin, base, ch, region, fine, bandTop, bandH } = ev.data;
  try {
    let g;
    if (fine) g = pixFine(ch, base, region, fine);
    else {
      const raw = (wc, r) => {
        const c = Math.max(0, Math.min(CW - 1, wc - base + margin));
        return codes[r * CW + c];
      };
      g = pixSteps({ grid: { length: ch.n }, ug: ch.ug, clouds: ch.clouds, pools: ch.pools }, base, raw, region);
    }
    let s;
    do s = g.next(); while (!s.done);
    // 띠 부분만 (자연 지형은 위아래 여유 줄, 칸 지형은 전체에서 띠)
    const { img, front, wall } = fine ? cropBand(s.value, fine.cropTop, fine.cropH) : cropBand(s.value, bandTop ?? 0, bandH ?? s.value.img.height);
    // 거점 화풍 마무리 붓질 (본 그림 · 뒷벽). 세계 x로 붓 얼룩을 맞춰 조각 이음매가 없게
    finishRGBA(img.data, img.width, img.height, { ox: base * 16, oy: (fine ? fine.y0 ?? 0 : 0) + (fine ? fine.cropTop : bandTop ?? 0), clump: 0.28, mute: 0.16, tex: 0.06, lim: 70, despeck: 1 });
    finishRGBA(wall, img.width, img.height, { ox: base * 16, oy: (fine ? fine.y0 ?? 0 : 0) + (fine ? fine.cropTop : bandTop ?? 0), clump: 0.12, mute: 0.18, tex: 0.04, lim: 34, despeck: 1 });
    // 빈 겹은 보내지 않고, 투명도는 여기서 곱해 보낸다 (화면 스레드가 올리기만 하게)
    const F = blank(front) ? null : premul(front).buffer, W = blank(wall) ? null : premul(wall).buffer;
    premul(img.data);
    self.postMessage({ id, h: img.height, img: img.data.buffer, front: F, wall: W }, [img.data.buffer, F, W].filter(Boolean));
  } catch (e) {
    self.postMessage({ id, error: String(e) });
  }
};
