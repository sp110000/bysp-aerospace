const assert = require("node:assert/strict"),
  s = require("./hardware18.js"),
  read = require("./telemetry18.js");
const catalog = require("./aero.js").catalog;
assert.equal(catalog.length, 19);
for (const [id] of catalog)
  assert(s.rows(id).every((row) => row.length === 2 && row.every(Boolean)));
assert(s.gap(4, 310, 10) < -34);
assert(s.gap(4, 310, 6) > 66);
assert.throws(() => s.gap(4, 0, 1));
for (const code of ["D18", "L19"])
  assert.equal(s.rows(code).length, s.rows("AF").length);
// Synthetic test vector from pymavlink v1 and v2, no recorded flight.
const data = Buffer.from(
  "/gkAAgEAAAAAAAIMAAMD3vz+HwECAQEAAAAAAAAAAAAAAAAAAP////8AAAAAAAAAAAAAAAD/Ocn+JAICAZP///////////9/oA/YDqAPPA////////////////+uAQAAAFX+cf0JAAAAAgEAAAAAAAAAAgwAAwPN6f0fAAABAgEBAAAAAAAAAAAAAAAAAAAAAP////8AAAAAAAAAAAAAAAD/1bP9JAAAAgIBkwAA////////////f6AP2A6gDzwP////////////////rgEAAABVQF/9BAAAAwIBUwEAAIC7RJ94/QEAAAQCAVMBAABSRv0kAAAFAgGTAAD///////////9/gD7//////////////////////////wEAAP8EfA==",
  "base64",
);
const out = read(data);
assert.equal(out.valid, 9);
assert.equal(out.systems["2/1"], "PX4");
assert.deepEqual(out.channels["2/1 · batería 0 · V"], {
  min: 15.7,
  max: 15.7,
  count: 2,
});
assert.equal(out.channels["2/1 · batería 0 · A"].max, 4.3);
assert.equal(out.channels["2/1 · batería 1 · V"].max, 16);
assert.equal(out.channels["2/1 · RPM · sensor 0"].min, 0);
assert(!out.channels["2/1 · sistema · V"]);
assert.throws(() => read(data.subarray(0, 9)));
data[7] ^= 1;
assert.equal(read(data).valid, 8);
assert.equal(read(data).rejected, 1);
console.log("19 perfiles y telemetría verificados");
const values = {
  packMin: 12,
  packMax: 16,
  escMin: 11,
  escMax: 17,
  powerMin: 11,
  powerMax: 20,
  railMin: 4.9,
  railMax: 5.1,
  fcMin: 4.8,
  fcMax: 5.2,
  demand: 10,
  supply: 11,
  capacity: 2,
  load: 1,
};
assert.deepEqual(s.review(values), { missing: [], issues: [] });
assert.equal(
  s.review({ ...values, packMax: 22, railMin: 4, supply: 2, load: 4 }).issues
    .length,
  5,
);
assert.equal(s.review({}).missing.length, 14);
