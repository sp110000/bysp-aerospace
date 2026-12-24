const assert = require("node:assert/strict"), R = require("../projects/jaguar/registro"), C = require("../projects/jaguar/calculo"), G = require("../projects/jaguar/geometria");
const cerca = (a, b, tol, q) => assert.ok(Math.abs(a - b) <= tol, `${q}: ${a} frente a ${b}`);
// Atmósfera estándar de 1976.
cerca(C.aire(0).rho, 1.225, 0.001, "densidad en tierra"); cerca(C.aire(11000).p, 22700, 60, "presión a 11 km"); cerca(C.aire(50000).p, 79.8, 1, "presión a 50 km");
// El mismo modelo, con los datos públicos del Falcon 9, da los tiempos publicados sin ajustarlos.
const k = C.contraste(), f = R.falcon.publicado; cerca(k.corte1, f.corte1, 10, "corte de la primera etapa"); cerca(k.corte2, f.corte2, 15, "llegada a órbita"); cerca(k.tQ, f.maxQ, 5, "presión máxima");
cerca(k.desechable * C.ajuste, f.desechable, 150, "carga sin regreso ajustada"); cerca(k.barco * C.ajuste, f.barco, 200, "carga con barco ajustada");
// Ecuación del cohete: el salto en vacío y sin gravedad no puede ganarle a la energía disponible.
const X = C.todo(R.base), ve = R.base.ispV * C.g0; assert.ok(X.llega && X.max > 12000 && X.max < 13500); assert.ok(Math.hypot(X.r.p.s[2], X.r.p.s[3]) < ve * Math.log(X.total / (X.total - X.V.e1.prop + X.r.resv)));
assert.ok(X.carga.desechable > X.carga.barco && X.carga.barco > X.carga.base, "volver cuesta carga");
assert.ok(X.g.every((q) => q.g <= R.base.gMax + 0.01), "límite de aceleración"); const u = X.g.at(-1); cerca(u.h, 300000, 1500, "altura final"); cerca(u.m, X.V.e2.seca + 10000 + X.r.sobra, 900, "masa final"); assert.ok(X.g.every((q, i) => !i || q.m <= X.g[i - 1].m + 1e-6), "la masa solo baja");
// Más impulso o menos masa vacía mejora; más órbita empeora.
for (const [t, d] of C.sensibilidad(R.base, X.max)) assert.ok(d > -50, t); assert.ok(C.todo({ ...R.base, orbita: 600 }).max < X.max);
// Saltos.
for (const [m, h] of [["espacio", 1e5], ["estratosfera", 4e4]]) { const Y = C.todo({ ...R.base, mision: m, regreso: "base" }); cerca(Y.s.h, h, 400, m); assert.ok(Y.s.gm <= 3.01 && Y.s.prop < X.V.e1.prop && Y.s.resv > 0); }
// Un cohete que no puede volar lo dice y no inventa resultados.
const mal = C.todo({ ...R.base, n1: 3 }); assert.ok(!mal.llega && mal.falla && mal.max === 0 && !mal.g.length); assert.ok(!C.todo({ ...R.base, n1: 1, empuje: 100, mision: "espacio" }).llega);
// Extremos editables: sin NaN.
for (const p of R.parametros) for (const v of [p[4], p[5]]) { const Y = C.todo({ ...R.base, [p[0]]: v }); assert.ok(Number.isFinite(Y.max) && Number.isFinite(Y.L.total), p[0] + " " + v); for (const c of ["nave", "cofia"]) assert.ok(G.piezas({ ...R.base, [p[0]]: v, cabeza: c }).every((q) => q.f.flat(2).every(Number.isFinite)), p[0]); }
// Geometría: largos iguales al cálculo, piezas con nombre único y cuerpos cerrados.
const cerrada = (f) => { const m = new Map(), q = (p) => p.map((x) => Math.round(x * 1e5)).join(); for (const t of f) for (let i = 0; i < 3; i++) { const a = q(t[i]), b = q(t[(i + 1) % 3]); m.set(a + "|" + b, (m.get(a + "|" + b) ?? 0) + 1); } return [...m].every(([e, c]) => m.get(e.split("|").reverse().join("|")) === c); };
for (const patas of [false, true]) { const ps = G.piezas(R.base, { patas }); assert.equal(new Set(ps.map((p) => p.id)).size, ps.length); for (const p of ps) { assert.ok(p.f.length && G.color[p.color], p.id); if (p.capa === "cuerpo" || ["patas", "nave"].includes(p.capa)) { assert.ok(cerrada(p.f), p.id + " abierta"); assert.ok(G.volumen(p.f) > 0, p.id); } } cerca(ps.medidas.z.zG - ps.medidas.z.zA + ps.medidas.faldon + ps.medidas.punta, X.L.total, 0.01, "largo"); if (patas) cerca(Math.min(...ps.filter((p) => p.capa === "patas").flatMap((p) => p.f.flat().map((v) => v[2]))), ps.medidas.suelo, 0.35, "las patas tocan el suelo"); }
assert.equal(G.piezas({ ...R.base, n1: 5 }).find((p) => p.id === "motores1").nombre.split(" ")[0], "5");
// Competidores: cifras con fuente; las ideas mejoran la carga y no cambian los datos de partida.
for (const q of R.competidores) { assert.ok(R.fuentes[q[8]] && q[5] > 0 && (q[4] === null || (q[5] / q[4] > 0.005 && q[5] / q[4] < 0.06)), q[0]); } const antes = JSON.stringify(R.base), id = C.ideas(R.base); assert.equal(JSON.stringify(R.base), antes); assert.ok(id[0][1] > X.max && id[1][1] < X.max);
// Segunda etapa: los valores de partida son los de su ficha y el hidrógeno ocupa más.
for (const [k, c] of [["empuje2", R.arriba.hidrogeno.F / 1000], ["isp2", R.arriba.hidrogeno.isp], ["eps2", R.arriba.hidrogeno.eps]]) assert.equal(R.base[k], c); for (const a of Object.values(R.arriba)) assert.ok(a.fuentes.every((k) => R.fuentes[k]));
assert.ok(C.medidas(R.base).comb > 3 * C.medidas({ ...R.base, comb2: "metano" }).comb); cerca(C.medidas({ ...R.base, prop2: 105.2, d: 6.6 }).comb * Math.PI * 3.3 ** 2, (105200 / 6.88 / 70.8) * 1.04, 1, "volumen de hidrógeno");
// Regreso de la nave: contraste con el vuelo STS-3 y con cifras publicadas del transbordador.
const N = require("../projects/jaguar/nave"), K = N.contraste(); for (const [x, med, cal] of K.flujo) assert.ok(Math.abs(cal / med - 1) < 0.25, `flujo ${x}: ${cal}`);
cerca(K.punto.h, N.vuelo.h, 4000, "altura STS-3"); cerca(K.punto.v, N.vuelo.v, 150, "velocidad STS-3"); cerca(K.nariz.T, N.vuelo.nariz, 100, "nariz"); assert.ok(Math.min(...K.tejas) > 0.025 && Math.max(...K.tejas) < 0.127);
const V = N.regreso(R.base), W = N.regreso({ ...R.base, nave: 15 }); assert.ok(V.tr.at(-1).h < 500 && V.gm < 3.5 && V.vientre[0].T < 1260 && V.nariz.T < 1593 && V.choque.T > V.borde.T); assert.ok(W.nariz.T > V.nariz.T && W.util > V.util);
cerca(V.masas.reduce((a, b) => a + b[1], 0) + V.util, 10000, 0.01, "masas"); for (const v of V.vientre) { const f = (p, T) => N.calor.vientre(p, T, V.q, v.x); assert.ok(N.conduce(V.tr, f, v.e) <= 177 && N.conduce(V.tr, f, v.e * 0.9) > 177, "teja justa"); }
assert.ok(N.regreso({ ...R.base, rn: 0.3 }).nariz.T > V.nariz.T); const pr = N.pared(() => 1e5); cerca(0.88 * 5.670374e-8 * pr ** 4, 1e5, 1, "pared radiante"); cerca(N.salida(300, 300).dv, 0, 1e-6, "sin frenar no baja");
// Conducción: sin calor externo la estructura no se calienta.
assert.ok(N.conduce(V.tr, () => 0, 0.05) < 21); cerca(V.F.envergadura, 7.224, 0.001, "envergadura");
for (const m of N.motores(R.base, V)) { cerca(m.flujo * m.isp * 9.80665, m.F, 1e-6 * m.F, m.id); assert.match(m.id, /^T[MHP]-/); assert.ok(!m.ref || R.motores[m.ref] || R.fuentes[m.ref] || N.fuentes[m.ref]); } for (const m of N.materiales) assert.ok(N.fuentes[m.fuente]); for (const e of N.electronica) assert.ok(!e[4] || N.fuentes[e[4]]);
// Estructura: valores a mano, contraste publicado, equilibrio de masas y sentido físico.
const S = require("../projects/jaguar/estructura"), T = require("../projects/jaguar/partes"), Z = require("../core/ensamble"), est = S.calcula(R.base);
cerca(S.gamma(1000), 1 - 0.901 * (1 - Math.exp(-Math.sqrt(1000) / 16)), 1e-9, "SP-8007"); cerca(S.areaCupula(1, 1), 2 * Math.PI, 1e-3, "media esfera"); cerca(S.contraste().calculada, S.contraste().publicada, 2e-4, "anillo del Super Heavy"); assert.ok(S.refuerzo(0.2) > S.refuerzo(0.05) && S.refuerzo(50) <= 0.25);
for (const q of est.cil) for (const a of q.anillos) { assert.ok(a.t >= (q.etapa === 1 ? S.hip.min1 : S.hip.min2) - 1e-9); assert.ok((S.hip.FU * a.p * est.r) / a.t <= S.aceros.medio.u * S.hip.soldadura * 1.0001, "presión"); assert.ok(S.aguanta(a.t, est.r, q.p * 0.9) + (q.p * 0.9 * est.r) / 2 >= S.hip.FU * a.nl * 0.9999, "pandeo"); }
for (const [i, L] of [est.L.ch4a, est.L.loxa, est.L.comb, est.L.loxb].entries()) cerca(est.cil[i].anillos.reduce((a, b) => a + b.h, 0), L, 1e-6, "largo de anillos");
cerca(est.eps1, R.base.eps1, 0.1, "masa 1"); cerca(est.eps2, R.base.eps2, 0.1, "masa 2"); assert.ok(S.nave(R.base, V).masa < S.nave(R.base, V).supuesta); { const a = JSON.stringify([S.hip, S.mat]), l = S.alternativas(R.base); assert.equal(JSON.stringify([S.hip, S.mat]), a); assert.ok(l[1][3] < l[0][3] && l[2][3] < l[0][3]); } assert.equal(S.calcula({ ...R.base, n1: 1, empuje: 100 }), null);
// Piezas: cada una existe en 3D, las masas cuadran con las etapas y el armado respeta el orden.
for (const Q of [R.base, { ...R.base, cabeza: "cofia" }, { ...R.base, comb2: "metano", empuje2: 944, isp2: 337, eps2: 7.7 }, { ...R.base, n1: 5, empuje: 1500, d: 6 }]) {
  const e = S.calcula(Q), nv = Q.cabeza === "nave" ? N.regreso(Q) : null, A = T.arma(Q, e, nv), g = G.piezas(Q, { E: e }), partes = new Set(g.map((p) => p.parte)); assert.equal(new Set(g.map((p) => p.id)).size, g.length); for (const p of A.orden) assert.ok(partes.has(p.id), "sin 3D " + p.id); for (const p of partes) assert.ok(A.por.has(p), "sin ficha " + p); for (const p of g) assert.ok(p.f.length && p.f.flat(2).every(Number.isFinite), p.id);
  const fuera = [...e.e1, ...e.e2].filter((q) => ["fluido", "margen"].includes(q[3])).reduce((a, q) => a + q[1], 0), cof = nv ? Math.max(e.adaptador, Q.cofia * 1000) : Q.cofia * 1000, nave = nv ? nv.masas.filter((q) => !/^(Propelente|Margen)/.test(q[0])).reduce((a, q) => a + q[1], 0) : 0; cerca(A.resumen().masa, e.S1 + e.S2 - fuera + cof + nave, 1, "masa de las piezas");
  let s = new Set(), k = 0; for (let p; (p = A.siguiente(s)); k++) { assert.ok(p.tras.every((t) => s.has(t))); s = A.monta(p.id, s); } assert.equal(k, A.orden.length); for (let p; (p = A.ultima(s)); k--) s = A.quita(p.id, s); assert.equal(s.size, 0); assert.equal(k, 0);
}
{ const A = T.arma(R.base, est, V), s = A.monta("c1", new Set()); assert.equal(A.monta("c2", s), s, "sin apoyo no se monta"); const s2 = A.monta("ch4-a1", s); assert.equal(A.quita("c1", s2), s2, "con algo encima no se quita"); assert.equal(A.limpia(["c1", "ch4-a2", "nada"]).size, 1); assert.ok(A.montaConjunto("inter", new Set()).has("c1")); const f = T.csv(A).split("\r\n"); assert.equal(f.length, A.orden.length + 1); const g = T.gajo(2.1); cerca(g.n * g.ancho, 2 * Math.PI * 2.1, 1e-9, "gajos"); const x = T.dxf(A, 2.1); assert.equal(x.split("POLYLINE").length - 1, 36); assert.match(x, /EOF\r\n$/); cerca(T.desarrollo(2.1, 0.002), Math.PI * 4.198, 1e-9, "desarrollo");
  const m = (o) => ({ id: "a", conj: "x", masa: 1, clase: "FABRICAR", pais: "si", tras: [], ...o }), c = [["x", "X"]]; assert.throws(() => Z.crea([m({ tras: ["b"] }), m({ id: "b", tras: ["a"] })], c), /círculo/); assert.throws(() => Z.crea([m({}), m({})], c), /repetida/); assert.throws(() => Z.crea([m({ tras: ["z"] })], c), /falta z/); for (const q of T.talleres) assert.ok(!q[4] || T.fuentes[q[4]]); for (const q of T.camino) for (const k of q[3]) assert.ok(T.fuentes[k]); }
// Procedencia y madurez.
assert.equal(R.madurez, "M1"); for (const m of Object.values(R.motores)) assert.ok(R.fuentes[m.fuente] && m.conf); for (const o of R.otros) assert.ok(R.fuentes[o[3]]); for (const [, u] of Object.values(R.fuentes)) assert.match(u, /^https:\/\//);
console.log("Jaguar R1: correcto");
