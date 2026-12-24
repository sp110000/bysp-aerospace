const assert = require("node:assert/strict"), R = require("../projects/jaguar/registro"), C = require("../projects/jaguar/calculo"), G = require("../projects/jaguar/geometria");
const cerca = (a, b, tol, q) => assert.ok(Math.abs(a - b) <= tol, `${q}: ${a} frente a ${b}`);
// Atmósfera estándar de 1976.
cerca(C.aire(0).rho, 1.225, 0.001, "densidad en tierra"); cerca(C.aire(11000).p, 22700, 60, "presión a 11 km"); cerca(C.aire(50000).p, 79.8, 1, "presión a 50 km");
// El mismo modelo, con los datos públicos del Falcon 9, da los tiempos publicados sin ajustarlos.
const k = C.contraste(), f = R.falcon.publicado; cerca(k.corte1, f.corte1, 10, "corte de la primera etapa"); cerca(k.corte2, f.corte2, 15, "llegada a órbita"); cerca(k.tQ, f.maxQ, 5, "presión máxima");
cerca(k.desechable * C.ajuste, f.desechable, 150, "carga sin regreso ajustada"); cerca(k.barco * C.ajuste, f.barco, 200, "carga con barco ajustada");
// Ecuación del cohete: el salto en vacío y sin gravedad no puede ganarle a la energía disponible.
const X = C.todo(R.base), ve = R.base.ispV * C.g0; assert.ok(X.llega && X.max > 15000 && X.max < 17000); assert.ok(Math.hypot(X.r.p.s[2], X.r.p.s[3]) < ve * Math.log(X.total / (X.total - X.V.e1.prop + X.r.resv)));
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
// Procedencia y madurez.
assert.equal(R.madurez, "M1"); for (const m of Object.values(R.motores)) assert.ok(R.fuentes[m.fuente] && m.conf); for (const o of R.otros) assert.ok(R.fuentes[o[3]]); for (const [, u] of Object.values(R.fuentes)) assert.match(u, /^https:\/\//);
console.log("Jaguar R1: correcto");
