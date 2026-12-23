// El acabado pinta el visor sin alterar las piezas, en las 19 aeronaves y el C19.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const raiz = path.join(__dirname, "..");
global.fetch = async (u) => ({
  ok: true,
  arrayBuffer: async () =>
    new Uint8Array(fs.readFileSync(path.join(raiz, u))).buffer,
});
const { Master } = require("../master"),
  Aero = require("../aero"),
  Acabado = require("../core/acabado"),
  { BSP: B } = require("../model");
const area = (f) => f.reduce((s, t) => s + Math.hypot(...B.normal(t)) / 2, 0);
const tonos = ["#ffcd00", "#003893", "#ce1126"];

function revisa(d, nombre) {
  const antes = JSON.stringify(d.items.map((t) => t.f));
  const g = Acabado.vestir(d);
  assert.equal(JSON.stringify(d.items.map((t) => t.f)), antes, nombre);
  const pintura = g.filter((t) => !tonos.includes(t.color));
  // Bandera completa y en proporción 2:1:1, amarillo hacia popa.
  const banda = tonos.map((c) => {
    const f = g.filter((t) => t.color === c).flatMap((t) => t.f);
    assert(f.length, `${nombre} sin ${c}`);
    return B.bounds(f);
  });
  const centro = banda.map((b) => b.min[1] + b.size[1] / 2);
  assert(centro[0] > centro[1] && centro[1] > centro[2], nombre);
  assert(Math.abs(banda[0].size[1] / banda[1].size[1] - 2) < 0.1, nombre);
  assert(
    pintura.some((t) => t.color === Acabado.color.rojo),
    `${nombre} sin cóndor`,
  );
  assert(
    g.some((t) => t.acero),
    `${nombre} sin acero`,
  );
  for (const t of g)
    for (const p of t.f.flat()) assert(p.every(Number.isFinite), nombre);
  // Cortar por colores conserva el área: solo las calcas añaden superficie.
  for (const id of new Set(d.items.map((t) => t.id))) {
    const total = area(d.items.filter((t) => t.id === id).flatMap((t) => t.f)),
      visto = area(g.filter((t) => t.id === id).flatMap((t) => t.f));
    assert(visto > total * (1 - 1e-6), `${nombre} ${id} pierde superficie`);
    assert(visto < total * 1.6, `${nombre} ${id}`);
  }
}
(async () => {
  for (const [id] of Aero.catalog) {
    await Master.load(id);
    revisa(Master.resolve(id, { i: 0, projects: [] }), id);
  }
  const R = require("../projects/c19/registro"),
    { d } = require("../c19")(
      B,
      require("../export").Output,
      require("../c19-skin"),
      R,
    );
  revisa(
    { ...d, semiancho: 32, rotuloTransversal: R.acabado.rotuloTransversal },
    "C19",
  );
  console.log("Acabado: 19 aeronaves y C19 con bandera, cóndor y acero");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
