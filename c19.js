// Cuadricóptero civil, montaje en seco. Las medidas compartidas salen del registro
// maestro (projects/c19/registro.js). Coordenadas en mm.
function civilQuad(B, O, skin, R) {
  const P = R.parametros;
  const p = {
    ...B.defaults,
    n: 4,
    name: "C19 · Revisión " + R.revision,
    span: P.diametroMotores,
    leg: P.pata,
    plate: P.placa,
    thick: P.brazo,
    prop: P.helicePulgadas,
  };
  const d = B.design(p);
  d.code = R.codigo;
  d.title = R.titulo;
  const xy = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const stations = P.angulos.map((g) => (g * Math.PI) / 180);
  const mast = P.diametroMotores / 2;
  const hole = (x, y) => B.disk(P.taladro / 2, x, y, 32, 0.031);
  const pairs = (x, ys) => ys.flatMap((y) => [-x, x].map((u) => hole(u, y)));
  const armHoles = stations.flatMap((a) =>
    [P.unionInterior, P.unionExterior].map((r) => hole(...xy(a, r))),
  );
  const rim = [
    [-50, -44],
    [-23, -78],
    [23, -78],
    [50, -44],
    [50, 44],
    [22, 76],
    [-22, 76],
    [-50, 44],
  ];
  const slots = [-1, 1].flatMap((s) =>
    [-11, 11].map((y) => B.rect(4, 15, s * 24, y, 0.75)),
  );
  const [n, encoded] = skin;
  const buf = Uint8Array.from(atob(encoded), (a) => a.charCodeAt(0)).buffer;
  const v = new Float32Array(buf, 0, n * 3),
    f = new Uint16Array(buf, n * 12);
  const points = Array.from({ length: n }, (_, i) =>
    Array.from(v.slice(3 * i, 3 * i + 3)),
  );
  const cover = Array.from({ length: f.length / 3 }, (_, j) =>
    [0, 1, 2].map((k) => points[f[3 * j + k]]),
  );
  d.items = [];
  function ref(label, f, x, y, z, color, explode = 2) {
    d.items.push({ id: "buy", label, f: B.move(f, x, y, z), color, explode });
  }
  const box = (w, l, h) => B.extrude(B.rect(w, l), h);
  const stack = (w, l, h) =>
    B.extrude(
      B.rect(w, l),
      h,
      [-15.25, 15.25].flatMap((x) =>
        [-15.25, 15.25].map((y) => B.disk(2, x, y, 32)),
      ),
    );
  const size = (k) => R.volumenes[k].size;
  ref("ESC", stack(...size("ESC")), 0, 0, 13, "#354057");
  ref("FC", stack(...size("FC")), 0, 0, 24, "#118375", 2.6);
  ref("RP4TD", box(...size("RP4TD")), 0, 39, 10, "#19685e", 2.3);
  ref("Ovonic máximo", box(...size("Ovonic máximo")), 0, 7, -47, "#242e41", -2);
  ref("Aislante", box(...size("Aislante")), 0, 7, -9, "#c98a1b", -1.3);
  for (const a of stations) {
    const [x, y] = xy(a, mast);
    ref(
      "V2207",
      B.extrude(B.disk(size("V2207")[0] / 2, 0, 0, 64), size("V2207")[2]),
      x,
      y,
      7,
      "#344257",
      1,
    );
    const r = p.prop * 12.7;
    ref(
      "Barrido nominal",
      B.extrude(B.disk(r, 0, 0, 96), 0.6, [B.disk(r - 2, 0, 0, 96)]),
      x,
      y,
      38.35,
      "#c91e42",
      1.6,
    );
  }
  // Tornillería. Arandela con tuerca arriba y arandela con cabeza abajo.
  const M = R.fijacionM3;
  const ring = (z) =>
    B.move(
      B.extrude(B.disk(M.arandela[0] / 2, 0, 0, 32), M.arandela[1]),
      0,
      0,
      z,
    );
  const nut = B.extrude(
    B.disk(M.tuerca[0] / Math.sqrt(3), 0, 0, 6),
    M.tuerca[1],
  );
  const head = B.extrude(B.disk(M.cabeza[0] / 2, 0, 0, 24), M.cabeza[1]);
  const lift = {
    U1: [2, -2],
    U2: [2, -2.6],
    U3: [3.8, 0.8],
    U4: [0.4, -2.4],
    U5: [2, 0.8],
  };
  for (const u of R.uniones)
    for (const [x, y] of R.puntos(u))
      for (const [k, f] of [
        [0, [...ring(0), ...B.move(nut, 0, 0, M.arandela[1])]],
        [
          1,
          [
            ...ring(-M.arandela[1]),
            ...B.move(head, 0, 0, -M.arandela[1] - M.cabeza[1]),
          ],
        ],
      ]) {
        ref(
          u.nombre + (k ? " · cabeza" : " · tuerca"),
          f,
          x,
          y,
          k ? u.zi : u.zs,
          "#c4ccd6",
          lift[u.id][k],
        );
        d.items.at(-1).union = u.id;
      }
  const foot = d.parts.find((t) => t.id === "04").f;
  d.parts = [];
  function add(id, label, f, color, poses) {
    const volume = B.vol(f);
    const part = {
      id,
      label,
      f,
      color,
      volume,
      qty: poses.length,
      grams: (volume * 1.27) / 1000,
      ...B.bounds(f),
    };
    d.parts.push(part);
    for (const [x, y, z, a, explode] of poses)
      d.items.push({ id, color, explode, f: B.move(f, x, y, z, a) });
  }
  const frame = "#34455f",
    white = "#eef3fa",
    red = "#ca1036";
  add(
    "01",
    "Quilla y soporte de cámara",
    B.extrude(rim, P.placa, [...armHoles, ...slots, ...pairs(12, [-66, -42])]),
    frame,
    [[0, 0, -P.placa, 0, -1]],
  );
  const arm = [
    [32, -8],
    [35, -11],
    [mast - 21, -11],
    [mast - 12, -16],
    [mast + 10, -16],
    [mast + 17, -9],
    [mast + 17, 9],
    [mast + 10, 16],
    [mast - 12, 16],
    [mast - 21, 11],
    [35, 11],
    [32, 8],
  ];
  add(
    "02",
    "Brazo C19",
    B.extrude(arm, P.brazo, [
      hole(P.unionInterior, 0),
      hole(P.unionExterior, 0),
      B.disk(3.6, mast, 0),
      ...[-8, 8].flatMap((y) => [mast - 8, mast + 8].map((x) => hole(x, y))),
    ]),
    white,
    stations.map((a) => [0, 0, 0, a, 0]),
  );
  add(
    "03",
    "Puente superior",
    B.extrude(rim, P.placa, [
      ...armHoles,
      ...pairs(15.25, [-15.25, 15.25]),
      ...pairs(17, [39]),
      ...pairs(39, [-10, 10]),
      B.disk(6.5),
    ]),
    "#a5b2bf",
    [[0, 0, P.brazo, 0, 1]],
  );
  add(
    "04",
    "Pata",
    foot,
    frame,
    stations.map((a) => [...xy(a, P.unionExterior), -P.placa - P.pata, 0, -2]),
  );
  add("05", "Carenado Colombia", cover, white, [[0, 0, 10, 0, 3.2]]);
  add(
    "06",
    "Adaptador óptico de banco",
    B.extrude(B.rect(38, 36, 0, 0, 4), 3, [
      ...pairs(12, [-12, 12]),
      B.disk(8),
      ...[-1, 1].map((s) => B.rect(3, 14, s * 13, 0, 0.6)),
    ]),
    red,
    [[0, -54, -6, 0, -1.8]],
  );
  d.items.push(
    {
      id: "buy",
      label: "Cámara provisional",
      color: "#c98a1b",
      explode: -2.5,
      f: B.move(B.extrude(B.rect(21, 22), 15), 0, -54, -21),
    },
    {
      id: "buy",
      label: "Cámara provisional",
      color: "#8a5c0d",
      explode: -2.5,
      f: B.move(B.extrude(B.disk(7), 6), 0, -54, -27),
    },
  );
  add(
    "07",
    "Marco del receptor RP4TD",
    B.extrude(B.rect(41, 22, 0, 0, 2), 3, [
      B.rect(24.5, 17.2),
      ...pairs(17, [0]),
    ]),
    "#ca1036",
    [[0, 39, 10, 0, 1.6]],
  );
  const shopping = R.compras.map((t) => [
    t.articulo,
    t.cantidad,
    t.unitario,
    t.nota,
    t.url,
  ]);
  const total = shopping.reduce((a, [, n, v]) => a + n * v, 0);
  d.hardware = [
    ...shopping.map(([a, n, v, b]) => [
      a,
      n,
      v.toLocaleString("es-CO") + " COP c/u · " + b,
    ]),
    ...R.pendientes.map((t) => [t.articulo, t.cantidad, t.nota]),
  ];
  const dato = (x) => x ?? "Sin dato";
  const csv =
    "\ufeff" +
    [
      [
        "Código",
        "Artículo",
        "Fabricante",
        "Clase",
        "Cantidad",
        "Unitario COP",
        "Subtotal COP",
        "IVA",
        "Transporte COP",
        "País de fabricación",
        "Consulta",
        "Estado",
        "Fuente",
      ],
      ...R.compras.map((t) => [
        t.id,
        t.articulo,
        dato(t.fabricante),
        t.clase,
        t.cantidad,
        t.unitario,
        t.cantidad * t.unitario,
        dato(t.iva),
        dato(t.transporte),
        dato(t.paisFabricacion),
        t.fecha,
        t.nota,
        t.url,
      ]),
      [
        "",
        "Subtotal parcial",
        "",
        "",
        "",
        "",
        total,
        "",
        "",
        "",
        "",
        "Sin envío ni insumos pendientes",
        "",
      ],
      ...R.pendientes.map((t) => [
        t.id,
        t.articulo,
        "Sin dato",
        t.clase,
        t.cantidad,
        "",
        "",
        "Sin dato",
        "Sin dato",
        "Sin dato",
        "",
        "Por cotizar · " + t.nota,
        "",
      ]),
    ]
      .map((r) =>
        r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"),
      )
      .join("\r\n");
  d.grams = d.parts.reduce((sum, t) => sum + t.grams * t.qty, 0);
  d.steps = [
    "01 y 02 · Presentar cuatro brazos en X sobre la quilla. Hacer coincidir los pares de taladros.",
    "03 y 04 · Cerrar con el puente. Presentar las patas por la cara inferior en las uniones exteriores.",
    "07 · Presentar el marco en los dos agujeros traseros del puente. Verificar aislamiento, antenas y retención antes de cerrar.",
    "06 · Alinear el adaptador bajo la nariz de la quilla. El volumen de cámara es ilustrativo.",
    "05 · Apoyar las orejas del carenado sobre el puente. Comprobar los cuatro orificios laterales sin forzar.",
    "Revisar holguras y retirar la cubierta para inspeccionar. No energizar ni volar. Faltan ensayos mecánicos, térmicos, eléctricos, vibración, control y carga útil.",
  ];
  const beds = O.pack(p, d);
  function bundle() {
    const extra = {
      "Compras-COP.csv": csv,
      ["Control-" + R.revision + ".txt"]:
        `C19 ${R.revision} · ${R.fecha} · Ajuste sin energía. Precios consultados el 22 dic 2026 en Colombia.
05 · Cuatro alivios de radio ${P.carenado.alivio.radio} y alto ${P.carenado.alivio.alto} mm sobre las uniones interiores. En la revisión B las tuercas chocaban con la pared. No mezclar cubiertas de B con este conjunto.
01 · Ranuras con 44 mm libres. Ovonic nominal 39 × 77 × 35 mm con tolerancia ±3. Medir con funda. Verificar cintas frente a brazos y tornillos.
02 · Base provisional 16 × 16 mm. Medir el patrón y la profundidad útil del motor antes de fabricar el lote. Cilindro Ø27,5 × 31,35 mm. El aro representa el diámetro nominal de 5,1 pulgadas a altura ilustrativa. No representa el cubo, la flexión o las palas.
03 · Paso de fijaciones 30,5 mm. ESC 44 × 45,6 × 8 y FC 39,4 × 41,6 × 7,8 mm con orificios de 4 mm. Alturas y centrado supuestos. Revisar USB, condensador, soldaduras y ventilación con la tapa puesta.
https://www.speedybee.com/speedybee-f405-v4-bls-55a-30x30-fc-esc-stack/
07 · Ventana de 24,5 × 17,2 mm para placa 23,7 × 16,3. Comprobar conectores y retención. El marco solo guía lateralmente.
06 · Cámara provisional. GNSS aún sin alojamiento. El cálculo de interferencias incluye tornillería nominal de brazos, carenado, adaptador y marco. No incluye cableado, antenas, cintas ni tornillos de motor o torre. Las arandelas inferiores del adaptador tocan el volumen ilustrativo de cámara.
Antes de cualquier vuelo faltan pruebas de resistencia y vibraciones, balance, compatibilidad eléctrica, consumo y temperatura bajo carga, empuje, control y pérdida de enlace. Sin validación de cartografía ni vuelo.`,

      "Referencia/Ensamble.3mf": O.threeMF(
        { list: d.items.filter((t) => t.id !== "buy") },
        d,
      ),
      "Acabado.txt":
        "05 blanco mate con banda roja y panel plata. 03 plata, 01 y 04 grafito, 02 blanco, 06 rojo. Los STL no contienen color. Prototipo mecánico sin validación de vuelo.",
    };
    return O.bundle(
      p,
      d,
      beds,
      JSON.stringify(
        {
          code: R.codigo,
          revision: R.revision,
          date: R.fecha,
          scope: "dry-fit",
          parameters: P,
          maturity: "M" + R.madurez.declarado,
          material: p.material,
          bed: [p.bed, p.depth, p.height],
          beds: beds.length,
          shopping: R.compras,
          pending: R.pendientes,
          history: R.historial,
          units: "mm",
          parts: d.parts.map(({ label, id, size, qty }) => ({
            label,
            id,
            size,
            qty,
          })),
        },
        null,
        2,
      ),
      extra,
    );
  }
  // Lo que el verificador debe encontrar al reabrir el paquete.
  const esperado = {
    piezas: Object.fromEntries(d.parts.map((t) => [t.id, t.qty])),
    cama: [p.bed, p.depth, p.height],
    camas: beds.length,
    ensamble: true,
    compras: true,
  };
  return { p, d, beds, bundle, shopping, total, csv, esperado, registro: R };
}
if (typeof module === "object") module.exports = civilQuad;
