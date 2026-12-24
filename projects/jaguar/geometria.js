// Geometría conceptual del Jaguar R1. Trabaja en metros con +z hacia la nave y z = 0 en la salida de los motores.
// El visor usa 200 unidades por metro. No es plano de fabricación ni describe el interior de un motor.
(function (root) {
  const nodo = typeof module === "object", C = nodo ? require("./calculo") : root.CalculoJaguar, A = nodo ? require("../../core/acabado") : root.Acabado, earcut = nodo ? require("../../earcut.min.js") : root.earcut, { sin, cos, PI, hypot, max, min } = Math;
  const color = { acero: "#c3cad1", acero2: "#aeb7c0", rojo: "#c8102e", grafito: "#23282f", titanio: "#7f8890", blanco: "#f3f1ea", amarillo: "#ffcd00", azul: "#003893", rojoCo: "#ce1126", tobera: "#5b5148", teja: "#1b1f25", oro: "#b89a4a", agua: "#9fc4e8", gas: "#e7a24a" }, ESCALA = 200;
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]], area = ([a, b, c]) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]); return hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }, limpia = (f) => f.filter((t) => area(t) > 1e-9);
  const volumen = (f) => f.reduce((s, [a, b, c]) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0), afuera = (f) => (volumen(f) < 0 ? f.map(([a, b, c]) => [a, c, b]) : f);
  // Revolución cerrada: el perfil [r, z] recorre toda la sección. Radio 0 cierra en el eje.
  function gira(perfil, n = 72, cx = 0, cy = 0, cerrado = false) { const f = [], p = cerrado ? [...perfil, perfil[0]] : perfil, q = ([r, z], j) => [cx + r * cos((j * 2 * PI) / n), cy + r * sin((j * 2 * PI) / n), z]; for (let i = 1; i < p.length; i++) for (let j = 0; j < n; j++) f.push(...quad(q(p[i - 1], j), q(p[i - 1], (j + 1) % n), q(p[i], (j + 1) % n), q(p[i], j))); return afuera(limpia(f)); }
  // Une secciones con igual número de puntos y tapa los extremos con un abanico.
  function lofte(sec) { const f = [], n = sec[0].length, cen = (s) => s[0].map((_, i) => s.reduce((a, p) => a + p[i], 0) / n); for (let i = 1; i < sec.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; f.push(...quad(sec[i - 1][j], sec[i - 1][k], sec[i][k], sec[i][j])); } const a = cen(sec[0]), b = cen(sec.at(-1)); for (let j = 0; j < n; j++) { const k = (j + 1) % n; f.push([a, sec[0][k], sec[0][j]], [b, sec.at(-1)[j], sec.at(-1)[k]]); } return afuera(limpia(f)); }
  const rota = (f, a) => f.map((t) => t.map(([x, y, z]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]));
  const caja = (a, b) => lofte([a[2], b[2]].map((z) => [[a[0], a[1], z], [b[0], a[1], z], [b[0], b[1], z], [a[0], b[1], z]]));
  // Calcomanía: polígonos [arco, z] sobre el cilindro de radio r, partidos hasta seguir la curva.
  function calco(pol, r, fi) { const f = [], h = (t, k) => { const l = t.map((p, i) => Math.abs(p[0] - t[(i + 1) % 3][0])), m = max(...l), i = l.indexOf(m); if (m < 0.22 || k > 16) { f.push(t.map(([s, z]) => [r * cos(fi + s / r), r * sin(fi + s / r), z])); return; } const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; h([a, q, c], k + 1); h([q, b, c], k + 1); }; for (const p of pol) { const e = earcut(p.flat()); for (let i = 0; i < e.length; i += 3) { let t = [p[e[i]], p[e[i + 1]], p[e[i + 2]]]; if ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) < 0) t = [t[0], t[2], t[1]]; h(t, 0); } } return f; }
  // Texto que se lee con la punta a la derecha: avanza hacia +z.
  const rotulo = (txt, alto, z0, r, fi) => { const t = A.texto(txt, 0.18); return calco(t.piezas.map((p) => p.map(([a, b]) => [-(b - 0.5) * alto, z0 + a * alto * t.razon])), r, fi); };

  function piezas(P, { patas = false } = {}) {
    const L = C.medidas(P), r = P.d / 2, out = [], pon = (id, nombre, etapa, capa, f, c, ex = 0, mas = {}) => out.push({ id, nombre, etapa, capa, f, color: c, metal: mas.metal ?? 0.1, rugoso: mas.rugoso ?? 0.45, alfa: 1, explota: Array.isArray(ex) ? ex : [0, 0, ex] }), inox = { metal: 0.85, rugoso: 0.3 }, mate = { metal: 0.2, rugoso: 0.6 };
    const k = r / 2, z1 = 1.7 * k, zA = z1 + L.faldon, zB = zA + L.ch4a, zC = zB + L.loxa, zD = zC + L.inter, zE = zD + L.comb, zF = zE + L.loxb, zG = zF + L.adap, fin = zG + L.punta;
    // Cuerpos de tanque: cúpulas elípticas interiores y pared exterior.
    const tanque = (a, b) => { const h = 0.35 * r; return [[0, a], [r, a], [r, b], [r * 0.93, b], ...[1, 2, 3, 4, 5, 6].map((i) => [r * 0.93 * cos((i * PI) / 12), b + h * sin((i * PI) / 12)]).slice(0, 5), [0, b + h]]; };
    const ex = { mot: -1500, t1: 0, t2: 0, int: 2000, m2: 2600, t3: 3300, t4: 3300, nave: 4700 };
    // Motores: solo la campana, como volumen de referencia.
    const campana = (rs, h, z, cx, cy) => gira([[0.4 * rs, z + h], [0.42 * rs, z + 0.75 * h], [0.72 * rs, z + 0.42 * h], [0.9 * rs, z + 0.18 * h], [rs, z], [rs * 0.95, z], [0.85 * rs, z + 0.2 * h], [0.66 * rs, z + 0.44 * h], [0.3 * rs, z + 0.76 * h], [0.3 * rs, z + h]], 28, cx, cy, true);
    const n = P.n1, anillos = n === 1 ? [[1, 0]] : n <= 6 ? [[n, 0.62]] : n <= 10 ? [[1, 0], [n - 1, 0.7]] : [[1, 0], [min(10, Math.round((n - 1) * 0.35)), 0.42], [n - 1 - min(10, Math.round((n - 1) * 0.35)), 0.8]], paso = min(...anillos.map(([c, q]) => (c > 1 ? q * r * sin(PI / c) : r)), anillos.length > 1 ? (r * (anillos[1][1] - 0)) / 2 : r), rm = min(0.9 * paso, 0.45 * r), mot = [];
    for (const [c, q] of anillos) for (let i = 0; i < c; i++) mot.push(...campana(rm, z1 + 0.25, 0, q * r * cos((i * 2 * PI) / c + PI / 8), q * r * sin((i * 2 * PI) / c + PI / 8)));
    pon("motores1", `${n} motores de la primera etapa (volumen de referencia)`, "Primera etapa", "motores", mot, "tobera", ex.mot * 1.4, { metal: 0.8, rugoso: 0.35 });
    pon("faldon", "Faldón de motores", "Primera etapa", "cuerpo", gira([[0, z1 + 0.2], [r * 0.96, z1 + 0.2], [r * 1.02, z1 - 0.1], [r * 1.04, z1], [r * 1.04, zA - 0.5 * k], [r, zA], [0, zA]]), "grafito", ex.mot * 0.6, mate);
    pon("ch4-1", "Tanque de metano, primera etapa", "Primera etapa", "cuerpo", gira(tanque(zA, zB)), "acero", ex.t1, inox); pon("lox-1", "Tanque de oxígeno, primera etapa", "Primera etapa", "cuerpo", gira(tanque(zB, zC)), "acero", ex.t2, inox);
    pon("inter", "Interetapa", "Primera etapa", "cuerpo", gira([[r, zC], [r, zD], [r * 0.95, zD], [r * 0.95, zC]], 72, 0, 0, true), "grafito", ex.int, mate);
    pon("motor2", "Motor de vacío de la segunda etapa (volumen de referencia)", "Segunda etapa", "motores", campana(0.62 * r, L.inter * 0.66, zC + L.inter * 0.34, 0, 0), "tobera", ex.m2, { metal: 0.8, rugoso: 0.35 });
    pon("comb-2", `Tanque de ${P.comb2 === "hidrogeno" ? "hidrógeno" : "metano"}, segunda etapa`, "Segunda etapa", "cuerpo", gira(tanque(zD, zE)), "acero2", ex.t3, inox); pon("lox-2", "Tanque de oxígeno, segunda etapa", "Segunda etapa", "cuerpo", gira(tanque(zE, zF)), "acero2", ex.t4, inox);
    pon("adaptador", "Adaptador de la nave", "Segunda etapa", "cuerpo", gira([[0, zF], [r, zF], [r, zG - 0.05 * k], [r * 0.9, zG], [0, zG]]), "grafito", ex.t4 + 500, mate);
    // Aletas de rejilla y patas.
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4, w = 1.15 * k, h = 1.7 * k, e = 0.16 * k, z = zC + 0.55 * L.inter, f = [], b = 0.05 * k;
      for (let j = 0; j <= 5; j++) { const y = -w + (2 * w * j) / 5; f.push(...caja([0, y - b / 2, 0], [h, y + b / 2, e])); } for (let j = 0; j <= 6; j++) { const x = (h * j) / 6; f.push(...caja([x - b / 2, -w, 0], [x + b / 2, w, e])); }
      const g = patas ? f.map((t) => t.map(([x, y, q]) => [r + 0.12 * k + x, y, z + q])) : f.map((t) => t.map(([x, y, q]) => [r + 0.1 * k + q, y, z - x])); pon("rejilla-" + i, `Aleta de rejilla ${i + 1}`, "Primera etapa", "aletas", rota(g, a), "titanio", [cos(a) * 700, sin(a) * 700, ex.int], { metal: 0.75, rugoso: 0.4 });
      const l = 4.1 * r, zp = z1 + 0.75 * k, th = patas ? Math.acos(-(zp + 0.5 * k) / l) : 0, sec = [[0, 0.95], [0.12, 1], [0.6, 0.72], [0.94, 0.34], [1, 0.3]].map(([s, q]) => { const m = q * 0.62 * r, g = 0.2 * k; return [[0, -m], [g, -m * 0.72], [g, m * 0.72], [0, m]].map(([x, y]) => { const u = s * l; return [r * 1.045 + x * cos(th) + u * sin(th), y, zp + u * cos(th) - x * sin(th)]; }); });
      pon("pata-" + i, `Pata de aterrizaje ${i + 1}`, "Primera etapa", "patas", rota(lofte(sec), a), "grafito", [cos(a) * 800, sin(a) * 800, ex.mot * 0.6], mate);
      if (patas) { const q0 = [r * 1.02, 0, zp + 0.42 * l], q1 = [r * 1.045 + 0.62 * l * sin(th), 0, zp + 0.62 * l * cos(th)], s = [q0, q1].map((p) => Array.from({ length: 10 }, (_, j) => [p[0] + 0.1 * k * cos((j * PI) / 5) * 0.6, p[1] + 0.13 * k * sin((j * PI) / 5), p[2] + 0.13 * k * cos((j * PI) / 5)])); pon("puntal-" + i, `Puntal de la pata ${i + 1}`, "Primera etapa", "patas", rota(lofte(s), a), "titanio", [cos(a) * 800, sin(a) * 800, ex.mot * 0.6], { metal: 0.8, rugoso: 0.3 }); }
    }
    // Canaleta de cables por fuera de los tanques.
    pon("canaleta", "Canaleta de cables", "Primera etapa", "cuerpo", caja([-0.14 * k, r - 0.02, zA], [0.14 * k, r + 0.1 * k, zC]), "grafito", [0, 600, ex.t1], mate);
    // Librea de carreras. Se lee con la punta a la derecha; un lado por cada cara visible.
    const cap = (id, nombre, etapa, pol, c, e, rr = r) => pon(id, nombre, etapa, "librea", pol.flatMap(([p, fi]) => calco(p, rr + 0.03, fi)), c, e, { rugoso: 0.35 }), lados = [-PI / 2, PI / 2];
    const h1 = zC - zA, tira = (z0, z1, s0, s1, w0, w1) => [[s0 - w0 / 2, z0], [s0 + w0 / 2, z0], [s1 + w1 / 2, z1], [s1 - w1 / 2, z1]], fl = [];
    // Dos filos rojos que nacen anchos en el faldón y se afinan al subir, uno a cada lado del rótulo.
    for (const fi of lados) for (const q of [-1, 1]) fl.push([[tira(zA, zA + 0.42 * h1, q * 1.18 * r, q * 0.9 * r, 0.7 * r, 0.34 * r), tira(zA + 0.42 * h1, zC, q * 0.9 * r, q * 0.72 * r, 0.34 * r, 0.05 * r)], fi]);
    cap("filos", "Filos rojos de carreras", "Primera etapa", fl, "rojo", ex.t1);
    const banda = (z, alto) => [[-PI * r, z], [PI * r, z], [PI * r, z + alto], [-PI * r, z + alto]], u = 0.32 * r;
    // Bandera de Colombia completa alrededor de la segunda etapa: franjas 2-1-1.
    const zb = zD + 0.35 * u, bb = min(u, (zE - zD) / 5); cap("bandera-r", "Bandera de Colombia, franja roja", "Segunda etapa", [[[banda(zb, bb)], 0]], "rojoCo", ex.t3); cap("bandera-az", "Bandera de Colombia, franja azul", "Segunda etapa", [[[banda(zb + bb, bb)], 0]], "azul", ex.t3); cap("bandera-am", "Bandera de Colombia, franja amarilla", "Segunda etapa", [[[banda(zb + 2 * bb, 2 * bb)], 0]], "amarillo", ex.t3);
    const t1 = A.texto("TOYSCO", 0.18), al1 = min(1.0 * r, (0.62 * h1) / t1.razon), z0 = zA + 0.5 * h1 - (al1 * t1.razon) / 2;
    pon("rotulo", "Rótulo TOYSCO", "Primera etapa", "librea", lados.flatMap((fi) => rotulo("TOYSCO", al1, z0, r + 0.03 + (fi > 0 ? 0.12 * k : 0), fi)), "teja", ex.t1, { rugoso: 0.4 });
    const h2 = zF - zb - 4 * bb, t2 = A.texto("JAGUAR R1", 0.18), al2 = min(0.55 * r, (0.8 * h2) / t2.razon); pon("rotulo2", "Rótulo JAGUAR R1", "Segunda etapa", "librea", lados.flatMap((fi) => rotulo("JAGUAR R1", al2, zb + 4 * bb + 0.1 * h2, r + 0.03, fi)), "rojo", ex.t4, { rugoso: 0.4 });
    pon("aro", "Aro rojo de la interetapa", "Primera etapa", "librea", gira([[r + 0.03, zD - 0.3 * k], [r + 0.03, zD - 0.05 * k], [r, zD - 0.05 * k], [r, zD - 0.3 * k]], 72, 0, 0, true), "rojo", ex.int);
    if (P.cabeza === "cofia") {
      const o = [[0, zG], [r * 1.0, zG], [r * 1.12, zG + 0.5 * k], [r * 1.12, zG + 0.5 * L.punta]]; for (let i = 1; i <= 14; i++) { const q = i / 14; o.push([r * 1.12 * Math.sqrt(1 - q * q) ** 1.15, zG + (0.5 + 0.5 * q) * L.punta]); }
      pon("cofia", "Cofia de carga", "Carga", "nave", gira(o), "blanco", ex.nave, { rugoso: 0.4 });
    } else {
      // Nave alada: fuselaje de vientre plano con teja oscura, alas delta y dos derivas. Volumen de estudio.
      const H = L.punta, secc = (q, lado) => { const w = r * 0.86 * (1 - q ** 2.4) ** 0.62 + 0.03, a = r * 0.72 * (1 - q ** 2.1) ** 0.7 + 0.02, b = r * 0.5 * (1 - q ** 3) ** 0.7 + 0.015, pts = []; for (let i = 0; i < 40; i++) { const t = (i * 2 * PI) / 40, s = sin(t), c = cos(t), e = s < 0 ? 0.55 : 0.92; let x = w * Math.sign(c) * Math.abs(c) ** e, y = (s < 0 ? b : a) * Math.sign(s) * Math.abs(s) ** e; if (lado) y = lado > 0 ? max(y, -0.28 * b) : min(y, -0.28 * b); pts.push([x, y, zG + 0.05 + q * (H - 0.05)]); } return pts; }, qs = Array.from({ length: 25 }, (_, i) => 1 - (1 - i / 24) ** 1.5);
      // Lomo y vientre comparten el corte. El vientre mira a la cara opuesta al rótulo principal (+y).
      const voltea = (f) => rota(f, PI);
      pon("nave", "Nave alada, fuselaje", "Nave", "nave", voltea(lofte(qs.map((q) => secc(q, 1)))), "blanco", ex.nave, { rugoso: 0.35 }); pon("vientre", "Nave alada, vientre de protección térmica", "Nave", "nave", voltea(lofte(qs.map((q) => secc(q, -1)))), "teja", ex.nave, { rugoso: 0.8 });
      // Zonas de protección: nariz y bordes de ataque en TUFROC; elevones en el borde de salida.
      const infla = (p, f) => p.map(([x, y, z]) => [x * f, y * f + 0.004, z + 0.004]); pon("nariz", "Nariz de TUFROC", "Nave", "nave", voltea(lofte([0.9, 0.925, 0.95, 0.97, 0.985, 0.995, 1].map((q) => infla(secc(q, 0), 1.03)))), "grafito", ex.nave, { rugoso: 0.6 });
      const franja = (id, nombre, a, b, g1, col) => { const f = []; for (const s of [1, -1]) f.push(...lofte([[0.86 * r, 0.54], [1.62 * r, 0.16], [1.72 * r, 0.05]].map(([x, l]) => { const c = l * H, y = -0.3 * r + (x - 0.7 * r) * 0.12, g = 0.05 * k * (l > 0.1 ? 1 : 0.7) * g1, z = zG + 0.12 * H; return a === null ? [[s * x, y - g, z - 0.035 * H], [s * x, y + g, z - 0.035 * H], [s * x, y + g, z + 0.01 * H], [s * x, y - g, z + 0.01 * H]] : [[s * x, y - g, z + c * a], [s * x, y + g, z + c * a], [s * x, y, z + c * b]]; }))); pon(id, nombre, "Nave", "nave", voltea(f), col, ex.nave, { rugoso: 0.6 }); };
      franja("bordes", "Bordes de ataque de TUFROC", 0.84, 1.015, 1.12, "acero2"); franja("elevones", "Elevones", null, 0, 0.8, "rojo");
      const ala = []; for (const s of [1, -1]) { const p = [[0.7 * r, 0.62], [1.62 * r, 0.16], [1.72 * r, 0.05]].map(([x, l]) => { const z = zG + 0.12 * H, y = -0.3 * r + (x - 0.7 * r) * 0.12, g = 0.05 * k * (l > 0.1 ? 1 : 0.7), c = l * H; return [[s * x, y - g, z], [s * x, y + g, z], [s * x, y + g, z + c * 0.85], [s * x, y, z + c], [s * x, y - g, z + c * 0.85]]; }); ala.push(...lofte(p)); }
      pon("alas", "Alas delta", "Nave", "nave", voltea(ala), "teja", ex.nave, { rugoso: 0.7 });
      const der = []; for (const s of [1, -1]) der.push(...lofte([[1.45, -0.18, 0.2], [1.75, 0.62, 0.1]].map(([x, y, l]) => { const z = zG + 0.1 * H, c = l * H, g = 0.035 * k; return [[s * x * r - g, y * r, z], [s * x * r + g, y * r, z], [s * x * r + g, y * r, z + c * 0.8], [s * x * r, y * r, z + c], [s * x * r - g, y * r, z + c * 0.8]]; })));
      pon("derivas", "Derivas", "Nave", "nave", voltea(der), "rojo", ex.nave, { rugoso: 0.35 });
    }
    const base = patas ? -0.5 * k : 0; return Object.assign(out, { medidas: { ...L, alto: fin, z: { zA, zB, zC, zD, zE, zF, zG }, suelo: base } });
  }
  // Pose y escala para el visor. Acostado: la punta queda a la derecha y el rótulo se lee.
  function pose(ps, acostado) {
    const s = ESCALA, L = ps.medidas.alto, b = ps.medidas.suelo, m = acostado ? ([x, y, z]) => [(z - L / 2) * s, y * s, -x * s] : ([x, y, z]) => [x * s, y * s, (z - b) * s], d = acostado ? ([x, y, z]) => [z * 0.7, y, -x] : (v) => [v[0], v[1], v[2] * 0.7]; return ps.map((p) => ({ ...p, f: p.f.map((t) => t.map(m)), explota: d(p.explota) }));
  }
  const api = { color, ESCALA, piezas, pose, volumen }; if (nodo) module.exports = api; else root.GeometriaJaguar = api;
})(typeof window === "object" ? window : globalThis);
