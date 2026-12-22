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
for (const n of [4, 6, 8])
  for (const fc of [20, 30.5])
    for (const motor of [12, 16, 19])
      for (let play of [0.2, 0.3, 0.4, 0.5, 0.6]) {
        let [span, prop] = presets[n];
        let d = design({ ...defaults, n, fc, motor, play, span, prop });
        assert(!d.errors.length);
        d.parts.forEach(check);
        count += d.parts.length;
      }
console.log(count + " mallas STL verificadas");
const { pack, bundle } = require("./export.js").Output;
for (const n of [4, 6, 8]) {
  let [span, prop] = presets[n],
    p = { ...defaults, n, span, prop },
    d = design(p),
    beds = pack(p, d);
  assert.equal(beds.flatMap((b) => b.list).length, 3 + 2 * n);
  for (let b of beds)
    for (let a of b.list) {
      assert(
        a.x >= 5 &&
          a.y >= 5 &&
          a.x + a.w <= p.bed - 5 &&
          a.y + a.h <= p.depth - 5,
      );
      for (let v of b.list)
        if (a !== v)
          assert(
            a.x + a.w + 5 <= v.x ||
              v.x + v.w + 5 <= a.x ||
              a.y + a.h + 5 <= v.y ||
              v.y + v.h + 5 <= a.y,
          );
    }
  assert(bundle(p, d, beds, "{}").size > 10000);
}
assert(design({ ...defaults, n: 8, span: 250, prop: 9 }).errors.length);
assert(design({ ...defaults, bed: 120, depth: 120 }).errors.length);
