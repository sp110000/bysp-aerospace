// Flameo: soluciones exactas, casos publicados y coherencia con el Cóndor.
const a = require("node:assert"), A = require("../projects/condor/aeroelastica"), C = require("../projects/condor/calculo"), R = require("../projects/condor/registro"), F = require("../projects/condor/fem");
const cerca = (x, y, t, m) => a.ok(Math.abs(x - y) <= t, `${m}: ${x} frente a ${y}`), PI = Math.PI, abs = (z) => Math.hypot(...z);
// Función de Theodorsen: límites, y C(k = 0,2) = 0,7276 − 0,1886 i con la tolerancia de la aproximación de Jones.
cerca(abs(A.jones([0, 1e-9])), 1, 1e-6, "C(0)"); cerca(abs(A.jones([0, 1e6])), 0.5, 1e-4, "C(∞)"); { const c = A.jones([0, 0.2]); cerca(c[0], 0.7276, 0.02, "C real"); cerca(c[1], -0.1886, 0.02, "C imaginaria"); }
// Viga uniforme: 1,8751², 4,6941² en flexión y π/2, 3π/2 en torsión. Viga libre simétrica: 5,593.
{ const f = A.sistema(1, () => ({ EI: 1, GJ: 1, m: 1, S: 0, I: 1, b: 0.1, a: 0 })).frec.map((x) => x * 2 * PI); [PI / 2, 3.51602, (3 * PI) / 2, (5 * PI) / 2].forEach((x, i) => cerca(f[i], x, x * 2e-3, "viga " + i)); const l = A.sistema(1, () => ({ EI: 1, GJ: 1e4, m: 1, S: 0, I: 1, b: 0.1, a: 0 }), { borde: "simetrica" }).frec[0] * 2 * PI; cerca(l, 22.3733 / 4, 0.01, "viga libre"); }
// Ala de Goland (1945): flameo a 137 m/s y 70 rad/s aproximadamente. Dos métodos independientes.
const g = () => ({ EI: 9.77e6, GJ: 0.987e6, m: 35.72, S: 35.72 * 0.183, I: 8.64, b: 0.9144, a: -0.34 }), Q = A.sistema(6.096, g), go = A.curvas(Q, 1.225, 250, { pasos: 100, modos: 3 }).flameo, g2 = A.inicio(Q, 1.225, 250, 20);
cerca(go.U, 137, 2, "Goland"); cerca(go.f * 2 * PI, 70, 1.5, "Goland, frecuencia"); cerca(g2.U, go.U, 1, "argumento"); a.equal(A.inestables(Q, 1.225, 120), 0); a.equal(A.inestables(Q, 1.225, 150), 1);
// Divergencia exacta de un ala uniforme: q = π²·GJ / (4·L²·c·e·2π).
{ const e = A.estatica(6.096, g), c = 1.8288, ex = (PI ** 2 * 0.987e6) / (4 * 6.096 ** 2 * c * (0.33 - 0.25) * c * 2 * PI); cerca(e.qD / ex, 1, 1e-4, "divergencia"); a.equal(A.estatica(6.096, () => ({ ...g(), a: -0.6 })).qD, null, "eje por delante del 25 %: sin divergencia"); }
// Alerón: NASA TM 81351, tablas 1 a 3. Masa aparente por unidad de masa y frecuencias con U = 0.
{ const b = 1, m = 40 * PI * 1.225, k = -0.4, c = 0.6, T = A.theodorsen(c, k), u = (x) => x / (40 * PI);
  [[u(PI), 0.025], [u(-PI * k), 0.01], [u(PI * (0.125 + k * k)), 0.007125], [u(-T.T1), 0.000580566], [u(2 * T.T13), 0.000473441], [u(-T.T3 / PI), 0.0000557130]].forEach(([x, y], i) => cerca(x / y, 1, 0.003, "masa aparente " + i));
  const S = 0.2 * m, I = 0.25 * m, s = 0.0125 * m, i = 0.00625 * m, mo = A.modos([[m * 2500, 0, 0], [0, I * 1e4, 0], [0, 0, i * 9e4]], [[m, S, s], [S, I, i + (c - k) * s], [s, i + (c - k) * s, i]]), q = { n: 3, rig: 0, w2: mo.map((x) => x.w2), fr: [{ w: 1, H: mo.map((x) => x.x[0]), A: mo.map((x) => x.x[1]), B: mo.map((x) => x.x[2]), T, c, b, a: k }] };
  // La matriz del sistema con U = 0 de la tabla 2: (Ms + Ma)⁻¹·K. La tabla 3 usa otra matriz, compresible, y no se compara.
  const Ma = [[0.025, 0.01, 0.000580566], [0.01, 0.007125, 0.000473441], [0.000580566, 0.000473441, 0.000055713]], M0 = [[1, 0.2, 0.0125], [0.2, 0.25, 0.01875], [0.0125, 0.01875, 0.00625]].map((f, r) => f.map((x, z) => x + Ma[r][z])), pub = [[2934, -2514.3, 355.226], [-2514.3, 14747.8, -8942.46], [1578.74, -39744.1, 115730]], K0 = [2500, 2500, 562.5];
  for (let r = 0; r < 3; r++) for (let z = 0; z < 3; z++) cerca(M0[r].reduce((t, x, o) => t + x * pub[o][z], 0) / K0[z], +(r === z), 2e-4, "matriz publicada");
  // Términos estacionarios contra vórtices discretos: sustentación, momento en el eje elástico y momento de charnela.
  const N = 400, d = 2 / N, xv = Array.from({ length: N }, (_, r) => -1 + (r + 0.25) * d), xc = xv.map((x) => x + d / 2), pan = (w) => { const H = xc.map((x, r) => [...xv.map((v) => 1 / (2 * PI * (x - v))), w(x)]); for (let r = 0; r < N; r++) { let p = r; for (let o = r + 1; o < N; o++) if (Math.abs(H[o][r]) > Math.abs(H[p][r])) p = o; [H[r], H[p]] = [H[p], H[r]]; for (let o = r + 1; o < N; o++) { const f = H[o][r] / H[r][r]; if (f) for (let v = r; v <= N; v++) H[o][v] -= f * H[r][v]; } } const G = Array(N).fill(0); for (let r = N - 1; r >= 0; r--) { let t = H[r][N]; for (let o = r + 1; o < N; o++) t -= H[r][o] * G[o]; G[r] = t / H[r][r]; } const su = (f) => G.reduce((t, g, r) => t + g * f(xv[r]), 0); return [su(() => 1), -su((x) => x - k), -su((x) => Math.max(0, x - c))]; };
  const est = A.matriz({ n: 3, w2: [0, 0, 0], fr: [{ w: 1, H: [1, 0, 0], A: [0, 1, 0], B: [0, 0, 1], T, c, b, a: k }] }, [0, 0], 1, 1);
  [[1, () => 1], [2, (x) => +(x > c)]].forEach(([z, w]) => pan(w).forEach((x, r) => cerca((r ? -1 : 1) * est[r][z][0] / x, 1, 0.03, `estacionario ${r}${z}`)));
  const fl = A.inicio(q, 1.225, 500, 50); a.ok(fl.U > 290 && fl.U < 310, "sección con alerón: el memorando la estudia a 290. " + fl.U); }
// Cóndor: rigidez contrastada con CalculiX, masas conservadas y VD de CS 22.335(f).
const P = R.base, B = C.masas(P), G = B.G, k = C.cargas(P, B.total, G); a.ok(k.Vd >= k.vd1 && k.Vd >= 1.35 * k.vh - 1e-9 && k.Vd >= k.Va);
const w = F.torsion; cerca(w.viga.giro / w.mallas.at(-1).giro, 1, 0.05, "torsión frente a CalculiX"); cerca(w.viga.flecha / w.mallas.at(-1).flecha, 1, 0.25, "flexión frente a CalculiX");
for (const arquitectura of ["sandwich", "tubular"]) {
  const Z = { ...P, arquitectura }, z = C.masas(Z), s = A.propiedades(Z, z); let m = 0; const N = 4000; for (let i = 0; i < N; i++) { const q = s(((i + 0.5) * G.s) / N); m += (2 * q.m * G.s) / N; a.ok(q.GJ > 0 && q.EI > 0 && q.I * q.m > q.S ** 2 && q.xe > 0.1 && q.xe < 0.5); }
  const ala = z.filas.filter((f) => /^(Pieles sándwich|Borde de ataque rígido|Tela ORATEX|Costillas|Cordones|Alma|Células|Soporte rígido|Contrapeso)/.test(f.nombre)).reduce((t, f) => t + f.kg, 0); a.ok(m > 0.85 * ala && m <= ala * 1.02, `masa del ala ${m} de ${ala}`);
}
{ const s = A.propiedades(P, B); let k = 0; for (let i = 0; i < 4000; i++) k += (2 * s(((i + 0.5) * G.s) / 4000).lastre * G.s) / 4000; const kg = B.filas.find((f) => f.nombre.startsWith("Contrapeso")).kg; cerca(k / kg, 1, 0.01, "mismo contrapeso en masas y flameo"); a.ok(!C.masas({ ...P, contrapeso: 0 }).filas.some((f) => f.nombre.startsWith("Contrapeso"))); }
const r = A.condor(P, B); a.ok(r.flameo > r.meta && r.inversion > r.meta); a.ok(r.casos.every((c) => !c.perdidos.some((p) => p[1] < c.eas && p[0] === c.modo)));
{ const c = r.casos.find((x) => x.borde === "antisimetrica" && !x.h); cerca(A.inicio(c.Q, 1.225, r.tope, 22).U, c.eas, 1.5, "dos métodos en el Cóndor"); }
const peor = (f) => Math.min(...f.casos.map((c) => c.eas ?? Infinity)); a.ok(peor(r.aleron[0]) < r.meta, "sin contrapeso no cumple y se dice"); a.ok(r.aleron.slice(1).every((f, i) => peor(f) > peor(r.aleron[i])), "el contrapeso ayuda");
{ const d = r.aleron.find((f) => f.contrapeso === r.diseno); a.ok(peor(d) > r.meta && r.sens.every((q) => q.casos.at(-1) > r.meta), "el diseño supera 1,2 VD también con las variaciones"); }
console.log("flameo:", r.aleron.map((f) => `${f.contrapeso * 100}% ${f.kg.toFixed(1)}kg ${(peor(f) * 3.6).toFixed(0)}`).join(" | "), r.sens.map((q) => q.nombre + " " + q.casos.map((v) => (v * 3.6).toFixed(0))).join(" | ")); console.log("Flameo del Cóndor: correcto");
