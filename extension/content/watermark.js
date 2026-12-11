(function (global) {
  const W = (global.Watermark = global.Watermark || {});
  const ROOT_ID = "__webpage_watermark_root__";

  function ensureRoot() {
    let root = document.getElementById(ROOT_ID);
    if (root) return root;
    root = document.createElement("div");
    root.id = ROOT_ID;
    Object.assign(root.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483646",
      pointerEvents: "none",
      overflow: "hidden",
    });
    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    root.appendChild(canvas);
    (document.documentElement || document.body).appendChild(root);
    return root;
  }

  function removeRoot() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.remove();
  }

  function paint(config, lang) {
    if (!config) {
      removeRoot();
      return;
    }
    const root = ensureRoot();
    const canvas = root.querySelector("canvas");
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const text = W.resolveWatermarkText(config, lang);
    const opacity = typeof config.opacity === "number" ? config.opacity : W.DEFAULT_OPACITY;
    const fontSize = config.fontSize || W.DEFAULT_FONT_SIZE;
    const step = config.density || W.DEFAULT_DENSITY;
    const color = config.color || W.DEFAULT_COLOR;

    ctx.font = `${fontSize}px "Segoe UI", "PingFang SC", "Hiragino Sans GB", sans-serif`;
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(1, Math.max(0.05, opacity));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const angle = (-22 * Math.PI) / 180;
    for (let y = -step; y < h + step; y += step) {
      for (let x = -step; x < w + step; x += step) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
    }
  }

  W.watermarkUI = { paint, removeRoot, ensureRoot };
})(typeof globalThis !== "undefined" ? globalThis : self);
