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
    const c = d.parts.find((t) => t.id === "C1");
    assert(c.volume > 0 && c.grams > 0);
    const edges = new Set();
    for (const t of c.f)
      for (let i = 0; i < 3; i++) {
        const a = t[i].join(),
          b = t[(i + 1) % 3].join();
        assert(a !== b && !edges.has(a + "/" + b));
        edges.add(a + "/" + b);
      }
    for (const key of edges)
      assert(edges.has(key.split("/").reverse().join("/")));
    assert.equal(Master.resolve(code, { projects: [p], i: 0 }, d), d);
    assert.throws(() => Master.check(d, []));
    if (code === "X4") assert.equal(Master.count(d), 12);
    assert.throws(() => Master.parametric(code));
  } else {
    const data = Uint8Array.from(
      fs.readFileSync("modules17/" + code + ".bin"),
    ).buffer;
    const d = Master.parametric(code, data);
    assert(!d.parts.some((x) => x.sample));
    Master.check(d, Modules.pack(d, 220, 220));
    Master.shape(code, [110, 90, 100, 0.25]);
    const alt = Master.parametric(code, data);
    const tray = alt.parts.find((t) => t.group === "Interior");
    assert(Math.abs(tray.size[0] - (14.6 * 0.6 * 1.1 - 0.5)) < 0.001);
    assert.throws(() => Master.shape(code, [0, 0, 0, 0.25]));
    const files = Modules.files(alt, Modules.pack(alt, 220, 220));
    assert(files["Referencia/Ensamble.3mf"].length > 1000);
  }
}
console.log("19 familias verificadas");
