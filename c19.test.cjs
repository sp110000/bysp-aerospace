const B = require("./model").BSP,
  O = require("./export").Output;
const { d, beds, bundle } = require("./c19")(B, O, require("./c19-skin"));
const assert = require("node:assert/strict");
assert.equal(d.errors.length, 0);
assert.equal(d.parts.length, 7);
for (const t of d.parts) {
  assert(t.volume > 0);
  assert.equal(d.items.filter((x) => x.id === t.id).length, t.qty);
  assert.equal(
    beds.flatMap((b) => b.list).filter((x) => x.id === t.id).length,
    t.qty,
  );
}
console.log(d.grams, beds.length);
if (process.argv[2])
  bundle()
    .arrayBuffer()
    .then((b) => require("fs").writeFileSync(process.argv[2], Buffer.from(b)));
const { total, shopping, p } = require("./c19")(B, O, require("./c19-skin"));
assert.equal(total, 2215520);
assert.equal(shopping.length, 8);
assert.equal(p.prop, 5.1);
assert.equal(d.items.filter((x) => x.label === "V2207").length, 4);
assert.equal(beds.flatMap((x) => x.list).length, 13);
for (const [label, size] of Object.entries({
  ESC: [44, 45.6, 8],
  FC: [39.4, 41.6, 7.8],
  RP4TD: [23.7, 16.3, 4],
  "Ovonic máximo": [42, 80, 38],
  V2207: [27.5, 27.5, 31.35],
})) {
  const actual = B.bounds(d.items.find((x) => x.label === label).f).size;
  assert(
    actual.every((x, i) => Math.abs(x - size[i]) < 1e-6),
    label,
  );
}
