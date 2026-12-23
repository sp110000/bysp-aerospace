// El verificador debe aceptar paquetes reales y rechazar cada daño introducido.
const assert = require("node:assert/strict");
const { BSP: B } = require("../model"),
  { Output: O } = require("../export"),
  P = require("../core/paquete"),
  R = require("../projects/c19/registro");
const c19 = require("../c19")(B, O, require("../c19-skin"), R);
const abrir = async (blob) => new Uint8Array(await blob.arrayBuffer());
const enc = (s) => new TextEncoder().encode(s),
  dec = (b) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(b);
(async () => {
  const bueno = await abrir(c19.bundle());
  const archivos = Object.fromEntries(P.leerZip(bueno));
  const rehacer = async (f) => {
    const x = { ...archivos };
    f(x);
    return P.verificar(await abrir(O.zip(x)), c19.esperado);
  };
  assert.deepEqual((await rehacer(() => {})).errores, []);
  const stl = (x, n, f) => {
    const b = x[n].slice();
    f(b, new DataView(b.buffer));
    x[n] = b;
  };
  const editar = (n, a, b) => (x) => {
    const s = dec(x[n]);
    assert(s.includes(a), n + " no contiene " + a);
    x[n] = enc(s.replace(a, b));
  };
  const brazo = "piezas/02_4x.stl";
  const danos = [
    ["pieza ausente", (x) => delete x[brazo], /STL individuales: 02/],
    [
      "cantidad en nombre",
      (x) => ((x["piezas/02_3x.stl"] = x[brazo]), delete x[brazo]),
      /02 aparece 3/,
    ],
    [
      "cantidad en BOM",
      editar("componentes.csv", '"02 Brazo C19";"4"', '"02 Brazo C19";"5"'),
      /inventario pide 5/,
    ],
    ["pieza ajena", (x) => (x["piezas/99_1x.stl"] = x[brazo]), /99 aparece 1/],
    [
      "triángulo invertido",
      (x) =>
        stl(x, brazo, (b) => {
          const a = b.slice(96, 108);
          b.copyWithin(96, 108, 120);
          b.set(a, 108);
        }),
      /malla abierta/,
    ],
    [
      "vértice movido",
      (x) =>
        stl(x, brazo, (b, d) =>
          d.setFloat32(96, d.getFloat32(96, true) + 1, true),
        ),
      /malla abierta/,
    ],
    [
      "no finito",
      (x) => stl(x, brazo, (b, d) => d.setFloat32(96, NaN, true)),
      /no finita/,
    ],
    ["truncado", (x) => (x[brazo] = x[brazo].slice(0, -50)), /tamaño STL/],
    [
      "escala",
      (x) =>
        stl(x, "piezas/06_1x.stl", (b, d) => {
          for (let i = 84; i < b.length; i += 50)
            for (let k = 12; k < 48; k += 4)
              d.setFloat32(i + k, d.getFloat32(i + k, true) * 1.02, true);
        }),
      /medidas distintas/,
    ],
    [
      "pieza de otra revisión",
      (x) => (x["piezas/06_1x.stl"] = x["piezas/07_1x.stl"]),
      /06 no coincide/,
    ],
    [
      "cama ausente",
      (x) => (delete x["camas/cama_2.stl"], delete x["camas/cama_2.3mf"]),
      /se esperaban 2/,
    ],
    [
      "formato ausente",
      (x) => delete x["camas/cama_1.stl"],
      /falta uno de los formatos/,
    ],
    [
      "camas cruzadas",
      (x) =>
        ([x["camas/cama_1.stl"], x["camas/cama_2.stl"]] = [
          x["camas/cama_2.stl"],
          x["camas/cama_1.stl"],
        ]),
      /no contienen las mismas piezas/,
    ],
    [
      "cama repetida",
      (x) => (
        (x["camas/cama_2.stl"] = x["camas/cama_1.stl"]),
        (x["camas/cama_2.3mf"] = x["camas/cama_1.3mf"])
      ),
      /Camas: 05 aparece 0/,
    ],
    [
      "ensamble ausente",
      (x) => delete x["Referencia/Ensamble.3mf"],
      /Falta Referencia/,
    ],
    [
      "ensamble ajeno",
      (x) => (x["Referencia/Ensamble.3mf"] = x["camas/cama_1.3mf"]),
      /Ensamble: 05/,
    ],
    [
      "subtotal",
      editar("Compras-COP.csv", '"300000"', '"300001"'),
      /subtotal incorrecto/,
    ],
    ["suma", editar("Compras-COP.csv", '"2215520"', '"2215521"'), /no suma/],
    [
      "compra perdida",
      (x) =>
        (x["Compras-COP.csv"] = enc(
          dec(x["Compras-COP.csv"]).split("\r\n").slice(0, -1).join("\r\n"),
        )),
      /faltan artículos/,
    ],
    [
      "proyecto ilegible",
      (x) => (x["proyecto.json"] = enc("{")),
      /proyecto\.json/,
    ],
  ];
  for (const [nombre, f, patron] of danos) {
    const r = await rehacer(f);
    assert(!r.ok, "Aceptó: " + nombre);
    assert.match(r.errores.join("\n"), patron, nombre);
  }
  const roto = bueno.slice();
  roto[200] ^= 1;
  assert.match(P.verificar(roto, c19.esperado).errores[0], /CRC/);
  assert.match(P.verificar(new Uint8Array(10)).errores[0], /ZIP/);
  // Coherente por dentro pero incompleto frente a la definición maestra.
  const corto = {
    ...c19.d,
    parts: c19.d.parts.slice(0, 6),
    items: c19.d.items.filter((t) => t.id !== "07"),
  };
  const z = await abrir(O.bundle(c19.p, corto, O.pack(c19.p, corto), "{}"));
  assert.match(
    P.verificar(z, { piezas: c19.esperado.piezas }).errores.join(),
    /Definición maestra: 07/,
  );
  console.log(`${danos.length + 3} daños detectados, paquete íntegro aceptado`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
