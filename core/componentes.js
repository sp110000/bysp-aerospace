// Geometría 3D de los equipos de la flota, en milímetros. La envolvente respeta
// la medida del registro. El detalle interior es ilustrativo, no un plano.
// Convenio: el morro mira a -y y z sube. El motor se dibuja con el eje en +z.
(function (root) {
  const B = typeof module === "object" ? require("../model").BSP : root.BSP;
  const { extrude, disk, rect, move } = B,
    { sin, cos, PI, atan2, sqrt, max, min } = Math;
  const C = {
    negro: "#1b2430",
    grafito: "#39465a",
    metal: "#a9b4c0",
    cobre: "#c0702f",
    oro: "#d9a441",
    pcb: "#14594f",
    azul: "#1d4f9c",
    rojo: "#d51938",
    blanco: "#eef2f7",
    amarillo: "#ffcd00",
    estimado: "#e8a23a",
  };
  // Giros de cuarto de vuelta o libres, sin espejos: conservan la orientación.
  function gira(f, [ax = 0, ay = 0, az = 0]) {
    const [a, b, c] = [ax, ay, az].map((g) => (g * PI) / 180);
    return f.map((t) =>
      t.map(([x, y, z]) => {
        [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
        [x, z] = [x * cos(b) + z * sin(b), -x * sin(b) + z * cos(b)];
        return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z];
      }),
    );
  }
  const caja = (x, y, z, w, d, h, b = 0) =>
    move(extrude(rect(w, d, 0, 0, b), h), x, y, z);
  const cil = (x, y, z, r, h, n = 28) =>
    move(extrude(disk(r, 0, 0, n), h), x, y, z);
  const tubo = (x, y, z, r, r0, h, n = 40) =>
    move(extrude(disk(r, 0, 0, n), h, [disk(r0, 0, 0, n)]), x, y, z);
  // Superficie de revolución cerrada: [[radio, z], ...] de abajo arriba.
  function revoluciona(perfil, n = 40) {
    const f = [],
      p = ([r, z], j) => [
        r * cos((2 * PI * j) / n),
        r * sin((2 * PI * j) / n),
        z,
      ];
    for (let i = 1; i < perfil.length; i++)
      for (let j = 0; j < n; j++) {
        const a = p(perfil[i - 1], j),
          b = p(perfil[i - 1], (j + 1) % n),
          c = p(perfil[i], (j + 1) % n),
          d = p(perfil[i], j);
        if (perfil[i - 1][0] > 0) f.push([a, b, c]);
        if (perfil[i][0] > 0) f.push([a, c, d]);
      }
    return f;
  }
  // Une secciones cerradas con el mismo número de puntos.
  function recorre(secciones) {
    const f = [],
      m = secciones[0].length,
      tapa = (s, alreves) => {
        const c = [0, 1, 2].map((k) => s.reduce((a, p) => a + p[k], 0) / m);
        s.forEach((p, j) => {
          const q = s[(j + 1) % m];
          f.push(alreves ? [c, q, p] : [c, p, q]);
        });
      };
    tapa(secciones[0], true);
    for (let i = 1; i < secciones.length; i++)
      for (let j = 0; j < m; j++) {
        const [a, b] = [secciones[i - 1], secciones[i]],
          k = (j + 1) % m;
        f.push([a[j], a[k], b[k]], [a[j], b[k], b[j]]);
      }
    tapa(secciones.at(-1), false);
    return B.vol(f) < 0 ? f.map(([a, b, c]) => [a, c, b]) : f;
  }
  function cable(puntos, r, color) {
    const n = 8,
      secciones = puntos.map((p, i) => {
        const a = puntos[max(0, i - 1)],
          b = puntos[min(puntos.length - 1, i + 1)],
          d = b.map((x, k) => x - a[k]),
          l = Math.hypot(...d),
          t = d.map((x) => x / l),
          u = Math.abs(t[2]) < 0.9 ? [-t[1], t[0], 0] : [0, -t[2], t[1]],
          lu = Math.hypot(...u),
          e = u.map((x) => x / lu),
          g = [
            t[1] * e[2] - t[2] * e[1],
            t[2] * e[0] - t[0] * e[2],
            t[0] * e[1] - t[1] * e[0],
          ];
        return Array.from({ length: n }, (_, j) => {
          const w = (2 * PI * j) / n;
          return p.map((x, k) => x + r * (cos(w) * e[k] + sin(w) * g[k]));
        });
      });
    return { color, f: recorre(secciones) };
  }
  // Pala con torsión de paso constante: ángulo = atan(paso / 2πr).
  function pala(radio, raiz, cuerda, angulo, espesor) {
    const N = 14,
      M = 16,
      s = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        r = raiz + (radio - raiz) * u,
        c = cuerda(u),
        g = angulo(r),
        e = espesor(u) * c;
      s.push(
        Array.from({ length: M }, (_, j) => {
          const w = (2 * PI * j) / M,
            a = (c / 2) * cos(w),
            b = (e / 2) * sin(w) + 0.05 * c * sin(w / 2) ** 2;
          // El borde de ataque queda arriba en giro antihorario visto desde +z.
          return [r, a * cos(g) - b * sin(g), a * sin(g) + b * cos(g)];
        }),
      );
    }
    return recorre(s);
  }
  const espejo = (f) => f.map(([a, b, c]) => [a, c, b].map(([x, y, z]) => [x, -y, z]));
  const G = {
    motor({ medidas: [d, , l] }) {
      const r = d / 2,
        cuerpo = l * 0.64,
        o = [];
      o.push({
        color: C.grafito,
        f: revoluciona([
          [0, 0],
          [r * 0.62, 0],
          [r * 0.8, 2.4],
          [r * 0.8, 3.6],
          [0, 3.6],
        ]),
      });
      const z0 = 4.2,
        h = cuerpo - z0 - 3;
      o.push({ color: C.metal, f: cil(0, 0, 3.4, r * 0.3, cuerpo - 5) });
      for (let i = 0; i < 12; i++)
        o.push({
          color: C.cobre,
          f: gira(caja(r * 0.55, 0, z0 + 0.6, r * 0.46, r * 0.28, h - 2, 0.6), [
            0,
            0,
            i * 30,
          ]),
        });
      o.push({ color: C.negro, f: tubo(0, 0, z0, r, r - 1.8, h) });
      for (let i = 0; i < 14; i++)
        o.push({
          color: C.metal,
          f: gira(caja(r - 2.4, 0, z0 + 0.8, 1.1, r * 0.34, h - 1.6), [
            0,
            0,
            (i * 360) / 14,
          ]),
        });
      o.push({ color: C.rojo, f: tubo(0, 0, z0 + h - 0.2, r, r - 2, 1.2) });
      for (let i = 0; i < 6; i++)
        o.push({
          color: C.negro,
          f: gira(caja(r * 0.55, 0, z0 + h - 0.2, r * 0.82, r * 0.2, 2.2), [
            0,
            0,
            i * 60,
          ]),
        });
      o.push({
        color: C.negro,
        f: revoluciona([
          [0, z0 + h - 0.4],
          [r * 0.36, z0 + h - 0.4],
          [r * 0.36, cuerpo],
          [r * 0.24, cuerpo + 1.4],
          [0, cuerpo + 1.4],
        ]),
      });
      o.push({ color: C.metal, f: cil(0, 0, cuerpo, 2.5, l - cuerpo) });
      return o;
    },
    helice({ medidas: [d], paso, palas = 2, giro = 1 }) {
      const R = d / 2,
        buje = max(6, R * 0.075),
        o = [];
      let p = pala(
        R,
        buje * 0.55,
        (u) => R * (0.1 + 0.12 * sin(PI * min(1, u * 0.95 + 0.12))) * (u > 0.94 ? 0.72 : 1),
        (r) => atan2(paso, 2 * PI * max(r, R * 0.2)),
        (u) => 0.17 - 0.09 * u,
      );
      if (giro < 0) p = espejo(p);
      for (let i = 0; i < palas; i++)
        o.push({ color: C.negro, f: gira(p, [0, 0, (360 * i) / palas]) });
      o.push({ color: C.grafito, f: tubo(0, 0, -5.2, buje, 2.6, 10.4) });
      o.push({
        color: C.rojo,
        f: revoluciona([
          [0, 5.2],
          [buje * 0.8, 5.2],
          [buje * 0.62, 8.5],
          [buje * 0.3, 11],
          [0, 12],
        ]),
      });
      return o;
    },
    edf({ medidas: [d, , l], palas }) {
      const R = d / 2,
        ri = R - 1.8,
        rb = R * 0.42,
        o = [{ color: C.negro, f: tubo(0, 0, 0, R, ri, l, 56) }];
      const p = pala(
        ri - 0.5,
        rb * 0.9,
        () => R * 0.42,
        (r) => atan2(R * 1.5, 2 * PI * r) + 0.25,
        () => 0.1,
      );
      for (let i = 0; i < palas; i++)
        o.push({
          color: C.grafito,
          f: move(gira(p, [0, 0, (360 * i) / palas]), 0, 0, l * 0.74),
        });
      o.push({
        color: C.rojo,
        f: revoluciona([
          [0, l * 0.62],
          [rb, l * 0.62],
          [rb, l * 0.86],
          [rb * 0.7, l * 0.97],
          [0, l * 1],
        ]),
      });
      for (let i = 0; i < 5; i++)
        o.push({
          color: C.negro,
          f: gira(caja((ri + rb * 0.8) / 2, 0, l * 0.2, ri - rb * 0.7, 2, l * 0.3), [
            0,
            0,
            i * 72,
          ]),
        });
      o.push({ color: C.metal, f: cil(0, 0, 0, rb * 0.86, l * 0.6) });
      return o;
    },
    // Placa con lengüeta de entrada, tomas doradas a los lados y resistencia de medida.
    distribucion({ medidas: [w, d, h], tomas }) {
      const cola = w > 45 ? 5 : 9,
        fondo = d - cola,
        y0 = -cola / 2,
        o = [
          { color: C.azul, f: extrude(rect(w, fondo, 0, y0, 4), 1.6, [-15.25, 15.25].flatMap((x) => [-15.25, 15.25].map((y) => disk(1.5, x, y0 + y, 14)))) },
          { color: C.azul, f: caja(0, d / 2 - cola / 2 - 0.5, 0, 18, cola + 1, 1.6) },
          { color: C.metal, f: caja(0, d / 2 - cola - 5, 1.6, 9, 5, 1.6) },
          { color: C.negro, f: caja(-6, y0 + 3, 1.6, 10, 10, h - 1.6) },
          { color: C.blanco, f: caja(0, -d / 2 + 7, 1.6, 10, 4, 2.95) },
        ];
      for (const x of [-4.5, 4.5]) o.push({ color: C.cobre, f: caja(x, d / 2 - 2.5, 1.6, 6, 4, 0.15) });
      for (let i = 0; i < tomas; i++)
        o.push({ color: C.cobre, f: caja((i % 2 ? 1 : -1) * (w / 2 - 2.6), y0 + ((i >> 1) - (tomas / 2 - 1) / 2) * 8, 1.6, 4, 5, 0.15) });
      return o;
    },
    variador({ medidas: [w, d, h] }) {
      const o = [
        { color: C.negro, f: caja(0, 0, 0, w, d, h * 0.62, 1.2) },
        { color: C.azul, f: caja(0, d * 0.22, h * 0.6, w * 0.8, d * 0.3, h * 0.08) },
      ];
      for (let i = 0; i < 7; i++)
        o.push({
          color: C.metal,
          f: caja(w * (-0.36 + 0.12 * i), -d * 0.14, h * 0.6, w * 0.05, d * 0.5, h * 0.4),
        });
      return o;
    },
    bateria({ medidas: [w, d, h] }) {
      return [
        { color: C.negro, f: caja(0, 0, 0, w, d, h, 2.5) },
        { color: C.amarillo, f: caja(0, -d * 0.28, h - 0.4, w * 0.99 - 4.5, d * 0.1, 0.65) },
        { color: C.blanco, f: caja(0, d * 0.05, h - 0.4, w - 9, d * 0.38, 0.65) },
        { color: C.rojo, f: caja(0, d * 0.33, h - 0.4, w - 9, d * 0.08, 0.65) },
      ];
    },
    controladora({ medidas: [w, d, h] }) {
      const o = [
        {
          color: C.pcb,
          f: extrude(rect(w, d, 0, 0, 2), 1.6, [
            disk(2, -15.25, -15.25, 16),
            disk(2, 15.25, -15.25, 16),
            disk(2, 15.25, 15.25, 16),
            disk(2, -15.25, 15.25, 16),
          ]),
        },
        { color: C.negro, f: caja(0, -4, 1.6, 10, 10, 1.4) },
        { color: C.negro, f: caja(9, 6, 1.6, 4, 4, 1) },
        { color: C.negro, f: caja(-9, 6, 1.6, 4, 4, 1) },
        { color: C.metal, f: caja(0, 7, 1.6, 5, 4, 1.2) },
      ];
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          o.push({
            color: C.blanco,
            f: caja(s * (w / 2 - 3), -9 + i * 6, 1.6, 4.6, 5, 3.2),
          });
      for (let i = 0; i < 9; i++)
        o.push({
          color: C.oro,
          f: caja(-10.4 + i * 2.6, d / 2 - 3, 1.6, 1, 4, h - 1.6),
        });
      return o;
    },
    gnss({ medidas: [w, d, h] }) {
      return [
        { color: C.pcb, f: caja(0, 0, 0, w, d, 1.6, 1) },
        { color: C.blanco, f: caja(0, 0, 1.6, 18, 18, 4, 1) },
        { color: C.metal, f: caja(0, 0, 5.6, 13, 13, 0.3) },
        { color: C.oro, f: cil(1.5, 1.5, 5.8, 1, 0.5, 12) },
        { color: C.grafito, f: caja(0, d / 2 - 3, 1.5, 9, 5, h - 1.5) },
      ];
    },
    receptor({ medidas: [w, d, h] }) {
      return [
        { color: C.pcb, f: caja(0, 0, 0, w, d, h * 0.4, 0.8) },
        { color: C.metal, f: caja(-w * 0.12, 0, h * 0.4, w * 0.5, d * 0.7, h * 0.5) },
        { color: C.negro, f: caja(w * 0.3, 0, h * 0.4, w * 0.15, d * 0.4, h * 0.6) },
        cable([[w * 0.42, 3, h * 0.5], [w * 0.42 + 6, 8, h], [w * 0.42 + 6, 30, h]], 0.6, C.negro),
        cable([[w * 0.42, -3, h * 0.5], [w * 0.42 + 6, -8, h], [w * 0.42 + 6, -30, h]], 0.6, C.negro),
      ];
    },
    // El eje del servo mira a +z y el cuerpo queda centrado bajo las orejas.
    servo({ medidas: [w, d, h] }) {
      const cuerpo = h * 0.84;
      return [
        { color: C.azul, f: caja(0, 0, 0, w, d, cuerpo, 0.6) },
        { color: C.azul, f: caja(0, 0, h * 0.62, w, d + 9, 1.6) },
        { color: C.azul, f: cil(0, -d * 0.24, cuerpo - 0.4, w * 0.48, h * 0.08) },
        { color: C.oro, f: cil(0, -d * 0.24, cuerpo, 2.2, h - cuerpo + 1.4, 16) },
        { color: C.blanco, f: caja(w * 0.42, -d * 0.24, h - 0.4, w * 1.3, 4.4, 1.8, 1) },
      ];
    },
    velocidad({ medidas: [w, d, h] }) {
      return [
        { color: C.estimado, f: caja(0, 0, 0, w, d, h * 0.3, 0.8) },
        { color: C.negro, f: caja(0, 0, h * 0.3, w * 0.7, d * 0.6, h * 0.45) },
        { color: C.metal, f: cil(-2.5, 0, h * 0.7, 1.2, h * 0.3, 12) },
        { color: C.metal, f: cil(2.5, 0, h * 0.7, 1.2, h * 0.3, 12) },
      ];
    },
    pitot({ medidas: [w, d] }) {
      return [
        { color: C.metal, f: gira(cil(0, 0, -d / 2, w / 2, d, 16), [90, 0, 0]) },
        {
          color: C.rojo,
          f: gira(cil(0, 0, -d / 2, w * 0.75, d * 0.12, 16), [90, 0, 0]),
        },
      ];
    },
    imu({ medidas: [w, d, h] }) {
      return [
        {
          color: C.estimado,
          f: extrude(rect(w, d, 0, 0, 1), 1.6, [
            disk(1.1, -w / 2 + 2.6, -d / 2 + 2.6, 12),
            disk(1.1, w / 2 - 2.6, -d / 2 + 2.6, 12),
            disk(1.1, w / 2 - 2.6, d / 2 - 2.6, 12),
            disk(1.1, -w / 2 + 2.6, d / 2 - 2.6, 12),
          ]),
        },
        { color: C.negro, f: caja(0, 0, 1.6, 2.5, 3, 0.91) },
        // Conector JST SM08B-SRSS-TB de la placa Toysco-IMU-1.
        { color: C.blanco, f: caja(0, d / 2 - 2.65, 1.6, 10, 4.25, 2.95) },
      ];
    },
    captador({ medidas: [w, d, h] }) {
      return [
        { color: C.estimado, f: caja(0, 0, 0, w, d, h * 0.4) },
        { color: C.negro, f: cil(0, 0, h * 0.4, min(w, d) * 0.32, h * 0.6, 16) },
      ];
    },
    bandeja({ medidas: [w, d, h] }) {
      const huecos = [];
      for (let y = -d / 2 + 14; y < d / 2 - 12; y += 22)
        for (const x of [-w * 0.3, w * 0.3]) huecos.push(rect(w * 0.16, 10, x, y, 1.5));
      return [{ color: C.metal, f: extrude(rect(w, d, 0, 0, 3), h, huecos) }];
    },
    rotor({ medidas: [d], palas = 2, cuerda = 32, giro = 1 }) {
      const R = d / 2,
        largo = 380,
        raiz = R - largo;
      let p = pala(R, raiz, () => cuerda, () => 0.07, () => 0.12);
      if (giro < 0) p = espejo(p);
      const o = [
        { color: C.metal, f: tubo(0, 0, -9, 11, 5, 18) },
        { color: C.rojo, f: cil(0, 0, 9, 9, 3) },
      ];
      for (let i = 0; i < palas; i++) {
        const g = [0, 0, (360 * i) / palas];
        o.push({ color: C.blanco, f: gira(p, g) });
        o.push({ color: C.grafito, f: gira(caja(raiz / 2 + 6, 0, -5, raiz, 14, 10, 1.5), g) });
      }
      return o;
    },
    rotorCola({ medidas: [d] }) {
      const R = d / 2,
        p = pala(R, 10, () => 20, () => 0.1, () => 0.12),
        o = [{ color: C.metal, f: cil(0, 0, -6, 6, 12) }];
      for (const g of [0, 180]) o.push({ color: C.blanco, f: gira(p, [0, 0, g]) });
      return o;
    },
    // Mecánica de rotor: eje, corona, piñón, plato cíclico y placas.
    transmision({ medidas: [w, d, h], mastil }) {
      const o = [
        { color: C.metal, f: cil(0, 0, 0, 5, mastil) },
        { color: C.oro, f: tubo(0, 0, h * 0.24, w * 0.46, w * 0.36, 7, 60) },
        { color: C.oro, f: caja(0, 0, h * 0.24 + 1.5, w * 0.8, 7, 4) },
        { color: C.oro, f: caja(0, 0, h * 0.24 + 1.5, 7, w * 0.8, 4) },
        { color: C.metal, f: cil(0, -w * 0.5, h * 0.2, w * 0.06, 12, 18) },
        { color: C.metal, f: tubo(0, 0, mastil * 0.8, 17, 5.5, 5) },
        { color: C.rojo, f: tubo(0, 0, mastil * 0.8 + 5, 14, 5.5, 4) },
      ];
      for (const s of [-1, 1])
        o.push({
          color: C.grafito,
          f: gira(
            move(
              extrude(rect(h, d, 0, 0, 4), 2, [rect(h * 0.4, d * 0.3, 0, d * 0.25, 3)]),
              -h / 2,
              0,
              s * (w / 2 - 1) - 1,
            ),
            [0, 90, 0],
          ),
        });
      return o;
    },
    // Reductora y manivela del ornitóptero.
    batido({ medidas: [w, d, h] }) {
      const eje = (x, z, r, l) =>
        move(gira(cil(0, 0, -l / 2, r, l, 40), [90, 0, 0]), x, 0, z);
      return [
        { color: C.oro, f: eje(0, h * 0.5, h * 0.42, 5) },
        { color: C.metal, f: eje(0, h * 0.5, 3, d) },
        { color: C.metal, f: move(caja(0, 0, 0, 7, 5, h * 0.4, 2), 0, -d * 0.35, h * 0.46) },
        { color: C.grafito, f: caja(0, d * 0.42, 0, w, 3, h * 0.95, 1) },
        { color: C.grafito, f: caja(0, -d * 0.2, 0, w, 3, h * 0.35, 1) },
      ];
    },
    aleta({ medidas: [w, d, h] }) {
      const n = 20,
        s = (x) =>
          Array.from({ length: n }, (_, j) => {
            const a = (2 * PI * j) / n,
              t = (1 - cos(a)) / 2;
            return [
              x,
              (h / 2) * sin(a) * sqrt(max(0, 1 - 0.75 * t)),
              h * 0 + (0.5 - t) * d,
            ];
          });
      return [{ color: C.rojo, f: recorre([s(-w / 2), s(w / 2)]) }];
    },
  };
  // Devuelve sólidos cerrados con color, en el sistema propio del componente.
  function construir(c, opciones = {}) {
    if (!G[c.forma]) throw Error("Sin geometría para " + c.forma);
    return G[c.forma]({ ...c, ...opciones });
  }
  function colocar(solidos, { x = 0, y = 0, z = 0, giro = [0, 0, 0] }) {
    return solidos.map((s) => ({ ...s, f: move(gira(s.f, giro), x, y, z) }));
  }
  const api = { construir, colocar, gira, recorre, revoluciona, color: C, formas: Object.keys(G) };
  if (typeof module === "object") module.exports = api;
  else root.Componentes = api;
})(typeof window === "undefined" ? globalThis : window);
