// Solid display miniatures. Independent from the airframes in model.js.
(function (root, B, O) {
  const pair = (x, y) => [
    [-x, y],
    [x, y],
  ];
  const styles = {
    O1: [
      [19, -36, 59, 8, 58, 28, 17, 34],
      pair(45, 12),
      "Dos medallones de góndola",
    ],
    TS: [
      [17, -35, 54, 8, 54, 32, 19, 35],
      pair(37, 14),
      "Dos discos laterales",
    ],
    AV: [
      [15, -44, 76, 17, 76, 27, 18, 17],
      [[0, 42]],
      "Disco posterior ilustrativo",
    ],
    DF: [
      [19, -26, 56, -24, 56, 24, 19, 26],
      pair(38, 0),
      "Dos rotores carenados fijos",
    ],
    AF: [[18, -21, 78, -9, 78, 9, 18, 13], [[0, -42]], "Disco frontal"],
    VTOL: [
      [19, -26, 67, -22, 67, 22, 19, 26],
      [...pair(44, -16), ...pair(44, 16)],
      "Cuatro discos de exposición",
    ],
    TR: [
      [17, -20, 72, -13, 72, 13, 17, 16],
      pair(63, 0),
      "Dos discos de punta",
    ],
    TW: [
      [18, -22, 73, -16, 73, 16, 18, 19],
      [...pair(34, 0), ...pair(60, 0)],
      "Cuatro góndolas ilustradas",
    ],
    OR: [
      [17, -20, 43, -34, 72, -26, 63, 9, 36, 18, 17, 9],
      pair(31, -3),
      "Dos insignias de articulación",
    ],
    AE: [
      [21, -39, 33, -22, 35, 3, 27, 28, 16, 41],
      pair(24, 9),
      "Dos medallones laterales",
    ],
    H1: [
      [18, -32, 24, -13, 18, 17, 15, 28],
      [
        [0, -5, 14],
        [0, 43],
      ],
      "Rotor superior y disco de cola",
    ],
    CX: [
      [19, -36, 26, -14, 26, 10, 16, 34],
      [
        [0, 0, 14],
        [0, 0, 21],
      ],
      "Dos discos superpuestos",
    ],
    TA: [
      [18, -39, 22, -21, 22, 21, 18, 39],
      [
        [0, -42],
        [0, 42],
      ],
      "Dos discos en tándem",
    ],
    Y3: [
      [18, -29, 52, -42, 56, -30, 19, -4],
      [...pair(44, -32), [0, 42]],
      "Tres discos fijos",
    ],
    X4: [
      [18, -26, 46, -47, 55, -37, 23, 0, 55, 37, 46, 47, 18, 26],
      [...pair(46, -37), ...pair(46, 37)],
      "Cuatro discos fijos",
    ],
    X6: [
      [
        18, -32, 39, -52, 49, -43, 24, -12, 62, -8, 62, 8, 24, 12, 49, 43, 39,
        52, 18, 32,
      ],
      [...pair(39, -42), ...pair(54, 0), ...pair(39, 42)],
      "Seis discos fijos",
    ],
    X8: [
      [
        17, -36, 22, -60, 35, -57, 27, -22, 55, -35, 61, -21, 31, 0, 61, 21, 55,
        35, 27, 22, 35, 57, 22, 60, 17, 36,
      ],
      [...pair(26, -51), ...pair(51, -24), ...pair(51, 24), ...pair(26, 51)],
      "Ocho discos fijos",
    ],
    D18: [
      [18, -18, 48, -15, 48, 4, 17, 35],
      pair(39, -6),
      "Dos discos laterales de exposición",
    ],
    L19: [
      [15, -3, 52, 19, 52, 30, 16, 22, 14, 35, 26, 44, 24, 49, 12, 45],
      pair(32, 16),
      "Dos insignias decorativas",
    ],
  };
  function make(code, finish) {
    const [seq, points, caption] = styles[code];
    const [, white, accent] = finish,
      navy = "#192c45",
      metal = "#98a9bd",
      parts = [],
      items = [];
    const half = [
      [0, -54],
      [10, -51],
      [14, -45],
    ];
    for (let j = 0; j < seq.length; j += 2) half.push([seq[j], seq[j + 1]]);
    half.push([12, 48], [8, 51], [0, 53]);
    const outline = half.concat(
      half
        .slice(1, -1)
        .reverse()
        .map(([x, y]) => [-x, y]),
    );
    function part(id, label, path, h, color, stage, places) {
      const holes =
        id === "09"
          ? Array.from({ length: 5 }, (_, i) => {
              const a = (2 * Math.PI * i) / 5;
              return B.disk(
                1.85,
                5.25 * Math.cos(a),
                5.25 * Math.sin(a),
                12,
                0.08,
              );
            })
          : [];
      const f = B.extrude(path, h, holes),
        size = B.bounds(f).size;
      const p = { id, label, f, size, stage, color, places };
      parts.push(p);
      for (const [x, y, z] of places)
        items.push({
          id,
          stage: code === "CX" && z === 21 ? 6 : stage,
          color,
          explode: stage - 1 + (code === "CX" && z >= 21 ? 2 : 0),
          f: B.move(f, x, y, z),
        });
    }
    part("01", "Base de exposición " + code, outline, 3, white, 1, [[0, 0, 0]]);
    part("02", "Bloque de batería", B.rect(16, 19, 0, 0, 2), 5, navy, 2, [
      [0, -16, 3],
    ]);
    part("03", "Placa electrónica", B.rect(18, 16, 0, 0, 1), 2, "#19776d", 2, [
      [0, 4, 3],
    ]);
    part("04", "Chip de la placa", B.rect(8, 8), 2, navy, 3, [[0, 4, 5]]);
    part("05", "Regulador simulado", B.rect(14, 9, 0, 0, 1), 4, metal, 2, [
      [0, 20, 3],
    ]);
    part("06", "Apoyo del carenado", B.rect(18, 4), 8, navy, 2, [
      [0, -30, 3],
      [0, 30, 3],
    ]);
    part("07", "Carenado sólido", B.rect(23, 70, 0, 0, 5), 3, white, 4, [
      [0, 0, 11],
    ]);
    const pods = points.map(([x, y, z = 3]) => [x, y, z]);
    part(
      "08",
      code === "OR" ? "Emblema de articulación" : "Motor simulado",
      B.disk(6),
      5,
      metal,
      5,
      pods,
    );
    part(
      "09",
      code === "OR" ? "Tapa fija" : "Disco fijo de propulsión",
      B.disk(9),
      2,
      accent,
      6,
      pods.map(([x, y, z]) => [x, y, z + 5]),
    );
    part("10", "Insignia de cubierta", B.rect(6, 25, 0, 0, 2), 1, accent, 5, [
      [0, code === "CX" || code === "H1" ? 19 : -10, 14],
    ]);
    return { parts, items, code, caption };
  }
  const stages = [
    "Base",
    "Electrónica",
    "Chip",
    "Carenado",
    "Motores y distintivo",
    "Discos fijos",
  ];
  function bundle(kit) {
    const files = {},
      rows = ["ID;Pieza;Cantidad;Color;Etapa;Ancho_mm;Largo_mm;Alto_mm"];
    for (const p of kit.parts) {
      files[p.id + ".stl"] = O.stl(O.origin(p.f));
      rows.push(
        [
          p.id,
          p.label,
          p.places.length,
          p.color,
          p.stage,
          ...p.size.map((x) => x.toFixed(2)),
        ].join(";"),
      );
    }
    files["piezas.csv"] = "\ufeff" + rows.join("\r\n");
    files["montaje.txt"] = [
      "Toysco Aerospace · " + kit.code + " · Maqueta estática",
      "Todas las piezas son adornos sólidos. No hay alojamientos ni conexiones para elementos activos. No conectar energía ni intentar vuelo.",
      "Unidades en mm. Imprime tantas copias como indica piezas.csv, con la cara plana hacia la cama. Presenta en seco, comprueba las medidas con el laminador y fija con adhesivo compatible con tu material.",
      "El origen X/Y es el centro de la plantilla de diseño. X positivo a la derecha, Y positivo hacia la cola. Z indica la altura de la cara inferior desde la mesa. La nariz queda 54 mm por delante del origen.",
      kit.code === "CX"
        ? "En el coaxial coloca primero 08, luego 09 y repite 08 y 09 en la misma columna."
        : "Las piezas 08 y 09 forman adornos fijos. No giran.",
      "https://aerospace.historiasclinicas.net/#kit15/" + kit.code,
      ...stages.flatMap((s, i) => [
        "",
        i + 1 + " · " + s,
        ...kit.parts
          .filter((p) => p.stage === i + 1)
          .map(
            (p) =>
              p.id +
              " " +
              p.label +
              " · centros (X,Y,Z) " +
              p.places.map((v) => "(" + v.join(", ") + ")").join(" / "),
          ),
      ]),
    ].join("\r\n");
    return O.zip(files);
  }
  root.DisplayKit = { make, stages, bundle };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : window.BSP,
  typeof module === "object" ? require("./export.js").Output : window.Output,
);
