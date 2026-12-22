const assert = require("node:assert/strict");
const { Trials: T } = require("./trials.js");
const { BSP: B } = require("./model.js");
const { Power: P } = require("./power.js");
const [ref, test] = T.roles;
const p = {
  ...B.defaults,
  power: {
    protocol: "A",
    ref: "=prueba",
    thrust: 100,
    volts: 10,
    amps: 2,
    seconds: 30,
  },
};
const a = T.capture(p, ref);
assert.throws(() => T.capture(p, test), /lote/);
p.power.lot = "Muestra 1";
p.power.amps = 1.8;
const b = T.capture(p, test);
assert.equal(a.data.amps, 2);
assert.equal(T.metrics(a).yield, 5);
assert.match(T.compare(a, b), /-10.00 %/);
assert.equal(T.compare(b, a), T.compare(a, b));
for (const k of ["geometry", "seconds", "volts", "thrust", "protocol"]) {
  assert.match(
    T.compare(a, { ...b, data: { ...b.data, [k]: 999 } }),
    /Sin comparación/,
  );
}
for (const v of [undefined, [], [a, b]]) assert(T.valid(v));
for (const v of [
  null,
  [null],
  [{ ...a, role: "?" }],
  [{ ...b, at: "invalid" }],
  Array(81).fill(a),
  [{ ...b, data: { ...b.data, volts: 0 } }],
])
  assert(!T.valid(v));
assert.throws(() => T.capture({ ...p, n: 3 }, ref));
assert.throws(() =>
  T.capture({ ...p, power: { ...p.power, protocol: " " } }, ref),
);
assert.throws(() => T.capture({ ...p, trials: Array(80).fill(a) }, ref));
assert.throws(() =>
  T.capture({ ...p, power: { ...p.power, geometry: "otra" } }, ref),
);
p.trials = [a, b];
assert.match(T.csv(p), /'=prueba/);
assert.equal(T.files(p)["banco/ensayos.csv"].split("\r\n").length, 3);
assert.equal(P.signature(p), a.data.geometry);
console.log("Historial y comparación verificados con datos sintéticos");
const batch = {
  ...p,
  qty: 2,
  power: {
    turns: 10,
    series: 4,
    parallel: 2,
    diam: 0.5,
    length: 25,
    tails: 0,
    reserve: 25,
    copperPrice: 100000,
  },
};
assert.match(P.report(batch), /Hilo del lote · 60 m/);
assert.match(P.report(batch), /Costo teórico del cobre/);
assert(P.valid({ reserve: 0 }));
assert(!P.valid({ reserve: 101 }));
