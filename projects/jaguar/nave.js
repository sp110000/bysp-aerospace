// Regreso de la nave alada del Jaguar: planeo desde la órbita, calor, protección, masas, sistemas y motores propios. SI.
// Análisis de concepto con fórmulas publicadas. No es CFD ni guiado, y no contiene diseño interno de motores.
(function (root) {
  const C = typeof module === "object" ? require("./calculo") : root.CalculoJaguar, { g0, Re, mu, aire } = C, w = 7.2921e-5, sb = 5.670374e-8, rad = Math.PI / 180, { sin, cos, sqrt, exp, log, min, max, abs, PI } = Math;
  const fuentes = {
    tauber: ["NASA TP-2914 · fórmulas de calentamiento", "https://ntrs.nasa.gov/citations/19890017745"],
    curry: ["NASA TM 104773 · protección térmica del transbordador", "https://ntrs.nasa.gov/citations/19930023009"],
    tufroc: ["NASA Ames · TUFROC, usado en el X-37B", "https://ntrs.nasa.gov/citations/20190030273"],
    tps: ["Wikipedia · protección térmica del transbordador", "https://en.wikipedia.org/wiki/Space_Shuttle_thermal_protection_system"],
    orbiter: ["Wikipedia · orbitador del transbordador", "https://en.wikipedia.org/wiki/Space_Shuttle_orbiter"],
    sts3: ["Wikipedia · STS-3", "https://en.wikipedia.org/wiki/STS-3"],
    faa: ["FAA · Returning from Space", "https://www.faa.gov/sites/faa.gov/files/about/office_org/headquarters_offices/avs/III.4.1.7_Returning_from_Space.pdf"],
    hl20: ["Wikipedia · HL-20 de NASA", "https://en.wikipedia.org/wiki/HL-20_Personnel_Launch_System"],
    hl20aero: ["NASA TM 4515 · aerodinámica del HL-20", "https://ntrs.nasa.gov/citations/19940012811"],
    ar2: ["Wikipedia · AR2-3, propuesto para el X-37", "https://en.wikipedia.org/wiki/Rocketdyne_AR2"],
    rad: ["Wikipedia · RAD750", "https://en.wikipedia.org/wiki/RAD750"],
    litio: ["Wikipedia · batería de ion de litio", "https://en.wikipedia.org/wiki/Lithium-ion_battery"],
    d486: ["OMPI · Decisión 486 en Colombia", "https://www.wipo.int/wipolex/en/text/583514"],
    sic: ["SIC · cómo tramitar una patente", "https://sedeelectronica.sic.gov.co/sites/default/files/otros/Gui%CC%81a%20-%20Co%CC%81mo%20tramitar%20una%20solicitud%20de%20patente%20en%20Colombia.pdf"],
  };
  // Materiales de protección. T: límite de uso repetido, °C. rho: kg/m³ o m2: kg/m².
  const materiales = [
    { id: "tufroc", nombre: "TUFROC, cerámica con cara de carbono", T: 1593, rho: 400, zona: "Nariz y bordes de las alas", nota: "Voló en el X-37B. El límite es para 2.900 °F; NASA indica uso único hasta 3.600 °F.", fuente: "tufroc" },
    { id: "rcc", nombre: "Carbono-carbono reforzado (RCC)", T: 1482, rho: 1986, zona: "Alternativa para la nariz y los bordes", nota: "El del transbordador. Más pesado y frágil ante golpes.", fuente: "curry" },
    { id: "li900", nombre: "Teja de sílice LI-900", T: 1260, rho: 144, zona: "Vientre", nota: "94 % de aire. Va pegada sobre fieltro para que la estructura se deforme sin romperla.", fuente: "tps" },
    { id: "afrsi", nombre: "Manta flexible de sílice", T: 649, rho: 144, zona: "Costados y lomo", nota: "Blanca. Menos mantenimiento que las tejas.", fuente: "tps" },
    { id: "frsi", nombre: "Fieltro Nomex recubierto", T: 371, m2: 1.6, zona: "Lomo, zonas frías", nota: "Lo más ligero.", fuente: "tps" },
  ];
  const teja = { rho: 144, c: 711, e: 0.88, k: [[0.014, 0.045], [0.048, 0.156]], T: [294, 811], extra: 2.2 }; // k a 1e-4 y 1 atm; extra: vidriado, pegante y fieltro, HIPÓTESIS.
  const estructura = { m2: 7, c: 900, limite: 177 };

  // Transbordador, para contrastar. Dato de vuelo: STS-3 a los 400 s, leído de la figura 7 del TM 104773.
  const orbitador = { m: 93924, S: 350, L: 32.8, rn: 0.65, rb: 0.3, flecha: 45, LDsub: 4.5, inc: 38, h: 240, perigeo: 0, banqueo: 60 };
  const vuelo = { t: 400, v: 7285, h: 74481, alfa: 40, q: [[0.1, 90], [0.2, 70], [0.3, 66], [0.4, 63], [0.5, 62]], nariz: 1477, minutos: 30, distancia: 6440, tejas: 9.2 };

  // Geometría en planta de la nave del modelo 3D: fuselaje y dos alas delta.
  function forma(P) {
    const r = P.d / 2, L = 2.6 * P.d; let S = 0; for (let i = 0; i < 200; i++) S += (2 * (r * 0.86 * (1 - ((i + 0.5) / 200) ** 2.4) ** 0.62 + 0.03) * L) / 200;
    const x = [0.7, 1.62, 1.72], c = [0.62, 0.16, 0.05]; let alas = 0; for (let i = 1; i < 3; i++) alas += (x[i] - x[i - 1]) * r * (c[i] + c[i - 1]) * L; // dos alas por la media de sus cuerdas
    const expuesta = alas - 2 * 0.16 * r * 0.6 * L * 0.9; return { L, S: S + expuesta, alas: expuesta, envergadura: 3.44 * r, flecha: Math.atan2(0.46 * L, 0.92 * r) / rad, mojada: 2.1 * S + 2 * expuesta };
  }
  // Newton para placa inclinada a gran velocidad; por debajo de Mach 5 pasa a relaciones de planeo publicadas.
  const alfaM = (M, a0) => (M >= 12 ? a0 : M <= 2.5 ? 12 : 12 + ((a0 - 12) * (M - 2.5)) / 9.5), LD = (M, sub) => (M < 0.9 ? sub : M < 1.2 ? sub + ((2 - sub) * (M - 0.9)) / 0.3 : 2);
  function aero(M, a0, sub) {
    const a = alfaM(M, a0) * rad, N = 2 * sin(a) ** 2, cl = N * cos(a), cd = N * sin(a) + 0.07, f = min(1, max(0, (M - 2.5) / 2.5)), CL = f * cl + (1 - f) * 0.3; return { a, CL, CD: f * cd + (1 - f) * (0.3 / LD(M, sub)) };
  }
  // Encendido de salida de órbita y condiciones a 120 km.
  function salida(h, perigeo) { const ra = Re + h * 1000, rp = Re + perigeo * 1000, r = Re + 120e3, vc = sqrt(mu / ra), va = sqrt((2 * mu * rp) / (ra * (ra + rp))), v = sqrt(mu * (2 / r - 2 / (ra + rp))); return { dv: vc - va, v, g: -Math.acos(min(1, (ra * va) / (r * v))) }; }
  /* Planeo 3D de masa puntual sobre una Tierra que gira. El banqueo reparte la sustentación: sigue el planeo de equilibrio
     y cambia de lado para no desviarse; con lado fijo da el máximo alcance lateral. */
  function planea(q, fijo = false) {
    const s = salida(q.h, q.perigeo), i = q.inc * rad, vh = s.v * cos(s.g), rot = w * (Re + 120e3), ve = vh * cos(i) - rot, vn = vh * sin(i), u0 = Math.hypot(ve, vn), V0 = Math.hypot(u0, s.v * sin(s.g)), psi0 = Math.atan2(ve, vn), c0 = cos(q.banqueo * rad);
    let y = [Re + 120e3, 0, 0, V0, Math.atan2(s.v * sin(s.g), u0), psi0], lado = 1, t = 0, dist = 0; const tr = [], dt = 1;
    const cinta = (y) => { const [r, , , V, g] = y, a = aire(r - Re), M = V / a.a, A = aero(M, q.alfa ?? 40, q.LDsub), Q = 0.5 * a.rho * V * V * q.S, L = (Q * A.CL) / q.m, D = (Q * A.CD) / q.m, ref = (-2 * g0) / ((V / 7000) * V * (A.CL / A.CD) * c0) * V, c = M > 2.5 ? min(1, max(0, c0 + 0.012 * (max(-150, ref) - V * sin(g)))) : 1; return { a, M, A, Q, L, D, c }; };
    const f = (y, z) => { const [r, , la, V, g, p] = y, G = mu / r ** 2, b = Math.acos(z.c) * lado, cl = cos(la), sl = sin(la); return [V * sin(g), (V * cos(g) * sin(p)) / (r * cl), (V * cos(g) * cos(p)) / r, -z.D - G * sin(g) + w * w * r * cl * (sin(g) * cl - cos(g) * sl * cos(p)), (z.L * cos(b) - (G - (V * V) / r) * cos(g) + 2 * w * V * cl * sin(p) + w * w * r * cl * (cos(g) * cl + sin(g) * cos(p) * sl)) / V, (z.L * sin(b)) / (V * cos(g)) + (V / r) * cos(g) * sin(p) * Math.tan(la) - 2 * w * (Math.tan(g) * cos(p) * cl - sl) + ((w * w * r) / (V * cos(g))) * sl * cl * sin(p)]; };
    const mas = (a, k, h) => a.map((v, i) => v + k[i] * h), eje = [cos(psi0), 0, -sin(psi0)]; // normal al plano inicial, saliendo del ecuador
    const cruz = (y) => { const [, lo, la] = y, n = [0, -cos(psi0), sin(psi0)], x = [cos(la) * cos(lo), cos(la) * sin(lo), sin(la)]; return Math.asin(n[0] * x[0] + n[1] * x[1] + n[2] * x[2]) * Re; };
    for (; t < 6000; t += dt) {
      const z = cinta(y), h = y[0] - Re, V = y[3], x = cruz(y); tr.push({ t, h, v: V, M: z.M, rho: z.a.rho, p: z.a.p, a: z.A.a, g: Math.hypot(z.L, z.D) / g0, q: z.Q / q.S, dist, cruz: x, banqueo: Math.acos(z.c) / rad, vz: V * sin(y[4]) });
      if (h < 500 || V < 60) break;
      // Rumbo respecto al plano inicial: derivada del desvío lateral.
      if (!fijo) { const y2 = mas(y, f(y, z), 1), ang = Math.asin(max(-1, min(1, (cruz(y2) - x) / max(1, V * cos(y[4]))))) / rad; if (abs(ang) > 6) lado = ang > 0 ? 1 : -1; }
      const k1 = f(y, z), b2 = mas(y, k1, dt / 2), k2 = f(b2, cinta(b2)), b3 = mas(y, k2, dt / 2), k3 = f(b3, cinta(b3)), b4 = mas(y, k3, dt), k4 = f(b4, cinta(b4)); dist += V * cos(y[4]) * dt * (Re / y[0]); y = y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
    return { tr, dv: s.dv, entrada: { v: V0, angulo: Math.atan2(s.v * sin(s.g), u0) / rad } };
  }
  // Calor por convección, W/m², con pared a Tw (K). Ecuaciones 40, 41, 48 y 56 de NASA TP-2914.
  const entalpia = (p) => 1005 * 220 + 0.5 * p.v ** 2, hw = (T) => 1100 * T;
  const calor = {
    nariz: (p, T, q) => 1.83e-4 * sqrt(p.rho / q.rn) * p.v ** 3 * max(0, 1 - hw(T) / entalpia(p)),
    borde: (p, T, q) => { const s2 = sin(q.flecha * rad) ** 2; return 1.29e-4 * sqrt(p.rho / q.rb) * sqrt(1 - s2) * (1 - 0.18 * s2) * p.v ** 3 * max(0, 1 - hw(T) / entalpia(p)); },
    vientre: (p, T, q, x) => { const H = entalpia(p), lam = 2.42e-5 * sqrt((p.rho * cos(p.a)) / x) * p.v ** 3.2 * sin(p.a) * max(0, 1 - hw(T) / H); if (p.M > 10 || p.v < 300) return lam; const s = p.rho * sin(p.a) ** 2; return max(lam, p.v > 3960 ? (2.45e-5 * (s * cos(p.a) ** 2.62) ** 0.8 * p.v ** 3.7 * max(0, 0.9 - hw(T) / H)) / x ** 0.2 : (3.72e-4 * (s * cos(p.a) ** 2.22) ** 0.8 * p.v ** 3.37 * max(0, 0.9 - hw(T) / H)) / (x ** 0.2 * (T / 555) ** 0.25)); },
  };
  // Pared que devuelve por radiación todo lo que recibe.
  function pared(fq) { let a = 200, b = 4000; for (let i = 0; i < 40; i++) { const T = (a + b) / 2; if (fq(T) > teja.e * sb * T ** 4) a = T; else b = T; } return (a + b) / 2; }
  const picos = (tr, fq) => { let T = 0, t = 0, q = 0; for (let i = 0; i < tr.length; i += 5) { const p = tr[i], Tw = pared((T) => fq(p, T)); if (Tw > T) { T = Tw; t = p.t; q = fq(p, Tw); } } return { T: T - 273.15, t, q }; };
  // Conducción en la teja: depende de la temperatura y de la presión. Interpola la tabla 3 del TM 104773.
  const kTeja = (T, p) => { const f = min(1, max(0, (log(max(p, 1e-9) / 101325) / log(10) + 4) / 4)), z = (T ** 3 - teja.T[0] ** 3) / (teja.T[1] ** 3 - teja.T[0] ** 3), k = teja.k.map(([a, b]) => a + (b - a) * z); return k[0] + (k[1] - k[0]) * f; };
  function conduce(tr, fq, e) {
    const N = 16, dx = e / N, cm = teja.rho * teja.c * dx; let T = Array(N + 1).fill(293), Te = 293, mx = 0; const dt = 4, fin = tr.at(-1).t + 2400;
    for (let t = 0; t < fin; t += dt) {
      const p = tr[min(tr.length - 1, Math.round(t))], suelo = t >= tr.at(-1).t, pr = suelo ? 101325 : p.p + p.rho * p.v ** 2 * sin(p.a) ** 2, k = []; for (let i = 0; i < N; i++) k.push(kTeja((T[i] + T[i + 1]) / 2, pr) / dx);
      const Ts = T[0], q = suelo ? 5 * (293 - Ts) : fq(p, Ts), hr = 4 * teja.e * sb * Ts ** 3, a = [], b = [], c = [], d = [], ce = estructura.m2 * estructura.c + cm / 2;
      for (let i = 0; i <= N; i++) { const m = (i === 0 ? cm / 2 : i === N ? ce : cm) / dt, iz = i ? k[i - 1] : 0, de = i < N ? k[i] : 0; a.push(-iz); c.push(-de); b.push(m + iz + de + (i ? 0 : hr)); d.push(m * T[i] + (i ? 0 : q + hr * Ts - teja.e * sb * (Ts ** 4 - (suelo ? 293 : 220) ** 4))); }
      for (let i = 1; i <= N; i++) { const r = a[i] / b[i - 1]; b[i] -= r * c[i - 1]; d[i] -= r * d[i - 1]; } const n = Array(N + 1); n[N] = d[N] / b[N]; for (let i = N - 1; i >= 0; i--) n[i] = (d[i] - c[i] * n[i + 1]) / b[i]; T = n; Te = T[N]; mx = max(mx, Te);
    }
    return mx - 273.15;
  }
  function espesor(tr, fq, limite = estructura.limite) { let a = 0.005, b = 0.15; for (let i = 0; i < 9; i++) { const e = (a + b) / 2; if (conduce(tr, fq, e) > limite) a = e; else b = e; } return b; }
  // Hipótesis de la nave. Fracciones sobre la masa de entrada, kg o m².
  const hip = { perigeo: 0, rb: 0.12, estructura: 0.32, tren: 0.035, margen: 0.2, choque: 1.7, cabina: 1500, avionica: 260, termico: 140, propSeca: 0.2, tufroc: 26, manta: 4, otrosDv: 70, reserva: 1.1, isp: 245, potencia: 2, horas: 8, whkg: 160, usable: 0.65, tMotor: 150, bisagra: 0.12, freno: 0.25 };
  const zonas = [["Vientre, a 1 m de la nariz", 1], ["Vientre, a media nave", 0.5], ["Vientre, atrás", 0.9]];
  // Regreso completo desde la órbita elegida.
  function regreso(P) {
    const F = forma(P), m0 = P.nave * 1000, s = salida(P.orbita, hip.perigeo), dv = (s.dv + hip.otrosDv) * hip.reserva, prop = m0 * (1 - exp(-dv / (hip.isp * g0))), m = m0 - prop;
    const q = { m, S: F.S, L: F.L, rn: P.rn, rb: hip.rb, flecha: F.flecha, LDsub: 3.6, inc: P.lat, h: P.orbita, perigeo: hip.perigeo, banqueo: P.bq }, V = planea(q), tr = V.tr, lateral = abs(planea(q, true).tr.at(-1).cruz), fin = tr.at(-1), gm = max(...tr.map((p) => p.g)), qm = max(...tr.map((p) => p.q));
    const fq = (x) => (p, T) => calor.vientre(p, T, q, x), nariz = picos(tr, (p, T) => calor.nariz(p, T, q)), borde = picos(tr, (p, T) => calor.borde(p, T, q)), choque = picos(tr, (p, T) => hip.choque * calor.borde(p, T, q)), vientre = zonas.map(([n, x]) => { const d = x === 1 ? 1 : x * F.L; return { n, x: d, ...picos(tr, fq(d)), e: espesor(tr, fq(d)) }; });
    const em = (vientre[0].e + 2 * vientre[1].e + vientre[2].e) / 4, aN = 2 * PI * P.rn ** 2, aB = 2 * Math.hypot(0.46 * F.L, 0.46 * P.d) * PI * hip.rb, aV = max(0, F.S - aN / 2 - aB / 2), aM = max(0, F.mojada - aV - aN - aB);
    const tps = [["TUFROC, nariz y bordes", aN + aB, (aN + aB) * hip.tufroc], ["Tejas del vientre", aV, aV * (em * teja.rho + teja.extra)], ["Mantas, costados y lomo", aM, aM * hip.manta]], mt = tps.reduce((a, b) => a + b[2], 0);
    // Superficies de mando: momento de charnela con la presión máxima del planeo.
    const Se = 0.12 * F.alas, ce = 0.35, momento = qm * Se * ce * hip.bisagra, pico = momento * 20 * rad * 2 * 1.5, bat = (hip.potencia * hip.horas * 1000) / hip.whkg / hip.usable, act = 90 + momento * 0.02;
    const masas = [["Estructura", hip.estructura * m0], ["Protección térmica", mt], ["Tren de aterrizaje y frenos", hip.tren * m0], ["Motores y tanques de la nave, vacíos", hip.propSeca * prop + 80], ["Propelente", prop], ["Electrónica y cables", hip.avionica], ["Baterías", bat], ["Actuadores de mando", act], ["Control de temperatura", hip.termico], ["Cabina y soporte vital", hip.cabina]]; masas.push(["Margen de crecimiento, 20 %", hip.margen * (masas.reduce((a, b) => a + b[1], 0) - prop)]); const vacia = masas.reduce((a, b) => a + b[1], 0);
    // Toma de contacto: ala esbelta (Jones), 14° de ángulo de ataque.
    const AR = F.envergadura ** 2 / F.S, CL = (PI / 2) * AR * 14 * rad, vt = sqrt((2 * m * g0) / (1.225 * F.S * CL)), pista = vt ** 2 / (2 * hip.freno * g0) + 3 * vt, energia = 0.5 * m * vt ** 2;
    return { F, q, tr, m, prop, dv, sdv: s.dv, entrada: V.entrada, lateral, distancia: fin.dist, t: fin.t, gm, qm, nariz, borde, choque, vientre, em, tps, mt, masas, vacia, util: m0 - vacia, momento, pico, bat, empuje: (m0 * s.dv) / hip.tMotor, aterriza: { vt, pista, energia, CL, AR }, silencio: [tr.find((p) => p.h < 80e3), tr.find((p) => p.v < 4500)] };
  }
  /* Motores propiedad de Toysco. Solo requisitos de sistema: empuje, consumo y uso. El diseño interno lo hará un equipo
     autorizado; los valores de impulso son metas tomadas de motores publicados, no prestaciones de un motor Toysco. */
  function motores(P, N) {
    const H = P.comb2 === "hidrogeno";
    return [
      { id: "TM-1", nombre: "Primera etapa", comb: "Metano y oxígeno", n: P.n1, F: P.empuje * 1000, isp: P.ispSL, cond: "en tierra", uso: "Subir, frenar y aterrizar. Baja al 57 % y enciende tres veces en vuelo.", ref: P.motor },
      { id: H ? "TH-2" : "TM-2", nombre: "Segunda etapa", comb: H ? "Hidrógeno y oxígeno" : "Metano y oxígeno", n: 1, F: P.empuje2 * 1000, isp: P.isp2, cond: "en vacío", uso: "Llegar a la órbita. Arranca en vacío.", ref: H ? "be3" : "tq12" },
      { id: "TP-3", nombre: "Regreso de la nave", comb: "Peróxido de hidrógeno y queroseno", n: 2, F: N.empuje / 2, isp: hip.isp, cond: "en vacío", uso: `Frenar ${Math.round(N.sdv)} m/s para salir de la órbita. Con uno solo tarda el doble y también regresa.`, ref: "ar2" },
      { id: "TP-4", nombre: "Orientación de la nave", comb: "Peróxido de hidrógeno", n: 16, F: 200, isp: 150, cond: "en vacío", uso: "Girar la nave en el espacio y al empezar el planeo. Empuje e impulso son hipótesis.", ref: null },
    ].map((m) => ({ ...m, flujo: m.F / m.isp / g0 }));
  }
  const programa = [["1", "Requisitos", "Hecho en concepto: esta tabla. Cambia si cambia el cohete."], ["2", "Diseño propio", "Sin empezar. Equipo de propulsión contratado, simulación y revisión independiente."], ["3", "Componentes en banco", "Sin empezar. Exige un banco de pruebas autorizado y zona de exclusión."], ["4", "Motor completo en tierra", "Sin empezar. Primero el TP-4, el más pequeño; después TP-3, TM-1 y TH-2."], ["5", "Calificación", "Sin empezar. Muchos encendidos, vida útil y fallas provocadas."], ["6", "Vuelo", "Sin empezar. Requiere permisos y evidencia de todo lo anterior."]];
  const propiedad = [["Diseño original", "Los planos, programas y ensayos los hace Toysco. Las cifras públicas de otros motores solo fijan la meta."], ["Contratos", "Cada empleado, universidad y contratista cede por escrito sus derechos a Toysco antes de empezar."], ["Patentes", "Colombia pide novedad, nivel inventivo y aplicación industrial. Duran 20 años. Se solicitan antes de publicar."], ["Secreto comercial", "Lo que no convenga patentar se guarda con acceso limitado y registro. Este repositorio y esta página no deben contenerlo."], ["Búsqueda previa", "Antes de cada diseño, revisar patentes vigentes para no usar las de otros."], ["Permisos", "La propulsión de cohetes está controlada en muchos países. Comprar equipos o contratar expertos puede exigir licencias."]];
  const electronica = [
    ["Computadores de vuelo", "3 iguales que votan, más 1 distinto de respaldo", "Con tres, uno puede fallar sin perder el control. El transbordador llevaba cinco.", "Referencia: RAD750, 5 W y de −55 a 125 °C", "rad"],
    ["Giroscopios y acelerómetros", "3 unidades Toysco", "La IMU Toysco sirve para desarrollar. Para reentrar hace falta grado de navegación, que la Toysco-IMU-1 no alcanza.", "Propia, en desarrollo", null],
    ["Posición por satélite", "2 receptores", "Corrige la deriva de la IMU. Debe seguir funcionando a velocidad orbital.", "Por elegir", null],
    ["Datos de aire", "Tomas de presión en la nariz y 2 sondas que salen bajo Mach 3", "Velocidad y ángulo cuando el aire ya es denso.", "Por diseñar", null],
    ["Altura final", "2 radioaltímetros", "Para el último tramo y la toma de contacto.", "Por elegir", null],
    ["Comunicaciones", "2 radios de banda S y antena en el lomo", "El gas caliente puede cortar la señal. La nave debe seguir sola.", "Por elegir", null],
    ["Vigilancia del calor", "60 termopares bajo las tejas y en los bordes", "Avisa de una teja dañada y sirve para corregir este cálculo.", "Por diseñar", null],
    ["Red de datos y cables", "2 redes separadas, una por cada lado", "Un corte no deja la nave sin mando.", "Por diseñar", null],
  ];
  function contraste() {
    const q = orbitador, T = planea(q), p = T.tr[vuelo.t], f = { t: vuelo.t, h: vuelo.h, v: vuelo.v, a: vuelo.alfa * rad, rho: aire(vuelo.h).rho, M: 25 }, flujo = vuelo.q.map(([x, m]) => { const Tw = pared((T) => calor.vientre(f, T, q, x * q.L)); return [x, m, calor.vientre(f, Tw, q, x * q.L) / 1000]; });
    return { ...T, punto: p, flujo, nariz: picos(T.tr, (p, T) => calor.nariz(p, T, q)), tejas: [0.1, 0.3, 0.5, 0.8].map((x) => espesor(T.tr, (p, T) => calor.vientre(p, T, q, x * q.L))) };
  }
  const api = { fuentes, materiales, teja, estructura, orbitador, vuelo, forma, aero, salida, planea, calor, pared, picos, conduce, espesor, contraste, hip, regreso, motores, programa, propiedad, electronica };
  if (typeof module === "object") module.exports = api; else root.NaveJaguar = api;
})(typeof window === "object" ? window : globalThis);
