// Física preliminar del Cóndor S1. SI interno: m, kg, N, W, s. Sin CFD.
// Cada función indica su modelo. Los límites están en docs/condor/MEMORIA.md.
(function (root) {
  const nodo = typeof module === "object",
    R = nodo ? require("./registro") : root.RegistroCondor,
    M = nodo ? require("./materiales") : root.MaterialesCondor,
    X = nodo ? require("./polares") : root.PolaresCondor,
    { H } = R,
    g = 9.80665,
    rad = Math.PI / 180;

  // ---- Atmósfera estándar ISA, tropósfera, con desviación de temperatura ----
  function aire(h, dT = 0) {
    const T0 = 288.15 - 0.0065 * h,
      p = 101325 * (T0 / 288.15) ** 5.25588,
      T = T0 + dT,
      rho = p / (287.053 * T),
      mu = (1.458e-6 * T ** 1.5) / (T + 110.4);
    return { T, p, rho, mu };
  }

  // ---- Geometría en planta y posiciones, m desde la proa ----
  function planta(P) {
    const cr = (2 * P.S) / (P.b * (1 + P.estrecha)),
      ct = cr * P.estrecha,
      cma = ((2 / 3) * cr * (1 + P.estrecha + P.estrecha ** 2)) / (1 + P.estrecha),
      s = P.b / 2,
      k = P.largo / 8,
      xAla = 2.2 * k,
      cuerda = (y) => cr + ((ct - cr) * Math.abs(y)) / s,
      // Eje principal recto al 30 % de la cuerda.
      borde = (y) => xAla + 0.3 * (cr - cuerda(y)),
      yCma = ((s / 3) * (1 + 2 * P.estrecha)) / (1 + P.estrecha),
      Sh = 0.105 * P.S,
      Sv = 0.062 * P.S,
      bh = Math.sqrt(5.2 * Sh),
      ch = Sh / bh,
      hv = Math.sqrt(1.6 * Sv),
      cv = Sv / hv,
      xh = P.largo - 1.35 * k;
    return {
      cr, ct, cma, s, k, xAla, cuerda, borde, yCma, AR: P.b ** 2 / P.S, xCA: borde(yCma) + 0.25 * cma,
      Sh, Sv, bh, ch, hv, cv, xh, xv: xh, tubo: [xAla + 0.55 * cr, P.largo - 0.42 * k],
      gondola: 3.9 * k, ancho: 0.62, alto: 0.84,
    };
  }

  // ---- Línea sustentadora de Prandtl, ala sin torsión ----
  const memoria = new Map();
  function ala(AR, estrecha, a0 = 2 * Math.PI) {
    const clave = AR.toFixed(4) + "/" + estrecha;
    if (memoria.has(clave)) return memoria.get(clave);
    const n = 24,
      cmed = 1 / AR, // en envergaduras
      cr = (2 * cmed) / (1 + estrecha),
      A = [],
      th = Array.from({ length: n }, (_, i) => ((i + 1) * Math.PI) / (2 * n));
    for (const t of th) {
      const c = cr * (1 - (1 - estrecha) * Math.abs(Math.cos(t))),
        mu = (c * a0) / 4;
      A.push([...th.map((_, j) => { const m = 2 * j + 1; return Math.sin(m * t) * (m * mu + Math.sin(t)); }), mu * Math.sin(t)]);
    }
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      for (let r = 0; r < n; r++)
        if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; }
    }
    const a = A.map((f, i) => f[n] / f[i]),
      delta = a.slice(1).reduce((q, x, i) => q + (2 * i + 3) * (x / a[0]) ** 2, 0),
      // Circulación relativa en eta = y/s: carga por unidad de envergadura.
      carga = (eta) => { const t = Math.acos(Math.min(1, Math.abs(eta))); return a.reduce((q, x, i) => q + (x / a[0]) * Math.sin((2 * i + 1) * t), 0); },
      r = { e: 1 / (1 + delta), pendiente: Math.PI * AR * a[0], carga };
    if (memoria.size > 400) memoria.clear();
    memoria.set(clave, r);
    return r;
  }

  // ---- Polar 2D de XFOIL interpolada en CL y Reynolds ----
  const mezcla = (a, b, t) => a + (b - a) * t;
  function perfil(caso, cl, re) {
    const l = X.casos[caso],
      cd = (p) => {
        const q = p.puntos;
        let i = 1;
        while (i < q.length - 1 && q[i][1] < cl) i++;
        const t = Math.max(0, (cl - q[i - 1][1]) / Math.max(1e-6, q[i][1] - q[i - 1][1]));
        return mezcla(q[i - 1][2], q[i][2], Math.min(t, 1));
      };
    const r = Math.min(Math.max(re, l[0].re), l.at(-1).re),
      i = r <= l[1].re ? 0 : 1;
    return mezcla(cd(l[i]), cd(l[i + 1]), Math.log(r / l[i].re) / Math.log(l[i + 1].re / l[i].re));
  }
  const clMax2D = (re) => {
    const l = X.casos.forzada, c = l.map((p) => Math.max(...p.puntos.map((q) => q[1]))),
      r = Math.min(Math.max(re, l[0].re), l.at(-1).re), i = r <= l[1].re ? 0 : 1;
    return mezcla(c[i], c[i + 1], (r - l[i].re) / (l[i + 1].re - l[i].re));
  };
  const placa = (re) => 0.455 / Math.log10(Math.max(re, 5e4)) ** 2.58;

  // ---- Superficies mojadas. Góndola: elipse por estaciones, igual que el modelo 3D ----
  const estaciones = [[0, 0.015, 0.015, 0], [0.06, 0.15, 0.17, 0.01], [0.16, 0.36, 0.4, 0.04], [0.3, 0.56, 0.66, 0.1], [0.43, 0.62, 0.82, 0.16], [0.55, 0.6, 0.84, 0.2], [0.67, 0.5, 0.78, 0.26], [0.8, 0.36, 0.62, 0.34], [0.92, 0.21, 0.36, 0.45], [1, 0.17, 0.17, 0.51]]; // [fracción, ancho, alto, elevación del eje]
  function superficies(P, G = planta(P)) {
    let gondola = 0;
    for (let i = 1; i < estaciones.length; i++) {
      const [x0, a0, h0] = estaciones[i - 1], [x1, a1, h1] = estaciones[i],
        per = (a, h) => { const p = a / 2, q = h / 2; return Math.PI * (3 * (p + q) - Math.sqrt((3 * p + q) * (p + 3 * q))); };
      gondola += ((per(a0, h0) + per(a1, h1)) / 2) * Math.hypot((x1 - x0) * G.gondola, (a1 - a0) / 2);
    }
    const Lt = G.tubo[1] - G.tubo[0], tubo = Math.PI * 0.145 * Lt, cupula = 0.27 * gondola;
    return { ala: 2.06 * (P.S - G.cr * 0.3), gondola, cupula, tubo, Lt, cola: 2.04 * (G.Sh + G.Sv) };
  }

  // Células enteras de 125 mm con junta de 2,5 mm. Se colocan por columnas, sin cortar ninguna.
  // Quedan libres el borde de ataque, los alerones (fuera del 62 % de la semienvergadura) y el timón.
  const lado = 0.125, paso = 0.1275, alabeo = [0.62, 0.97], charnela = 0.78;
  function celdas(P, G = planta(P)) {
    const l = [], pide = Math.round(P.solar / (R.celda.wp / (R.celda.ef * 1000)));
    for (let y = 0.36; y + lado < G.s * 0.975; y += paso) {
      const c = G.cuerda(y + lado), fin = (y + lado > alabeo[0] * G.s ? charnela - 0.01 : 0.95) * c, ini = 0.035 * c,
        n = Math.floor((fin - ini + paso - lado) / paso), hueco = (fin - ini - n * paso) / 2;
      for (let i = 0; i < n; i++) l.push(["ala", y, 0.3 * G.cuerda(y + lado / 2) - 0.3 * c + ini + hueco + i * paso]);
    }
    const nc = Math.floor((0.66 * G.ch - 0.03) / paso);
    for (let y = 0.02; y + lado < G.bh / 2 - 0.06; y += paso) for (let i = 0; i < nc; i++) l.push(["cola", y, 0.04 + i * paso]);
    return { caben: 2 * l.length, puestas: Math.min(2 * l.length, 2 * Math.round(pide / 2)), pide, lista: l, area: R.celda.wp / (R.celda.ef * 1000) };
  }

  // ---- Resistencia por componentes ----
  function vuelo(P, m, V, A, G = planta(P)) {
    const q = 0.5 * A.rho * V * V, W = m * g, CL = W / (q * P.S),
      re = (l) => (A.rho * V * l) / A.mu,
      L = ala(G.AR, P.estrecha), w = superficies(P, G),
      f = P.forzada / 100,
      cdp = mezcla(perfil("limpia", CL, re(P.S / P.b)), perfil("forzada", CL, re(P.S / P.b)), f),
      fin = G.gondola / 0.8,
      CD = {
        perfil: cdp,
        inducida: CL ** 2 / (Math.PI * G.AR * L.e * 0.97),
        gondola: (placa(re(G.gondola)) * (1 + 60 / fin ** 3 + fin / 400) * 1.15 * w.gondola) / P.S,
        tubo: (placa(re(w.Lt)) * 1.05 * w.tubo) / P.S,
        cola: (placa(re((G.ch + G.cv) / 2)) * 1.25 * 1.05 * w.cola) / P.S,
        tren: 0.012 / P.S,
      };
    CD.varios = 0.08 * (CD.perfil + CD.gondola + CD.tubo + CD.cola + CD.tren);
    const total = Object.values(CD).reduce((a, b) => a + b),
      D = q * P.S * total;
    return { V, CL, CD, total, D, LD: W / D, caida: (D * V) / W, potencia: D * V, q };
  }
  const clAvion = (P, A, V, G) => 0.9 * clMax2D((A.rho * V * P.S) / P.b / A.mu);
  function perdida(P, m, A, G = planta(P)) {
    let V = 15;
    for (let i = 0; i < 12; i++) V = Math.sqrt((2 * m * g) / (A.rho * P.S * clAvion(P, A, V, G)));
    return V;
  }
  function polar(P, m, A, G = planta(P)) {
    const Vs = perdida(P, m, A, G), puntos = [];
    for (let V = 1.05 * Vs; V < Math.max(45, 2.6 * Vs); V += 0.25) puntos.push(vuelo(P, m, V, A, G));
    const mejor = puntos.reduce((a, b) => (b.LD > a.LD ? b : a)), minima = puntos.reduce((a, b) => (b.caida < a.caida ? b : a));
    return { Vs, puntos, mejor, minima };
  }

  // ---- Masas ----
  function solar(P) {
    const c = celdas(P);
    return { celdas: c.puestas, caben: c.caben, area: c.puestas * c.area, kWp: (c.puestas * R.celda.wp) / 1000, areaCelda: c.area };
  }
  const bateria = (P) => { const n = Math.ceil((P.bateria * 1000) / R.acum.wh); return { celdas: n, masaCeldas: (n * R.acum.g) / 1000, masa: (n * R.acum.g * H.paquete) / 1000, potencia: n * R.acum.a * R.acum.v }; };

  const nLimite = 5.3, factor = 1.5;
  // Reducción aplicada al larguero por dispersión, agujeros, fatiga y defectos: hipótesis.
  function larguero(P, m, mAla, G, n = nLimite) {
    const telaA = M.ver("carbonoTela"), admT = telaA.cortante * H.reduccion * 1e6;
    const L = ala(G.AR, P.estrecha), N = 200, dy = G.s / N, ud = M.ver("carbonoUD"),
      adm = ud.compresionHC * H.reduccion * 1e6,
      et = Array.from({ length: N }, (_, i) => (i + 0.5) / N),
      suma = et.reduce((a, e) => a + L.carga(e), 0) * dy, sumC = P.S / 2,
      q = et.map((e) => (n * m * g * L.carga(e)) / (2 * suma) - (n * mAla * g * G.cuerda(e * G.s)) / (2 * sumC)),
      est = [];
    let V = 0, Mf = 0;
    for (let i = N - 1; i >= 0; i--) {
      Mf += V * dy + (q[i] * dy * dy) / 2;
      V += q[i] * dy;
      const y = i * dy, c = G.cuerda(y), h = 0.15 * c - 0.02, ancho = 0.075 * c,
        minimo = 2 * ud.capa * 1e-3 * ancho,
        area = Math.max(minimo, (factor * Mf) / (h * adm));
      est.unshift({ y, c, h, V, M: Mf, area, ancho, capasAlma: Math.max(2, Math.ceil((factor * V) / (h * telaA.capa * 1e-3 * admT))), t: area / ancho, sigma: Mf / (h * area) });
    }
    const vol = est.reduce((a, e) => a + 2 * e.area * dy, 0) * 2;
    // Flecha a 1 g y a carga límite: viga con los dos cordones. Las pieles ±45 aportan poco y no se cuentan.
    let giro = 0, flecha = 0;
    for (const e of est) { const EI = ud.Ec * 1e9 * e.area * e.h ** 2 / 2; flecha += giro * dy; giro += (e.M / EI) * dy; }
    const almaKg = 2 * est.reduce((a, e) => a + e.h * dy * (e.capasAlma * telaA.capa * 1e-3 * telaA.densidad + 0.5), 0);
    return { est, masa: vol * ud.densidad, alma: almaKg, flechaLimite: flecha, flecha1g: flecha / n, adm, dy, n };
  }

  // Espesor de la pared del tubo de cola para el momento de la cola a carga límite.
  function tubo(P, m, G, w) {
    const A = aire(0), Va = perdida(P, m, A, G) * Math.sqrt(nLimite), q = 0.5 * A.rho * Va ** 2,
      F = Math.max(q * G.Sh * 0.9, q * G.Sv * 0.9), brazo = G.xh - G.tubo[0],
      M_ = Math.hypot(F * brazo, 0.35 * F * brazo), r = 0.085,
      adm = 474e6 * H.reduccion, t = Math.max(1.09e-3, (factor * M_) / (Math.PI * r * r * adm));
    return { M: M_, t, sigma: M_ / (Math.PI * r * r * t), adm, r, masa: w.tubo * t * 1502, Va };
  }

  // Jaula del S1-T: nudos y barras. [x, y, z] en m desde la proa, z desde el eje de la proa.
  // Los tubos grandes se eligen para que no pandeen con `carga` (N) por barra.
  function jaula(P, G = planta(P), carga = 0) {
    for (const s of ["5/8", "3/4", "7/8", "1"]) { const j = jaulaCon(P, G, s); if (j.euler >= carga * factor || s === "1") return { ...j, carga }; }
  }
  function jaulaCon(P, G, S8) {
    const k = G.k, xL = G.xAla + 0.3 * G.cr, xs = [0.75 * k, 1.35 * k, xL, xL + 0.55 * G.cr],
      n = [], b = [], tope = [0.12, 0.12, 1, 1];
    // Los nudos van dentro del carenado: elipse de cada estación reducida al 88 %.
    xs.forEach((x, i) => {
      const u = x / G.gondola, j = Math.max(1, estaciones.findIndex((e) => e[0] >= u)), t = (u - estaciones[j - 1][0]) / (estaciones[j][0] - estaciones[j - 1][0]),
        [a, h, z] = [1, 2, 3].map((q) => mezcla(estaciones[j - 1][q], estaciones[j][q], t)), q = (ang) => [0.44 * a * Math.cos(ang), z + 0.44 * h * Math.sin(ang)], b = q(-0.85), c = q(tope[i]);
      n.push([x, b[0], b[1]], [x, -b[0], b[1]], [x, c[0], c[1]], [x, -c[0], c[1]]);
    });
    const u = (i, j, s) => b.push([i, j, s]);
    for (let i = 0; i < 4; i++) {
      const a = 4 * i; u(a, a + 1, "1/2"); u(a + 2, a + 3, "1/2"); u(a, a + 2, S8); u(a + 1, a + 3, S8);
      if (i) { const p = a - 4; for (let j = 0; j < 4; j++) u(p + j, a + j, "3/4"); u(p, a + 2, S8); u(p + 1, a + 3, S8); u(p, a + 1, "1/2"); }
    }
    const masaPie = { "1/2": 0.174, "5/8": 0.221, "3/4": 0.267, "7/8": 0.314, "1": 0.361 }, // lb/ft, Aircraft Spruce, pared 0,035 in
      dia = { "1/2": 12.7, "5/8": 15.875, "3/4": 19.05, "7/8": 22.225, "1": 25.4 },
      largo = (e) => Math.hypot(...n[e[0]].map((v, i) => v - n[e[1]][i])),
      metros = {};
    let masa = 0;
    for (const e of b) { metros[e[2]] = (metros[e[2]] ?? 0) + largo(e); masa += (largo(e) / 0.3048) * masaPie[e[2]] * 0.45359237; }
    const peor = b.filter((e) => e[2] === S8).map(largo).sort((a, b) => b - a)[0],
      D = dia[S8] * 1e-3, d = D - 2 * 0.889e-3, I = (Math.PI * (D ** 4 - d ** 4)) / 64;
    return { nudos: n, barras: b, dia, metros, seccion: S8, masa, masaConNudos: masa * 1.12, euler: (Math.PI ** 2 * 205e9 * I) / peor ** 2, peor };
  }

  function naca(x, arriba, t = 0.15, m = 0.04, p = 0.4) {
    const { sqrt, max, min, atan, sin, cos, hypot, abs } = Math;
    const yt = 5 * t * (0.2969 * sqrt(max(0, x)) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    if (!m) return [x, arriba ? yt : -yt];
    const yc = x < p ? (m / p ** 2) * (2 * p * x - x * x) : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x), d = Math.atan(x < p ? ((2 * m) / p ** 2) * (p - x) : ((2 * m) / (1 - p) ** 2) * (p - x));
    return arriba ? [x - yt * sin(d), yc + yt * cos(d)] : [x + yt * sin(d), yc - yt * cos(d)];
  }

  // Contrapeso por delante de la charnela, a 0,05 cuerdas. Compensa P.contrapeso % del momento estático del alerón.
  const brazoLastre = 0.05;
  // Momento, en cuerdas, que deja detrás de la charnela 1 kg repartido por la piel entre x0 y 1.
  const trasCharnela = (x0, n = 200) => { let l = 0, s = 0; for (const ar of [true, false]) for (let i = 0; i < n; i++) { const p = naca(x0 + ((1 - x0) * i) / n, ar), q = naca(x0 + ((1 - x0) * (i + 1)) / n, ar), d = Math.hypot(q[0] - p[0], q[1] - p[1]); l += d; s += d * Math.max(0, (p[0] + q[0]) / 2 - charnela); } return s / l; };
  const enPiel = trasCharnela(0), enTela = trasCharnela(0.3), enCostilla = (0.95 - charnela) ** 2 / 2 / 0.9;
  function lastre(P, G, filas) {
    const [a, b] = alabeo.map((e) => e * G.s), parte = ((b - a) * G.cuerda((a + b) / 2)) / (P.S / 2);
    return (P.contrapeso / 100 / brazoLastre) * parte * filas.reduce((t, f) => t + f[2] * (/^(Pieles sándwich|Tela ORATEX)/.test(f[1]) ? (f[1][0] === "T" ? enTela : enPiel) : /^Costillas/.test(f[1]) ? enCostilla : 0), 0);
  }

  function masas(P) {
    const G = planta(P), w = superficies(P, G), bat = bateria(P), pv = solar(P),
      tela = M.ver("carbonoTela"), nuc = M.ver(P.nucleo), hum = P.proceso === "humedo" ? H.humedo : 1,
      capa = tela.densidad * tela.capa * 1e-3 * hum,
      panel = (capas, mm) => capas * capa + nuc.densidad * mm * 1e-3 + 2 * H.adhesivo,
      tubular = P.arquitectura === "tubular";
    let jau = null, nd = nLimite;
    let m = R.base.piloto + 220, mAla = 75, l, t, filas;
    for (let i = 0; i < 25; i++) {
      { const q = cargas(P, m, G); nd = Math.max(nLimite, q.nB, q.nD); }
      l = larguero(P, m, mAla, G, nd);
      if (tubular) jau = jaula(P, G, ((m - mAla) * g * nd) / 4);
      t = tubo(P, m, G, w);
      const e = tubular
          ? [
            ["Pieles", "Borde de ataque rígido del ala", 0.32 * w.ala * panel(2, 5), G.xAla + 0.12 * G.cr, "calculada"],
            ["Pieles", "Tela ORATEX del ala", 0.68 * w.ala * 0.115, G.xAla + 0.6 * G.cr, "calculada"],
            ["Interior", "Costillas y borde de salida", 2.2 * P.S * 0.32, G.xAla + 0.5 * G.cr, "hipotesis"],
            ["Interior", "Soporte rígido de las células", pv.area * H.soporteTubular, G.xAla + 0.5 * G.cr, "hipotesis"],
            ["Fuselaje", "Jaula de tubo 4130 con nudos", jau.masaConNudos, 1.75 * G.k, "calculada"],
            ["Fuselaje", "Carenado y tela de la góndola", 0.35 * (w.gondola - w.cupula) * 0.9 + 0.65 * (w.gondola - w.cupula) * 0.35, 1.6 * G.k, "hipotesis"],
          ]
          : [
            ["Pieles", "Pieles sándwich del ala", w.ala * panel(2, 5), G.xAla + 0.42 * G.cr, "calculada"],
            ["Interior", "Costillas de cierre y de carga", 0.12 * P.S * 0.55, G.xAla + 0.45 * G.cr, "hipotesis"],
            ["Fuselaje", "Góndola sándwich", (w.gondola - w.cupula) * panel(3, 8), 1.75 * G.k, "calculada"],
            ["Fuselaje", "Cuadernas, largueros y quilla", 0.3 * (w.gondola - w.cupula) * panel(3, 8), 1.9 * G.k, "hipotesis"],
          ];
      const est = [
        ...e,
        ["Larguero", "Cordones de carbono UD", l.masa, G.xAla + 0.3 * G.cr, "calculada"],
        ["Larguero", "Alma del larguero", l.alma, G.xAla + 0.3 * G.cr, "calculada"],
        ["Fuselaje", "Tubo de cola de carbono", t.masa, (G.tubo[0] + G.tubo[1]) / 2, "calculada"],
        ["Cola", "Estabilizador y deriva", w.cola * (tubular ? 0.7 : 1) * panel(2, 3), G.xh + 0.4 * G.ch, "calculada"],
      ];
      const sub = est.reduce((a, f) => a + f[2], 0);
      est.push(["Uniones", "Herrajes, pegado y pasadores", H.uniones * sub, 2.7 * G.k, "hipotesis"]);
      est.push(["Uniones", "Pintura", H.pintura * (w.gondola + w.tubo + w.cola + (tubular ? 0 : w.ala - pv.area)), 2.8 * G.k, "hipotesis"]);
      filas = [
        ...est.map((f) => [...f, true]),
        ["Mandos", "Contrapeso de los alerones", lastre(P, G, e), G.borde(0.8 * G.s) + (charnela - brazoLastre) * G.cuerda(0.8 * G.s), "calculada"],
        ["Energía", "Batería con carcasa", bat.masa, null, "hipotesis"],
        ["Energía", "Células y encapsulado", pv.area * (H.celdaM2 + H.encapsulado), G.xAla + 0.5 * G.cr, "hipotesis"],
        ["Energía", "Reguladores solares", H.mppt, 2.3 * G.k, "hipotesis"],
        ["Propulsión", "Motor REX 30", R.motor.masa, P.largo - 0.5 * G.k, "ficha"],
        ["Propulsión", "Controlador", H.controlador, 2.75 * G.k, "hipotesis"],
        ["Propulsión", "Hélice y buje", H.helice, P.largo - 0.24 * G.k, "hipotesis"],
        ["Cabina", "Cúpula de acrílico, " + H.cupulaMm + " mm", w.cupula * H.cupulaMm * 1e-3 * 1190, 1.35 * G.k, "calculada"],
        ["Cabina", "Asiento y arneses", H.asiento, 1.65 * G.k, "hipotesis"],
        ["Cabina", "Instrumentos", H.instrumentos, 0.95 * G.k, "hipotesis"],
        ["Cabina", "Mandos y transmisiones", H.mandos, 2.2 * G.k, "hipotesis"],
        ["Tren", "Rueda, freno y patín", H.tren, 2.2 * G.k, "hipotesis"],
        ["Energía", "Cableado", H.cableado, 4 * G.k, "hipotesis"],
        ["Seguridad", "Paracaídas balístico", P.paracaidas, 2.75 * G.k, "hipotesis"],
        ["Ocupante", "Piloto", P.piloto, 1.5 * G.k, "objetivo"],
      ].filter((f) => f[2] > 0);
      const nueva = filas.reduce((a, f) => a + f[2], 0);
      mAla = filas.filter((f) => ["Pieles", "Interior", "Larguero"].includes(f[0]) || /^(Células|Contrapeso)/.test(f[1])).reduce((a, f) => a + f[2], 0);
      if (Math.abs(nueva - m) < 0.001) break;
      m = nueva;
    }
    // La batería se coloca donde el centro de gravedad queda al 30 % de la cuerda media, si cabe.
    const e = estabilidad(P, G), objetivo = G.xCA + 0.05 * G.cma, resto = filas.filter((f) => f[3] !== null),
      mx = resto.reduce((a, f) => a + f[2] * f[3], 0), fb = filas.find((f) => f[3] === null),
      ideal = (objetivo * m - mx) / fb[2], xb = Math.min(2.88 * G.k, Math.max(0.42 * G.k, ideal));
    fb[3] = xb;
    const xcg = (mx + fb[2] * xb) / m,
      estructura = filas.filter((f) => f[5]).reduce((a, f) => a + f[2], 0);
    return { G, w, bat, pv, larguero: l, tubo: t, jaula: jau, capa, panelAla: panel(2, 5), filas: filas.map(([grupo, nombre, kg, x, dato]) => ({ grupo, nombre, kg, x, dato })), total: m, nd, mAla, estructura, vacio: m - P.piloto, xcg, xBateria: xb, bateriaIdeal: ideal, cgPiloto: (kg) => ((xcg * m + (kg - P.piloto) * 1.5 * G.k) / (m + kg - P.piloto) - (G.xCA - 0.25 * G.cma)) / G.cma, margen: (e.xpn - xcg) / G.cma, xpn: e.xpn, cgCuerda: (xcg - (G.xCA - 0.25 * G.cma)) / G.cma };
  }

  // Punto neutro: cola convencional con deflexión 2a/(πAR). Góndola: hipótesis de −4 % de cuerda.
  function estabilidad(P, G = planta(P)) {
    const aw = ala(G.AR, P.estrecha).pendiente, ARh = G.bh ** 2 / G.Sh, at = ala(ARh, 0.8).pendiente,
      lh = G.xh + 0.25 * G.ch - G.xCA, Vh = (G.Sh * lh) / (P.S * G.cma), de = (2 * aw) / (Math.PI * G.AR);
    return { Vh, Vv: (G.Sv * lh) / (P.S * P.b), xpn: G.xCA + G.cma * (Vh * (at / aw) * (1 - de) * 0.95 - 0.04) };
  }

  // CS 22.335(f), categoría U: VD no menor que 18·∛(W/S/CDmin) km/h ni que 1,35·VH.
  // VH con la continua inferior del motor al nivel del mar y el rendimiento de hélice de crucero.
  function picado(P, m, A, G) {
    let cdMin = Infinity, vh = 0;
    for (let V = 16; V < 90; V += 0.5) {
      const q = vuelo({ ...P, forzada: 0 }, m, V, A, G);
      cdMin = Math.min(cdMin, q.total - q.CD.inducida);
      if (vuelo(P, m, V, A, G).potencia <= R.motor.continua[0] * 1000 * P.etaHelice) vh = V;
    }
    return { cdMin, vh, vd1: (18 * Math.cbrt((m * g) / P.S / 10 / cdMin)) / 3.6, vd2: 1.35 * vh };
  }

  // ---- Cargas: envolvente de CS-22 como referencia de cálculo ----
  function cargas(P, m, G) {
    const A = aire(0), Vs = perdida(P, m, A, G), Va = Vs * Math.sqrt(nLimite), a = ala(G.AR, P.estrecha).pendiente,
      mu = (2 * m) / P.S / (A.rho * (P.S / P.b) * a), k = (0.88 * mu) / (5.3 + mu), D = picado(P, m, A, G), Vd = Math.max(D.vd1, D.vd2, Va),
      rafaga = (U, V) => 1 + ((k / 2) * A.rho * U * V * a) / ((m * g) / P.S);
    return { Vs, Va, Vd, vh: D.vh, vd1: D.vd1, vd2: D.vd2, cdMin: D.cdMin, k, nB: rafaga(15, Va), nD: rafaga(7.5, Vd) };
  }

  function estructura(P, B = masas(P)) {
    const tela = M.ver("carbonoTela"), nuc = M.ver(P.nucleo), ud = M.ver("carbonoUD"), r = B.larguero.est[0],
      E45 = 4 / ((2 - 2 * 0.04) / tela.Ec + 1 / tela.G), // GPa
      sigma1 = r.sigma, eps = sigma1 / (ud.Ec * 1e9),
      Gc = nuc.GW ?? nuc.G, Ez = nuc.id === "nomex3" ? 0.138 : nuc.E,
      arruga = 0.5 * Math.cbrt(E45 * Ez * Gc) * 1000, // MPa
      piel = eps * E45 * 1000, C = cargas(P, B.total, B.G),
      Vraiz = r.V, tauAlma = Vraiz / (r.h * r.capasAlma * tela.capa * 1e-3) / 1e6,
      f = (nombre, valor, limite, unidad, modelo, menor = true) => ({ nombre, valor, limite, unidad, modelo, margen: menor ? limite / (factor * valor) - 1 : valor / limite - 1, cumple: menor ? factor * valor <= limite * 1.0001 : valor >= limite });
    return {
      E45, eps, arruga, cargas: C,
      filas: [
        f("Cordón del larguero en la raíz", sigma1 / 1e6, B.larguero.adm / 1e6, "MPa", "Viga de Euler, momento con línea sustentadora"),
        f("Arrugado de la piel", piel, arruga, "MPa", "Hoff y Mautner, 0,5·(Ef·Ec·Gc)^⅓"),
        f("Cortante del alma en la raíz", tauAlma, tela.cortante * H.reduccion, "MPa", `Cortante medio en ${r.capasAlma} capas ±45`),
        f("Tubo de cola", B.tubo.sigma / 1e6, B.tubo.adm / 1e6, "MPa", "Tubo de pared delgada, carga de cola 0,9·q"),
        ...(B.jaula ? [f(`Pandeo de la barra más larga de ${B.jaula.seccion} in`, B.jaula.carga / 1000, B.jaula.euler / 1000, "kN", "Euler, un cuarto de la carga suspendida por barra")] : []),
      ],
      flecha1g: B.larguero.flecha1g, flechaLimite: B.larguero.flechaLimite,
      pendiente: ["Flameo de cola, timones y tubo de cola", "Resistencia del ala a torsión", "Impacto y protección del ocupante", "Uniones y pasadores", "Fatiga, humedad y daño por impacto"],
    };
  }

  // ---- Sol ----
  function elevacion(lat, dia, hora) {
    const d = 23.45 * rad * Math.sin((2 * Math.PI * (284 + dia)) / 365), h = (hora - 12) * 15 * rad;
    return Math.asin(Math.sin(lat * rad) * Math.sin(d) + Math.cos(lat * rad) * Math.cos(d) * Math.cos(h));
  }
  const haurwitz = (el) => (el <= 0 ? 0 : 1098 * Math.sin(el) * Math.exp(-0.057 / Math.sin(el)));
  // Curva de Haurwitz escalada a la suma diaria de NASA POWER.
  function irradiancia(P) {
    const L = R.sol[P.lugar], dia = Math.round((P.mes - 0.5) * 30.4);
    let suma = 0;
    for (let h = 5; h < 19; h += 0.1) suma += haurwitz(elevacion(L.lat, dia, h)) * 0.1;
    const diario = P.nubes === "media" ? L.real[P.mes - 1] : P.nubes === "despejado" ? L.limpio : 0.25 * L.limpio, k = (diario * 1000) / suma;
    return Object.assign((h) => k * haurwitz(elevacion(L.lat, dia, h)), { diario, k });
  }
  // Potencia eléctrica en barras. Regulador 0,97, cableado 0,98, curvatura y suciedad 0,93: hipótesis.
  function fotovoltaica(area, G, T) {
    const Tc = T - 273.15 + 0.022 * G;
    return G * area * R.celda.ef * (1 + R.celda.coefT * (Tc - 25)) * 0.97 * 0.98 * 0.93;
  }

  // ---- Vuelo minuto a minuto ----
  function mision(P, B = masas(P), dt = 60) {
    const G = B.G, L = R.sol[P.lugar], I = irradiancia(P), cap = P.bateria * 3.6e6, min = (P.reserva / 100) * cap,
      hSuelo = L.elev, techo = Math.max(P.altura, hSuelo + 300), V = P.crucero / 3.6, eje = P.etaHelice * P.etaMotor,
      serie = [], av = H.avionica;
    let E = cap, h = hSuelo, t = P.hora * 3600, d = 0, fase = "subida", motivo = "", gastada = 0, sol = 0;
    const Ac = aire(techo, P.dT), pc = polar(P, B.total, Ac, G), crucero = vuelo(P, B.total, V, Ac, G);
    // Subida a la velocidad de mínima caída, potencia limitada por motor y batería.
    const asc = (hh) => { const A = aire(hh, P.dT), p = polar(P, B.total, A, G).minima; const pe = Math.min(P.pSubida * 1000, R.motor.pico * 1000, B.bat.potencia * P.etaMotor); return { v: (pe * P.etaHeliceSub) / (B.total * g) - p.caida, V: p.V, elec: pe / P.etaMotor }; };
    const s0 = asc(hSuelo), s1 = asc(techo), termico = P.modo === "termico";
    // MacCready: velocidad media entre térmicas. En viraje la caída aumenta un 25 %: hipótesis.
    let mc = null;
    if (termico) {
      const wn = P.termica - 1.25 * pc.minima.caida;
      if (wn > 0.1) mc = pc.puntos.reduce((m, p) => { const vm = (p.V * wn) / (wn + p.caida); return vm > (m?.vm ?? 0) ? { vm, V: p.V, wn } : m; }, null);
    }
    if (V < 1.05 * pc.Vs) return { serie, distancia: 0, horas: 0, motivo: "El crucero pedido queda por debajo de 1,05 veces la pérdida", crucero, polar: pc, subida: s0, mc, balance: [0, 0] };
    if (Math.min(s0.v, s1.v) < 0.1) return { serie, distancia: 0, horas: 0, motivo: "No sube con la potencia elegida", crucero, polar: pc, subida: s0, mc, balance: [0, 0] };
    const noche = 17.25 * 3600;
    let desc = null, techoInicio = null;
    for (let i = 0; i < (16 * 3600) / dt; i++) {
      const hr = t / 3600, A = aire(h, P.dT), gen = fotovoltaica(B.pv.area * (P.solK ?? 1), I(hr), A.T);
      let con = av, vx = 0, vz = 0;
      if (fase === "subida") {
        const f = (h - hSuelo) / Math.max(1, techo - hSuelo); con += mezcla(s0.elec, s1.elec, f); vz = mezcla(s0.v, s1.v, f); vx = mezcla(s0.V, s1.V, f);
        // Al llegar arriba, solo se cobra de subida la parte del minuto que falta.
        if (h + vz * dt >= techo) { const p = (techo - h) / (vz * dt); con = av + (con - av) * p + (crucero.potencia / eje) * (1 - p); vx = vx * p + V * (1 - p); vz = (techo - h) / dt; fase = "crucero"; techoInicio = t; }
      } else if (fase === "crucero") {
        const activa = mc && hr >= 10.5 && hr <= 16;
        if (activa) vx = mc.vm; else { vx = V; con += crucero.potencia / eje; }
      } else { const p = pc.mejor; vx = p.V; vz = -p.caida; if (h + vz * dt <= hSuelo + 300) { serie.push({ h: hr, E: E / 3.6e6, gen, con, alt: h - hSuelo, km: d / 1000, fase }); break; } }
      const neto = (gen - con) * dt;
      E = Math.min(cap, E + neto); gastada += con * dt; sol += gen * dt;
      serie.push({ h: hr, E: E / 3.6e6, gen, con, alt: h - hSuelo, km: d / 1000, fase });
      d += (vx + P.viento / 3.6) * dt; h += vz * dt; t += dt;
      if (fase !== "planeo" && (E <= min || t >= noche)) { motivo = E <= min ? "Batería en la reserva" : "Fin del día"; fase = "planeo"; desc = t; }
      if (E <= 0) { motivo = "Batería agotada en subida"; break; }
    }
    return { serie, distancia: Math.max(0, d / 1000), horas: (t - P.hora * 3600) / 3600, motivo, crucero, polar: pc, subida: s0, mc, balance: [sol / 3.6e6, gastada / 3.6e6], inicioPlaneo: desc, inicioCrucero: techoInicio };
  }

  function comprobaciones(P, B, m) {
    const A0 = aire(0), G = B.G, p0 = polar(P, B.total, A0, G), t360 = 360 / Math.max(0.01, m.subida.v),
      o = (nombre, valor, meta, unidad, ok, nota) => ({ nombre, valor, meta, unidad, ok, nota });
    return {
      objetivos: [
        o("Masa máxima", B.total, "≤ 300", "kg", B.total <= 300, (B.total - 300 >= 0 ? "+" : "−") + Math.abs(B.total - 300).toFixed(0) + " kg"),
        o("Alcance", m.distancia, "≥ 500", "km", m.distancia >= 500, "Con las condiciones elegidas"),
        o("Autonomía", m.horas, "4 a 6", "h", m.horas >= 4, "Incluye subida y planeo final"),
        o("Potencia solar de placa", B.pv.kWp, "≥ 3,6", "kW", B.pv.kWp >= 3.6, "A 1000 W/m² y célula a 25 °C. En vuelo es menor"),
        o("Superficie de células colocada", B.pv.area, "≥ 15", "m²", B.pv.area >= 14.99, `Caben ${B.pv.caben} células enteras, ${(B.pv.caben * B.pv.areaCelda).toFixed(1).replace(".", ",")} m²`),
        o("Continua del motor", P.pSubida, "≤ 15", "kW", P.pSubida <= 15, "Límite inferior publicado para el REX 30"),
      ],
      norma: [
        o("CS 22.1 · masa / envergadura²", B.total / P.b ** 2, "≤ 3", "kg/m²", B.total / P.b ** 2 <= 3 && B.total <= 850, "La norma cita motores de combustión"),
        o("CS 22.49 · pérdida", p0.Vs * 3.6, "≤ 80", "km/h", p0.Vs * 3.6 <= 80, "Sin flaps, nivel del mar"),
        o("CS 22.65 · subir 360 m", t360 / 60, "≤ 4", "min", t360 <= 240, "Desde el campo elegido"),
        o("CS 22.71 · caída mínima", p0.minima.caida, "≤ 1,0", "m/s", p0.minima.caida <= 1, "Hélice plegada, sin su resistencia"),
        o("CS 22.337 · factor de carga", B.nd, "≥ 5,3", "g", true, "El mayor entre maniobra y ráfaga. Calculado, no demostrado"),
        o("CS 22.341 · ráfaga a VA", cargas(P, B.total, G).nB, "≤ " + B.nd.toFixed(2).replace(".", ","), "g", cargas(P, B.total, G).nB <= B.nd + 0.005, "Fórmula de la norma con 15 m/s"),
      ],
      estabilidad: [
        o("Margen estático", B.margen * 100, "5 a 25", "% de cuerda", B.margen >= 0.05 && B.margen <= 0.25, "Sin túnel ni ensayo"),
        o("Volumen de cola horizontal", estabilidad(P, G).Vh, "≥ 0,4", "", estabilidad(P, G).Vh >= 0.4, "Criterio de diseño habitual"),
        o("Centro de gravedad", B.cgCuerda * 100, "20 a 40", "% de cuerda", B.cgCuerda >= 0.2 && B.cgCuerda <= 0.4, "Piloto de " + P.piloto + " kg"),
        o("Centro de gravedad, piloto de 55 kg", B.cgPiloto(55) * 100, "20 a 45", "% de cuerda", B.cgPiloto(55) >= 0.2 && B.cgPiloto(55) <= 0.45, "Sin mover la batería"),
        o("Centro de gravedad, piloto de 100 kg", B.cgPiloto(100) * 100, "15 a 40", "% de cuerda", B.cgPiloto(100) >= 0.15 && B.cgPiloto(100) <= 0.4, "Sin mover la batería"),
      ],
    };
  }

  // ---- Sensibilidad ±10 % e incertidumbre por muestreo ----
  const palancas = [["masa", "Masa sin piloto"], ["resistencia", "Resistencia"], ["etaHelice", "Rendimiento de hélice"], ["solarK", "Radiación"], ["bateria", "Energía de batería"], ["crucero", "Velocidad de crucero"]];
  function perturba(P, B, f, dt = 120) {
    const Q = { ...P, etaHelice: P.etaHelice * (f.etaHelice ?? 1) / (f.resistencia ?? 1), bateria: P.bateria * (f.bateria ?? 1), crucero: P.crucero * (f.crucero ?? 1), solK: f.solarK ?? 1 };
    return mision(Q, { ...B, total: P.piloto + B.vacio * (f.masa ?? 1) }, dt).distancia;
  }
  const sensibilidad = (P, B = masas(P)) => { const b0 = perturba(P, B, {}); return palancas.map(([k, n]) => ({ k, nombre: n, menos: perturba(P, B, { [k]: 0.9 }) - b0, mas: perturba(P, B, { [k]: 1.1 }) - b0 })); };
  function incertidumbre(P, B = masas(P), n = 200, semilla = 19) {
    let s = semilla;
    const u = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 2 ** 32), tri = (a, c, b) => { const x = u(), f = (c - a) / (b - a); return x < f ? a + Math.sqrt(x * (b - a) * (c - a)) : b - Math.sqrt((1 - x) * (b - a) * (b - c)); };
    const r = Array.from({ length: n }, () => perturba(P, B, { masa: tri(0.95, 1.05, 1.3), resistencia: tri(0.9, 1.05, 1.35), etaHelice: tri(0.85, 1, 1.08), solarK: tri(0.75, 1, 1.15), bateria: tri(0.88, 0.97, 1) })).sort((a, b) => a - b), p = (q) => r[Math.min(n - 1, Math.floor(q * n))];
    return { p10: p(0.1), p50: p(0.5), p90: p(0.9), cumple: r.filter((x) => x >= 500).length / n, n };
  }

  // ---- Presupuesto. Sin precio con fuente la partida queda sin cotizar ----
  function presupuesto(P, B = masas(P), propios = {}, aj = {}) {
    const C = R.cambio, w = B.w, tubular = P.arquitectura === "tubular", a = { arancel: 5, iva: 19, transporte: 12, contingencia: 20, horas: tubular ? 2600 : 3200, hora: null, desperdicio: 25, ...aj },
      ex = 1 + a.desperdicio / 100, area = tubular ? 0.32 * w.ala * 2 + w.cola * 0.7 * 2 + w.tubo * Math.ceil(B.tubo.t / 0.218e-3) + B.G.s * 2 * 0.12 * 2 : w.ala * 2 + (w.gondola - w.cupula) * 3 * 1.3 + w.cola * 2 + w.tubo * Math.ceil(B.tubo.t / 0.218e-3) + B.G.s * 2 * 0.12 * 2,
      nucleo = tubular ? 0.32 * w.ala + w.cola * 0.35 : w.ala + (w.gondola - w.cupula) * 1.3 + w.cola,
      udM2 = B.larguero.masa / (1517 * 0.152e-3), hora = a.hora ?? Math.round((2000000 * 1.52) / 210), f = [];
    const p = (id, grupo, nombre, cant, unidad, precio, moneda, estado, fuente, nota = "", nacional = false) => {
      const propio = Number.isFinite(propios[id]) ? propios[id] : null, u = propio ?? (precio === null ? null : precio * C[moneda]);
      f.push({ id, grupo, nombre, cant, unidad, unitario: u, total: u === null ? null : u * cant, estado: propio !== null ? "propio" : precio === null ? "sincotizar" : estado, fuente, nota, nacional });
    };
    p("motor", "Propulsión", "Motor REX 30", 1, "ud", 2142 / 1.19, "EUR", "publicado", "rexPrecio", "2142 € con IVA alemán del 19 %, que aquí se descuenta.");
    p("control", "Propulsión", "Controlador MGM HBC", 1, "ud", 629, "USD", "publicado", "control", "Anuncio de una unidad usada. Pedir oferta de una nueva y confirmar que sirve para el REX 30.");
    p("helice", "Propulsión", "Hélice plegable", 1, "ud", null, "EUR", "", null, "Diseño a medida.");
    p("celdasBat", "Energía", "Celdas P45B", B.bat.celdas, "ud", 3.24, "EUR", "publicado", "p45bPrecio", "Desde 600 unidades. Agotadas en la fecha de consulta.");
    p("paquete", "Energía", "Carcasa, BMS y contactores", 1, "conjunto", null, "COP", "", null);
    p("fv", "Energía", "Células solares", B.pv.celdas, "ud", 3.69, "USD", "publicado", "celdaPrecio", "Precio de distribuidor citado sin fecha. El catálogo ENF indica que la Gen III ya no se fabrica.");
    p("mppt", "Energía", "Reguladores solares", 1, "conjunto", null, "USD", "", null);
    p("encaps", "Energía", "Encapsulado de células", B.pv.area, "m²", null, "COP", "", null);
    if (P.proceso === "preimpregnado") p("tela", "Materiales", "Carbono tejido preimpregnado", area * ex, "m²", 42.77, "GBP", "publicado", "prepreg", "Precio por volumen de un equivalente de 210 g/m².");
    else { p("tela", "Materiales", "Tejido de carbono seco", area * ex, "m²", 32.55 / (0.9144 * 1.27), "USD", "publicado", "tela", "Estilo 282, 50 in de ancho."); p("resina", "Materiales", "Epoxi L285 con endurecedor", 0.16 * area * ex + 6, "kg", null, "EUR", "", null); }
    p("ud", "Materiales", "Carbono UD de los cordones", udM2 * ex, "m²", 44.85 / (0.9144 * 1.27), "USD", "publicado", "ud", "Tela UD seca como referencia. Las cintas preimpregnadas están sin cotizar.");
    if (P.nucleo === "divinycell60") p("nucleo", "Materiales", "Núcleo Divinycell H60", nucleo * ex, "m²", 25.1 / (1.22 * 0.61), "EUR", "publicado", "h60", "Plancha de 5 mm con IVA alemán.");
    else if (P.nucleo === "nomex3") p("nucleo", "Materiales", "Panal Nomex", nucleo * ex, "m²", 380 / 2.973, "USD", "publicado", "nomex", "Grado comercial, no aeronáutico: solo sirve de referencia.");
    else p("nucleo", "Materiales", "Núcleo ROHACELL 51 WF", nucleo * ex, "m²", null, "EUR", "", null, "Se vende bajo oferta.");
    if (tubular) {
      const pie = { "1/2": 5.35, "5/8": 6.55, "3/4": 7.5, "7/8": 6.95, "1": 7.5 };
      for (const [s, m] of Object.entries(B.jaula.metros)) p("tubo" + s, "Materiales", `Tubo 4130 de ${s} in`, (m / 0.3048) * 1.15, "pie", pie[s], "USD", "publicado", "tubo", "Precio de tramo corto.");
      p("oratex", "Materiales", "Tela ORATEX UL 600", ((0.68 * w.ala + 0.65 * w.gondola) * 1.2) / 1.8, "m (1,8 m de ancho)", 109.72, "GBP", "publicado", "oratex", "Extremo alto del rango publicado, sin IVA. Se supone que es el ancho de 1,8 m.");
      p("soldadura", "Fabricación", "Soldadura TIG e inspección", 1, "servicio", null, "COP", "", null, "", true);
    }
    p("cupula", "Materiales", "Cúpula de acrílico termoformada", 1, "ud", null, "COP", "", null);
    p("moldes", "Herramientas", tubular ? "Moldes de borde de ataque, cola y carenado" : "Moldes de ala, góndola y cola", 1, "conjunto", null, "COP", "", null, `Unos ${Math.round(tubular ? 0.32 * w.ala + w.cola : w.ala + w.gondola + w.cola)} m² de superficie de molde.`, true);
    p("horno", "Herramientas", "Horno o cabina caliente y vacío", 1, "conjunto", null, "COP", "", null, "", true);
    p("filamento", "Herramientas", "Filamento para utillajes y maquetas", 40, "kg", 71900, "COP", "publicado", "pla", "PETG. La cantidad es una hipótesis.", true);
    p("tren", "Materiales", "Rueda, freno, mandos, contrapesos y herrajes", 1, "conjunto", null, "COP", "", null);
    p("instr", "Instrumentación", "Instrumentos, radio y arneses", 1, "conjunto", null, "USD", "", null);
    if (P.paracaidas) p("paraca", "Instrumentación", "Paracaídas balístico", 1, "ud", null, "EUR", "", null);
    p("obra", "Mano de obra", "Fabricación propia", a.horas, "h", hora, "COP", "estimacion", "salario", "Salario mínimo y auxilio de 2026, factor 1,52 y 210 h al mes. Horas y factor son hipótesis editables.", true);
    p("inge", "Ingeniería", "Cálculo independiente y dirección", 1, "servicio", null, "COP", "", null, "", true);
    p("ensayos", "Ensayos", "Probetas, carga estática del ala y vibración", 1, "servicio", null, "COP", "", null, "", true);
    const con = f.filter((x) => x.total !== null), ext = con.filter((x) => !x.nacional).reduce((s, x) => s + x.total, 0), nac = con.filter((x) => x.nacional).reduce((s, x) => s + x.total, 0),
      tra = (ext * a.transporte) / 100, ara = ((ext + tra) * a.arancel) / 100, iva = ((ext + tra + ara) * a.iva) / 100, sub = ext + nac + tra + ara + iva, cont = (sub * a.contingencia) / 100;
    return { filas: f, ajustes: { ...a, hora }, importado: ext, nacional: nac, transporte: tra, arancel: ara, iva, contingencia: cont, total: sub + cont, sinCotizar: f.filter((x) => x.total === null).length, tope: R.presupuesto, resta: R.presupuesto - sub - cont };
  }

  function todo(P) { const B = masas(P), m = mision(P, B); return { P, B, m, E: estructura(P, B), C: comprobaciones(P, B, m), estab: estabilidad(P, B.G) }; }
  const api = { aire, planta, ala, perfil, superficies, estaciones, celdas, naca, brazoLastre, alabeo, charnela, vuelo, perdida, polar, masas, solar, bateria, larguero, jaula, estabilidad, cargas, estructura, elevacion, haurwitz, irradiancia, fotovoltaica, mision, comprobaciones, sensibilidad, incertidumbre, presupuesto, todo, nLimite, factor };
  if (nodo) module.exports = api;
  else root.CalculoCondor = api;
})(typeof window === "object" ? window : globalThis);
