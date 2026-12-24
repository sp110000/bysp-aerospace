// Estudio de masas y actuaciones de un lanzador de dos etapas. SI.
// Masa puntual en un plano, Tierra esférica, resistencia y empuje según la altitud.
// Es análisis de concepto: no contiene guiado, control ni diseño de motores.
(function (root) {
  const R = typeof module === "object" ? require("./registro") : root.RegistroJaguar, g0 = 9.80665, Re = 6371000, mu = 3.986004e14, wT = 7.2921e-5;
  // Atmósfera estándar de 1976 hasta 86 km y exponencial por encima.
  const capas = [[0, 288.15, -0.0065, 101325], [11000, 216.65, 0, 22632.1], [20000, 216.65, 0.001, 5474.89], [32000, 228.65, 0.0028, 868.02], [47000, 270.65, 0, 110.91], [51000, 270.65, -0.0028, 66.94], [71000, 214.65, -0.002, 3.956]];
  function aire(z) {
    if (z > 86000) { const rho = 6.958e-6 * Math.exp(-(z - 86000) / 6500); return { p: rho * 287 * 187, rho, a: 274 }; }
    const h = (Re * Math.max(0, z)) / (Re + Math.max(0, z)); let c = capas[0]; for (const q of capas) if (h >= q[0]) c = q;
    const T = c[1] + c[2] * (h - c[0]), p = c[2] ? c[3] * (T / c[1]) ** (-g0 / (287.053 * c[2])) : c[3] * Math.exp((-g0 * (h - c[0])) / (287.053 * c[1])); return { p, rho: p / (287.053 * T), a: Math.sqrt(1.4 * 287.053 * T) };
  }
  // Coeficiente de resistencia de un cuerpo esbelto según Mach: curva típica, HIPÓTESIS.
  const cdM = [[0, 0.3], [0.8, 0.32], [1.05, 0.55], [1.4, 0.52], [2, 0.42], [3, 0.32], [5, 0.25], [10, 0.22]];
  const cd = (M) => { for (let i = 1; i < cdM.length; i++) if (M <= cdM[i][0]) { const [a, b] = [cdM[i - 1], cdM[i]]; return a[1] + ((b[1] - a[1]) * (M - a[0])) / (b[0] - a[0]); } return 0.22; };

  // Etapas a partir de los parámetros de la página.
  function vehiculo(P) {
    const e = (prop, eps) => ({ prop: prop * 1000, seca: (prop * 1000 * eps) / (100 - eps) });
    return { d: P.d, e1: { ...e(P.prop1, P.eps1), n: P.n1, F: P.empuje * 1000, ispSL: P.ispSL, ispV: P.ispV }, e2: { ...e(P.prop2, P.eps2), F: P.empuje2 * 1000, ispV: P.isp2 }, cofia: P.cofia * 1000 };
  }
  /* Regreso de la primera etapa. Velocidades de frenado: HIPÓTESIS, elegidas para reproducir la carga
     publicada del Falcon 9 con aterrizaje en barco. El regreso a la base anula además la velocidad horizontal. */
  const freno = { entrada: 1750, aterrizaje: 900, vuelta: 1.15 };
  // Carga desechable publicada del Falcon 9 entre la que da este modelo: corrige su optimismo.
  const ajuste = 0.9125;
  const reserva = (e, regreso, vx) => { if (regreso === "desechable") return 0; const dv = freno.entrada * (regreso === "base" ? 0.6 : 1) + freno.aterrizaje + (regreso === "base" ? freno.vuelta * vx + 200 : 0); return Math.min(e.prop * 0.6, e.seca * (Math.exp(dv / (e.ispV * 0.96 * g0)) - 1)); };

  // Integra la subida. ang: inclinación del giro inicial. A partir de ahí la primera etapa sigue su velocidad.
  // La segunda reparte su empuje para cerrar altura y velocidad en la órbita (problema de contorno clásico).
  const suma = (s, k, h) => s.map((x, i) => x + k[i] * h);
  function primera(V, carga, ang, resv, { lat = 28.5, gMax = 4 } = {}, guarda = null) {
    const A = (Math.PI * V.d ** 2) / 4, e = V.e1, rot = wT * Re * Math.cos((lat * Math.PI) / 180), mV = (e.n * e.F) / (e.ispSL * g0), Fv = mV * e.ispV * g0, Ae = (Fv - e.n * e.F) / 101325, fin = e.seca + resv + V.e2.seca + V.e2.prop + V.cofia + carga;
    // Estado: altura, distancia angular, velocidad radial, velocidad horizontal relativa al suelo, masa.
    let s = [0, 0, 0, 0, e.seca + e.prop + V.e2.seca + V.e2.prop + V.cofia + carga], t = 0, qm = 0, tq = 0, gm = 0, per = { gravedad: 0, resistencia: 0 }; const dt = 0.5, m0 = s[4];
    const f = (q, t) => {
      const [h, , vr, vt, m] = q, a = aire(h), v = Math.hypot(vr, vt), D = 0.5 * a.rho * v * v * A * cd(v / a.a), T0 = Fv - a.p * Ae, k = Math.min(1, (gMax * m * g0 + D) / T0), T = T0 * k, r = Re + h, u = vt + rot;
      let cx, cz; if (v < 55) { cx = 0; cz = 1; } else if (v < 90) { const i = ang * Math.min(1, (v - 55) / 20); cx = Math.sin(i); cz = Math.cos(i); } else { cx = vt / v; cz = vr / v; }
      const dx = v > 1 ? vt / v : 0, dz = v > 1 ? vr / v : 1; return [vr, vt / r, (T * cz - D * dz) / m - mu / r ** 2 + (u * u) / r, (T * cx - D * dx) / m - (vr * u) / r, -mV * k, D, T];
    };
    if (e.n * e.F < 1.05 * m0 * g0) return { falla: "El empuje no levanta el cohete", m0, twr: (e.n * e.F) / m0 / g0 };
    while (s[4] > fin && t < 600) {
      const k1 = f(s, t); let h = dt; if (s[4] + k1[4] * dt < fin) h = (s[4] - fin) / -k1[4] + 1e-6;
      const k2 = f(suma(s, k1, h / 2), t), k3 = f(suma(s, k2, h / 2), t), k4 = f(suma(s, k3, h), t), v = Math.hypot(s[2], s[3]), q = 0.5 * aire(s[0]).rho * v * v; if (q > qm) { qm = q; tq = t; } const gg = (k1[6] - k1[5]) / s[4] / g0; gm = Math.max(gm, gg);
      if (guarda) guarda.push({ t, h: s[0], x: s[1] * Re, v, g: gg, q, m: s[4], etapa: 1 });
      per.gravedad += (g0 * s[2] * h) / Math.max(1, v); per.resistencia += (k1[5] / s[4]) * h;
      s = s.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); t += h; if (s[0] < -1) return { falla: "No gana altura", m0, twr: (e.n * e.F) / m0 / g0 };
    }
    return { s, t, m0, twr: (e.n * e.F) / m0 / g0, qMax: qm, tQ: tq, gMax: gm, rot, perdidas: per };
  }
  function segunda(V, carga, p, orb, { gMax = 4, tCofia = 195 } = {}, guarda = null) {
    const e = V.e2, c = e.ispV * g0, md = e.F / c, rf = Re + orb, vf = Math.sqrt(mu / rf);
    // Tangente lineal: tan θ = a − b·t. Se buscan a y b para llegar a la altura con velocidad vertical nula.
    const vuela = (a, b, g) => {
      let s = [p.s[0], p.s[1], p.s[2], p.s[3] + p.rot, e.seca + e.prop + carga + V.cofia], t = 0, cof = true; const dt = 2, T0 = p.t + 8;
      const f = (q, tt) => { const r = Re + q[0], m = q[4], th = tt < 8 ? null : Math.atan(a - b * (tt - 8)), k = th === null ? 0 : Math.min(1, (gMax * m * g0) / e.F), T = e.F * k; return [q[2], q[3] / r, (th === null ? 0 : (T * Math.sin(th)) / m) - mu / r ** 2 + q[3] ** 2 / r, (th === null ? 0 : (T * Math.cos(th)) / m) - (q[2] * q[3]) / r, th === null ? 0 : -md * k]; };
      for (let i = 0; i < 900; i++) {
        if (cof && p.t + t > tCofia && s[0] > 100000) { s[4] -= V.cofia; cof = false; }
        const k1 = f(s, t); let h = t < 8 ? Math.min(dt, 8 - t) || dt : dt; if (t >= 8 && s[3] + k1[3] * h >= vf) h = (vf - s[3]) / k1[3];
        const k2 = f(suma(s, k1, h / 2), t + h / 2), k3 = f(suma(s, k2, h / 2), t + h / 2), k4 = f(suma(s, k3, h), t + h); if (g) g.push({ t: p.t + t, h: s[0], x: s[1] * Re, v: Math.hypot(s[2], s[3]) - p.rot, g: t < 8 ? 0 : Math.min(gMax, e.F / s[4] / g0), q: 0, m: s[4], etapa: 2 });
        s = s.map((x, j) => x + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); t += h;
        if (s[3] >= vf - 0.01) break; if (s[4] < 0.35 * (e.seca + carga) || s[0] < 20000) return { malo: true, h: s[0], vr: s[2], s, t };
      }
      if (cof) s[4] -= V.cofia; return { h: s[0], vr: s[2], s, t };
    };
    let mejor = null;
    for (const a0 of [0.5, 0.9, 0.25]) {
      let a = a0, b = a0 / 400; for (let i = 0; i < 25; i++) {
        const o = vuela(a, b); const F = [(o.h - orb) / 1000, o.vr]; if (!o.malo && Math.abs(F[0]) < 0.3 && Math.abs(F[1]) < 0.5) { mejor = { a, b, o }; break; }
        const da = 1e-3, db = 1e-6, oa = vuela(a + da, b), ob = vuela(a, b + db), J = [[(oa.h - o.h) / 1000 / da, (ob.h - o.h) / 1000 / db], [(oa.vr - o.vr) / da, (ob.vr - o.vr) / db]], d = J[0][0] * J[1][1] - J[0][1] * J[1][0]; if (!Number.isFinite(d) || Math.abs(d) < 1e-12) break;
        let x = (F[0] * J[1][1] - F[1] * J[0][1]) / d, y = (J[0][0] * F[1] - J[1][0] * F[0]) / d; const l = Math.max(1, Math.abs(x) / 0.3, Math.abs(y) / 0.0015); a -= x / l; b -= y / l;
      }
      if (mejor) break;
    }
    if (!mejor) return null; if (guarda) vuela(mejor.a, mejor.b, guarda);
    return { sobra: mejor.o.s[4] - e.seca - carga, t: p.t + mejor.o.t, x: mejor.o.s[1] * Re };
  }
  // Propelente que sobra al llegar a la órbita, con el mejor giro inicial.
  function sube(V, carga, regreso, o, guarda) {
    const orb = o.orbita * 1000; let resv = reserva(V.e1, regreso, 1500);
    const prueba = (ang) => { let p; for (let i = 0; i < 2; i++) { p = primera(V, carga, ang, resv, o); if (p.falla) return { falla: p.falla, p, sobra: -1e9 }; const n = reserva(V.e1, regreso, p.s[3]); if (Math.abs(n - resv) < 50) break; resv = n; } const q = p.s[0] > 25000 ? segunda(V, carga, p, orb, o) : null; return { ang, p, q, sobra: q ? q.sobra : -1e9, resv }; };
    let m = null; for (let a = 0.02; a <= 0.4; a += 0.03) { const r = prueba(a); if (!m || r.sobra > m.sobra) m = r; } if (m.sobra < -1e8) return m;
    for (let d = 0.015; d > 0.001; d /= 2) for (const a of [m.ang - d, m.ang + d]) { const r = prueba(a); if (r.sobra > m.sobra) m = r; }
    if (guarda) { primera(V, carga, m.ang, m.resv, o, guarda); segunda(V, carga, m.p, orb, o, guarda); }
    return m;
  }
  // Carga máxima en órbita: la que agota el propelente con una reserva del 1 % de la segunda etapa.
  function cargaMaxima(V, regreso, o) {
    const res = 0.01 * V.e2.prop, f = (c) => { const r = sube(V, c, regreso, o); return r.sobra - res; }; let a = 0, fa = f(0); if (fa < 0) return 0;
    let b = V.e2.seca * 2 + 0.03 * V.e2.prop, fb = f(b); for (let i = 0; fb > 0 && i < 12; i++) { a = b; fa = fb; b *= 1.6; fb = f(b); }
    for (let i = 0; i < 9 && b - a > 60; i++) { let c = fb < -1e8 ? (a + b) / 2 : a + ((b - a) * fa) / (fa - fb); c = Math.min(b - (b - a) * 0.05, Math.max(a + (b - a) * 0.05, c)); const y = f(c); y > 0 ? ((a = c), (fa = y)) : ((b = c), (fb = y)); } return a;
  }
  /* Salto vertical con la primera etapa sola: propelente para que la nave llegue al apogeo pedido
     y la etapa vuelva al mismo sitio. Enciende los motores justos. */
  function salto(V, carga, apogeo, regreso, gMax) {
    const e = V.e1, A = (Math.PI * V.d ** 2) / 4, resv = regreso === "desechable" ? 0 : e.seca * (Math.exp(freno.aterrizaje / (e.ispSL * g0)) - 1), fijo = e.seca + resv + V.cofia + carga;
    const vuela = (prop, g) => {
      const m0 = fijo + prop, n = Math.min(e.n, Math.ceil((1.35 * m0 * g0) / e.F)), Fs = n * e.F, md = Fs / (e.ispSL * g0), Fv = md * e.ispV * g0; if (Fs < 1.05 * m0 * g0) return { h: -1, n };
      let h = 0, v = 0, m = m0, t = 0, corte = null, gm = 0, sin = 0; const dt = 0.1;
      while (t < 900) {
        const a = aire(h), D = 0.5 * a.rho * v * Math.abs(v) * A * cd(Math.abs(v) / a.a), T0 = Fv - (a.p / 101325) * (Fv - Fs), k = m > fijo ? Math.min(1, (gMax * m * g0 + D) / T0) : 0, gg = (T0 * k - D) / m / g0;
        if (!k && corte === null) corte = { t, h, v }; gm = Math.max(gm, gg); if (!k && Math.abs(gg) < 0.02) sin += 2 * dt; if (g && Math.round(t * 10) % 20 === 0) g.push({ t, h, x: 0, v, g: gg, q: 0.5 * a.rho * v * v, m, etapa: 1 });
        v += (gg * g0 - mu / (Re + h) ** 2) * dt; h += v * dt; m = Math.max(fijo, m - md * k * dt); t += dt; if (v <= 0) break;
      }
      return { h, t, corte, gm, sin, n, m0, twr: Fs / m0 / g0 };
    };
    let a = 0, b = e.prop - resv; if (b <= 0 || vuela(b).h < apogeo) return null; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; vuela(c).h < apogeo ? (a = c) : (b = c); }
    const g = []; const r = vuela(b, g); return { ...r, prop: b + resv, resv, g };
  }
  // Longitudes a partir del volumen de propelente. Densidades de punto de ebullición; mezclas 3,6 (Raptor) y 5,88 (RL10).
  const rho = { lox: 1141, ch4: 423, lh2: 70.8, mezcla: 3.6, mezclaH: 5.88 };
  function medidas(P) {
    const A = (Math.PI * P.d ** 2) / 4, t = (kg, f, r) => ((kg * f) / r) * 1.04 / A, x = rho.mezcla, fo = x / (1 + x), ff = 1 / (1 + x), k = P.d, H = P.comb2 === "hidrogeno", y = H ? rho.mezclaH : x;
    const L = { faldon: 0.55 * k, ch4a: t(P.prop1 * 1000, ff, rho.ch4), loxa: t(P.prop1 * 1000, fo, rho.lox), inter: 1.85 * k, comb: t(P.prop2 * 1000, 1 / (1 + y), H ? rho.lh2 : rho.ch4), loxb: t(P.prop2 * 1000, y / (1 + y), rho.lox), adap: 0.35 * k, punta: P.cabeza === "cofia" ? 3 * k : 2.6 * k };
    return { ...L, total: Object.values(L).reduce((a, b) => a + b, 0) };
  }
  // Todo lo que muestra la página.
  function todo(P) {
    const V = vehiculo(P), carga = P.nave * 1000, o = { orbita: P.orbita, lat: P.lat, gMax: P.gMax }, L = medidas(P), X = { V, L, total: V.e1.prop + V.e1.seca + V.e2.prop + V.e2.seca + V.cofia + carga };
    X.un = (P.empuje * 1000 * 0.57) / (V.e1.seca * g0); X.esbeltez = L.total / P.d; X.twr = (P.n1 * P.empuje * 1000) / X.total / g0;
    if (P.mision === "orbita") {
      X.carga = Object.fromEntries(["desechable", "barco", "base"].map((r) => [r, cargaMaxima(V, r, o) * ajuste])); X.max = X.carga[P.regreso]; X.g = []; X.r = sube(V, carga, P.regreso, o, X.g); X.llega = X.max >= carga; X.fraccion = X.max / (X.total - carga + X.max); X.porKg = (V.e1.prop + V.e2.prop) / X.max; if (X.r.sobra < -1e8) { X.g = []; X.falla = X.r.falla ?? "No llega a la órbita"; }
    } else { const s = salto(V, carga, P.mision === "espacio" ? 100000 : 40000, P.regreso, Math.min(P.gMax, 3)); X.s = s; X.g = s?.g ?? []; X.llega = !!s; X.total = s?.m0 + 0 || X.total; X.twr = s?.twr ?? X.twr; if (!s) X.falla = "No llega a esa altura"; }
    return X;
  }
  // Barrido del reparto de propelente entre etapas con el mismo total.
  function reparto(P) { const t = P.prop1 + P.prop2; return [0.1, 0.13, 0.16, 0.19, 0.22, 0.26, 0.3].map((f) => ({ f, prop2: t * f, carga: cargaMaxima(vehiculo({ ...P, prop1: t * (1 - f), prop2: t * f }), P.regreso, P) * ajuste })); }
  // Cuánto cambia la carga al mejorar cada cosa.
  const palancas = [["Impulso de las dos etapas +10 s", (P) => ({ ispSL: P.ispSL + 10, ispV: P.ispV + 10, isp2: P.isp2 + 10 })], ["Primera etapa 10 % más liviana", (P) => ({ eps1: P.eps1 * 0.9 })], ["Segunda etapa 10 % más liviana", (P) => ({ eps2: P.eps2 * 0.9 })], ["Empuje total +10 %", (P) => ({ empuje: P.empuje * 1.1, empuje2: P.empuje2 * 1.1 })], ["Diámetro 10 % menor", (P) => ({ d: P.d * 0.9 })]];
  const sensibilidad = (P, base) => palancas.map(([t, f]) => [t, cargaMaxima(vehiculo({ ...P, ...f(P) }), P.regreso, P) * ajuste - base]);
  // Carga del Jaguar al adoptar cada idea de un competidor.
  const ideas = (P) => R.ideas.map(([t, d, nota, k]) => [t, cargaMaxima(vehiculo({ ...P, ...d }), P.regreso, P) * ajuste, nota, k]);
  // Contraste con el Falcon 9 publicado.
  function contraste() {
    const F = R.falcon, o = { orbita: 200, lat: 28.5, gMax: 4 }, m = Object.fromEntries(["desechable", "barco"].map((r) => [r, cargaMaxima(F, r, o)])), r = sube(F, F.publicado.barco, "barco", o); return { ...m, corte1: r.p.t, corte2: r.q.t, tQ: r.p.tQ };
  }
  const api = { ajuste, salto, rho, medidas, todo, reparto, sensibilidad, ideas, contraste,  aire, cd, vehiculo, freno, reserva, primera, segunda, sube, cargaMaxima, g0, Re, mu };
  if (typeof module === "object") module.exports = api; else root.CalculoJaguar = api;
})(typeof window === "object" ? window : globalThis);
