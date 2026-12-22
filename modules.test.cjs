const { Modules } = require("./modules.js"),
  { Output } = require("./export.js"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const codes = fs.readdirSync("modules17");
assert.equal(codes.length, 19);
let total = 0;
for (const file of codes) {
  const code = file.split(".")[0],
    d = Modules.read(
      code,
      Uint8Array.from(fs.readFileSync("modules17/" + file)).buffer,
    );
  const beds = Modules.pack(d, 220, 220),
    files = Modules.files(d, beds);
  assert.equal(beds.flatMap((b) => b.list).length, d.parts.length);
  assert.equal(
    new Set(beds.flatMap((b) => b.list.map((p) => p.id))).size,
    d.parts.length,
  );
  for (const b of beds)
    for (const p of b.list) {
      assert(p.x >= 5 && p.y >= 5 && p.x + p.w <= 215 && p.y + p.h <= 215);
      for (const q of b.list)
        assert(
          p === q ||
            p.x + p.w <= q.x ||
            q.x + q.w <= p.x ||
            p.y + p.h <= q.y ||
            q.y + q.h <= p.y,
        );
    }
  for (const part of d.parts) {
    const bytes = files["STL/" + part.file],
      dv = new DataView(bytes.buffer),
      edges = new Map();
    assert.equal(bytes.length, 84 + 50 * part.f.length);
    for (let i = 84; i < bytes.length; i += 50) {
      let a = Array.from({ length: 12 }, (_, k) =>
        dv.getFloat32(i + k * 4, true),
      );
      assert(a.every(Number.isFinite));
      let tri = [3, 6, 9].map((k) => a.slice(k, k + 3).join(","));
      for (let j = 0; j < 3; j++) {
        let x = tri[j],
          y = tri[(j + 1) % 3],
          key = x + " " + y;
        assert(x !== y && !edges.has(key), part.file);
        edges.set(key, y + " " + x);
      }
    }
    for (const rev of edges.values()) assert(edges.has(rev));
  }
  if (process.argv[2])
    fs.writeFileSync(
      process.argv[2] + "/" + code + ".zip",
      Output.zip(files, true),
    );
  total += d.parts.length;
  console.log(code, d.parts.length, beds.length);
}
console.log(total);
