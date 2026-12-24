// Geometría paramétrica del Cóndor S1. Trabaja en metros y entrega milímetros.
// Ejes: +y hacia la cola, +x a la izquierda del piloto, +z arriba. Proa en y = 0.
// Todo es geometría conceptual: no es plano de fabricación.
(function (root) {
  const nodo = typeof module === "object",
    C = nodo ? require("./calculo") : root.CalculoCondor,
    R = nodo ? require("./registro") : root.RegistroCondor,
    A = nodo ? require("../../core/acabado") : root.Acabado,
    earcut = nodo ? require("../../earcut.min.js") : root.earcut,
    { sin, cos, PI, sqrt, abs, max, min, hypot, atan2 } = Math;
  const color = { perla: "#f3f1ea", rojo: "#c8102e", azul: "#12275c", celda: "#08163f", acero: "#9aa6b2", carbono: "#23282f", grafito: "#3a4450", nucleo: "#e9cf8f", interior: "#5b6673", cable: "#e8762c", cableFV: "#e2b007", vidrio: "#bcd9ee", tela: "#efe8d2", traje: "#1f3357", piel: "#c98f6b", asiento: "#6b2430", cobre: "#b8733a", pantalla: "#0f3d4c", amarillo: "#ffcd00", azulCo: "#003893", rojoCo: "#ce1126", goma: "#1a1c1f", bateria: "#2f6e4f" };

  // ---- Utilidades de malla ----
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
  function area2(t) { const [a, b, c] = t, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }
  const volumen = (f) => f.reduce((s, [a, b, c]) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
  const afuera = (f) => (volumen(f) < 0 ? f.map(([a, b, c]) => [a, c, b]) : f);
  function manto(sec, cerrado = true) {
    const f = [], n = sec[0].length;
    for (let i = 1; i < sec.length; i++) for (let j = 0; j < (cerrado ? n : n - 1); j++) { const k = (j + 1) % n; f.push(...quad(sec[i - 1][j], sec[i][j], sec[i][k], sec[i - 1][k])); }
    return f.filter((t) => area2(t) > 1e-12);
  }
  // Tapa plana de un contorno, con hueco redondo opcional para un pasador.
  function tapa(p, eje = 1, hueco = null) {
    const o = [0, 1, 2].filter((i) => i !== eje), v = [...p, ...(hueco ?? [])];
    const t = earcut(v.flatMap((q) => [q[o[0]], q[o[1]]]), hueco ? [p.length] : null), f = [];
    for (let i = 0; i < t.length; i += 3) f.push([v[t[i]], v[t[i + 1]], v[t[i + 2]]]);
    return f;
  }
  const solido = (sec, eje = 1) => { const a = manto(sec), t0 = tapa(sec[0], eje), t1 = tapa(sec.at(-1), eje); return orienta([...a, ...t0, ...t1]); };
  // Orienta una malla cerrada recorriendo las caras vecinas.
  function orienta(f) {
    const k = (p) => p.map((x) => Math.round(x * 1e7)).join(), ar = new Map(), id = f.map((t) => t.map(k)), hecho = new Uint8Array(f.length), g = f.map((t) => [...t]);
    id.forEach((t, i) => { for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], q = a < b ? a + "|" + b : b + "|" + a; (ar.get(q) ?? ar.set(q, []).get(q)).push(i); } });
    for (let s = 0; s < f.length; s++) {
      if (hecho[s]) continue;
      const cola = [s], grupo = []; hecho[s] = 1;
      while (cola.length) {
        const i = cola.pop(); grupo.push(i);
        for (let j = 0; j < 3; j++) {
          const a = id[i][j], b = id[i][(j + 1) % 3];
          for (const v of ar.get(a < b ? a + "|" + b : b + "|" + a)) {
            if (hecho[v]) continue;
            const w = id[v].indexOf(a);
            if (id[v][(w + 1) % 3] === b) { g[v] = [g[v][0], g[v][2], g[v][1]]; id[v] = [id[v][0], id[v][2], id[v][1]]; }
            hecho[v] = 1; cola.push(v);
          }
        }
      }
      if (volumen(grupo.map((i) => g[i])) < 0) for (const i of grupo) g[i] = [g[i][0], g[i][2], g[i][1]];
    }
    return g;
  }
  const mas = (a, b, t = 1) => a.map((x, i) => x + b[i] * t), menos = (a, b) => a.map((x, i) => x - b[i]);
  const uni = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function base(d) { const u = uni(cruz(d, abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [u, uni(cruz(d, u))]; }
  function tubo(a, b, r0, r1 = r0, n = 14) {
    const d = uni(menos(b, a)), [u, v] = base(d), c = (p, r) => Array.from({ length: n }, (_, i) => mas(mas(p, u, r * cos((2 * PI * i) / n)), v, r * sin((2 * PI * i) / n)));
    const s = [c(a, r0), c(b, r1)], f = manto(s);
    s.forEach((q) => { const m = q.reduce((x, y) => mas(x, y, 1 / n), [0, 0, 0]); q.forEach((p, i) => f.push([m, p, q[(i + 1) % n]])); });
    return orienta(f);
  }
  function esfera(c, r, n = 14) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], s = [];
    for (let i = 0; i <= n / 2; i++) { const t = max(1e-4, min(PI - 1e-4, (PI * i) / (n / 2))); s.push(Array.from({ length: n }, (_, j) => [c[0] + rx * sin(t) * cos((2 * PI * j) / n), c[1] + ry * sin(t) * sin((2 * PI * j) / n), c[2] + rz * cos(t)])); }
    return afuera(manto(s));
  }
  const caja = (x, y, z, w, l, h) => solido([[y - l / 2], [y + l / 2]].map(([q]) => [[x - w / 2, q, z - h / 2], [x + w / 2, q, z - h / 2], [x + w / 2, q, z + h / 2], [x - w / 2, q, z + h / 2]]));
  const linea = (p, r, n = 8) => p.slice(1).flatMap((q, i) => [...tubo(p[i], q, r, r, n), ...(i ? esfera(p[i], r, 8) : [])]);

  // ---- Perfiles NACA ----
  const naca = C.naca;
  // Contorno cerrado entre dos fracciones de cuerda.
  function contorno(x0, x1, n = 18, ...perfil) {
    const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * (1 - cos((PI * i) / n))) / 2);
    const a = [...xs].reverse().map((x) => naca(x, true, ...perfil)), b = xs.map((x) => naca(x, false, ...perfil));
    if (x0 < 1e-9) b.shift();
    return [...a, ...b];
  }

  // ---- Secciones de la góndola ----
  function gondola(G) {
    const e = C.estaciones, val = (u, k) => {
      let i = 1; while (i < e.length - 1 && e[i][0] < u) i++;
      const p = (j) => e[max(0, min(e.length - 1, j))], a = p(i - 1), b = p(i), h = b[0] - a[0], t = max(0, min(1, (u - a[0]) / h)),
        s = (j) => { const q = p(j - 1), r = p(j + 1), l = (p(j)[k] - q[k]) / (p(j)[0] - q[0] || 1), m = (r[k] - p(j)[k]) / (r[0] - p(j)[0] || 1); return j <= 0 ? m : j >= e.length - 1 ? l : l * m <= 0 ? 0 : (2 * l * m) / (l + m); };
      return a[k] * (1 + 2 * t) * (1 - t) ** 2 + b[k] * t * t * (3 - 2 * t) + h * (s(i - 1) * t * (1 - t) ** 2 - s(i) * t * t * (1 - t));
    };
    const cab = [0.1, 0.63];
    return {
      en: (y) => { const u = y / G.gondola; return { a: val(u, 1) / 2, b: val(u, 2) / 2, z: val(u, 3) }; },
      cab,
      // Ángulo desde el que empieza la cúpula, medido desde el costado.
      umbral: (u) => { const q = (u - cab[0]) / (cab[1] - cab[0]); return q <= 0 || q >= 1 ? PI / 2 : PI / 2 - 1.36 * sin(PI * q ** 0.8) ** 0.42; },
    };
  }

  function piezas(P, B = C.masas(P), op = {}) {
    const { estatura = 1.75, reclinado = 56, escalonado = false } = op, G = B.G, k = G.k, g = gondola(G), out = [], tub = P.arquitectura === "tubular";
    const pon = (id, nombre, grupo, capa, f, mat, extra = {}) => { if (f.length) out.push({ id, nombre, grupo, capa, f: f.map((t) => t.map((p) => p.map((x) => x * 1000))), color: "perla", metal: 0, rugoso: 0.4, alfa: 1, explota: [0, 0, 0], ...mat, ...extra }); };
    const perla = { color: "perla", rugoso: 0.28 }, rojo = { color: "rojo", rugoso: 0.3 }, carbono = { color: "carbono", rugoso: 0.45, metal: 0.1 }, metal = { color: "acero", metal: 0.9, rugoso: 0.32 };
    const zAla = 0.655, diedro = Math.tan((2.5 * PI) / 180);

    // -------- Góndola --------
    const N = 22, anillo = (y, desde, hasta, off = 0) => { const s = g.en(y); return Array.from({ length: N + 1 }, (_, i) => { const t = desde + ((hasta - desde) * i) / N; return [max(0.001, s.a - off) * cos(t), y, s.z + max(0.001, s.b - off) * sin(t)]; }); };
    const ys = (u0, u1, n) => Array.from({ length: n + 1 }, (_, i) => (u0 + ((u1 - u0) * i) / n) * G.gondola);
    const casco = (u0, u1, off, n = 46) => manto(ys(u0, u1, n).map((y) => { const t = g.umbral(y / G.gondola); return anillo(y, PI - t, 2 * PI + t, off); }), false);
    const corte = escalonado ? [0.5, 0.64, 0.78] : [1, 1, 1];
    if (tub) pon("gondola-piel", "Carenado no resistente de la góndola", "Fuselaje", "piel", casco(0.0, escalonado ? 0.42 : 1, 0), perla, { explota: [0, -400, -700] });
    else {
      pon("gondola-piel", "Piel exterior de la góndola", "Fuselaje", "piel", casco(0.055, corte[0], 0), perla, { explota: [0, -400, -900] });
      pon("gondola-nucleo", "Núcleo de la góndola, 8 mm", "Fuselaje", "nucleo", casco(0.055, corte[1], 0.007), { color: "nucleo", rugoso: 0.95 }, { explota: [0, -400, -650] });
      pon("gondola-interior", "Piel interior de la góndola", "Fuselaje", "interior", casco(0.055, corte[2], 0.014), { color: "interior", rugoso: 0.6 }, { explota: [0, -400, -450] });
      [0.24, 0.63, 0.75, 0.92].forEach((u, i) => {
        const y = u * G.gondola, t = u < g.cab[1] ? g.umbral(u) : PI / 2, r = (yy, off) => anillo(yy, PI - t, 2 * PI + t, off), e = 0.012, an = 0.045;
        const f = [...manto([r(y, 0.022), r(y + e, 0.022)], false), ...manto([r(y, an + 0.022), r(y + e, an + 0.022)], false)];
        for (const yy of [y, y + e]) f.push(...manto([r(yy, 0.022), r(yy, an + 0.022)], false));
        pon("cuaderna-" + (i + 1), "Cuaderna " + (i + 1), "Fuselaje", "cuadernas", f, { color: "carbono", rugoso: 0.5 }, { explota: [0, -400, -200] });
      });
      for (const s of [1, -1]) pon("larguerillo-" + (s > 0 ? "i" : "d"), "Larguero de borda " + (s > 0 ? "izquierdo" : "derecho"), "Fuselaje", "cuadernas", linea(ys(0.13, 0.92, 26).map((y) => { const u = y / G.gondola, q = g.en(y), t = min(g.umbral(u), 0.9); return [s * (q.a - 0.028) * cos(t), y, q.z + (q.b - 0.028) * sin(t)]; }), 0.011), carbono, { explota: [s * 250, -400, -200] });
      pon("quilla", "Quilla", "Fuselaje", "cuadernas", linea(ys(0.1, 0.92, 24).map((y) => { const q = g.en(y); return [0, y, q.z - q.b + 0.034]; }), 0.016), carbono, { explota: [0, -400, -300] });
    }
    if (!tub) pon("morro", "Punta de la proa", "Fuselaje", "piel", manto(ys(0, 0.055, 8).map((y) => anillo(y, PI / 2, (5 * PI) / 2)), false), rojo, { explota: [0, -900, -900] });
    const cup = (off) => manto(ys(...g.cab, 40).map((y) => { const t = g.umbral(y / G.gondola); return anillo(y, t, PI - t, off); }), false);
    pon("cupula", "Cúpula de acrílico", "Cabina", "cupula", cup(0), { color: "vidrio", rugoso: 0.05, alfa: 0.24 }, { explota: [0, -500, 1100] });
    pon("marco", "Marco de la cúpula", "Cabina", "cupula", [1, -1].flatMap((s) => linea(ys(g.cab[0] + 0.004, g.cab[1] - 0.004, 40).map((y) => { const q = g.en(y), t = g.umbral(y / G.gondola); return [s * q.a * cos(t), y, q.z + q.b * sin(t)]; }), 0.006, 6)), { color: "grafito", rugoso: 0.5 }, { explota: [0, -500, 1100] });

    // -------- Jaula del S1-T --------
    if (tub) {
      const j = B.jaula, cols = { "1/2": "acero", "5/8": "azul", "3/4": "rojo", "7/8": "azul", 1: "azul" };
      for (const s of new Set(j.barras.map((b) => b[2]))) pon("jaula-" + s.replace("/", "_"), `Tubo 4130 de ${s} in`, "Fuselaje", "jaula", j.barras.filter((b) => b[2] === s).flatMap(([a, b]) => { const q = (i) => { const [y, x, z] = j.nudos[i]; return [x, y, z]; }; return tubo(q(a), q(b), j.dia[s] / 2000, j.dia[s] / 2000, 12); }), { color: cols[s], metal: 0.6, rugoso: 0.35 }, { explota: [0, -400, 0] });
    }

    // -------- Ala --------
    const eta = Array.from({ length: 25 }, (_, i) => i / 24), al = C.alabeo, ch = C.charnela;
    const punto = (s, y, [x, z], off = 0) => { const c = G.cuerda(y); return [s * y, G.borde(y) + x * c, zAla + y * diedro + z * c - off]; };
    const tramo = (s, e0, e1, x0, x1, n = 26) => { const l = [e0, ...eta.filter((e) => e > e0 + 1e-6 && e < e1 - 1e-6), e1], c = contorno(x0, x1, n); return solido(l.map((e) => c.map((p) => punto(s, e * G.s, p))), 0); };
    const sup = (y, xc, arriba = true) => { const [, z] = naca(xc, arriba); return zAla + y * diedro + z * G.cuerda(y); };
    // Capa abierta de la piel, metida hacia dentro.
    const capa = (s, e0, x1, off, x0 = 0, e1 = 1) => { const c = contorno(x0, x1), l = [e0, ...eta.filter((e) => e > e0 + 1e-6 && e < e1 - 1e-6), e1]; return manto(l.map((e) => { const y = e * G.s, cc = G.cuerda(y), h = off / cc; return c.map(([x, z]) => punto(s, y, [x + (x < 0.5 ? h * (1 - 2 * x) : -h * min(1, (x - 0.5) * 2)), z > 0.02 * (1 - x) ? z - h : z + h])); }), x0 > 0); };
    for (const s of [1, -1]) {
      const L = s > 0 ? "izquierda" : "derecha", q = s > 0 ? "i" : "d", ex = (z, m = 1) => ({ explota: [s * 1100 * m, 0, z] }), e0 = escalonado ? [0.5, 0.34, 0.18] : [0, 0, 0];
      const alaAl = (e, r, m, id, nm) => { // parte fija del ala entre dos fracciones de envergadura
        if (e >= r) return;
        const zonas = [[e, min(r, al[0]), 1], [max(e, al[0]), min(r, al[1]), ch], [max(e, al[1]), r, 1]].filter((z) => z[1] - z[0] > 1e-4);
        pon(id + q, nm + L, "Ala", "piel", zonas.flatMap((z) => (escalonado ? capa(s, z[0], z[2], 0, 0, z[1]) : tramo(s, ...z.slice(0, 2), 0, z[2]))), m, ex(650));
      };
      if (tub) {
        const e = escalonado ? 0.5 : 0;
        pon("tela-" + q, "Tela ORATEX, semiala " + L, "Ala", "piel", capa(s, e, 0.99, 0.001, 0.3), { color: "tela", rugoso: 0.8 }, ex(650));
        pon("caja-d-" + q, "Borde de ataque rígido, semiala " + L, "Ala", "piel", capa(s, escalonado ? 0.3 : 0, 0.3, 0), perla, ex(500));
        pon("punta-" + q, "Punta de la semiala " + L, "Ala", "piel", tramo(s, 0.955, 1, 0, 1), rojo, ex(650, 1.4));
      } else {
        alaAl(e0[0], 0.955, perla, "ala-piel-", "Piel exterior, semiala ");
        pon("punta-" + q, "Punta de la semiala " + L, "Ala", "piel", tramo(s, 0.955, 1, 0, 0.98), rojo, ex(650, 1.4));
        pon("ala-nucleo-" + q, "Núcleo de 5 mm, semiala " + L, "Ala", "nucleo", capa(s, e0[1], 0.76, 0.006, 0, 0.95), { color: "nucleo", rugoso: 0.95 }, ex(450));
        pon("ala-interior-" + q, "Piel interior, semiala " + L, "Ala", "interior", capa(s, e0[2], 0.75, 0.012, 0, 0.94), { color: "interior", rugoso: 0.6 }, ex(280));
      }
      pon("aleron-" + q, "Alerón " + (s > 0 ? "izquierdo" : "derecho"), "Superficies móviles", "mandos", tramo(s, al[0] + 0.004, min(al[1], 0.95), ch + 0.012, 1, 8), { ...perla, color: "perla" }, { explota: [s * 1100, 420, 650] });
      // Contrapeso: varilla de plomo por delante de la charnela, con el volumen de su masa.
      const kgL = B.filas.find((f) => f.nombre.startsWith("Contrapeso"))?.kg;
      if (kgL) { const ya = (al[0] + 0.01) * G.s, yb = (al[1] - 0.025) * G.s, xl = ch - C.brazoLastre, r = Math.sqrt(kgL / 2 / 11340 / (yb - ya) / Math.PI), en = (y) => { const c = G.cuerda(y); return [s * y, G.borde(y) + xl * c, (sup(y, xl) + sup(y, xl, false)) / 2]; }; pon("contrapeso-" + q, "Contrapeso del alerón, semiala " + L, "Superficies móviles", "mandos", tubo(en(ya), en(yb), r, r, 10), { color: "acero", metal: 0.6, rugoso: 0.5 }, { explota: [s * 1100, 420, 500] }); }
      // Larguero: cordones con el espesor calculado y alma.
      const est = B.larguero.est, cor = (arriba) => solido(eta.map((e) => { const y = e * G.s * 0.985, r = est[min(est.length - 1, Math.floor((y / G.s) * est.length))], c = G.cuerda(y), w = 0.075, sg = arriba ? -1 : 1, z = (x) => sup(y, x, arriba) + sg * 0.0135; return [[0.3 - w / 2, 0], [0.3 + w / 2, 0], [0.3 + w / 2, 1], [0.3 - w / 2, 1]].map(([x, d]) => [s * y, G.borde(y) + x * c, z(x) + sg * d * max(0.0015, r.t)]); }), 0);
      pon("cordon-" + q, "Cordones de carbono, semiala " + L, "Ala", "larguero", [...cor(true), ...cor(false)], { color: "carbono", metal: 0.2, rugoso: 0.35 }, ex(0));
      pon("alma-" + q, "Alma del larguero, semiala " + L, "Ala", "larguero", solido(eta.map((e) => { const y = e * G.s * 0.985, x = G.borde(y) + 0.3 * G.cuerda(y), a = sup(y, 0.3) - 0.015, b = sup(y, 0.3, false) + 0.015; return [[s * y, x - 0.005, b], [s * y, x + 0.005, b], [s * y, x + 0.005, a], [s * y, x - 0.005, a]]; }), 0), { color: "nucleo", rugoso: 0.8 }, ex(0));
      const cost = tub ? Array.from({ length: Math.floor(G.s / 0.33) }, (_, i) => (i + 0.3) * 0.33) : [0.02, 0.3, 0.12 * G.s, 0.25 * G.s, 0.4 * G.s, al[0] * G.s - 0.02, 0.8 * G.s, 0.95 * G.s];
      pon("costillas-" + q, `${cost.length} costillas, semiala ${L}`, "Ala", "costillas", cost.flatMap((y) => { const c = contorno(0.015, y > al[0] * G.s - 0.1 ? 0.76 : 0.93, 10), h = 0.013 / G.cuerda(y); return solido([y, y + 0.006].map((v) => c.map(([x, z]) => punto(s, v, [x, z > 0.012 ? max(0.012, z - h) : min(0.012, z + h)]))), 0); }), { color: tub ? "tela" : "grafito", rugoso: 0.8 }, ex(0));
    }
    // -------- Células: las mismas que cuenta el cálculo --------
    const cel = C.celdas(P, G), l = [...cel.lista].sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] === "ala" ? -1 : 1)).slice(0, cel.puestas / 2), lado = 0.125, zt = 0.66, arr = 0.28, zh = zt + arr * G.hv, bordeH = (y) => G.xh + 0.25 * (G.ch * 1.1 - cuerdaH(y)), cuerdaH = (y) => G.ch * (1.11 - (0.22 * y) / (G.bh / 2));
    for (const s of [1, -1]) {
      const f = [], fc = [];
      for (const [d, y, dx] of l) {
        if (d === "ala" && escalonado && y / G.s < 0.52) continue;
        const px = (yy, x) => { if (d === "ala") { const c = G.cuerda(yy), x0 = G.borde(y + lado / 2) + dx + x; return [s * yy, x0, sup(yy, max(0, (x0 - G.borde(yy)) / c)) + 0.005]; } const c = cuerdaH(yy), x0 = bordeH(y + lado / 2) + dx + x; return [s * yy, x0, zh + naca((x0 - bordeH(yy)) / c, true, 0.1, 0)[1] * c + 0.004]; };
        for (let i = 0; i < 4; i++) (d === "ala" ? f : fc).push(...quad(px(y, (i * lado) / 4), px(y + lado, (i * lado) / 4), px(y + lado, ((i + 1) * lado) / 4), px(y, ((i + 1) * lado) / 4)));
      }
      const m = { color: "celda", metal: 0, rugoso: 0.34 };
      pon("celulas-ala-" + (s > 0 ? "i" : "d"), "Células del ala " + (s > 0 ? "izquierda" : "derecha"), "Energía", "solares", f, m, { explota: [s * 1100, 0, 1150] });
      pon("celulas-cola-" + (s > 0 ? "i" : "d"), "Células del estabilizador", "Energía", "solares", fc, m, { explota: [0, 900, 900] });
    }

    // -------- Tubo de cola y empenaje --------
    const [t0, t1] = G.tubo, zT = (y) => 0.5 + (0.16 * (y - t0)) / (t1 - t0), rt = (y) => 0.085 - (0.02 * (y - t0)) / (t1 - t0), aro = (y, r, n = 28, z = zt) => Array.from({ length: n }, (_, i) => [r * cos((2 * PI * i) / n), y, z + r * sin((2 * PI * i) / n)]);
    pon("tubo", "Tubo de cola de carbono", "Fuselaje", "tubo", solido([t0, (t0 + t1) / 2, t1].map((y) => aro(y, rt(y), 28, zT(y)))), escalonado ? carbono : perla, { explota: [0, 300, 0] });
    pon("banda", "Banda roja del tubo", "Fuselaje", "piel", manto([G.xv - 0.5, G.xv - 0.32].map((y) => aro(y, rt(y) + 0.0015, 28, zT(y)))), rojo, { explota: [0, 300, 0] });
    const zA = zt - (1 - arr) * G.hv, zB = zh - 0.012, cV = (z) => G.cv * (z > zt ? 1 : 1 - 0.32 * ((zt - z) / ((1 - arr) * G.hv))), yV = (z) => G.xv + (G.cv - cV(z)) * 0.55;
    const deriva = (z0, z1, x0, x1) => { const c = contorno(x0, x1, 12, 0.1, 0); return solido(Array.from({ length: 7 }, (_, i) => z0 + ((z1 - z0) * i) / 6).map((z) => c.map(([x, w]) => [w * cV(z), yV(z) + x * cV(z), z])), 2); };
    pon("deriva", "Deriva", "Cola", "piel", deriva(zA + 0.07, zB, 0, 0.66), perla, { explota: [0, 900, 0] });
    pon("deriva-punta", "Punta inferior de la deriva", "Cola", "piel", deriva(zA, zA + 0.07, 0, 0.98), rojo, { explota: [0, 900, -200] });
    pon("timon", "Timón de dirección", "Superficies móviles", "mandos", [...deriva(zA + 0.075, zt - 0.135, 0.68, 1), ...deriva(zt + 0.135, zB - 0.03, 0.68, 1)], rojo, { explota: [0, 1300, 0] });
    const horiz = (s, y0, y1, x0, x1) => { const c = contorno(x0, x1, 12, 0.1, 0); return solido(Array.from({ length: 7 }, (_, i) => y0 + ((y1 - y0) * i) / 6).map((y) => c.map(([x, z]) => [s * y, bordeH(y) + x * cuerdaH(y), zh + z * cuerdaH(y)])), 0); }, sH = G.bh / 2;
    pon("estabilizador", "Estabilizador horizontal", "Cola", "piel", [1, -1].flatMap((s) => horiz(s, 0, sH - 0.06, 0, 0.7)), perla, { explota: [0, 900, 500] });
    pon("estabilizador-puntas", "Puntas del estabilizador", "Cola", "piel", [1, -1].flatMap((s) => horiz(s, sH - 0.06, sH, 0, 0.98)), rojo, { explota: [0, 900, 500] });
    pon("elevador", "Timón de profundidad", "Superficies móviles", "mandos", [1, -1].flatMap((s) => horiz(s, 0.012, sH - 0.07, 0.72, 1)), perla, { explota: [0, 1300, 500] });

    // -------- Propulsión --------
    const ym = P.largo - 0.5 * k, yp = P.largo - 0.24 * k, rh = 0.85;
    pon("gondola-motor", "Carenado del motor", "Propulsión", "piel", solido([[-0.32, 0.068], [-0.2, 0.1], [-0.08, 0.124], [0.06, 0.124], [0.15, 0.1]].map(([d, r]) => aro(ym + d, r))), perla, { explota: [0, 1500, -500] });
    pon("motor", "Motor REX 30", "Propulsión", "motor", [...solido([[-0.045, 0.1], [-0.04, 0.108], [0.04, 0.108], [0.045, 0.1]].map(([d, r]) => aro(ym + d, r, 36))), ...solido([[0.045, 0.02], [yp - ym - 0.02, 0.02]].map(([d, r]) => aro(ym + d, r, 16)))], { color: "cobre", metal: 0.85, rugoso: 0.35 }, { explota: [0, 1750, 0] });
    const pala = (s) => { const n = 12; return solido(Array.from({ length: n }, (_, i) => { const r = 0.06 + ((rh - 0.06) * i) / (n - 1), q = r / rh, c = 0.105 * sqrt(max(0.04, 1 - ((q - 0.35) / 0.68) ** 2)), t = Math.atan(0.95 / (2 * PI * r)); return contorno(0, 1, 7, 0.13 - 0.05 * q, 0.03).map(([x, z]) => { const u = (x - 0.35) * c, v = z * c; return [s * r, yp + s * 0 + (u * sin(t) + v * cos(t)), zt + s * (u * cos(t) - v * sin(t))]; }); }), 0); };
    pon("helice", "Hélice propulsora, Ø 1,70 m", "Propulsión", "helice", [...pala(1), ...pala(-1)], carbono, { explota: [0, 2300, 0] });
    pon("cono", "Cono de la hélice", "Propulsión", "helice", solido([[-0.06, 0.098], [0.03, 0.095], [0.12, 0.07], [0.19, 0.035], [0.235, 0.004]].map(([d, r]) => aro(yp + d, r))), rojo, { explota: [0, 2500, 0] });

    // -------- Batería y electrónica --------
    const yb = B.xBateria, qb = g.en(yb), nb = B.bat.celdas, wb = min(0.22, qb.a), hb = min(0.34, qb.b * 0.95), lb = (nb * 0.023 * 0.023 * 0.075) / (wb * hb) * 1.15;
    pon("bateria", `Batería, ${nb} celdas`, "Energía", "baterias", caja(0, yb, qb.z - 0.02, wb, lb, hb), { color: "bateria", rugoso: 0.5 }, { explota: [0, 100, -1300] });
    pon("reguladores", "Reguladores solares", "Energía", "cableado", [caja(0.1, 2.36 * k, 0.34, 0.09, 0.2, 0.05), caja(-0.1, 2.36 * k, 0.34, 0.09, 0.2, 0.05)].flat(), { color: "azulCo", rugoso: 0.45 }, { explota: [0, 100, -500] });
    pon("controlador", "Controlador del motor", "Propulsión", "motor", caja(0, 3.22 * k, 0.4, 0.09, 0.2, 0.05), { color: "grafito", metal: 0.6, rugoso: 0.4 }, { explota: [0, 300, -400] });
    if (P.paracaidas) pon("paracaidas", "Paracaídas balístico", "Seguridad", "paracaidas", tubo([0, 2.42 * k, 0.49], [0, 2.78 * k, 0.49], 0.075, 0.075, 20), { color: "rojo", rugoso: 0.7 }, { explota: [0, 100, 1500] });
    pon("cable-potencia", "Cable de potencia", "Energía", "cableado", [0.018, -0.018].flatMap((x) => linea([[x, yb, qb.z + hb / 2 - 0.05], [x, 2.95 * k, 0.47], [x, 3.3 * k, zT(3.3 * k) - 0.02], [x, ym - 0.05, zt - 0.02]], 0.007)), { color: "cable", rugoso: 0.5 }, { explota: [0, 300, -250] });
    pon("cable-solar", "Cable solar", "Energía", "cableado", [1, -1].flatMap((s) => linea([[s * 0.1, 2.4 * k, 0.39], [s * 0.1, G.borde(0.2) + 0.45 * G.cr, zAla + 0.02], [s * 0.3, G.borde(0.3) + 0.45 * G.cr, zAla + 0.03], [s * 0.9 * G.s, G.borde(0.9 * G.s) + 0.45 * G.cuerda(0.9 * G.s), zAla + 0.9 * G.s * diedro + 0.02]], 0.006)), { color: "cableFV", rugoso: 0.5 }, { explota: [0, 0, 100] });

    // -------- Tren --------
    const yr = 2.2 * k, qr = g.en(yr), zr = qr.z - qr.b - 0.06, rr = 0.17;
    pon("rueda", "Rueda principal", "Tren", "tren", (() => { const s = []; for (let i = 0; i <= 10; i++) { const a = (PI * i) / 10; s.push([-0.045 * cos(a), rr - 0.045 + 0.045 * sin(a)]); } const n = 32, m = manto(s.map(([x, r]) => Array.from({ length: n }, (_, j) => [x, yr + r * cos((2 * PI * j) / n), zr + r * sin((2 * PI * j) / n)]))); return m; })(), { color: "goma", rugoso: 0.9 }, { explota: [0, 0, -1500] });
    pon("llanta", "Llanta y horquilla", "Tren", "tren", [...tubo([-0.04, yr, zr], [0.04, yr, zr], rr - 0.05, rr - 0.05, 28), ...[1, -1].flatMap((s) => tubo([s * 0.06, yr, zr], [s * 0.06, yr + 0.06, qr.z - qr.b + 0.13], 0.011)), ...tubo([-0.065, yr, zr], [0.065, yr, zr], 0.012)], metal, { explota: [0, 0, -1500] });
    const ys2 = yV(zA) + 0.6 * cV(zA);
    pon("rueda-cola", "Rueda de cola", "Tren", "tren", [...tubo([-0.014, ys2, zA - 0.06], [0.014, ys2, zA - 0.06], 0.045, 0.045, 20), ...tubo([0, ys2 - 0.03, zA + 0.02], [0, ys2, zA - 0.06], 0.008)], { color: "goma", rugoso: 0.9 }, { explota: [0, 900, -500] });

    // -------- Piloto articulado: largos de segmento de Drillis y Contini --------
    const E = estatura, yc = 1.5 * k, qc = g.en(yc), cad = [0, yc, qc.z - qc.b + 0.165], rho = (reclinado * PI) / 180, d = [0, sin(rho), cos(rho)], hom = mas(cad, d, 0.288 * E), rc = max(0, rho - 0.55), dc = [0, sin(rc), cos(rc)], nuca = mas(hom, dc, 0.052 * E), cab = mas(nuca, dc, 0.075 * E), musA = 0.33, tibA = 0.2;
    const lado2 = (s) => { const c = [s * 0.085, cad[1], cad[2]], r = [s * 0.12, c[1] - 0.245 * E * cos(musA), c[2] + 0.245 * E * sin(musA)], t = [s * 0.075, r[1] - 0.246 * E * cos(tibA), r[2] - 0.246 * E * sin(tibA)], p = [s * 0.075, t[1] - 0.05, t[2] + 0.13], h = [s * 0.18, hom[1] - 0.01, hom[2] - 0.02], co = [s * 0.205, h[1] - 0.186 * E * sin(0.8), h[2] - 0.186 * E * cos(0.8)], m = s > 0 ? [0.17, co[1] - 0.14 * E, co[2] + 0.02] : [-0.17, co[1] - 0.14 * E, co[2] + 0.02]; return { c, r, t, p, h, co, m }; };
    const cuerpo = [], piel = [], bota = [];
    for (const s of [1, -1]) { const j = lado2(s); cuerpo.push(...tubo(j.c, j.r, 0.078, 0.055), ...esfera(j.c, 0.08), ...esfera(j.r, 0.056), ...tubo(j.r, j.t, 0.054, 0.038), ...tubo(j.h, j.co, 0.048, 0.04), ...esfera(j.h, 0.055), ...esfera(j.co, 0.041), ...tubo(j.co, j.m, 0.039, 0.028)); piel.push(...esfera(j.m, [0.032, 0.045, 0.038])); bota.push(...tubo(j.t, j.p, 0.043, 0.034), ...esfera(j.p, 0.035), ...esfera(j.t, 0.045)); }
    const tor = [[0, 0.155, 0.1], [0.25, 0.145, 0.095], [0.6, 0.17, 0.115], [0.88, 0.175, 0.1], [1, 0.09, 0.07]], per = [0, -cos(rho), sin(rho)];
    cuerpo.push(...solidoLibre(tor.map(([f, a, b]) => { const c = mas(cad, d, 0.29 * E * f); return Array.from({ length: 20 }, (_, i) => { const t = (2 * PI * i) / 20; return mas(mas(c, [1, 0, 0], a * cos(t)), per, b * sin(t)); }); })));
    piel.push(...tubo(hom, nuca, 0.05, 0.05), ...esfera(cab, [0.074, 0.09, 0.105], 18));
    pon("piloto", "Piloto de referencia", "Ocupante", "piloto", cuerpo, { color: "traje", rugoso: 0.85 }, { explota: [0, -500, 550] });
    pon("piloto-piel", "Cabeza y manos", "Ocupante", "piloto", piel, { color: "piel", rugoso: 0.7 }, { explota: [0, -500, 550] });
    pon("piloto-botas", "Calzado", "Ocupante", "piloto", bota, { color: "goma", rugoso: 0.8 }, { explota: [0, -500, 550] });
    const casq = esfera(mas(cab, [0, 0.012, 0.018]), [0.098, 0.115, 0.115], 22).filter((t) => { const m = mas(mas(t[0], t[1]), t[2]).map((x) => x / 3); return !(m[1] < cab[1] - 0.03 && m[2] < cab[2] + 0.045) && m[2] > cab[2] - 0.075; });
    pon("casco", "Casco del piloto", "Ocupante", "piloto", casq, perla, { explota: [0, -500, 550] });
    pon("visor", "Visor", "Ocupante", "piloto", esfera(mas(cab, [0, -0.004, 0.02]), [0.09, 0.106, 0.045], 20).filter((t) => t.every((p) => p[1] < cab[1] - 0.035)), { color: "grafito", metal: 0.4, rugoso: 0.12 }, { explota: [0, -500, 550] });
    // Holgura entre el casco y la cúpula, por dentro del acrílico.
    let holgura = Infinity;
    for (const t of casq) for (const p of t) { const q = g.en(p[1]), r = hypot(p[0] / q.a, (p[2] - q.z) / q.b); holgura = min(holgura, (1 / r - 1) * hypot(p[0], p[2] - q.z)); }
    const pies = min(...bota.flat().map((p) => { const q = g.en(p[1]), r = hypot(p[0] / (q.a - 0.014), (p[2] - q.z) / (q.b - 0.014)); return (1 / r - 1) * hypot(p[0], p[2] - q.z); }));

    // -------- Asiento, mandos e instrumentos --------
    const banda = (pts, w, e) => solidoLibre(pts.map(([y, z, ny, nz]) => [[-w, y, z], [w, y, z], [w, y + ny * e, z + nz * e], [-w, y + ny * e, z + nz * e]]));
    const at = (f, o) => { const c = mas(cad, d, 0.29 * E * f); return [c[1] - per[1] * o, c[2] - per[2] * o, -per[1], -per[2]]; };
    const mus = lado2(0.0001).r, asi = [[mas(cad, menos(mus, cad), 0.75)[1], mas(cad, menos(mus, cad), 0.75)[2] - 0.085, 0, -1], [cad[1] - 0.02, cad[2] - 0.09, 0, -1], at(0.06, 0.125), at(0.5, 0.125), at(1, 0.125)];
    pon("asiento", "Asiento reclinado", "Cabina", "asiento", [...banda(asi, 0.135, 0.016), ...caja(0, cab[1] + 0.125, cab[2] - 0.01, 0.16, 0.04, 0.14)], { color: "asiento", rugoso: 0.85 }, { explota: [0, -500, 150] });
    pon("arnes", "Arnés", "Cabina", "asiento", [1, -1].flatMap((s) => linea([[s * 0.09, hom[1] + 0.05, hom[2] + 0.03], ...[0.95, 0.6, 0.25].map((f) => { const c = mas(mas(cad, d, 0.29 * E * f), per, 0.118); return [s * (0.03 + 0.06 * f), c[1], c[2]]; })], 0.009, 6)), { color: "rojo", rugoso: 0.8 }, { explota: [0, -500, 550] });
    const yi = 0.93 * k, qi = g.en(yi), zi = qi.z + 0.13;
    pon("tablero", "Tablero de instrumentos", "Cabina", "instrumentos", caja(0, yi, zi, 0.3, 0.05, 0.14), { color: "grafito", rugoso: 0.6 }, { explota: [0, -900, 700] });
    pon("pantallas", "Pantallas", "Cabina", "instrumentos", [caja(-0.075, yi + 0.027, zi, 0.13, 0.004, 0.11), caja(0.075, yi + 0.027, zi, 0.13, 0.004, 0.11)].flat(), { color: "pantalla", metal: 0.3, rugoso: 0.1, emite: 0.5 }, { explota: [0, -900, 700] });
    const mano = lado2(-1).m.map((x, i) => (i ? x : x * 0.9)), man2 = lado2(1).m;
    pon("palancas", "Palanca lateral y mando de potencia", "Cabina", "instrumentos", [...tubo([mano[0], mano[1], mano[2] - 0.1], [mano[0], mano[1] - 0.01, mano[2] + 0.05], 0.012), ...tubo([man2[0], man2[1], man2[2] - 0.1], [man2[0], man2[1] - 0.01, man2[2] + 0.03], 0.012)], { color: "grafito", rugoso: 0.5 }, { explota: [0, -700, 350] });
    const pie = lado2(1).p;
    pon("pedales", "Pedales", "Cabina", "instrumentos", [1, -1].flatMap((s) => caja(s * 0.075, pie[1] - 0.05, pie[2] - 0.05, 0.07, 0.012, 0.13)), metal, { explota: [0, -900, 350] });

    // -------- Emblemas proyectados --------
    const calco = (id, nombre, polis, sobre, col, capa2, ex) => pon(id, nombre, "Emblemas", capa2, polis.flatMap((p) => { let t = p.slice(2).map((q, i) => [p[0], p[i + 1], q]); for (let v = 0; v < 2; v++) t = t.flatMap(([a, b, c]) => { const m = (u, w) => [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2], ab = m(a, b), bc = m(b, c), ca = m(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; }); return t.map((q) => q.map(sobre)); }), { color: col, rugoso: 0.35 }, { explota: ex });
    const rot = (txt, y0, alto, z0, s) => { const t = A.texto(txt, 0.18), w = alto * t.razon; return { w, polis: t.piezas.map((p) => p.map(([a, b]) => [s > 0 ? y0 + a * w : y0 + w - a * w, z0 + b * alto])) }; };
    const lateral = (s) => ([y, z]) => { const q = g.en(y); return [s * (q.a * sqrt(max(0, 1 - ((z - q.z) / q.b) ** 2)) + 0.002), y, z]; };
    const nombre = tub ? "CÓNDOR S1-T SOLAR" : "CÓNDOR S1 SOLAR";
    if (!escalonado) for (const s of [1, -1]) {
      const q = s > 0 ? "i" : "d", ex = [0, -400, -900], n = rot(nombre, 0.78 * k, 0.07, -0.055, s);
      calco("nombre-" + q, "Rótulo " + nombre, n.polis, lateral(s), "azul", "piel", ex);
      calco("marca-" + q, "Rótulo TOYSCO AEROSPACE", rot("TOYSCO AEROSPACE", 1.78 * k, 0.055, 0.1, s).polis, lateral(s), "azul", "piel", ex);
      // Franjas a lo largo de la góndola y bandera de Colombia en 2:1:1.
      [["amarillo", 0.5], ["azulCo", 0.25], ["rojoCo", 0.25]].reduce((z, [c, f]) => { const al2 = 0.17, y0 = 2.62 * k, w = 0.255; calco("bandera-" + c + "-" + q, "Bandera de Colombia", [[[y0, z - al2 * f], [y0 + w, z - al2 * f], [y0 + w, z], [y0, z]]], lateral(s), c, "piel", ex); return z - al2 * f; }, 0.38);
      calco("franja-" + q, "Franja roja", Array.from({ length: 24 }, (_, i) => { const y = (j) => (0.5 + (2.35 * j) / 24) * k, z = (j) => { const q = g.en(y(j)); return q.z - q.b * 0.6 + 0.055; }, e = (j) => 0.016 * sin((PI * (j + 0.4)) / 24.8); return [[y(i), z(i) - e(i)], [y(i + 1), z(i + 1) - e(i + 1)], [y(i + 1), z(i + 1)], [y(i), z(i)]]; }).map((p) => p.map(([y, z]) => [y, z - 0.055])), lateral(s), "rojo", "piel", ex);
      const cz = zt - 0.33, cy = G.xv + 0.33, w = 0.2, lz = (y, z) => { const c = cV(z); return naca((y - yV(z)) / c, true, 0.1, 0)[1] * c + 0.0025; };
      calco("condor-" + q, "Cóndor rojo", A.arte.condor.map((p) => p.map(([a, b]) => [cy + a * w * 1.05, cz - (b - 0.45) * w * 1.25])), ([y, z]) => [s * lz(y, z), y, z], "rojo", "piel", [0, 900, 0]);
    }
    if (!escalonado) { // Rótulo bajo el ala izquierda, legible desde abajo con la proa arriba.
      const t = A.texto("TOYSCO AEROSPACE", 0.15), y0 = 2.1, w = min(0.42 * t.razon * 0.95, 0.95 * G.s - y0), h = w / t.razon / 0.95; // no pasa de la punta
      calco("bajo-ala", "Rótulo bajo el ala", t.piezas.map((p) => p.map(([a, b]) => [y0 + a * w, 0.72 - b * h])), ([y, x]) => { const c = G.cuerda(y), yy = G.xAla + 0.16 + x * 0.9; return [y, yy, sup(y, min(1, max(0, (yy - G.borde(y)) / c)), false) - 0.0025]; }, "azul", "piel", [1100, 0, 650]);
    }
    const fuera = (f) => max(...f.flat().map((p) => { const q = g.en(p[1] / 1000); return p[1] > G.gondola * 1000 ? 0 : hypot(p[0] / 1000 / q.a, (p[2] / 1000 - q.z) / q.b); })), ocupa = Object.fromEntries(out.filter((p) => ["bateria", "reguladores", "controlador", "paracaidas", "piloto", "asiento", "tablero", "pedales", "casco", "palancas"].includes(p.id) || p.capa === "jaula").map((p) => [p.id, fuera(p.f)]));
    const pares = { ocupa, holgura, pies, suelo: zr - rr, colaSuelo: zA - 0.105, helice: zt - rh };
    return Object.assign(out, { medidas: pares, celdas: cel.puestas, cab });
  }
  const solidoLibre = (s) => { const f = manto(s); for (const q of [s[0], s.at(-1)]) { const m = q.reduce((a, b) => mas(a, b, 1 / q.length), [0, 0, 0]); q.forEach((p, i) => f.push([m, p, q[(i + 1) % q.length]])); } return orienta(f); };

  // ---- Maqueta de exposición para imprimir. Sólidos cerrados, sin función estructural ----
  function maqueta(P, B = C.masas(P), escala = 25, cama = 210) {
    const G = B.G, g = gondola(G), k = G.k, e = 1000 / escala, out = [], zAla = 0.655, r = 1.1, prof = 9, n = 18;
    const hueco = (eje, c, sgn) => { const o = [0, 1, 2].filter((i) => i !== eje), aro = Array.from({ length: n }, (_, i) => { const p = [...c]; p[o[0]] += r * cos((2 * PI * i) / n); p[o[1]] += r * sin((2 * PI * i) / n); return p; }), fon = aro.map((p) => { const q = [...p]; q[eje] += sgn * prof; return q; }); return { aro, caras: [...manto([aro, fon]), ...tapa(fon, eje)] }; };
    const con = (sec, eje, h0, h1) => { const f = manto(sec); for (const [s, h] of [[sec[0], h0], [sec.at(-1), h1]]) { f.push(...tapa(s, eje, h?.aro)); if (h) f.push(...h.caras); } return orienta(f); };
    const pon = (nombre, f, cant = 1) => { const lo = [0, 1, 2].map((i) => min(...f.flat().map((p) => p[i]))), hi = [0, 1, 2].map((i) => max(...f.flat().map((p) => p[i]))); out.push({ nombre, f, cantidad: cant, medidas: hi.map((x, i) => x - lo[i]), volumen: abs(volumen(f)) / 1000 }); };
    // Góndola con el asiento del ala rebajado.
    const m = 40, ysg = Array.from({ length: 61 }, (_, i) => (i / 60) * G.gondola), sec = ysg.map((y) => { const q = g.en(y), x = (y - G.xAla) / G.cr, lim = x > -0.02 && y < G.gondola * 0.99 && x < 1 ? zAla + naca(min(1, max(0, x)), false)[1] * G.cr - 0.008 : 9; return Array.from({ length: m }, (_, i) => [q.a * cos((2 * PI * i) / m) * e, y * e, min(lim, q.z + q.b * sin((2 * PI * i) / m)) * e]); });
    const fin = G.gondola * e; pon("Góndola", con(sec, 1, null, hueco(1, [0, fin, 0.5 * e], -1)));
    const nT = Math.ceil((G.s * e) / cama), cont = contorno(0, 0.985, 20);
    for (let i = 0; i < nT; i++) {
      const a = (i * G.s) / nT, b = ((i + 1) * G.s) / nT, l = Array.from({ length: 9 }, (_, j) => a + ((b - a) * j) / 8), z = (y) => 0.055 * G.cuerda(y);
      for (const s of [1, -1]) pon(`Ala ${s > 0 ? "izquierda" : "derecha"}, tramo ${i + 1}`, con(l.map((y) => cont.map(([x, w]) => [s * y * e, (G.borde(y) + x * G.cuerda(y)) * e, (w * 1 * G.cuerda(y)) * e])), 0, hueco(0, [s * a * e, (G.borde(a) + 0.3 * G.cuerda(a)) * e, z(a) * e], s), i < nT - 1 ? hueco(0, [s * b * e, (G.borde(b) + 0.3 * G.cuerda(b)) * e, z(b) * e], -s) : null));
    }
    const [, t1] = G.tubo, y0 = G.gondola, y1 = t1 + 0.12, nb = Math.ceil(((y1 - y0) * e) / cama), aro = (y, rr) => Array.from({ length: 24 }, (_, i) => [rr * cos((2 * PI * i) / 24), y * e, rr * sin((2 * PI * i) / 24)]);
    for (let i = 0; i < nb; i++) { const a = y0 + ((y1 - y0) * i) / nb, b = y0 + ((y1 - y0) * (i + 1)) / nb, rt = (y) => max(2.4, (0.085 - 0.02 * ((y - y0) / (y1 - y0))) * e); pon("Tubo de cola" + (nb > 1 ? ", tramo " + (i + 1) : ""), con([aro(a, rt(a)), aro(b, rt(b))], 1, hueco(1, [0, a * e, 0], 1), i < nb - 1 ? hueco(1, [0, b * e, 0], -1) : null)); }
    const grueso = 0.16, der = contorno(0, 0.985, 12, grueso, 0), placa = (l, cu, bo, eje) => solido(l.map((v) => der.map(([x, w]) => { const c = cu(v), p = [0, (bo(v) + x * c) * e, 0]; p[eje] = v * e; p[2 - eje] = w * c * e; return p; })), eje);
    pon("Deriva superior", placa([0, 0.28 * G.hv], () => G.cv, () => 0, 2)); pon("Deriva inferior", placa([0, 0.72 * G.hv], (v) => G.cv * (1 - (0.32 * v) / (0.72 * G.hv)), (v) => (0.18 * G.cv * v) / (0.72 * G.hv), 2));
    pon("Estabilizador", placa([-G.bh / 2, 0, G.bh / 2], (v) => G.ch * (1.11 - (0.22 * abs(v)) / (G.bh / 2)), (v) => (0.055 * G.ch * abs(v)) / (G.bh / 2), 0));
    pon("Hélice, disco", solido([0, 1.2].map((z) => Array.from({ length: 60 }, (_, i) => [0.85 * e * cos((2 * PI * i) / 60), 0.85 * e * sin((2 * PI * i) / 60), z])), 2));
    // Plantillas: control del perfil en la raíz a escala 1:1 no cabe en la cama; se entrega el borde de ataque.
    const cr = 1000 * G.cr, bor = Array.from({ length: 22 }, (_, i) => 0.16 * (i / 21) ** 2), pl = [...[...bor].reverse().map((x) => naca(x, true)), ...bor.slice(1).map((x) => naca(x, false))].map(([x, z]) => [x * cr, z * cr]), H = 0.12 * cr, mar = [[pl[0][0], H], [-18, H], [-18, -0.07 * cr], [pl.at(-1)[0], -0.07 * cr], ...[...pl].reverse()];
    const util = []; { const f = solido([0, 6].map((z) => mar.map(([a, b]) => [a, b, z])), 2); const lo = [0, 1, 2].map((i) => min(...f.flat().map((p) => p[i]))), hi = [0, 1, 2].map((i) => max(...f.flat().map((p) => p[i]))); util.push({ nombre: "Plantilla del borde de ataque en la raíz, 1:1", f, cantidad: 1, medidas: hi.map((x, i) => x - lo[i]), volumen: abs(volumen(f)) / 1000 }); }
    return { escala, piezas: out, utiles: util };
  }
  const api = { color, piezas, maqueta, naca, contorno, gondola, volumen };
  if (nodo) module.exports = api; else root.GeometriaCondor = api;
})(typeof window === "object" ? window : globalThis);
