const B = require("./model").BSP,
  O = require("./export").Output;
const { d, beds, bundle } = require("./c19")(B, O, require("./c19-skin"));
const assert = require("node:assert/strict");
assert.equal(d.errors.length, 0);
assert.equal(d.parts.length, 6);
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
