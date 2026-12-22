// Civil X quad, dry fit revision A. All coordinates in mm.
function civilQuad(B, O, skin) {
  const p = { ...B.defaults, n: 4, name: "C19 · Revisión A", leg: 55 };
  const d = B.design(p);
  d.code = "C19";
  d.title = "C19 · Inspección y cartografía";
  const xy = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const stations = [1, 3, 5, 7].map((i) => (i * Math.PI) / 4);
  const hole = (x, y) => B.disk(1.7, x, y, 32, 0.031);
  const pairs = (x, ys) => ys.flatMap((y) => [-x, x].map((u) => hole(u, y)));
  const armHoles = stations.flatMap((a) =>
    [43, 56].map((r) => hole(...xy(a, r))),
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
    [-13, 13].map((y) => B.rect(4, 15, s * 21, y, 0.75)),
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
  const structural = d.items.filter((t) => t.id === "buy");
  // Keep the purchased hardware envelopes, move clamp heads to the new rails.
  for (const t of structural) {
    const { min, size } = B.bounds(t.f);
    if (size[2] === 2 && Math.abs(size[0] - 6) < 0.01) {
      let x = min[0] + size[0] / 2,
        y = min[1] + size[1] / 2;
      t.f = B.move(t.f, ...xy(Math.atan2(y, x), 5), 0);
    }
  }
  d.items = structural;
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
    B.extrude(rim, 3, [...armHoles, ...slots, ...pairs(12, [-66, -42])]),
    frame,
    [[0, 0, -3, 0, -1]],
  );
  const arm = [
    [32, -8],
    [35, -11],
    [134, -11],
    [143, -16],
    [165, -16],
    [172, -9],
    [172, 9],
    [165, 16],
    [143, 16],
    [134, 11],
    [35, 11],
    [32, 8],
  ];
  add(
    "02",
    "Brazo C19",
    B.extrude(arm, 7, [
      hole(43, 0),
      hole(56, 0),
      B.disk(3.6, 155, 0),
      ...[-8, 8].flatMap((y) => [147, 163].map((x) => hole(x, y))),
    ]),
    white,
    stations.map((a) => [0, 0, 0, a, 0]),
  );
  add(
    "03",
    "Puente superior",
    B.extrude(rim, 3, [
      ...armHoles,
      ...pairs(15.25, [-15.25, 15.25]),
      ...pairs(39, [-10, 10]),
      B.disk(6.5),
    ]),
    "#a5b2bf",
    [[0, 0, 7, 0, 1]],
  );
  add(
    "04",
    "Pata",
    foot,
    frame,
    stations.map((a) => [...xy(a, 56), -58, 0, -2]),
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
      color: "#273243",
      explode: -2.5,
      f: B.move(B.extrude(B.rect(21, 22), 15), 0, -54, -21),
    },
    {
      id: "buy",
      color: "#0c172b",
      explode: -2.5,
      f: B.move(B.extrude(B.disk(7), 6), 0, -54, -27),
    },
  );
  d.hardware.push(
    [
      "Cámara de inspección",
      1,
      "Volumen de referencia. Confirmar óptica, almacenamiento, cables, vibración y fijación.",
    ],
    [
      "Juego M3 para carenado y adaptador",
      8,
      "Verificar longitud, acceso, arandelas y tuercas.",
    ],
    [
      "GNSS, receptor de tiempo y sincronización fotográfica",
      1,
      "Integración y calibración pendientes.",
    ],
  );
  d.grams = d.parts.reduce((sum, t) => sum + t.grams * t.qty, 0);
  d.steps = [
    "01 y 02 · Presentar cuatro brazos en X sobre la quilla. Hacer coincidir los pares de taladros.",
    "03 y 04 · Cerrar con el puente. Presentar las patas por la cara inferior en las uniones exteriores.",
    "06 · Alinear el adaptador bajo la nariz de la quilla. El volumen de cámara es ilustrativo.",
    "05 · Apoyar las orejas del carenado sobre el puente. Comprobar los cuatro orificios laterales sin forzar.",
    "Revisar holguras y retirar la cubierta para inspeccionar. No energizar ni volar. Faltan ensayos mecánicos, térmicos, eléctricos, vibración, control y carga útil.",
  ];
  const beds = O.pack(p, d);
  function bundle() {
    const extra = {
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
          code: "C19",
          revision: "A",
          units: "mm",
          scope: "dry-fit",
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
  return { p, d, beds, bundle };
}
if (typeof module === "object") module.exports = civilQuad;
