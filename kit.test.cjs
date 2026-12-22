const { design, defaults, presets, normal } = require("./model.js").BSP;
const assert = require("node:assert");
function check(p) {
  const edges = new Set();
  for (let t of p.f) {
    const pts = t.map((a) => a.map(Math.fround));
    assert(Math.hypot(...normal(pts)) > 1e-6, p.label + " nulo " + pts);
    for (let i = 0; i < 3; i++) {
      const a = pts[i],
        b = pts[(i + 1) % 3];
      assert(!edges.has(a + "|" + b));
      if (!edges.delete(b + "|" + a)) edges.add(a + "|" + b);
    }
  }
  assert(
    !edges.size,
    p.label + " abierta " + JSON.stringify([...edges].slice(0, 3)),
  );
  assert(p.volume > 0);
}
let count = 0;
const { DisplayKit: K } = require("./kit.js"),
  { BSP: B } = require("./model.js"),
  A = require("./aero.js");
const { Output: O } = require("./export.js");
function interior(x, y, f) {
  return f.some(
    (tri) =>
      tri.every((v) => v[2] === 3) &&
      tri.every(([a, b], i) => {
        const [c, d] = tri[(i + 1) % 3];
        return (c - a) * (y - b) - (d - b) * (x - a) >= -1e-7;
      }),
  );
}
for (const [code] of A.catalog) {
  const kit = K.make(code, A.finishes[3]);
  for (const p of kit.parts) {
    check({ ...p, volume: B.vol(p.f) });
    const bytes = O.stl(O.origin(p.f));
    assert.equal(bytes.length, p.f.length * 50 + 84);
    for (const [x, y, z] of p.places)
      if (z === 3)
        assert(interior(x, y, kit.parts[0].f), [code, p.id, x, y].join(" "));
    count++;
  }
}
console.log(count + " STL cerrados con centros de apoyo comprobados");
