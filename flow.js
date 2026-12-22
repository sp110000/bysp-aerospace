// Stream function for potential flow around the side projection.
// Fixed psi on the obstacle and uniform far field. Grid units are dimensionless.
function flowMap(m, canvas, angle) {
  const W = 240,
    H = 130,
    mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const g = mask.getContext("2d"),
    p = m.pos,
    points = [];
  const a = (-angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i + 1] * c - p[i + 2] * s,
      y = -p[i + 1] * s - p[i + 2] * c;
    x0 = Math.min(x, x0);
    x1 = Math.max(x, x1);
    y0 = Math.min(y, y0);
    y1 = Math.max(y, y1);
    points.push([x, y]);
  }
  const factor = Math.min(145 / (x1 - x0), 65 / (y1 - y0));
  for (const v of points) {
    v[0] = W / 2 + factor * (v[0] - (x0 + x1) / 2);
    v[1] = H / 2 + factor * (v[1] - (y0 + y1) / 2);
  }
  g.lineWidth = 0.65;
  for (let i = 0; i < m.idx.length; i += 3) {
    g.beginPath();
    g.moveTo(...points[m.idx[i]]);
    g.lineTo(...points[m.idx[i + 1]]);
    g.lineTo(...points[m.idx[i + 2]]);
    g.closePath();
    g.fill();
    g.stroke();
  }
  const rgba = g.getImageData(0, 0, W, H).data,
    field = new Float64Array(W * H),
    solid = (i) => rgba[4 * i + 3] > 96;
  for (let i = 0; i < field.length; i++)
    field[i] = solid(i) ? H / 2 : Math.floor(i / W);
  let delta = 0;
  for (let iter = 0; iter < 850; iter++) {
    delta = 0;
    for (let y = 1; y < H - 1; y++)
      for (let i = y * W + 1; i < (y + 1) * W - 1; i++)
        if (!solid(i)) {
          const d =
            1.89 *
            (0.25 *
              (field[i - 1] + field[i + 1] + field[i - W] + field[i + W]) -
              field[i]);
          field[i] += d;
          delta = Math.max(delta, Math.abs(d));
        }
    if (delta < 0.0001) break;
  }
  const ctx = canvas.getContext("2d");
  canvas.width = W * 6;
  canvas.height = H * 6;
  ctx.scale(6, 6);
  ctx.fillStyle = "#0d2036";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#e7edf4";
  for (let i = 0; i < field.length; i++)
    if (solid(i)) ctx.fillRect(i % W, Math.floor(i / W), 1, 1);
  ctx.lineWidth = 0.31;
  for (let level = 3.5; level < H - 2; level += 3) {
    ctx.beginPath();
    for (let j = 0; j < H - 1; j++)
      for (let i = 0; i < W - 1; i++) {
        const k = j * W + i,
          ids = [k, k + 1, k + 1 + W, k + W];
        if (ids.some(solid)) continue;
        const cuts = [];
        for (let r = 0; r < 4; r++) {
          const a = field[ids[r]],
            b = field[ids[(r + 1) % 4]];
          if (a < level === b < level) continue;
          const t = (level - a) / (b - a);
          cuts.push([
            i + [t, 1, 1 - t, 0][r] + 0.5,
            j + [0, t, 1, 1 - t][r] + 0.5,
          ]);
        }
        if (cuts.length === 2) {
          ctx.moveTo(...cuts[0]);
          ctx.lineTo(...cuts[1]);
        }
      }
    ctx.strokeStyle = Math.abs(level - H / 2) < 16 ? "#ffba77" : "#68cce7";
    ctx.stroke();
  }
  return delta;
}

// Compare projected area on a fixed grid. This is a silhouette, not drag.
function frontal(m, angle) {
  const raster = document.createElement("canvas");
  raster.width = 400;
  raster.height = 400;
  const g = raster.getContext("2d"),
    a = (-angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  const xy = [],
    p = m.pos;
  for (let i = 0; i < p.length; i += 3)
    xy.push([200 + p[i], 200 + p[i + 2] * c + p[i + 1] * s]);
  // Fill triangles with consistent winding so overlap counts only once.
  for (let j = 0; j < m.idx.length; j += 3000) {
    g.beginPath();
    for (let i = j; i < Math.min(m.idx.length, j + 3000); i += 3) {
      const [x, y] = xy[m.idx[i]],
        [u, v] = xy[m.idx[i + 1]],
        [l, h] = xy[m.idx[i + 2]];
      g.moveTo(x, y);
      if ((u - x) * (h - y) > (v - y) * (l - x)) {
        g.lineTo(u, v);
        g.lineTo(l, h);
      } else {
        g.lineTo(l, h);
        g.lineTo(u, v);
      }
      g.closePath();
    }
    g.fill();
  }
  const pixels = g.getImageData(0, 0, 400, 400).data;
  let area = 0;
  for (let k = 3; k < pixels.length; k += 4) area += pixels[k] / 255;
  return area;
}
