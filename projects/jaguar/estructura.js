// Estructura del Jaguar R1 y de su nave: pared de cada anillo, cúpulas y masas pieza por pieza. SI.
// Predimensionado con fórmulas publicadas: membrana, flexión de viga libre y pandeo de NASA SP-8007. No es un cálculo por elementos finitos.
(function (root) {
  const nodo = typeof module === "object", C = nodo ? require("./calculo") : root.CalculoJaguar, N = nodo ? require("./nave") : root.NaveJaguar, { g0 } = C, { PI, sqrt, exp, max, min, ceil } = Math;
  const fuentes = {
    sp8007: ["NASA SP-8007 · pandeo de cilindros de pared delgada", "https://ntrs.nasa.gov/citations/19690013955"],
    std5001: ["NASA-STD-5001B · factores de seguridad", "https://standards.nasa.gov/standard/nasa/nasa-std-5001"],
    azom301: ["AZoM · acero inoxidable 301", "https://www.azom.com/article.aspx?ArticleID=960"],
    pared: ["Wikipedia · fabricación del Super Heavy", "https://en.wikipedia.org/wiki/SpaceX_Super_Heavy"],
    presion: ["TechCrunch · prueba de presión del Starship", "https://techcrunch.com/2020/01/29/spacex-succeeds-with-a-key-pressure-test-in-its-starship-program/amp/"],
  };
  const aceros = { cuarto: { nombre: "301, un cuarto de dureza", u: 862e6, y: 514e6 }, medio: { nombre: "301, media dureza", u: 1034e6, y: 758e6 }, duro: { nombre: "301, dureza completa", u: 1276e6, y: 965e6 } };
  const mat = { E: 193e9, rho: 7930, nu: 0.3, acero: "medio" }, alu = { u: 427e6, y: 290e6, rho: 2780, E: 72e9 };
  // HIPÓTESIS de diseño. Presiones manométricas; pared mínima por manejo y soldadura; masas unitarias.
  const hip = { FU: 1.4, FY: 1.0, soldadura: 0.9, p1: 4e5, p2: 4e5, min1: 1.8e-3, min2: 1.2e-3, alfa: 3, anillo: 1.5, largueros: 0.15, uniones: 0.06, TW1: 110, TW2: 55, empuje: 2.55e-4, patas: 0.09, rejillas: 190, espuma: 38, eEspuma: 0.025, resto: 0.004, panel: 280e6, Tgas: 300,  cupula: Math.SQRT1_2 };
  const gamma = (rt) => 1 - 0.901 * (1 - exp(-sqrt(rt) / 16)); // SP-8007, compresión axial
  const critica = (t, r, m = mat) => (gamma(r / t) * m.E * t) / (r * sqrt(3 * (1 - m.nu ** 2)));
  // Refuerzo por presión interior, figura 6 de SP-8007, leída de la curva.
  const dg = [[0.015, 0.022], [0.04, 0.05], [0.1, 0.09], [0.2, 0.13], [0.4, 0.175], [1, 0.22], [2, 0.245], [4, 0.25]], refuerzo = (x) => { if (x <= dg[0][0]) return (dg[0][1] * x) / dg[0][0]; for (let i = 1; i < dg.length; i++) if (x <= dg[i][0]) return dg[i - 1][1] + ((dg[i][1] - dg[i - 1][1]) * Math.log(x / dg[i - 1][0])) / Math.log(dg[i][0] / dg[i - 1][0]); return 0.25; };
  // Compresión por metro que aguanta un cilindro con presión, ecuación 33. La parte favorable de la presión no lleva factor de seguridad.
  const aguanta = (t, r, p) => mat.E * t * t / r * (gamma(r / t) / sqrt(3 * (1 - mat.nu ** 2)) + refuerzo((p / mat.E) * (r / t) ** 2));
  const paredPresion = (p, r, a = aceros[mat.acero]) => max((hip.FU * p * r) / (a.u * hip.soldadura), (hip.FY * p * r) / (a.y * hip.soldadura));
  // La pared es la mayor entre presión, pandeo y mínimo de taller.
  function pared({ p, pmin, r, nl, tmin }) { const th = paredPresion(p, r); let t = max(tmin, th), manda = th > tmin ? "presión" : "mínimo de taller"; for (let i = 0; i < 400 && aguanta(t, r, pmin) < hip.FU * nl - (pmin * r) / 2; i++) { t += 1e-4; manda = "pandeo"; } return { t: ceil(t * 1e4 - 1e-6) / 1e4, manda }; }
  const areaCupula = (r, b = hip.cupula * r) => { let s = 0; for (let i = 0; i < 400; i++) { const f = ((i + 0.5) * PI) / 800; s += 2 * PI * r * Math.cos(f) * sqrt((r * Math.sin(f)) ** 2 + (b * Math.cos(f)) ** 2) * (PI / 800); } return s; };

  function calcula(P, dado) {
    const V = C.vehiculo(P), L = C.medidas(P), r = P.d / 2, A = PI * r * r, g = [], carga = P.nave * 1000, H = P.comb2 === "hidrogeno", o = { orbita: P.orbita, lat: P.lat, gMax: P.gMax }; C.sube(V, carga, P.regreso === "base" ? "base" : P.regreso, o, g);
    if (!g.length) return null; const v1 = g.filter((q) => q.etapa === 1), Q = v1.reduce((a, b) => (b.q > a.q ? b : a)), fin1 = v1.at(-1), twr = (P.n1 * P.empuje * 1000) / g[0].m / g0, x = C.rho.mezcla, y = H ? C.rho.mezclaH : x;
    // Estaciones desde la base de los tanques. Propelente por tanque: masa, densidad, largo.
    const T = [{ id: "ch4", nombre: "Metano", etapa: 1, m: V.e1.prop / (1 + x), rho: C.rho.ch4, L: L.ch4a, p: hip.p1 }, { id: "lox1", nombre: "Oxígeno", etapa: 1, m: (V.e1.prop * x) / (1 + x), rho: C.rho.lox, L: L.loxa, p: hip.p1 }, { id: "comb2", nombre: H ? "Hidrógeno" : "Metano", etapa: 2, m: V.e2.prop / (1 + y), rho: H ? C.rho.lh2 : C.rho.ch4, L: L.comb, p: hip.p2 }, { id: "lox2", nombre: "Oxígeno", etapa: 2, m: (V.e2.prop * y) / (1 + y), rho: C.rho.lox, L: L.loxb, p: hip.p2 }];
    const base = [L.faldon, L.faldon + L.ch4a, L.faldon + L.ch4a + L.loxa + L.inter, L.faldon + L.ch4a + L.loxa + L.inter + L.comb], total = L.total, sobre2 = V.cofia + carga;
    // Fuerza lateral con ángulo de ataque: la nave alada empuja mucho más que una cofia.
    const F = N.forma(P), pend = P.cabeza === "cofia" ? 2 * A * 1.25 : (PI / 2) * (F.envergadura ** 2 / F.S) * F.S, Nl = Q.q * ((hip.alfa * PI) / 180) * pend, momento = (z) => { const s = total - L.punta / 3 - z; return s <= 0 ? 0 : Nl * s * max(0, 1 - s / (total - L.punta / 3)); };
    const casos = [["Despegue", twr, 1, 1, 0, 0], ["Máxima presión del aire", Q.g, max(0, (Q.m - fin1.m) / V.e1.prop), 1, 1, Q.q * A * 0.45], ["Fin de la primera etapa", fin1.g, 0.06, 1, 0.15, 0], ["Fin de la segunda etapa", P.gMax, 0, 0.02, 0, 0]];
    const seca = { e1: V.e1.seca * 0.45, e2: V.e2.seca }, cil = T.map((q, i) => {
      const n = max(1, Math.round(q.L / hip.anillo)), h = q.L / n, an = [];
      for (let j = 0; j < n; j++) {
        const z = base[i] + j * h; let peor = { p: q.p, nl: 0, caso: "" };
        for (const [caso, a, f1, f2, m, D] of casos) {
          if (q.etapa === 1 && caso === "Fin de la segunda etapa") continue; const f = q.etapa === 1 ? f1 : f2, nivel = q.L * 0.96 * f, p = q.p + q.rho * a * g0 * max(0, nivel - j * h);
          const encima = sobre2 + (i < 3 ? T[3].m * f2 : 0) + (i < 2 ? seca.e2 + T[2].m * f2 : 0) + (i === 0 ? T[1].m * f1 : 0) + (q.etapa === 1 ? seca.e1 * (1 - (j * h + base[i]) / (base[1] + L.loxa)) : seca.e2 * 0.4 * (1 - j / n)), nl = (encima * a * g0 + D) / (2 * PI * r) + (m * momento(z)) / (PI * r * r);
          if (p > peor.p) { peor.p = p; peor.caso = caso; } if (nl > peor.nl) { peor.nl = nl; peor.cn = caso; }
        }
        const w = pared({ p: peor.p, pmin: q.p * 0.9, r, nl: peor.nl, tmin: q.etapa === 1 ? hip.min1 : hip.min2 }); an.push({ n: j + 1, z, h, ...w, p: peor.p, nl: peor.nl, caso: w.manda === "pandeo" ? peor.cn : w.manda === "presión" ? peor.caso || "Presión del tanque" : "—", masa: 2 * PI * r * h * w.t * mat.rho });
      }
      return { ...q, anillos: an, masa: an.reduce((a, b) => a + b.masa, 0) };
    });
    // Cúpulas elípticas de proporción √2: sin compresión en el borde. Tensión máxima p·a²/(2·b·t).
    const ac = areaCupula(r), cup = (p, tmin) => { const t = max(tmin, paredPresion(p, r) * (1 / (2 * hip.cupula))); return ceil(t * 1e4 - 1e-6) / 1e4; }, pb = (i) => cil[i].anillos[0].p;
    const cupulas = [["c1", "Cúpula inferior, metano", 1, cup(pb(0), hip.min1)], ["c2", "Cúpula común, metano y oxígeno", 1, cup(pb(1), hip.min1)], ["c3", "Cúpula superior, oxígeno", 1, cup(hip.p1, hip.min1)], ["c4", `Cúpula inferior, ${H ? "hidrógeno" : "metano"}`, 2, cup(pb(2), hip.min2)], ["c5", `Cúpula común, ${H ? "hidrógeno" : "metano"} y oxígeno`, 2, cup(pb(3), hip.min2)], ["c6", "Cúpula superior, oxígeno", 2, cup(hip.p2, hip.min2)]].map(([id, nombre, etapa, t]) => ({ id, nombre, etapa, t, masa: ac * t * mat.rho * (/común/.test(nombre) ? (H && etapa === 2 ? 1.9 : 1.25) : 1.1) }));
    // Secos: faldón, interetapa y adaptador. Sin presión, con largueros: espesor equivalente a 280 MPa de panel reforzado, HIPÓTESIS.
    const seco = (z, enc, a, D, m) => { const nl = (enc * a * g0 + D) / (2 * PI * r) + (m * momento(z)) / (PI * r * r); return ceil(max(1.5e-3, (hip.FU * nl) / hip.panel) * 1e4 - 1e-6) / 1e4; };
    const m2 = V.e2.seca + V.e2.prop + sobre2, tI = max(seco(base[1] + L.loxa, m2, fin1.g, 0, 0.15), seco(base[1] + L.loxa, m2, Q.g, Q.q * A * 0.45, 1)), tF = max(seco(0, g[0].m * 0.96, twr, 0, 0), seco(0, Q.m, Q.g, 0, 0.3)), tA = max(seco(base[3] + L.loxb, sobre2, fin1.g, 0, 0.15), seco(base[3] + L.loxb, sobre2, Q.g, 0, 1)), cs = (t, l) => 2 * PI * r * l * t * mat.rho * 1.25;
    // Al vaciarse, cada tanque queda lleno de su propio gas caliente.
    const gas = (e) => cil.filter((q) => q.etapa === e).reduce((a, q) => a + ((q.p + 101325) * A * q.L) / ((8.314 / (q.rho === C.rho.lox ? 0.032 : q.rho === C.rho.ch4 ? 0.016 : 0.002016)) * hip.Tgas), 0);
    const Fe = P.n1 * P.empuje * 1000, s1 = cil[0].masa + cil[1].masa, s2 = cil[2].masa + cil[3].masa, suma = (e) => cupulas.filter((q) => q.etapa === e).reduce((a, b) => a + b.masa, 0);
    const e1 = [["Anillos de los tanques", s1, 1, "tanques"], ["Cúpulas", suma(1), 1, "cupulas"], ["Largueros y aros", s1 * hip.largueros, 0, "largueros"], ["Bridas, bocas y soldaduras", (s1 + suma(1)) * hip.uniones, 0, "bridas"], ["Faldón de motores", cs(tF, L.faldon), 1, "faldon"], ["Estructura de empuje", hip.empuje * Fe, 0, "empuje"], [`${P.n1} motores TM-1`, Fe / g0 / hip.TW1, 0, "motores"], ["Tuberías y válvulas", 0.0035 * V.e1.prop, 0, "tuberias"], ["Interetapa", cs(tI, L.inter), 1, "inter"], ["Aletas de rejilla y mandos", 4 * hip.rejillas, 0, "rejillas"], ["Electrónica, baterías y cables", 450, 0, "electronica"], ["Gas de presión en los tanques", gas(1), 0, "fluido"], ["Restos de propelente", hip.resto * V.e1.prop, 0, "fluido"]]; { const m = e1.reduce((a, b) => a + b[1], 0); e1.push(["Patas de aterrizaje", (hip.patas * m) / (1 - hip.patas), 0, "patas"]); }
    const Sh = 2 * PI * r * L.comb + 2 * ac, e2 = [["Anillos de los tanques", s2, 1, "tanques"], ["Cúpulas", suma(2), 1, "cupulas"], ["Largueros y aros", s2 * hip.largueros, 0, "largueros"], ["Bridas, bocas y soldaduras", (s2 + suma(2)) * hip.uniones, 0, "bridas"], ["Aislamiento de espuma", H ? Sh * hip.eEspuma * hip.espuma * 1.2 : 0, 1, "espuma"], ["Estructura de empuje", hip.empuje * P.empuje2 * 1000, 0, "empuje"], [`Motor ${H ? "TH-2" : "TM-2"}`, (P.empuje2 * 1000) / g0 / (H ? hip.TW2 : 90), 0, "motores"], ["Tuberías y válvulas", 0.008 * V.e2.prop, 0, "tuberias"], ["Electrónica, baterías y cables", 350, 0, "electronica"], ["Orientación", 250, 0, "orientacion"], ["Gas de presión en los tanques", gas(2), 0, "fluido"], ["Restos de propelente", 0.006 * V.e2.prop, 0, "fluido"]].filter((q) => q[1] > 0);
    const margen = 0.15; for (const l of [e1, e2]) l.push([`Margen de crecimiento, ${margen * 100} %`, l.reduce((a, b) => a + b[1], 0) * margen, 0, "margen"]);
    const S1 = e1.reduce((a, b) => a + b[1], 0), S2 = e2.reduce((a, b) => a + b[1], 0), eps = (s, p) => (s / (s + p)) * 100;
    return { r, L, base, casos, Q, twr, fin1, Nl, cil, cupulas, areaCupula: ac, secos: { interetapa: tI, faldon: tF, adaptador: tA }, adaptador: cs(tA, L.adap), e1, e2, S1, S2, eps1: eps(S1, V.e1.prop), eps2: eps(S2, V.e2.prop), antes: [V.e1.seca, V.e2.seca], perdidaH2: H ? evapora(Sh) : null, momentoMax: Math.max(...cil.flatMap((q) => q.anillos.map((b) => momento(b.z)))) };
  }
  // Hidrógeno que hierve en la torre: espuma de 2,5 cm entre 20 K y el aire. k de espuma y calor latente: valores típicos.
  function evapora(S) { const q = (0.03 * (290 - 20)) / hip.eEspuma, W = q * S; return { W, kgh: (W / 446e3) * 3600 }; }
  // Repite hasta que la masa supuesta y la calculada coinciden.
  function cierra(P) { let Q = { ...P }, E; for (let i = 0; i < 6; i++) { E = calcula(Q); if (!E) return null; const d = Math.abs(E.eps1 - Q.eps1) + Math.abs(E.eps2 - Q.eps2); Q = { ...Q, eps1: E.eps1, eps2: E.eps2 }; if (d < 0.02) break; } return { P: Q, E, carga: C.cargaMaxima(C.vehiculo(Q), P.regreso, Q) * C.ajuste }; }
  /* Nave: aluminio 2024 detrás de las tejas. Cabina a una atmósfera con factor 2, piel mínima de 1,6 mm,
     y raíz de ala con la aceleración máxima del regreso. El resto son fracciones de taller, HIPÓTESIS. */
  function nave(P, R) {
    const F = R.F, r = P.d / 2, a = 0.86 * r, nz = max(R.gm, 3), t = 1.6e-3, tc = max(t, (2 * 101325 * a) / alu.u), lift = (R.m * g0 * nz * hip.FU * F.alas) / F.S / 2, brazo = (1.72 - 0.86) * r * 0.36, M = lift * brazo, alto = 0.05 * P.d / 4 * 2, cuerda = 0.54 * F.L, cabeza = M / (alto * 0.85) / alu.u, tala = max(t, cabeza / (cuerda * 0.5)), Sf = F.mojada - 2 * F.alas, lc = 0.38 * F.L;
    const l = [["Piel del fuselaje", Sf * t * alu.rho, 1], ["Cabina presurizada", (2 * PI * a * lc + 2 * areaCupula(a)) * tc * alu.rho * 1.3, 1], ["Cuadernas", Sf * t * alu.rho * 0.7, 0], ["Largueros y quilla", Sf * t * alu.rho * 0.55, 0], ["Alas", 2 * F.alas * tala * alu.rho * 2.1, 1], ["Derivas", 80, 0], ["Elevones", 70, 0], ["Puertas, escotilla y ventanas", 260, 0], ["Pozos del tren y refuerzos", 230, 0], ["Unión con el cohete", 110, 0]]; l.push(["Remaches, sellos y uniones, 20 %", l.reduce((s, q) => s + q[1], 0) * 0.2, 0]); const m = l.reduce((s, q) => s + q[1], 0);
    return { l, masa: m, supuesta: N.hip.estructura * P.nave * 1000, nz, momentoAla: M, tala, tc, alto };
  }
  // Qué pasa con la carga si cambian las decisiones más inciertas. Cada caso vuelve a cerrar masas y trayectoria.
  const casosAcero = [["Diseño actual", {}, {}], ["Acero 301 a un cuarto de dureza", { acero: "cuarto" }, {}], ["Soldadura con el 70 % de la resistencia", { soldadura: 0.7 }, {}], ["Presión de los tanques a 2,5 bar", { p: 2.5e5 }, {}], ["Cohete de 4,8 m de diámetro", {}, { d: 4.8 }]];
  function alternativas(P) { return casosAcero.map(([n, h, d]) => { const a = { ...hip }, m = mat.acero; if (h.acero) mat.acero = h.acero; if (h.soldadura) hip.soldadura = h.soldadura; if (h.p) hip.p1 = hip.p2 = h.p; try { const c = cierra({ ...P, ...d }); return [n, c?.E.S1 ?? 0, c?.E.S2 ?? 0, c?.carga ?? 0]; } finally { Object.assign(hip, a); mat.acero = m; } }); }
  const contraste = () => ({ publicada: 3.97e-3, calculada: paredPresion(6e5, 4.5), presion: 6, factor: 1.4 });
  const api = { fuentes, aceros, mat, alu, hip, gamma, critica, refuerzo, aguanta, paredPresion, pared, areaCupula, calcula, cierra, alternativas, nave, contraste };
  if (nodo) module.exports = api; else root.EstructuraJaguar = api;
})(typeof window === "object" ? window : globalThis);
