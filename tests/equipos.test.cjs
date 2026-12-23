// Equipos de la flota: catálogo, geometría, salidas, cálculo y cascos.
// El ajuste sin choques se comprueba aparte con tools/cascos_flota.py --check.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const E = require("../projects/flota/equipos"),
  C = require("../core/componentes"),
  J = require("../projects/flota/conjunto"),
  Cascos = require("../projects/flota/cascos"),
  Aero = require("../aero"),
  { flota } = require("../projects/flota/sistemas");
const cerca = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, `${m}: ${a} y ${b}`);
const cerrado = (f, m) => {
  const n = new Map(),
    v = (p) => p.map((x) => (Math.round(x * 1e4) || 0)).join();
  for (const t of f)
    for (let i = 0; i < 3; i++) {
      const a = v(t[i]),
        b = v(t[(i + 1) % 3]);
      if (a === b) continue;
      const [k, s] = a < b ? [a + "|" + b, 1] : [b + "|" + a, -1];
      n.set(k, (n.get(k) ?? 0) + s);
    }
  assert([...n.values()].every((x) => x === 0), m + " abierto");
};
const vol = (f) =>
  f.reduce(
    (s, [a, b, c]) =>
      s +
      (a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6,
    0,
  );

// Las 19 aeronaves llevan equipos.
assert.deepEqual(
  [...E.ids].sort(),
  Aero.catalog.map((x) => x[0]).sort(),
);
for (const [k, p] of Object.entries(E.catalogo)) {
  assert(J.origen[p.origen], k);
  assert(p.gramos >= 0 && p.medidas.length === 3 && p.medidas.every((x) => x > 0), k);
  if (p.origen !== "estimacion") assert.match(p.fuente ?? "", /^https:\/\//, k + " sin fuente");
}
// Tablas de empuje: cumplen W = V × A y no bajan más de un 1 % al acelerar.
// La ficha del AT2814 satura entre el 95 y el 100 %.
for (const [k, t] of Object.entries(E.ensayo))
  t.forEach((f, i) => {
    cerca(f[2] * f[3], f[5], f[5] * 0.01, k);
    if (i) for (const c of [1, 3, 5]) assert(f[c] > 0.99 * t[i - 1][c], k);
  });

const formas = new Set();
for (const id of E.ids) {
  const r = E.calcular(id);
  // La arquitectura publicada y el diseño coinciden en motores y servos.
  assert.equal(r.salidas.length, flota[id].salidas, id + " salidas");
  assert(r.salidas.length <= 13, id + " supera la controladora");
  const num = r.salidas.map((s) => s[0]);
  assert(num.every((n, i) => n <= 13 && (!i || n > num[i - 1])), id + " numeración");
  // Un motor de sustentación no comparte grupo de salidas con un servo.
  if (r.tipo === "sustentacion") {
    const g = (f) => new Set(r.salidas.filter(f).map((s) => E.grupoSalida(s[0]))),
      lift = g((s) => /^Motor/.test(s[1]) && !/crucero/.test(s[1])),
      otros = g((s) => !/^Motor/.test(s[1]) || /crucero/.test(s[1]));
    assert([...lift].every((x) => !otros.has(x)), id + " grupos de salida");
  }
  const motores = r.salidas.map((s) => s[2]).filter((f) => f >= 33 && f <= 40);
  assert.equal(new Set(motores).size, motores.length, id + " motor repetido");
  // Suma y centro de masas rehechos desde la lista.
  cerca(Object.values(r.masas).reduce((a, b) => a + b, 0), r.masa, 0.5, id + " masa");
  assert(r.masa > 300 && r.masa < 5000, id);
  if (r.relacion !== undefined && r.tipo === "sustentacion")
    assert(r.relacion >= 2, id + " empuje/peso " + r.relacion);
  assert(r.resultados.length > 1 && r.hallazgos.length, id);
  for (const x of [...r.resultados.flat(), ...r.hallazgos])
    assert(typeof x === "string" && !/NaN|undefined|Infinity/.test(x), id + ": " + x);
  for (const e of r.lista) {
    const clave = e.ref + JSON.stringify(e.medidas) + JSON.stringify(e.opciones ?? {});
    if (formas.has(clave)) continue;
    formas.add(clave);
    const s = C.construir(e, e.opciones);
    assert(s.length, clave);
    for (const x of s) {
      cerrado(x.f, clave);
      assert(vol(x.f) > 0, clave + " invertido");
    }
  }
  // Casco: dentro del formato, cerrado y con tapa.
  const b = fs.readFileSync(path.join(__dirname, "../projects/flota/cascos", id + ".bin")),
    partes = J.leer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), r.k);
  assert.deepEqual([...new Set(partes.map((p) => p.tipo))].filter((t) => t !== "movil").sort(), ["casco", "tapa"], id);
  for (const p of partes) cerrado(p.f, id + " " + p.nombre);
  assert(Cascos[id] ?? Cascos.modelos?.[id], id);
  const m = J.montar(id, b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.equal(m.equipos.length, r.lista.length);
  // Cada equipo de la lista sale una vez en la tabla descargable.
  assert.equal(J.resumen(r).reduce((s, e) => s + e.cantidad, 0), r.lista.length);
  assert.equal(J.csv(id).split("\r\n").length, J.resumen(r).length + 1);
}
console.log(`Equipos: ${E.ids.length} modelos y ${formas.size} componentes 3D cerrados`);
