// Las siete familias de banco reabren sus ZIP con el mismo verificador que el C19.
const assert = require("node:assert/strict");
const { Output: O } = require("../export"),
  { Master } = require("../master"),
  P = require("../core/paquete");
const abrir = async (blob) => new Uint8Array(await blob.arrayBuffer());
(async () => {
  for (const id of Object.keys(Master.types))
    for (const qty of [1, 3]) {
      const p = { ...Master.template(id), qty },
        d = Master.bench(p),
        beds = O.pack(p, d);
      const r = P.verificar(await abrir(O.bundle(p, d, beds, "{}")), {
        lote: qty,
        piezas: Object.fromEntries(d.parts.map((t) => [t.id, t.qty])),
        cama: [p.bed, p.depth, p.height],
        camas: beds.length,
        ensamble: true,
      });
      assert.deepEqual(r.errores, [], id);
    }
  console.log(
    Object.keys(Master.types).length +
      " familias de banco verificadas, unidad y lote de 3",
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
