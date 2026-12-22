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
for (const n of [1, 2, 3, 5]) {
  let total = 0;
  for (const motor of [12, 16, 19])
    for (const play of [0.2, 0.3, 0.4, 0.5, 0.6])
      for (const plate of [2.5, 3, 4, 6]) {
        const [span, prop] = presets[n],
          p = { ...defaults, n, span, prop, plate, motor, play },
          d = design(p);
        assert.deepEqual(d.errors, []);
        for (const piece of d.parts) {
          check(piece);
          total++;
          assert.equal(
            d.items.filter((i) => i.id === piece.id).length,
            piece.qty,
          );
        }
        assert(d.hardware.every((a) => Number.isInteger(a[1])));
        if (plate === 3 && motor === 16 && play === 0.4) {
          const beds = pack(p, d);
          assert.equal(
            beds.flatMap((x) => x.list).length,
            d.parts.reduce((s, a) => s + a.qty, 0),
          );
          assert(bundle(p, d, beds, "{}").size > 10000);
          console.log(d.code, beds.length, d.grams);
        }
      }
  console.log(n, total);
}
for (const span of [80, 120, 140, 180])
  for (const pedestal of [18, 36, 60])
    for (const plinth of [60, 78, 100]) {
      const p = { ...defaults, n: 0, span, pedestal, plinth },
        d = design(p);
      assert.equal(d.parts.length, 7);
      d.parts.forEach(check);
      assert.equal(pack(p, d).flatMap((b) => b.list).length, 7);
      assert.equal(d.title, "BySP Delta D1");
      assert(d.parts.every((t) => t.volume > 0 && Number.isFinite(t.volume)));
    }
assert(
  design({ ...defaults, n: 0, span: 180, bed: 100, depth: 100 }).errors.length,
);
console.log("D1: 36 configuraciones verificadas");
for (const span of [80, 150, 180])
  for (const badge of ["BySP", "Sin insignia"]) {
    const p = { ...defaults, n: 9, span, badge },
      d = design(p);
    assert(d.display && !d.errors.length);
    assert.equal(d.parts.length, badge === "BySP" ? 8 : 7);
    d.parts.forEach(check);
    assert.equal(pack(p, d).flatMap((b) => b.list).length, d.parts.length);
  }
console.log("D2 verificado");
