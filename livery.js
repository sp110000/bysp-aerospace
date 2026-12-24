// Artwork for the interactive preview only. Coordinates stay attached to each surface.
const Colombia = (() => {
  const textures = new Map();
  function art(style) {
    if (textures.has(style)) return textures.get(style);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 768;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.scale(7.68, 7.68);
    const flag = (x, y, w) => {
      const h = (w * 2) / 3;
      g.fillStyle = "#101926";
      g.fillRect(x - 0.45, y - 0.45, w + 0.9, h + 0.9);
      for (const [c, t, f] of [
        ["#ffcd00", 0, 0.5],
        ["#003893", 0.5, 0.25],
        ["#ce1126", 0.75, 0.25],
      ]) {
        g.fillStyle = c;
        g.fillRect(x, y + h * t, w, h * f);
      }
    };
    function sign(x, y, w, h) {
      g.save();
      g.translate(x, y);
      g.font = "italic 900 12px Arial,sans-serif";
      g.scale(w / g.measureText("Toysco Aerospace").width, h / 9);
      g.fillStyle = "#101824";
      g.fillText("Toysco Aerospace", 0, 0);
      g.restore();
    }
    function flash() {
      g.fillStyle = "#dc152b";
      g.fill(
        new Path2D("M0 60 L49 34 L88 7 L67 31 L99 23 L57 48 L16 94 L38 56 Z"),
      );
      g.fillStyle = "#ff4141";
      g.fill(new Path2D("M16 94 L49 45 L88 7 L67 31 L57 48 Z"));
    }
    if (style === "flag") flag(20, 30, 60);
    if (style === "badge") {
      flag(25, 12, 50);
      sign(3, 77, 94, 17);
    }
    if (style === "label") {
      flag(2, 41, 25);
      sign(31, 60, 67, 12);
    }
    if (style === "flash") flash();
    if (style === "rocket") {
      g.save();
      g.translate(10, 9);
      g.scale(0.86, 0.6);
      flash();
      g.restore();
      g.save();
      g.translate(67, 53);
      g.rotate(Math.PI / 2);
      sign(0, 0, 43, 12);
      g.restore();
    }
    if (style === "disc") {
      flag(36, 13, 28);
      sign(17, 73, 66, 9);
      g.save();
      g.translate(2, 25);
      g.scale(0.32, 0.32);
      flash();
      g.restore();
    }
    if (style === "fin") {
      flag(43, 20, 14);
      g.save();
      g.translate(26, 29);
      g.scale(0.48, 0.53);
      flash();
      g.restore();
      sign(20, 90, 60, 7);
    }
    const pixels = new Uint32Array(g.getImageData(0, 0, 768, 768).data.buffer);
    textures.set(style, pixels);
    return pixels;
  }
  function paint(style, projection) {
    return { pixels: art(style), uv: projection };
  }
  const top = (style, x, y, w, h) =>
    paint(style, ([a, b]) => [(a - x) / w + 0.5, (y - b) / h + 0.5]);
  const front = (style, x, z, w, h) =>
    paint(style, ([a, , c]) => [(a - x) / w + 0.5, (z - c) / h + 0.5]);
  function core(w, l) {
    return paint("badge", ([x, y]) => [
      0.5 + x / (1.36 * w),
      0.5 + (0.21 * l - y) / (1.04 * l),
    ]);
  }
  function side() {
    return paint("label", ([x, y, z]) => [
      0.5 + (y - 14) / 69,
      0.5 - (z - 14) / 36,
    ]);
  }
  function arm(obj) {
    const { min, size } = BSP.bounds(obj.f),
      x = min[0] + size[0] / 2,
      y = min[1] + size[1] / 2;
    const angle = Math.atan2(y, x),
      a = Math.cos(angle),
      b = Math.sin(angle);
    return paint("flash", ([u, v]) => [
      0.5 + ((u - x) * a + (v - y) * b - 4) / 56,
      0.5 + (b * u - a * v) / 19,
    ]);
  }
  function wing(s) {
    return top("flash", s * 65, 0, 75, 65);
  }
  function decorate(d, p) {
    const k = p.scale / 100;
    return d.items.map((o, i) => {
      const label = d.parts[i].label,
        code = d.code;
      let color = "#ecf1f5",
        ink,
        alloy = false;
      if (i === 0) color = "#1c2635";
      else if (i === 1) {
        color = "#a2acb8";
        alloy = true;
        ink = top(
          "label",
          0,
          -p.base * 0.35 * k,
          p.base * 0.46 * k,
          p.base * 0.28 * k,
        );
      } else if (code === "O1") {
        if (i === 2) {
          alloy = true;
          ink = front("rocket", 0, 40 * k, 23 * k, 66 * k);
        }
        if (i === 5) ink = front("flag", 0, 92 * k, 23 * k, 23 * k);
        if ([3, 7, 10].includes(i)) {
          color = "#a7b2bf";
          alloy = true;
        }
        if ([4, 8, 11].includes(i)) color = "#ce1029";
      } else if (code === "TS") {
        if (i === 2) ink = front("fin", 0, 46 * k, 86 * k, 78 * k);
        else color = "#df112b";
      } else if (i === 2) {
        color = "#8794a6";
        alloy = true;
      } else if (label === "Carenado") {
        ink = top("badge", 0, -5 * k, 16 * k, 29 * k);
      } else if (label === "Globo oval") {
        alloy = true;
        ink = paint("badge", ([x, y]) => [
          0.5 + x / (45 * k),
          0.5 + (26 * k - y) / (56 * k),
        ]);
      } else if (
        label === "Insignia" ||
        label === "Detalle" ||
        label === "Centro" ||
        label === "Aro exterior" ||
        label === "Góndola"
      )
        color = "#ca142a";
      else if (label === "Medallón fijo") {
        const { min, size } = BSP.bounds(o.f);
        ink = top(
          "disc",
          min[0] + size[0] / 2,
          min[1] + size[1] / 2,
          size[0],
          size[1],
        );
        alloy = true;
      } else if (label === "Cuerpo") {
        color = "#c91328";
      } else if (label === "Aro interior") {
        color = "#333d50";
      } else {
        alloy = true;
        const w = d.parts[i].size[0];
        ink = paint("flash", ([x, y]) => [
          (Math.abs(x) / w - 0.08) * 2.4,
          0.5 - y / (code === "OR" ? 48 * k : 34 * k),
        ]);
      }
      return { ...o, ink, alloy, color };
    });
  }
  function poster(canvas, code, title) {
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const g = out.getContext("2d"),
      w = out.width,
      h = out.height;
    const fill = g.createRadialGradient(
      w / 2,
      h / 2,
      0,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.63,
    );
    fill.addColorStop(0, "#33475e");
    fill.addColorStop(1, "#080f1b");
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    g.drawImage(canvas, 0, 0);
    const a = Math.min(w / 33, h / 22);
    g.fillStyle = "#ffcd00";
    g.fillRect(a, a, 1.5 * a, 0.5 * a);
    g.fillStyle = "#003893";
    g.fillRect(a, 1.5 * a, 1.5 * a, 0.25 * a);
    g.fillStyle = "#ce1126";
    g.fillRect(a, 1.75 * a, 1.5 * a, 0.25 * a);
    g.fillStyle = "#f1f6ff";
    g.font = "italic bold " + a + "px Arial";
    g.fillText("Toysco Aerospace", 3 * a, 1.95 * a);
    g.font = "bold " + a * 0.8 + "px monospace";
    g.fillText(code + "  /  " + title, a, h - 0.9 * a, w - 2 * a);
    out.toBlob((blob) => {
      if (blob) download("Toysco-Colombia-" + code + ".png", blob);
    });
  }
  return { core, wing, decorate, poster, arm, side };
})();
