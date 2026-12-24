const assert = require("node:assert/strict");
global.BSP = require("./model.js").BSP;
const Aero = require("./aero.js"),
  V = require("./flight-view.js");
const fs = require("node:fs");
(async () => {
  assert.equal(new Set(Aero.catalog.map((c) => c[0])).size, 19);
  for (const [code] of Aero.catalog) {
    for (const i of [0, 1, 2, 3]) {
      const objects = Aero.geometry(code, i, i !== 3);
      assert(objects.some((o) => o.color === Aero.finishes[i][1]));
      if (i === 3) assert(objects.some((o) => o.color === "#ffce02"));
      assert(!objects.some((o) => o.color === "#0b2139"), code);
      assert(
        objects.some((o) => o.color === "#a4afba"),
        code,
      );
      assert(
        objects.some((o) => o.color === Aero.finishes[i][2]),
        code,
      );
      const model = V.mesh(objects);
      for (const arr of [model.pos, model.norm, model.col])
        assert(arr.every(Number.isFinite));
      assert(model.idx.every((j) => j < model.pos.length / 3));
      assert(model.pos.every((x) => Math.abs(x) < 190));
      if (i !== 3) continue;
      const buf = Buffer.from(await V.glb(model).arrayBuffer());
      assert.equal(buf.readUInt32LE(), 0x46546c67);
      assert.equal(buf.readUInt32LE(8), buf.length);
      const len = buf.readUInt32LE(12);
      const doc = JSON.parse(buf.toString("utf8", 20, 20 + len));
      assert.equal(doc.buffers[0].byteLength, buf.length - len - 28);
      assert.equal(doc.accessors[3].count, model.idx.length);
      if (process.env.BYSP_OUT)
        fs.writeFileSync(process.env.BYSP_OUT + "/Toysco-" + code + ".glb", buf);
    }
  }
  console.log("19 conceptos · 4 acabados · 19 GLB verificados");
})();
