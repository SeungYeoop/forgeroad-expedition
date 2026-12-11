// 캔버스 텍스처를 가볍게 (12/11 렉 줄이기): Phaser의 addCanvas · createCanvas는 만들 때와 refresh 때마다 그림 전체를 getImageData로 다시 읽는다
//   (탐험 중 배경 · 부서지는 소품 등이 계속 불러 큰 멈칫) → 캔버스를 그대로 원본으로 쓰는 보통 텍스처로 만들고 우리가 쓰는 기능만 붙인다:
//   context · getContext() · canvas · getCanvas() · refresh()(GPU로 다시 올림) · width · height. 픽셀 읽기 함수(getPixel 등)는 쓰지 않는다
export function installFastCanvasTex(Phaser) {
  const TM = Phaser.Textures.TextureManager.prototype, EV = Phaser.Textures.Events;
  if (TM._frFast) return;
  TM._frFast = 1;
  TM.addCanvas = function (key, source, skipCache) {
    if (!this.checkKey(key) || !source) return null;
    const tex = this.create(key, source, source.width, source.height);
    tex.add("__BASE", 0, 0, 0, source.width, source.height); // CanvasTexture처럼 기본 프레임
    const ctx = source.getContext("2d"); // 이미 만든 맥락이면 그대로 돌려받음
    Object.assign(tex, {
      canvas: source,
      context: ctx,
      width: source.width,
      height: source.height,
      getContext: () => ctx,
      getCanvas: () => source,
      refresh() { this.source[0].update(); return this; },
      // 크기 바꾸기 (CanvasTexture.setSize와 같게: 캔버스 · 원본 · 기본 프레임 크기를 맞추고 다시 올림) — 맨주먹 그림 등이 쓴다
      setSize(w, h = w) {
        if (w === source.width && h === source.height) return this;
        source.width = w, source.height = h;
        const S = this.source[0];
        S.width = w, S.height = h, S.isPowerOf2 = !(w & (w - 1)) && !(h & (h - 1));
        this.width = w, this.height = h;
        this.frames.__BASE?.setSize(w, h, 0, 0);
        return this.refresh();
      },
    });
    skipCache || (this.emit(EV.ADD, key, tex), this.emit(EV.ADD_KEY + key, tex));
    return tex;
  };
  TM.createCanvas = function (key, width = 256, height = 256) {
    if (!this.checkKey(key)) return null;
    const c = document.createElement("canvas");
    c.width = width, c.height = height;
    // Phaser CanvasPool과 같게: 읽기 최적화 끔 · 부드럽게 그리기 끔(도트가 번지지 않게)
    const g = c.getContext("2d", { willReadFrequently: !1 });
    g.imageSmoothingEnabled = !1;
    return this.addCanvas(key, c);
  };
}
