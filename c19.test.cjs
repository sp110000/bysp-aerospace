const assert = require("node:assert/strict");
const { BSP: B } = require("./model"),
  { Output: O } = require("./export"),
  R = require("./projects/c19/registro"),
  { evaluar } = require("./core/madurez"),
  { verificar } = require("./core/paquete");
const { d, beds, bundle, total, shopping, p, esperado } = require("./c19")(
  B,
  O,
  require("./c19-skin"),
  R,
);
(async () => {
  assert.equal(d.errors.length, 0);
  // Referencia de la entrega: 9 referencias, 16 piezas, 2 camas.
  assert.deepEqual(Object.fromEntries(d.parts.map((t) => [t.id, t.qty])), {
    "01": 1,
    "02": 4,
    "03": 1,
    "04": 4,
    "05": 1,
    "06": 1,
    "07": 1,
    "08": 1,
    "09": 2,
  });
  assert.equal(beds.length, 2);
  assert.equal(beds.flatMap((x) => x.list).length, 16);
  for (const t of d.parts)
    assert.equal(d.items.filter((x) => x.id === t.id).length, t.qty);
  assert.equal(total, 2215520);
  assert.equal(shopping.length, 8);
  assert.equal(p.prop, 5.1);
  assert.equal(d.items.filter((x) => x.label === "V2207").length, 4);
  // Cada envolvente dibujada mide lo que declara el registro.
  for (const [label, { size, origen }] of Object.entries(R.volumenes)) {
    assert(["plano", "fabricante", "medicion", "estimacion"].includes(origen));
    const f = d.items
      .filter((x) => x.label === label)
      .slice(0, label === "Cámara provisional" ? 2 : 1)
      .flatMap((x) => x.f);
    B.bounds(f).size.forEach((x, i) =>
      assert(Math.abs(x - size[i]) < 1e-6, label + " " + x),
    );
  }
  // Una tuerca y una cabeza por punto de unión. Las de brazo cuadran con la BOM.
  const puntos = R.uniones.map((u) => R.puntos(u).length);
  assert.deepEqual(puntos, [4, 4, 4, 4, 2, 2]);
  assert.equal(d.items.filter((x) => x.union).length, 2 * 20);
  const cant = (id) => R.pendientes.find((t) => t.id.endsWith(id)).cantidad;
  assert.equal(cant("C15"), 8);
  assert.equal(cant("C16"), 16);
  assert.equal(cant("C21"), 8);
  assert.equal(cant("C18"), 2);
  assert.equal(cant("C22"), 2);
  const ids = [...R.compras, ...R.pendientes].map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(R.historial.at(-1).revision, R.revision);
  assert.deepEqual(evaluar(R.madurez).errores, []);

  const bytes = new Uint8Array(await bundle().arrayBuffer());
  const informe = verificar(bytes, esperado);
  assert.deepEqual(informe.errores, []);
  assert.equal(informe.piezas.length, 9);
  if (process.argv[2]) require("fs").writeFileSync(process.argv[2], bytes);
  console.log(
    `C19 ${R.revision} · ${informe.piezas.length} referencias · 16 piezas · ${informe.camas} camas · ${d.grams.toFixed(1)} g macizo · paquete verificado`,
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
