const assert = require("node:assert/strict");
const { solve, valid } = require("./balance.js");
const box = [-1, -2, -0.5, 1, 2, 0.5];
const s = { width: 200, parts: [] };
assert.deepEqual(solve(s, box), {
  size: [200, 400, 100],
  total: 0,
  center: null,
  outside: [],
});
const part = { name: "A", g: 100, x: 100, y: -60, z: 20 };
s.parts = [part, { name: "B", g: 300, x: -20, y: 20, z: -20 }];
assert.deepEqual(solve(s, box), {
  size: [200, 400, 100],
  total: 400,
  center: [10, 0, -10],
  outside: [],
});
assert.deepEqual(solve({ ...s, width: 100 }, box).outside, [0]);
for (const bad of [
  { name: " " },
  { g: -1 },
  { g: NaN },
  { z: null },
  { y: Infinity },
  { x: "1" },
])
  assert.equal(valid({ ...s, parts: [{ ...part, ...bad }] }), false);
assert.throws(() => solve({ ...s, width: 0 }, box));
console.log("Balance OK");
