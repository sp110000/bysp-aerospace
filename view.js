function viewer(canvas) {
  const ctx = canvas.getContext("2d"),
    cache = new Map();
  let yaw = -0.28,
    pitch = 0.72,
    zoom = 1,
    list = [],
    dist = 0,
    scheduled = false;
  function request() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(render);
    }
  }
  function render() {
    scheduled = false;
    if (!list.length || !canvas.clientWidth) return;
    const res = Math.min(2, devicePixelRatio, 1500 / canvas.clientWidth);
    const w = (canvas.width = Math.round(canvas.clientWidth * res)),
      h = (canvas.height = Math.round(canvas.clientHeight * res));
    const img = ctx.createImageData(w, h),
      rgba = new Uint32Array(img.data.buffer),
      depth = new Float32Array(w * h).fill(-Infinity);
    const sa = Math.sin(yaw),
      ca = Math.cos(yaw),
      sb = Math.sin(pitch),
      cb = Math.cos(pitch);
    let lo = Infinity,
      hi = -Infinity,
      bottom = Infinity,
      top = -Infinity,
      triangles = [];
    for (let obj of list) {
      const color = parseInt(obj.color.slice(1), 16);
      const stripe = obj.stripe && parseInt(obj.stripe.slice(1), 16);
      const coord = ([x, y]) =>
        obj.wing ? Math.abs(x) + y * 0.22 : Math.hypot(x, y);
      const edge = stripe ? Math.max(...obj.f.flat().map(coord)) : 0;
      for (const f of obj.f) {
        const t = f.map(([x, y, z]) => {
          const u = x * ca - y * sa,
            v = x * sa + y * ca,
            q = z + obj.explode * dist;
          return [u, -(v * sb + q * cb), -v * cb + q * sb];
        });
        const [nx, ny, nz] = BSP.normal(t);
        if (nz >= -1e-9) continue;
        for (let [x, y] of t) {
          lo = Math.min(lo, x);
          hi = Math.max(hi, x);
          bottom = Math.min(bottom, y);
          top = Math.max(top, y);
        }
        const light =
          0.52 +
          0.58 *
            Math.max(
              0,
              (nx * 0.36 + ny * 0.46 - nz * 0.81) / Math.hypot(nx, ny, nz),
            );
        const norm = Math.hypot(nx, ny, nz);
        const shine = obj.metal
          ? 75 *
              Math.pow(
                Math.max(0, (nx * 0.25 + ny * 0.22 - nz * 0.94) / norm),
                20,
              ) +
            25 * Math.pow(1 + nz / norm, 3)
          : 0;
        const shade = (k) =>
          Math.min(255, ((color >> k) & 255) * light + shine) | 0;
        triangles.push([
          t,
          shade(16) | (shade(8) << 8) | (shade(0) << 16) | 0xff000000,
          stripe
            ? [
                ...f.map(coord),
                edge,
                (stripe >> 16) |
                  (stripe & 0xff00) |
                  ((stripe & 255) << 16) |
                  0xff000000,
              ]
            : null,
        ]);
      }
    }
    let s =
      Math.min((w * 0.89) / (hi - lo), (h * 0.79) / (top - bottom)) * zoom;
    let ox = w / 2 - (s * (hi + lo)) / 2,
      oy = h / 2 - (s * (top + bottom)) / 2;
    for (const [tri, color, mark] of triangles) {
      const [[x, y, z], [a, b, c], [d, e, f]] = tri.map(([u, v, t]) => [
        s * u + ox,
        s * v + oy,
        t,
      ]);
      const x0 = Math.max(0, Math.floor(Math.min(x, a, d))),
        x1 = Math.min(w - 1, Math.ceil(Math.max(x, a, d))),
        y0 = Math.max(0, Math.floor(Math.min(y, b, e))),
        y1 = Math.min(h - 1, Math.ceil(Math.max(y, b, e)));
      const den = (b - e) * (x - d) + (d - a) * (y - e);
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          let r = ((b - e) * (i - d) + (d - a) * (j - e)) / den;
          if (r < -1e-6) continue;
          let t = ((e - y) * (i - d) + (x - d) * (j - e)) / den;
          if (t < -1e-6 || r + t > 1.000001) continue;
          let idx = i + j * w,
            k = r * z + t * c + (1 - r - t) * f;
          if (k > depth[idx]) {
            depth[idx] = k;
            rgba[idx] = color;
            if (mark) {
              const margin =
                mark[3] - r * mark[0] - t * mark[1] - (1 - r - t) * mark[2];
              if ((margin > 19 && margin < 28) || (margin > 31 && margin < 33))
                rgba[idx] = mark[4];
            }
          }
        }
    }
    for (let i = w; i < rgba.length; i++) {
      if (
        rgba[i] &&
        ((depth[i] - depth[i - 1]) * s > 4 || (depth[i] - depth[i - w]) * s > 4)
      )
        rgba[i] = 0xff000000 | ((rgba[i] >> 1) & 0x7f7f7f);
    }
    ctx.putImageData(img, 0, 0);
  }
  const scale = (v) => {
    zoom = Math.max(0.55, Math.min(3, v));
    request();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    cache.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointermove = (e) => {
    if (!cache.has(e.pointerId)) return;
    const [x, y] = cache.get(e.pointerId);
    if (cache.size === 1) {
      yaw += (e.clientX - x) * 0.01;
      pitch = Math.max(-1.57, Math.min(1.571, pitch + (e.clientY - y) * 0.01));
    } else {
      let [u, v] = [...cache.entries()].find(([key]) => key !== e.pointerId)[1];
      scale(
        (zoom * Math.hypot(e.clientX - u, e.clientY - v)) /
          Math.max(1, Math.hypot(x - u, y - v)),
      );
    }
    cache.set(e.pointerId, [e.clientX, e.clientY]);
    request();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) =>
    cache.delete(e.pointerId);
  canvas.onwheel = (e) => {
    e.preventDefault();
    scale(zoom * Math.exp(-e.deltaY * 0.001));
  };
  new ResizeObserver(request).observe(canvas);
  return {
    set(objects, explode = 0) {
      list = objects;
      dist = explode;
      request();
    },
    zoom: (v) => scale(zoom * v),
    home(plan = false, family = 0) {
      yaw = plan
        ? 0
        : family === 1
          ? -1.1
          : family === 2 || family === 5
            ? -0.6
            : -0.28;
      pitch = plan
        ? Math.PI / 2
        : family === "portrait"
          ? 0.33
          : family === 1
            ? 0.42
            : 0.72;
      zoom = 1;
      request();
    },
  };
}
