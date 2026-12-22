const { Master } = require("./master.js"),
  { Output } = require("./export.js"),
  { Modules } = require("./modules.js"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const catalog = require("./aero.js").catalog;
assert.equal(catalog.length, 19);
for (const [code] of catalog) {
  if (Master.types[code]) {
    const p = Master.template(code),
      d = Master.bench(p);
    Master.check(d, Output.pack(p, d));
    assert.equal(Master.resolve(code, { projects: [p], i: 0 }, d), d);
    assert.throws(() => Master.check(d, []));
    if (code === "X4") assert.equal(Master.count(d), 11);
    assert.throws(() => Master.staticModel(code));
  } else {
    const data = Uint8Array.from(
      fs.readFileSync("modules17/" + code + ".bin"),
    ).buffer;
    const d = Master.staticModel(code, data);
    assert(!d.parts.some((x) => x.sample));
    Master.check(d, Modules.pack(d, 220, 220));
  }
}
console.log("19 familias verificadas");
