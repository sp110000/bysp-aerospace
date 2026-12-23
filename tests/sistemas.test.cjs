// Sistemas del C19 y arquitectura de la flota.
const assert = require("node:assert/strict");
const { BSP: B } = require("../model"),
  { Output: O } = require("../export"),
  R = require("../projects/c19/registro"),
  S = require("../projects/c19/sistemas"),
  Skin = require("../c19-skin"),
  { flota, filas } = require("../projects/flota/sistemas"),
  Aero = require("../aero"),
  Supply = require("../hardware18"),
  C19 = require("../c19");
const { d, sistemas: r } = C19(B, O, Skin, R);
const cerca = (a, b, tol, m) =>
  assert(Math.abs(a - b) <= tol, `${m} ${a} ${b}`);

// La tabla publicada es coherente: W = V × A y todo crece con el acelerador.
for (const [h, t] of Object.entries(S.datos.ensayo))
  t.forEach((f, i) => {
    cerca(f[2] * f[3], f[5], f[5] * 0.005, h);
    if (i) for (const c of [0, 1, 3, 4, 5]) assert(f[c] > t[i - 1][c], h);
  });
// El exponente 1,5 usado bajo la tabla se parece al que da la propia tabla.
for (const t of Object.values(S.datos.ensayo)) {
  const a = t[0],
    b = t.at(-1);
  cerca(Math.log(b[5] / a[5]) / Math.log(b[1] / a[1]), 1.5, 0.25, "exponente");
  assert.equal(S.potencia(t, a[1]), a[5]);
  assert.throws(() => S.potencia(t, b[1] + 1), /fuera de la tabla/);
}
// Cuentas independientes.
cerca(r.vacia, 308.2 + 463, 0.2, "masa");
cerca(r.cg[0], 0, 0.05, "simetría");
cerca(r.brazo.tension, (16.0479 * 99 * 3.5) / ((18.6 * 343) / 12), 0.01, "σ");
r.vuelo.forEach((v, i) => {
  assert(v.minutos[0] < v.minutos[1]);
  if (i) assert(v.minutos[1] < r.vuelo[i - 1].minutos[1]);
  assert(v.amperios < S.datos.xt60.continua);
});
const limite = S.datos.ajustes.find((x) => x[0] === "MOT_BAT_CURR_MAX");
assert.equal(+limite[1], S.datos.xt60.instantanea);
// Un brazo más grueso debe propagarse al cálculo.
const v = R.con({ brazo: 10 }),
  r2 = C19(B, O, Skin, v).sistemas;
assert(r2.brazo.flecha < r.brazo.flecha / 2 && r2.vacia > r.vacia);
// Flota completa, sin motorizar los estudios de forma.
assert.deepEqual(
  Object.keys(flota).sort(),
  Aero.catalog
    .map((x) => x[0])
    .filter((x) => !Aero.isStudy(x))
    .sort(),
);
for (const [id, s] of Object.entries(flota)) {
  assert.equal(s.salidas, s.motores + s.servos, id);
  assert.equal(filas(id).length, 6, id);
}
for (const id of ["D18", "L19"]) {
  assert.deepEqual(filas(id), []);
  assert.match(Supply.profiles[id][3], /excluido/);
}
console.log("Sistemas: C19 calculado y 17 arquitecturas");
