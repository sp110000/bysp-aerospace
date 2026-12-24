// Acabado Toysco Acero. Solo visual: parte triángulos en los límites de color y añade
// calcas. No interviene en piezas, STL, STEP ni inventario.
//
// Composición inspirada en el acero a la vista del Zhuque-3: morro blanco con
// bandera, franja con matrícula, emblema rojo, rótulo longitudinal y popa negra.
// Bandera de Colombia, cóndor y tipografía son propios. No usa marcas de terceros.
(function (root) {
  const color = {
    acero: "#929daa",
    cordon: "#5d6875",
    blanco: "#f4f7fa",
    grafito: "#1e2733",
    rojo: "#d8102a",
  };
  // Fracciones de la longitud del fuselaje, de proa a popa.
  const zonas = {
    morro: 0.25,
    franja: [0.31, 0.38],
    popa: 0.93,
    bandera: 0.155,
    emblema: [0.4, 0.66],
    rotulo: [0.69, 0.91],
  };
  const bandera = [
    ["#ffcd00", 0.5, 1],
    ["#003893", 0.25, 0.5],
    ["#ce1126", 0, 0.25],
  ];

  // Recorta un polígono 3D por n·p <= c. Los vértices llevan su normal en p.n.
  function recorta(poly, n, c) {
    const out = [];
    const f = (p) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - c;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        u = f(a),
        v = f(b);
      if (u <= 0) out.push(a);
      if (u * v < 0) {
        const t = u / (u - v),
          mix = (x, y) => x.map((k, j) => k + (y[j] - k) * t),
          p = mix(a, b);
        if (a.n && b.n) {
          p.n = mix(a.n, b.n);
          p.e = mix(a.e, b.e);
        }
        out.push(p);
      }
    }
    return out;
  }
  const abanico = (p) => p.slice(2).map((_, k) => [p[0], p[k + 1], p[k + 2]]);
  const normal = ([a, b, c]) => {
    const u = b.map((x, i) => x - a[i]),
      v = c.map((x, i) => x - a[i]);
    return [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
  };
  // Fija la normal suave del visor antes de cortar, para que el corte no se note.
  function conNormales(f) {
    // n sombrea y respeta aristas. e es la media por posición y solo separa calcas.
    const clave = (p) => p.map((x) => Math.round(x * 1e4)).join();
    const suma = new Map(),
      sitio = new Map();
    const anota = (m, k, n) => {
      const s = m.get(k) ?? [0, 0, 0];
      n.forEach((x, i) => (s[i] += x));
      m.set(k, s);
    };
    for (const t of f) {
      const n = normal(t);
      for (const p of t) {
        anota(suma, p, n);
        anota(sitio, clave(p), n);
      }
    }
    const copia = new Map();
    for (const [p, n] of suma) {
      const q = [...p];
      q.n = n;
      q.e = sitio.get(clave(p));
      copia.set(p, q);
    }
    return f.map((t) => t.map((p) => copia.get(p)));
  }
  // Reparte en franjas a lo largo de n. tonos tiene un elemento más que limites.
  function franjas(f, n, limites, tonos, salida) {
    const eje = (p) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2],
      menos = n.map((x) => -x);
    const pon = (c, tris) => {
      if (!salida.has(c)) salida.set(c, []);
      for (const t of tris) salida.get(c).push(t);
    };
    for (const t of f) {
      const v = t.map(eje),
        lo = Math.min(...v),
        hi = Math.max(...v);
      let i = limites.findIndex((x) => lo < x);
      if (i < 0) i = limites.length;
      if (i === limites.length || hi <= limites[i]) {
        pon(tonos[i], [t]);
        continue;
      }
      let resto = t;
      for (; i < limites.length && resto.length > 2; i++) {
        pon(tonos[i], abanico(recorta(resto, n, limites[i])));
        resto = recorta(resto, menos, -limites[i]);
      }
      if (resto.length > 2) pon(tonos[limites.length], abanico(resto));
    }
  }

  // Letras de trazo en una retícula de 4 × 6.
  const O = [
    [0.7, 0, 3.3, 0],
    [4, 0.7, 4, 5.3],
    [3.3, 6, 0.7, 6],
    [0, 5.3, 0, 0.7],
    [0, 0.7, 0.7, 0],
    [3.3, 0, 4, 0.7],
    [4, 5.3, 3.3, 6],
    [0.7, 6, 0, 5.3],
  ];
  const P = [
    [0, 0, 0, 6],
    [0, 6, 3.3, 6],
    [3.3, 6, 4, 5.3],
    [4, 5.3, 4, 3.4],
    [4, 3.4, 3.3, 2.7],
    [3.3, 2.7, 0, 2.7],
  ];
  const S = [
    [0, 0, 3.3, 0],
    [3.3, 0, 4, 0.7],
    [4, 0.7, 4, 2.4],
    [4, 2.4, 3.3, 3],
    [3.3, 3, 0.7, 3],
    [0.7, 3, 0, 3.6],
    [0, 3.6, 0, 5.3],
    [0, 5.3, 0.7, 6],
    [0.7, 6, 4, 6],
  ];
  const E = [
    [0, 0, 0, 6],
    [0, 6, 4, 6],
    [0, 3, 3.3, 3],
    [0, 0, 4, 0],
  ];
  const letras = {
    A: [
      [0, 0, 2, 6],
      [2, 6, 4, 0],
      [0.7, 1.9, 3.3, 1.9],
    ],
    B: [
      ...P,
      [3.3, 2.7, 4, 2],
      [4, 2, 4, 0.7],
      [4, 0.7, 3.3, 0],
      [3.3, 0, 0, 0],
    ],
    C: [
      [4, 0, 0.7, 0],
      [0.7, 0, 0, 0.7],
      [0, 0.7, 0, 5.3],
      [0, 5.3, 0.7, 6],
      [0.7, 6, 4, 6],
    ],
    D: [
      [0, 0, 0, 6],
      [0, 6, 3, 6],
      [3, 6, 4, 5],
      [4, 5, 4, 1],
      [4, 1, 3, 0],
      [3, 0, 0, 0],
    ],
    E,
    F: E.slice(0, 3),
    H: [
      [0, 0, 0, 6],
      [4, 0, 4, 6],
      [0, 3, 4, 3],
    ],
    L: [
      [0, 6, 0, 0],
      [0, 0, 4, 0],
    ],
    O,
    P,
    R: [...P, [1.8, 2.7, 4, 0]],
    S,
    T: [
      [0, 6, 4, 6],
      [2, 6, 2, 0],
    ],
    V: [
      [0, 6, 2, 0],
      [2, 0, 4, 6],
    ],
    W: [
      [0, 6, 0.8, 0],
      [0.8, 0, 2, 4],
      [2, 4, 3.2, 0],
      [3.2, 0, 4, 6],
    ],
    X: [
      [0, 0, 4, 6],
      [0, 6, 4, 0],
    ],
    Y: [
      [0, 6, 2, 3],
      [4, 6, 2, 3],
      [2, 3, 2, 0],
    ],
    G: [
      [4, 6, 0.7, 6],
      [0.7, 6, 0, 5.3],
      [0, 5.3, 0, 0.7],
      [0, 0.7, 0.7, 0],
      [0.7, 0, 4, 0],
      [4, 0, 4, 2.8],
      [4, 2.8, 2.2, 2.8],
    ],
    U: [
      [0, 6, 0, 0.7],
      [0, 0.7, 0.7, 0],
      [0.7, 0, 3.3, 0],
      [3.3, 0, 4, 0.7],
      [4, 0.7, 4, 6],
    ],
    J: [
      [4, 6, 4, 0.7],
      [4, 0.7, 3.3, 0],
      [3.3, 0, 0.7, 0],
      [0.7, 0, 0, 0.7],
      [0, 0.7, 0, 1.8],
    ],
    y: [
      [0, 4, 0, 1],
      [0, 1, 3.4, 1],
      [3.4, 4, 3.4, -1.6],
      [3.4, -1.6, 0.5, -1.6],
    ],
    0: O,
    1: [
      [0.8, 4.8, 2.2, 6],
      [2.2, 6, 2.2, 0],
    ],
    2: [
      [0, 6, 3.3, 6],
      [3.3, 6, 4, 5.3],
      [4, 5.3, 4, 3.6],
      [4, 3.6, 0, 0.9],
      [0, 0.9, 0, 0],
      [0, 0, 4, 0],
    ],
    3: [
      [0, 6, 4, 6],
      [4, 6, 4, 0],
      [4, 0, 0, 0],
      [0.8, 3, 4, 3],
    ],
    4: [
      [0, 6, 0, 2.4],
      [0, 2.4, 4, 2.4],
      [3, 6, 3, 0],
    ],
    5: S.map(([a, b, c, d]) => [a, b, c, d]),
    6: [
      [4, 6, 0.7, 6],
      [0.7, 6, 0, 5.3],
      [0, 5.3, 0, 0],
      [0, 0, 4, 0],
      [4, 0, 4, 3.2],
      [4, 3.2, 0, 3.2],
    ],
    7: [
      [0, 6, 4, 6],
      [4, 6, 1.4, 0],
    ],
    8: [...O, [0, 3, 4, 3]],
    9: [
      [0, 0, 3.3, 0],
      [3.3, 0, 4, 0.7],
      [4, 0.7, 4, 6],
      [4, 6, 0, 6],
      [0, 6, 0, 2.8],
      [0, 2.8, 4, 2.8],
    ],
  };
  letras.N ??= [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]];
  letras["Ó"] ??= [...letras.O, [1.6, 7.3, 2.8, 8.3]];
  letras["-"] ??= [[0.8, 3, 3.2, 3]];
  letras["·"] ??= [[1.9, 2.9, 2.1, 3.1]];
  // Polígonos convexos del texto en una caja 1 × 1, con inclinación opcional.
  function texto(cadena, inclinacion = 0) {
    const w = 0.55,
      piezas = [];
    let x = 0;
    for (const ch of cadena) {
      if (ch === " ") {
        x += 3.4;
        continue;
      }
      const trazos = letras[ch];
      if (!trazos) throw Error("Sin letra " + ch);
      for (const [a, b, c, d] of trazos) {
        const l = Math.hypot(c - a, d - b),
          u = ((c - a) / l) * w,
          v = ((d - b) / l) * w;
        piezas.push(
          [
            [a - u + v, b - v - u],
            [c + u + v, d + v - u],
            [c + u - v, d + v + u],
            [a - u - v, b - v + u],
          ].map(([p, q]) => [p + x + q * inclinacion, q]),
        );
      }
      x += 5.9;
    }
    const xs = piezas.flat().map((p) => p[0]),
      lo = Math.min(...xs),
      largo = Math.max(...xs) - lo;
    return {
      razon: largo / 7.1,
      piezas: piezas.map((p) =>
        p.map(([a, b]) => [(a - lo) / largo, (b + 0.55) / 7.1]),
      ),
    };
  }
  // Cóndor andino visto desde arriba. x hacia la punta del ala, y de cabeza a cola.
  // Polígonos convexos de medio dibujo, se reflejan en x.
  const condor = [
    // Cabeza y cuello.
    [
      [0, 0],
      [0.055, 0.05],
      [0.06, 0.13],
      [0, 0.16],
    ],
    // Tronco que se afina hacia popa.
    [
      [0, 0.13],
      [0.06, 0.13],
      [0.17, 0.24],
      [0.15, 0.5],
      [0, 0.62],
    ],
    // Brazo del ala.
    [
      [0.06, 0.13],
      [0.56, 0.06],
      [0.62, 0.2],
      [0.5, 0.33],
      [0.15, 0.42],
    ],
    // Plumas primarias.
    [
      [0.55, 0.06],
      [1, 0.1],
      [0.6, 0.17],
    ],
    [
      [0.58, 0.15],
      [1, 0.24],
      [0.58, 0.25],
    ],
    [
      [0.55, 0.22],
      [0.92, 0.37],
      [0.5, 0.33],
    ],
    [
      [0.46, 0.29],
      [0.76, 0.48],
      [0.34, 0.38],
    ],
    // Timoneras largas.
    [
      [0, 0.55],
      [0.05, 0.57],
      [0.035, 1],
      [0, 0.94],
    ],
    [
      [0.055, 0.5],
      [0.12, 0.48],
      [0.16, 0.9],
    ],
    [
      [0.125, 0.45],
      [0.155, 0.4],
      [0.3, 0.76],
    ],
  ];
  const arte = {
    condor: condor.flatMap((p) => [p, p.map(([x, y]) => [-x, y])]),
    rotulo: texto("TOYSCO AEROSPACE", 0.2),
  };

  // Proyecta polígonos convexos del plano XY sobre las caras que miran hacia arriba.
  function calca(f, polis, tono, alza, techo, salida) {
    const listos = polis.map((p) => {
      let area = 0;
      p.forEach(([x, y], i) => {
        const [u, v] = p[(i + 1) % p.length];
        area += x * v - u * y;
      });
      const q = area < 0 ? [...p].reverse() : p,
        xs = q.map((k) => k[0]),
        ys = q.map((k) => k[1]);
      return {
        caja: [
          Math.min(...xs),
          Math.min(...ys),
          Math.max(...xs),
          Math.max(...ys),
        ],
        lados: q.map(([x, y], i) => {
          const [u, v] = q[(i + 1) % q.length],
            n = [v - y, x - u, 0];
          return [n, n[0] * x + n[1] * y];
        }),
      };
    });
    if (!salida.has(tono)) salida.set(tono, []);
    const out = salida.get(tono);
    const total = [0, 1, 2, 3].map((i) =>
      Math[i < 2 ? "min" : "max"](...listos.map((q) => q.caja[i])),
    );
    const toca = (c, k) =>
      c[0] < k[2] && c[2] > k[0] && c[1] < k[3] && c[3] > k[1];
    for (const t of f) {
      const xs = t.map((p) => p[0]),
        ys = t.map((p) => p[1]);
      const c = [
        Math.min(...xs),
        Math.min(...ys),
        Math.max(...xs),
        Math.max(...ys),
      ];
      if (!toca(c, total) || Math.max(...t.map((p) => p[2])) > techo) continue;
      const n = normal(t),
        l = Math.hypot(...n);
      if (n[2] < 0.2 * l) continue;
      for (const q of listos) {
        if (!toca(c, q.caja)) continue;
        let r = t;
        for (const [m, d] of q.lados) {
          r = recorta(r, m, d);
          if (r.length < 3) break;
        }
        if (r.length < 3) continue;
        const alto = r.map((p) => {
          // Con la normal suave las caras vecinas suben juntas y no se abren grietas.
          const m = p.e ?? n,
            k = alza / Math.hypot(...m),
            s = p.map((x, i) => x + m[i] * k);
          s.n = p.n;
          return s;
        });
        out.push(...abanico(alto));
      }
    }
  }

  const limites = (f) => {
    const lo = [Infinity, Infinity, Infinity],
      hi = lo.map((x) => -x);
    for (const t of f)
      for (const p of t)
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p[i]);
          hi[i] = Math.max(hi[i], p[i]);
        }
    return [lo, hi];
  };
  const esCasco = (t) =>
    /^(Carenado|Chasis central|Cola \d|Conjunto trasero|Remate posterior|Cubierta superior)/.test(
      t.label ?? "",
    );
  const oscura = (t) =>
    t.group === "Propulsión" ||
    /^(Pata|Patín|Mamparo|Bancada|Quilla)/.test(t.label ?? "");
  const roja = (t) => /^(Adaptador|Marco)/.test(t.label ?? "");

  // Medidas del dibujo sobre un fuselaje concreto, en las unidades de la pieza.
  function trazado(y0, y1, semiancho, codigo, transversal) {
    const L = y1 - y0,
      y = (t) => y0 + t * L;
    const caja = (polis, x, yc, w, h) =>
      polis.map((p) =>
        p.map(([a, b]) => [x + (a - 0.5) * w, yc + (b - 0.5) * h]),
      );
    const wb = Math.min(0.86 * semiancho, 0.15 * L);
    const matricula = texto(codigo),
      hm = 0.62 * (zonas.franja[1] - zonas.franja[0]) * L,
      wm = Math.min(hm * matricula.razon, 0.95 * semiancho);
    const [e0, e1] = zonas.emblema,
      [r0, r1] = zonas.rotulo;
    // El rótulo se lee de proa a popa.
    const largo = Math.min((r1 - r0) * L, 0.95 * semiancho * arte.rotulo.razon),
      alto = Math.min((largo / arte.rotulo.razon) * 1.35, 0.9 * semiancho);
    return {
      y,
      bandera: { ancho: wb, alto: (wb * 2) / 3, y: y(zonas.bandera) },
      calcas: [
        ...bandera.map(([tono, a, b]) => [
          tono,
          caja(
            [
              [
                [0, a],
                [1, a],
                [1, b],
                [0, b],
              ],
            ],
            0,
            y(zonas.bandera),
            wb,
            (wb * 2) / 3,
          ),
        ]),
        [
          color.grafito,
          caja(
            matricula.piezas,
            0,
            y((zonas.franja[0] + zonas.franja[1]) / 2),
            wm,
            wm / matricula.razon,
          ),
        ],
        [
          color.rojo,
          arte.condor.map((p) =>
            p.map(([a, b]) => [a * 0.94 * semiancho, y(e0 + b * (e1 - e0))]),
          ),
        ],
        [
          color.grafito,
          // Con transversal, el rótulo cruza el lomo en esa fracción de la longitud.
          transversal
            ? caja(
                arte.rotulo.piezas,
                0,
                y(transversal),
                1.4 * semiancho,
                (1.4 * semiancho) / arte.rotulo.razon,
              )
            : arte.rotulo.piezas.map((p) =>
                p.map(([a, b]) => [
                  -(b - 0.5) * alto,
                  y((r0 + r1) / 2) + (a - 0.5) * largo,
                ]),
              ),
        ],
      ],
    };
  }

  const cache = new WeakMap();
  // Convierte un conjunto montado en grupos de color para el visor.
  function vestir(d, codigo = d.code) {
    if (cache.has(d.items)) return cache.get(d.items);
    const etiqueta = new Map(d.parts.map((t) => [t.id, t]));
    const items = d.items.map((t) => ({
      ...t,
      label: t.label ?? etiqueta.get(t.id)?.label,
    }));
    const casco = items.filter(esCasco);
    const cuerpo = casco.filter((t) => !/^Cubierta/.test(t.label ?? ""));
    const cajas = cuerpo.map((t) => limites(t.f));
    const y0 = Math.min(...cajas.map((b) => b[0][1])),
      y1 = Math.max(...cajas.map((b) => b[1][1])),
      semiancho =
        d.semiancho ?? Math.min(...cajas.map((b) => (b[1][0] - b[0][0]) / 2));
    const L = y1 - y0,
      plano = trazado(y0, y1, semiancho, codigo, d.rotuloTransversal),
      alza = 0.0016 * L;
    const envergadura = Math.max(
      ...items
        .filter((t) => t.id !== "buy")
        .map((t) => {
          const [a, b] = limites(t.f);
          return Math.max(-a[0], b[0]);
        }),
    );
    // Lomo del fuselaje en su tramo central. Las calcas no trepan a derivas ni mástiles.
    // Se miran triángulos completos: un tramo recto puede no tener vértices dentro.
    let techo = -Infinity;
    for (const t of casco)
      for (const f of t.f) {
        const ys = f.map((p) => p[1]);
        if (Math.max(...ys) < plano.y(0.3) || Math.min(...ys) > plano.y(0.6))
          continue;
        for (const p of f)
          if (Math.abs(p[0]) < 0.3 * semiancho) techo = Math.max(techo, p[2]);
      }
    techo += 0.01 * L;
    // Límites y tonos del casco, con cordones de soldadura en el acero.
    const lim = [],
      tonos = [color.blanco];
    const corta = (t, c) => {
      lim.push(plano.y(t));
      tonos.push(c);
    };
    corta(zonas.morro, color.acero);
    corta(zonas.franja[0], color.blanco);
    corta(zonas.franja[1], color.acero);
    for (const t of [0.52, 0.675, 0.83]) {
      corta(t, color.cordon);
      corta(t + 0.005, color.acero);
    }
    corta(zonas.popa, color.grafito);
    const puntas = [0.86, 0.93].map((k) => k * envergadura),
      simetrico = [
        [-puntas[1], -puntas[0], puntas[0], puntas[1]],
        [color.grafito, color.rojo, color.acero, color.rojo, color.grafito],
      ];
    const grupos = [];
    for (const t of items) {
      const suelto = (c) =>
        grupos.push({ ...t, color: c, acero: c === color.acero });
      const partido = (...reglas) => {
        const m = new Map();
        const f = conNormales(t.f);
        franjas(f, ...reglas, m);
        return [m, f];
      };
      const publica = (m) => {
        for (const [c, f] of m)
          if (f.length)
            grupos.push({
              ...t,
              f,
              color: c,
              acero: c === color.acero || c === color.cordon,
            });
      };
      if (t.id === "buy") {
        // Las hélices azules del modelo de banco pasan a grafito.
        const helice = ["#4fafff", "#8097b7", "#91c1ed", "#4caaff"].includes(
          t.color?.toLowerCase(),
        );
        grupos.push(helice ? { ...t, color: "#2b3645" } : t);
      } else if (["Interior", "Electrónica"].includes(t.group)) grupos.push(t);
      else if (esCasco(t)) {
        const [m, f] = partido([0, 1, 0], lim, tonos);
        for (const [tono, polis] of plano.calcas)
          calca(f, polis, tono, alza, techo, m);
        publica(m);
      } else if (oscura(t)) suelto(color.grafito);
      else if (roja(t)) suelto(color.rojo);
      else if (/^Brazo/.test(t.label)) {
        const [a, b] = limites(t.f),
          x = (a[0] + b[0]) / 2,
          y = (a[1] + b[1]) / 2,
          r = Math.hypot(x, y);
        if (/sustentación/.test(t.label) || r < 1) {
          suelto(color.blanco);
          continue;
        }
        const n = [x / r, y / r, 0],
          s = t.f.flat().map((p) => p[0] * n[0] + p[1] * n[1]),
          lo = Math.min(...s),
          hi = Math.max(...s),
          k = (u) => lo + u * (hi - lo);
        publica(
          partido(
            n,
            [k(0.6), k(0.68)],
            [color.blanco, color.rojo, color.blanco],
          )[0],
        );
      } else if (/^Deriva con/.test(t.label)) {
        const [a, b] = limites(t.f);
        publica(
          partido(
            [0, 0, 1],
            [a[2] + 0.72 * (b[2] - a[2])],
            [color.acero, color.rojo],
          )[0],
        );
      } else if (/^Estabilizador/.test(t.label)) {
        const [, b] = limites(t.f),
          k = b[0] * 0.78;
        publica(
          partido([1, 0, 0], [-k, k], [color.rojo, color.acero, color.rojo])[0],
        );
      } else if (/^Cola con/.test(t.label)) {
        const [a, b] = limites(t.f);
        publica(
          partido(
            [0, 1, 0],
            [a[1] + 0.84 * (b[1] - a[1])],
            [color.acero, color.rojo],
          )[0],
        );
      } else if (/^(Ala|Semiala|Aro|Arco|Deriva)/.test(t.label))
        publica(partido([1, 0, 0], ...simetrico)[0]);
      else suelto(color.acero);
    }
    cache.set(d.items, grupos);
    return grupos;
  }
  // Tono de una pieza suelta, fuera del conjunto.
  function pieza(t) {
    const c = oscura(t)
      ? color.grafito
      : roja(t)
        ? color.rojo
        : /^Brazo/.test(t.label ?? "")
          ? color.blanco
          : color.acero;
    return { ...t, color: c, acero: c === color.acero };
  }
  const api = { color, zonas, vestir, pieza, trazado, texto, arte };
  if (typeof module === "object") module.exports = api;
  else root.Acabado = api;
})(typeof window === "undefined" ? globalThis : window);
