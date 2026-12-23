function viewer(canvas) {
  const ctx = canvas.getContext("2d"),
    cache = new Map();
  let preview, buffer, drawDesign, key, mesh;
  let slice = 100,
    rough = 0.46,
    target = 0,
    start = 0,
    from = 0;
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
    if (preview) {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      const ratio = Math.min(
        2,
        devicePixelRatio || 1,
        1700 / canvas.clientWidth,
      );
      const w = Math.round(canvas.clientWidth * ratio),
        h = Math.round(canvas.clientHeight * ratio);
      if (buffer.width !== w || canvas.width !== w)
        buffer.width = canvas.width = w;
      if (buffer.height !== h || canvas.height !== h)
        buffer.height = canvas.height = h;
      drawDesign(mesh, yaw, pitch, zoom * 0.91);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(buffer, 0, 0);
      return;
    }
    if (dist !== target) {
      const t = Math.min(1, (performance.now() - start) / 440);
      dist = t >= 1 ? target : from + (target - from) * t * t * (3 - 2 * t);
      if (t < 1) request();
    }
    if (!list.length || !canvas.clientWidth) return;
    const res = Math.min(
      2,
      Math.max(list.some((t) => t.ink) ? 1.65 : 1, devicePixelRatio),
      1850 / canvas.clientWidth,
    );
    const w = (canvas.width = Math.round(canvas.clientWidth * res)),
      h = (canvas.height = Math.round(canvas.clientHeight * res));
    const img = ctx.createImageData(w, h),
      rgba = new Uint32Array(img.data.buffer),
      depth = new Float32Array(w * h).fill(-Infinity);
    const sa = Math.sin(yaw),
      ca = Math.cos(yaw),
      sb = Math.sin(pitch),
      cb = Math.cos(pitch);
    let near = -Infinity,
      far = Infinity,
      lo = Infinity,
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
        if (Math.abs(nz) < 1e-9 || (slice === 100 && nz >= 0)) continue;
        for (let [x, y, z] of t) {
          near = Math.max(near, z);
          far = Math.min(far, z);
          lo = Math.min(lo, x);
          hi = Math.max(hi, x);
          bottom = Math.min(bottom, y);
          top = Math.max(top, y);
        }
        const norm = Math.hypot(nx, ny, nz);
        // Direct illumination with a GGX normal distribution and Schlick Fresnel.
        const nv = Math.max(0.001, -nz / norm),
          nl = Math.max(0, (nx * 0.36 + ny * 0.46 - nz * 0.81) / norm);
        const nh = Math.min(
          1,
          Math.max(0, (nx * 0.36 + ny * 0.46 - nz * 1.81) / (1.9019 * norm)),
        );
        const alpha2 = rough ** 4,
          g = (rough + 1) ** 2 / 8;
        const spec =
          alpha2 /
          (Math.PI * (nh * nh * (alpha2 - 1) + 1) ** 2) /
          (4 * (nv * (1 - g) + g) * (nl * (1 - g) + g));
        const metal = obj.metal ? 0.45 : 0.06;
        // Acero satinado: el mismo entorno de estudio que flight-view.js.
        const ry = (-2 * ny * nz) / norm ** 2,
          rx = (2 * nx * nz) / norm ** 2,
          paso = (a, b, x) => {
            const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
            return t * t * (3 - 2 * t);
          },
          suelo = 0.62 - 0.32 * paso(-0.9, -0.08, ry),
          cielo = 0.42 + 0.56 * paso(-0.05, 1, ry),
          reflejo = obj.acero
            ? 0.2 +
              suelo +
              (cielo - suelo) * paso(-0.1, 0.1, ry) +
              0.34 * paso(0.3, 0.42, rx) * (1 - paso(0.55, 0.72, rx))
            : 0;
        const shade = (k) => {
          const channel = ((color >> k) & 255) / 255,
            linear = channel ** 2.2;
          if (obj.acero)
            return (
              Math.min(255, 255 * (channel * reflejo + 0.16 * (1 - nv) ** 3)) |
              0
            );
          const f0 = 0.04 * (1 - metal) + linear * metal;
          const fr = f0 + (1 - f0) * (1 - 0.951) ** 5;
          const radiance =
            linear * (0.25 + 0.95 * nl * (1 - metal)) +
            0.62 * nl * fr * spec +
            0.06 * (1 - nv) ** 4;
          return Math.min(255, 255 * radiance ** (1 / 2.2)) | 0;
        };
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
          nz > 0,
          obj.ink
            ? [
                obj.ink.pixels,
                ...f.map(obj.ink.uv),
                obj.ink.tint ? Math.min(1.06, 0.62 + 0.46 * nl) : 0,
              ]
            : null,
          obj.alloy ? Math.abs(nx / norm) : null,
        ]);
      }
    }
    let s =
      Math.min((w * 0.89) / (hi - lo), (h * 0.79) / (top - bottom)) * zoom;
    let ox = w / 2 - (s * (hi + lo)) / 2,
      oy = h / 2 - (s * (top + bottom)) / 2;
    const cut = slice === 100 ? Infinity : far + ((near - far) * slice) / 100;
    for (const [tri, color, mark, inside, decal, alloy] of triangles) {
      const [[x, y, z], [a, b, c], [d, e, f]] = tri.map(([u, v, t]) => [
        s * u + ox,
        s * v + oy,
        t,
      ]);
      const x0 = Math.max(0, Math.floor(Math.min(x, a, d))),
        x1 = Math.min(
          w - 1,

          Math.ceil(Math.max(x, a, d)),
        ),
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
          if (k > cut) continue;
          if (k > depth[idx]) {
            depth[idx] = k;
            if (inside) {
              rgba[idx] = (i + j) % 10 < 2 ? 0xffbd7433 : 0xffefb459;
              continue;
            }
            if (decal) {
              const u =
                (r * decal[1][0] +
                  t * decal[2][0] +
                  (1 - r - t) * decal[3][0]) *
                768;
              const v =
                (r * decal[1][1] +
                  t * decal[2][1] +
                  (1 - r - t) * decal[3][1]) *
                768;
              if (u >= 0 && u < 768 && v >= 0 && v < 768) {
                const pixel = decal[0][Math.floor(u) + 768 * Math.floor(v)];
                if (pixel >>> 24 > 126) {
                  const tint = decal[4];
                  if (tint) {
                    const channel = (k) =>
                      Math.min(255, ((pixel >>> k) & 255) * tint) | 0;
                    rgba[idx] =
                      channel(0) |
                      (channel(8) << 8) |
                      (channel(16) << 16) |
                      0xff000000;
                  } else rgba[idx] = pixel | 0xff000000;
                  continue;
                }
              }
            }
            if (alloy !== null) {
              const phase = alloy * 8 + ((i + 0.38 * j) / w) * 16;
              const tone = Math.round(
                145 +
                  54 * Math.cos(phase) +
                  25 * Math.cos(phase * 2.3) +
                  10 * Math.sin(j * 0.9),
              );
              rgba[idx] =
                tone | ((tone + 7) << 8) | ((tone + 17) << 16) | 0xff000000;
            } else rgba[idx] = color;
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
    surface(c, r) {
      slice = c;
      rough = r;
      request();
    },
    concept(code, finish) {
      if (!buffer) {
        buffer = document.createElement("canvas");
        drawDesign = FlightView.renderer(buffer);
      }
      if (key !== code + finish) {
        mesh = FlightView.mesh(Aero.geometry(code, finish));
        key = code + finish;
      }
      if (!preview) {
        yaw = -0.88;
        pitch = 0.52;
        zoom = 1;
      }
      preview = true;
      document.body.classList.add("show-design");
      request();
    },
    set(objects, explode = 0) {
      preview = false;
      if (canvas.id !== "kitView")
        document.body.classList.remove("show-design");
      list = objects;
      if (explode !== target) {
        from = dist;
        target = explode;
        start = performance.now();
        if (
          !target ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          dist = target;
      }
      request();
    },
    zoom: (v) => scale(zoom * v),
    home(plan = false, family = 0) {
      if (preview && !plan) {
        yaw = -0.88;
        pitch = 0.52;
        zoom = 1;
        request();
        return;
      }
      if (!plan && family === "display") {
        yaw = -0.72;
        pitch = 0.86;
        zoom = 1;
        request();
        return;
      }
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
