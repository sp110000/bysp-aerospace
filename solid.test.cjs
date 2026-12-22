const assert = require("node:assert/strict"),
  fs = require("fs"),
  { Solid: S } = require("./solid.js"),
  { BSP: B } = require("./model.js"),
  { Output: O } = require("./export.js");
(async () => {
  let n = 0;
  for (const code of Object.keys(S.catalog)) {
    const src = S.parse(
      Uint8Array.from(fs.readFileSync("models16/" + code + ".bin")).buffer,
    );
    for (const scale of [
      ...new Set([
        65,
        100,
        150,
        code === "O1" ? 135 : code === "TS" ? 122 : 100,
      ]),
    ]) {
      const p = {
        code,
        scale,
        material: "PLA",
        bed: 220,
        depth: 220,
        height: 220,
        price: 0,
        qty: 1,
        accent: "#e20d2d",
      };
      const d = S.build(p, src),
        beds = O.pack(p, d);
      assert.ok(beds.length);
      assert.equal(beds.flatMap((b) => b.list).length, d.parts.length);
      assert.equal(
        d.paint.flatMap((g) => g.f).length,
        d.items.flatMap((t) => t.f).length,
      );
      for (const bed of beds)
        for (const obj of bed.list) {
          const i = d.parts.findIndex((q) => q.id === obj.id),
            part = d.parts[i];
          const edges = new Map(),
            f = obj.f.map((t) => t.map((v) => v.map(Math.fround)));
          for (const tri of f) {
            assert(
              Math.hypot(...B.normal(tri)) > 1e-6,
              code + " " + scale + " " + Math.hypot(...B.normal(tri)),
            );
            for (let j = 0; j < 3; j++) {
              const a = tri[j].join(","),
                b = tri[(j + 1) % 3].join(","),
                k = a < b ? a + "|" + b : b + "|" + a;
              let r = edges.get(k) || [0, 0];
              r[0]++;
              r[1] += a < b ? 1 : -1;
              edges.set(k, r);
            }
          }
          assert(
            [...edges.values()].every(([q, b]) => q === 2 && b === 0),
            code + " " + scale + " open",
          );
          assert(B.vol(f) > 0);
          const { min, size } = B.bounds(part.f);
          assert(Math.min(...B.bounds(obj.f).min) > -1e-6);
          assert(obj.x + obj.w <= p.bed - 5 && obj.y + obj.h <= p.depth - 5);
          f.forEach((tri, k) =>
            tri.forEach(([a, b, c], v) => {
              const X = a - obj.x,
                Y = b - obj.y;
              const [x, y, z] = (
                obj.quarter ? [Y, size[1] - X, c] : [X, Y, c]
              ).map((x, j) => x + part.min[j]);
              const back = part.sign
                ? [part.sign * z, y, -part.sign * x]
                : [x, y, z];
              assert(
                back.every(
                  (w, j) => Math.abs(w - d.items[i].f[k][v][j]) < 0.00003,
                ),
                code + " bad transform",
              );
            }),
          );
          n++;
        }
      if (
        process.env.OUT &&
        scale === (code === "O1" ? 135 : code === "TS" ? 122 : 100)
      ) {
        const blob = O.zip(S.files(p, d, beds));
        fs.writeFileSync(
          process.env.OUT + "/" + code + ".zip",
          Buffer.from(await blob.arrayBuffer()),
        );
      }
    }
    console.log(code, src.parts.length);
  }
  console.log(n, "verified");
})();
