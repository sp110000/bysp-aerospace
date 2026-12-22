// Civil X quad, dry fit revision B. All coordinates in mm.
function civilQuad(B, O, skin) {
  const p = {
    ...B.defaults,
    n: 4,
    name: "C19 · Revisión B",
    leg: 55,
    prop: 5.1,
  };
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
  ref("ESC", stack(44, 45.6, 8), 0, 0, 13, "#354057");
  ref("FC", stack(39.4, 41.6, 7.8), 0, 0, 24, "#118375", 2.6);
  ref("RP4TD", box(23.7, 16.3, 4), 0, 39, 10, "#19685e", 2.3);
  ref("Ovonic máximo", box(42, 80, 38), 0, 7, -47, "#242e41", -2);
  ref("Aislante", box(42, 80, 6), 0, 7, -9, "#65748b", -1.3);
  for (const a of stations) {
    const [x, y] = xy(a, 155);
    ref(
      "V2207",
      B.extrude(B.disk(13.75, 0, 0, 64), 31.35),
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
      ...pairs(17, [39]),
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
  const jj = "https://jjtronicshop.com/",
    md = "https://www.mdronecolombia.com/product/";
  const shopping = [
    [
      "T-Motor Velox V2 V2207 1750KV 6S",
      4,
      75000,
      "Solo 3 publicados. Confirmar base M3 16 × 16, rosca y eje",
      "https://www.jj-hobbies.com/producto/motor-t-motor-v2207-1750kv-6s/",
    ],
    [
      "SpeedyBee F405 V4 + BLS 55A 4 en 1",
      1,
      565250,
      "Bajo pedido 8–15 días. Revisar aisladores y conectores",
      jj + "categoria-producto/electronica/controladoras-de-vuelo-y-esc",
    ],
    [
      "Ovonic 6S 1300 mAh 130C XT60",
      1,
      105500,
      "Confirmar dimensiones con salida de cables",
      md + "bateria-ovonic-6s-1300mah-130c/",
    ],
    [
      "RadioMaster RP4TD ELRS 2.4 GHz",
      1,
      154700,
      "Falta retención y paso de antenas",
      jj + "producto/receptor-de-diversidad-radiomaster-rp4td-elrs-de-24-ghz",
    ],
    [
      "Gemfan Vanover 5136 juego de 4",
      1,
      16660,
      "Verificar cubo, eje, sentidos y carga en banco",
      jj + "categoria-producto/fpv/helices",
    ],
    [
      "GNSS Quescan AN122 Mini",
      1,
      75000,
      "Sin soporte. Falta medir la placa completa",
      md + "gps-m10-an122-mini-quescan/",
    ],
    [
      "Tierra · RadioMaster Pocket ELRS 2.4 GHz",
      1,
      523600,
      "Preventa. Faltan celdas",
      jj + "producto/radio-control-radiomaster-pocket-elrs-2-4ghz-transparente",
    ],
    [
      "Tierra · HOTA D6 Pro",
      1,
      474810,
      "Bajo pedido. Verificar cables",
      jj + "marca/hota",
    ],
  ];
  const total = shopping.reduce((a, [, n, v]) => a + n * v, 0);
  d.hardware = [
    ...shopping.map(([a, n, v, b]) => [
      a,
      n,
      v.toLocaleString("es-CO") + " COP c/u · " + b,
    ]),
    ...d.hardware.slice(8, -1),
    [
      "Separadores y aisladores para torre",
      4,
      "Confirmar altura real y paso M3 en aisladores de 4 mm",
    ],
    [
      "Fijación M3 del marco y retención aislada",
      2,
      "Confirmar espacio para cabeza y acceso",
    ],
    ["Celdas 18650 para emisora", 2, "Confirmar modelo admitido"],
    [
      "Cámara y almacenamiento",
      1,
      "Volumen ilustrativo. Pendientes óptica, sincronización, fijación y calibración",
    ],
    ["Fijaciones carenado y adaptador", 8, "Confirmar longitud y acceso"],
  ];
  const csv =
    "\ufeff" +
    [
      [
        "Artículo",
        "Cantidad",
        "Unitario COP",
        "Subtotal COP",
        "Estado",
        "Fuente",
      ],
      ...shopping.map(([a, n, v, b, url]) => [a, n, v, n * v, b, url]),
      [
        "Subtotal parcial",
        "",
        "",
        total,
        "Sin envío ni insumos pendientes",
        "",
      ],
      ...d.hardware
        .slice(shopping.length)
        .map(([a, n, b]) => [a, n, "", "", "Por cotizar · " + b, ""]),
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
      "Control-B.txt": `C19 B · 22 dic 2026 · Ajuste sin energía. Precios orientativos en Colombia.
01 · Ranuras con 44 mm libres. Ovonic nominal 39 × 77 × 35 mm con tolerancia ±3. Medir con funda. Verificar cintas frente a brazos y tornillos.
02 · Base provisional 16 × 16 mm. Medir el patrón y la profundidad útil del motor antes de fabricar el lote. Cilindro Ø27,5 × 31,35 mm. El aro representa el diámetro nominal de 5,1 pulgadas a altura ilustrativa. No representa el cubo, la flexión o las palas.
03 · Paso de fijaciones 30,5 mm. ESC 44 × 45,6 × 8 y FC 39,4 × 41,6 × 7,8 mm con orificios de 4 mm. Alturas y centrado supuestos. Revisar USB, condensador, soldaduras y ventilación con la tapa puesta.
https://www.speedybee.com/speedybee-f405-v4-bls-55a-30x30-fc-esc-stack/
07 · Ventana de 24,5 × 17,2 mm para placa 23,7 × 16,3. Comprobar conectores y retención. El marco solo guía lateralmente.
06 · Cámara provisional. GNSS aún sin alojamiento. No incluyen cableado, herrajes ni antenas en el cálculo de interferencias.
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
          code: "C19",
          revision: "B",
          shopping,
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
  return { p, d, beds, bundle, shopping, total, csv };
}
if (typeof module === "object") module.exports = civilQuad;
