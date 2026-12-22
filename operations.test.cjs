const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { Ops: O } = require("./operations.js"),
  { BSP: B } = require("./model.js");
for (const name of ["normal", "sin-gps"]) {
  const rows = O.parse(
    fs.readFileSync(__dirname + "/sitl/" + name + ".csv", "utf8"),
  );
  const a = O.analyze(rows);
  assert.equal(a.armed, 0);
  assert(a.duration >= 30);
  assert.equal(a.noFix === a.samples, name === "sin-gps");
  console.log(name, a);
}
const csv = O.header + "\n0,10,1,3,0\n1,10,3,3,1\n5,10,4,0,0";
const a = O.analyze(O.parse(csv));
assert.equal(a.gaps, 1);
assert.equal(a.wh, 20 / 3600);
assert.equal(a.mah, 4 / 7.2);
for (const bad of [
  csv.replace("1,10", "0,10"),
  csv.replace("1,10", "1,-1"),
  csv.replace("1,10", "1,NaN"),
  "bad",
])
  assert.throws(() => O.parse(bad));
const p = { ...B.defaults, ops: { items: [], log: { csv, source: "Test" } } },
  d = B.design(p);
const add = {
  code: "P01",
  serial: "CO-1",
  origin: O.origins[0],
  lot: "A",
  note: "Operador",
};
function apply(record) {
  p.ops.items = O.change(p, d, record);
  assert(O.valid(p.ops));
}
const move = (state) =>
  apply({ serial: "CO-1", state, note: "=test", unit: "X4-01" });
apply(add);
assert.throws(() => apply(add));
assert.throws(() => move(2));
move(1);
assert.equal(O.stock(p, d)[0].missing, 0);
p.span++;
assert.throws(() => move(2));
assert.equal(O.stock(p, d)[0].missing, 1);
p.span--;
move(2);
assert.equal(O.stock(p, d)[0].installed, 1);
move(3);
move(0);
move(4);
assert.throws(() => move(1));
assert.match(O.files(p, d)["operaciones/trazabilidad.csv"], /'=test/);
assert(!O.valid({ items: [...p.ops.items, ...p.ops.items] }));
assert(!O.valid({ items: [], log: { csv: "", source: "" } }));
for (const n of [1, 2, 3, 4, 5, 6, 8]) {
  const [span, prop] = B.presets[n],
    s = { ...p, n, span, prop, qty: 3 };
  assert(
    O.stock(s, B.design(s)).every(
      (v) => v.need > 0 && Number.isInteger(v.need),
    ),
  );
}
console.log("Operaciones V10 correctas");
