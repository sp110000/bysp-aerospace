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
assert.deepEqual(Object.keys(presets), ["1", "2", "3", "4", "5", "6", "8"]);
const M = require("./mini").Mini;
for (const code in M.catalog)
  for (const scale of [65, 100, 150]) {
    const p = { ...defaults, code, scale, base: 80, bed: 300, depth: 300 },
      d = M.sculpture(p);
    assert.equal(d.errors.length, 0);
    for (const part of d.parts) check({ ...part, volume: part.grams });
    assert.equal(pack(p, d).flatMap((b) => b.list).length, d.parts.length);
  }
console.log("10 maquetas y taller verificados en 3 escalas");

const { Power } = require("./power.js");
const kit = { ...defaults, kit: true, n: 4, leg: 65, prop: 5.1 };
const candidate = design(kit);
assert.deepEqual(candidate.errors, []);
candidate.parts.forEach(check);
assert(design({ ...kit, leg: 46 }).errors.length);
assert(candidate.hardware.some(([v]) => v.includes("Tekko32")));
assert(!design({ ...kit, n: 6 }).hardware.some(([v]) => v.includes("Tekko32")));
for (const motor of [12, 16, 19])
  for (const fc of [20, 30.5])
    for (const width of [16, 23])
      for (const play of [0.2, 0.6]) {
        const tools = Power.tooling({ ...kit, motor, fc, width, play });
        assert.equal(tools.length, 12);
        tools.forEach(check);
      }
assert.deepEqual(Power.files({ n: 3 }), {});
assert.equal(Object.keys(Power.files(kit)).length, 16);
assert(!Power.valid({ diam: 0 }));
assert(!Power.valid({ turns: 1.25 }));
assert(!Power.valid({ bad: 1 }));
assert(Power.valid({ tails: 0, ref: "Lote 1" }));
const sample = {
  ...kit,
  power: {
    turns: 10,
    series: 4,
    parallel: 2,
    diam: 0.5,
    length: 25,
    tails: 0,
    amps: 10,
    aux: 1,
    volts: 20,
    mass: 800,
    thrust: 200,
    pack: 40,
  },
};
assert.match(Power.report(sample), /6 m\n/);
assert.match(Power.report(sample), /820 W/);
assert.match(Power.report(sample), /Sin margen de corriente en batería/);
assert.match(Power.report(sample), /no supera el peso/);
console.log("V9: perfil 6S, 288 mallas de útiles y cálculos verificados");
const changed = {
  ...sample,
  n: 8,
  power: { ...sample.power, geometry: Power.signature(sample) },
};
assert(Power.stale(changed));
assert(!Power.report(changed).includes("820 W"));
