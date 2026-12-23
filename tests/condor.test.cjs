// Cóndor S1: física contra soluciones conocidas, geometría y coherencia entre módulos.
const a = require("node:assert"), R = require("../projects/condor/registro"), C = require("../projects/condor/calculo"), G = require("../projects/condor/geometria"), M = require("../projects/condor/materiales"), T = require("../projects/condor/taller"), F = require("../projects/condor/fem"), P = R.base;
const cerca = (x, y, t, m) => a.ok(Math.abs(x - y) <= t, `${m}: ${x} frente a ${y}`);
// Atmósfera ISA.
cerca(C.aire(0).rho, 1.225, 0.001, "densidad al nivel del mar"); cerca(C.aire(5000).rho, 0.7364, 0.001, "densidad a 5000 m"); a.ok(C.aire(0, 15).rho < C.aire(0).rho);
// Línea sustentadora: placa elíptica como techo y valor clásico de Glauert para ala rectangular de AR 6.
const g = C.ala(6, 1); cerca(1 / g.e - 1, 0.049, 0.006, "Glauert, AR 6"); for (const t of [0.3, 0.5, 1]) { const x = C.ala(22, t); a.ok(x.e > 0.85 && x.e <= 1); a.ok(x.pendiente < 2 * Math.PI); }
// Sol: a mediodía en el ecuador en equinoccio la elevación es 90°.
cerca((C.elevacion(0, 81, 12) * 180) / Math.PI, 90, 1, "elevación"); a.equal(C.haurwitz(-0.1), 0);
for (const lugar of Object.keys(R.sol)) { const Q = { ...P, lugar, mes: 6 }, I = C.irradiancia(Q); let s = 0; for (let h = 5; h < 19; h += 0.02) s += I(h) * 0.02; cerca(s / 1000, R.sol[lugar].real[5], 0.05, "suma diaria " + lugar); }
// Vuelo: resistencia igual a la suma, planeo coherente.
const t = C.todo(P), B = t.B, v = C.vuelo(P, B.total, 21, C.aire(2500)); cerca(v.LD, v.CL / Object.values(v.CD).reduce((x, y) => x + y), 1e-9, "planeo"); cerca(v.caida * v.LD, 21, 1e-6, "caída");
// Masas: suman, y las dos arquitecturas no comparten la estructura.
cerca(B.filas.reduce((s, f) => s + f.kg, 0), B.total, 0.01, "masa"); const J = C.masas({ ...P, arquitectura: "tubular" }); a.ok(B.filas.every((f) => !/4130|ORATEX/.test(f.nombre))); a.ok(J.filas.every((f) => !/Góndola sándwich|Pieles sándwich/.test(f.nombre))); a.notEqual(B.total.toFixed(1), J.total.toFixed(1));
const mom = B.filas.reduce((s, f) => s + f.kg * f.x, 0) / B.total; cerca(mom, B.xcg, 1e-6, "centro de gravedad");
// Larguero: el momento en la raíz de una carga conocida.
const L = B.larguero, V0 = L.est[0].V; cerca(V0, (B.nd * 9.80665 * (B.total - B.mAla)) / 2, V0 * 0.01, "cortante en la raíz"); a.ok(L.est[0].sigma * 1.5 <= L.adm * 1.0001); a.ok(L.est.every((e, i, l) => !i || e.M <= l[i - 1].M));
// Energía: balance de la batería en toda la misión, sin crear energía.
{ const m = t.m, s = m.serie; a.ok(s.every((q) => q.E <= P.bateria + 1e-9 && q.E >= 0)); cerca(P.bateria + m.balance[0] - m.balance[1], s.at(-2).E + ((s.at(-2).gen - s.at(-2).con) * 0) / 1, 0.15, "balance"); a.ok(C.mision({ ...P, nubes: "despejado" }, B).distancia > m.distancia); a.ok(C.mision({ ...P, nubes: "cubierto" }, B).distancia < m.distancia); a.ok(C.mision({ ...P, viento: 20 }, B).distancia > m.distancia); a.match(C.mision({ ...P, crucero: 50 }, B).motivo, /pérdida/); }
// Un kilo más cambia poco el alcance: sin escalones por el paso de un minuto.
{ let ant = null; for (let k = 74; k <= 90; k++) { const Q = { ...P, piloto: k }, d = C.mision(Q, C.masas(Q)).distancia; if (ant !== null) a.ok(d <= ant && ant - d < 5, `salto de ${ant - d} km con ${k} kg`); ant = d; } }
// Las metas que no se cumplen se dicen.
a.equal(t.C.objetivos.find((o) => o.nombre === "Alcance").ok, t.m.distancia >= 500); a.ok(t.C.objetivos.some((o) => !o.ok), "la configuración de partida no cumple todo");
// Sensibilidad con el signo físico e incertidumbre reproducible.
for (const s of C.sensibilidad(P, B)) { if (["masa", "resistencia"].includes(s.k)) a.ok(s.mas < 0 && s.menos > 0, s.k); if (["etaHelice", "solarK", "bateria"].includes(s.k)) a.ok(s.mas > 0 && s.menos < 0, s.k); }
const u = C.incertidumbre(P, B, 60); a.deepEqual(u, C.incertidumbre(P, B, 60)); a.ok(u.p10 <= u.p50 && u.p50 <= u.p90);
// Presupuesto: sin precio no suma, y un precio propio sí.
const b = C.presupuesto(P, B); a.ok(b.filas.every((f) => (f.total === null) === (f.estado === "sincotizar"))); a.ok(b.filas.filter((f) => f.estado === "publicado").every((f) => R.fuentes[f.fuente]), "todo precio publicado tiene fuente"); const b2 = C.presupuesto(P, B, { helice: 1e6 }); a.equal(b2.sinCotizar, b.sinCotizar - 1); a.ok(b2.total > b.total);
for (const nucleo of R.opciones.nucleo.map((x) => x[0])) for (const proceso of ["preimpregnado", "humedo"]) for (const arquitectura of ["sandwich", "tubular"]) { const Q = { ...P, nucleo, proceso, arquitectura }, q = C.presupuesto(Q, C.masas(Q)); a.ok(Number.isFinite(q.total)); a.ok(C.estructura(Q).filas.every((f) => f.cumple), nucleo + arquitectura); }
// CalculiX: equilibrio, malla convergida en flecha y mismo caso que el cálculo.
const u2 = F.mallas.at(-1); a.ok(Math.abs(u2.reaccion / u2.fuerza - 1) < 0.01); cerca(u2.flecha, F.mallas.at(-2).flecha, 0.01, "flecha FEM"); cerca(F.viga, L.flechaLimite, 0.03, "fem.js al día"); cerca(F.masa, B.total, 0.2, "masa de fem.js");
// Materiales: valores físicos o null, y fuente.
a.ok(M.lista.length >= 18); for (const m of M.lista) { a.ok(m.densidad === null || m.densidad > 0, m.id); a.ok(M.clases[m.clase] && m.conf, m.id); }
// Geometría: finita, envergadura correcta, células iguales a las del cálculo y nada fuera de la góndola.
const ar = (f) => { const n = new Map(), k = (p) => p.map((x) => Math.round(x * 1e4)).join(); for (const c of f) for (let i = 0; i < 3; i++) { const x = k(c[i]), y = k(c[(i + 1) % 3]); if (x === y) continue; const q = x < y ? x + "|" + y : y + "|" + x; n.set(q, (n.get(q) ?? 0) + (x < y ? 1 : -1)); } return [...n.values()].filter(Boolean).length; };
for (const Q of [P, { ...P, arquitectura: "tubular" }, { ...P, b: 14, S: 12, largo: 7, solar: 0, bateria: 4, paracaidas: 0 }, { ...P, b: 26, S: 26, largo: 9.5, estrecha: 1 }]) for (const escalonado of [false, true]) {
  const p = G.piezas(Q, undefined, { escalonado }), xs = p.flatMap((x) => x.f.flatMap((c) => c.map((q) => q[0]))); a.ok(p.every((x) => x.f.every((c) => c.every((q) => q.every(Number.isFinite)))), "finita"); let mx = 0; for (const x of xs) mx = Math.max(mx, x); cerca(mx, Q.b * 500, 2, "semienvergadura"); a.equal(new Set(p.map((x) => x.id)).size, p.length, "ids únicos");
  if (!escalonado) { const n = p.filter((x) => x.capa === "solares").reduce((s, x) => s + x.f.length / 8, 0); a.equal(n, C.masas(Q).pv.celdas, "células dibujadas"); }
  if (Q.b === P.b) for (const [k, z] of Object.entries(p.medidas.ocupa)) a.ok(z < 1, `${k} sale de la góndola: ${z}`);
}
a.ok(G.piezas(P).medidas.holgura > 0.05);
for (const e of [20, 40]) { const m = G.maqueta(P, B, e); for (const q of [...m.piezas, ...m.utiles]) { a.equal(ar(q.f), 0, q.nombre + " cerrada"); a.ok(G.volumen(q.f) > 0, q.nombre + " orientada"); a.ok(Math.max(...q.medidas) < 235, q.nombre + " cabe"); } }
// Taller: lo que vuela exige inspección y lo impreso no vuela.
for (const q of T.partes) { a.ok(q[1].every((c) => T.clases[c]), q[0]); if (q[1].includes("imprimir")) a.equal(q[2], false, q[0]); }
a.equal(R.madurez, "M1"); a.equal(T.evidencias.filter((e) => e[2]).length, 1);
console.log("Cóndor S1: correcto");
