(function (root, B) {
  "use strict";
  const catalog = {
    O1: [
      "Toysco Orbital O1 Concept",
      "Monumento espacial con cápsula maciza y dos torres laterales.",
    ],
    TS: ["Tail-sitter", "Silueta en posición vertical de exposición."],
    TR: ["Tiltrotor", "Dos discos fijos sobre góndolas laterales."],
    TW: ["Tiltwing", "Ala en relieve con cuatro discos decorativos."],
    CX: ["Coaxial", "Dos planos circulares superpuestos."],
    DF: ["Ducted fan", "Dos aros concéntricos por lado y cubierta central."],
    AV: [
      "Ala volante",
      "Silueta continua con relieve central y bandas de color.",
    ],
    AE: ["Aerostático", "Dirigible de sobremesa con envolvente oval."],
    OR: ["Ornitóptero", "Alas de ave desplegadas y plumaje en relieve."],
    LAB: [
      "Taller · Componentes",
      "Muestrario de sobremesa. Motor, batería y placa representados por bloques macizos de color, sin cableado, alojamiento ni piezas eléctricas.",
    ],
    TA: ["Tándem", "Dos discos fijos alineados sobre un cuerpo alargado."],
  };
  const { disk, extrude, rect, bounds, move, vol } = B;
  function oval(x, y) {
    return disk(1, 0, 0, 48).map(([u, v]) => [u * x, v * y]);
  }
  function sculpture(p) {
    const [title, notice] = catalog[p.code];
    const parts = [],
      items = [],
      errors = [],
      steps = [];
    const white = "#e1eaf3",
      black = "#354b67",
      blue = p.accent,
      k = p.scale / 100;
    // Closed ornamental solids with flat lower faces.
    function turned(rx, ry, profile) {
      const rings = profile.map(([z, r]) =>
        oval(rx * r, ry * r).map(([x, y]) => [x, y, z]),
      );
      const f = [];
      for (let i = 0; i < 48; i++) {
        const j = (i + 1) % 48;
        for (let l = 1; l < rings.length; l++) {
          const a = rings[l - 1],
            b = rings[l];
          f.push([a[i], a[j], b[j]], [a[i], b[j], b[i]]);
        }
        const lo = rings[0],
          hi = rings.at(-1);
        f.push([[0, 0, 0], lo[j], lo[i]], [[0, 0, hi[i][2]], hi[i], hi[j]]);
      }
      return f;
    }
    function add(label, color, f, x, y, z) {
      const id = String(parts.length + 1).padStart(2, "0");
      f = f.map((t) => t.map((v) => v.map((a) => a * k)));
      const { size } = bounds(f);
      if (
        Math.max(...size.slice(0, 2)) > p.bed - 10 + 1e-6 ||
        size[2] > p.height + 1e-6
      )
        errors.push(label);
      const grams =
        (vol(f) * { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[p.material]) / 1000;
      parts.push({ id, label, color, f, size, grams, qty: 1 });
      items.push({
        id,
        color,
        f: move(f, x * k, y * k, z * k),
        metal: true,
        explode: Math.sqrt(z) * k,
      });
      steps.push(
        [id, label, color, ...[x, y, z].map((v) => (v * k).toFixed(2))].join(
          "  ·  ",
        ),
      );
    }
    const plate = (s, c, outline, h, x, y, z) =>
      add(s, c, extrude(outline, h), x, y, z);
    const coin = (s, c, r, h, x, y, z) =>
      plate(s, c, disk(r, 0, 0, 48), h, x, y, z);
    const cap = (s, c, x, y, z, a, b, h) =>
      add(
        s,
        c,
        turned(a, b, [
          [0, 1],
          [h * 0.32, 0.95],
          [h * 0.7, 0.72],
          [h * 0.94, 0.4],
          [h, 0.18],
        ]),
        x,
        y,
        z,
      );
    const rotor = (x, y, z, r) => {
      coin("Medallón fijo", black, r, 2, x, y, z);
      coin("Centro", blue, 4, 2, x, y, z + 2);
    };
    const pair = (fn) => [-1, 1].forEach(fn);
    coin("Peana", black, p.base / 2, 5, 0, 0, 0);
    coin("Franja", blue, p.base / 2 - 2, 2, 0, 0, 5);
    if (p.code === "LAB") {
      coin("Motor simulado · cuerpo", white, 12, 14, -13, 0, 7);
      coin("Banda decorativa", blue, 12, 3, -13, 0, 21);
      coin("Cubierta ciega", black, 12, 4, -13, 0, 24);
      coin("Distintivo", blue, 6, 2, -13, 0, 28);
      plate("Batería simulada", black, rect(17, 26, 0, 0, 3), 12, 12, 0, 7);
      plate("Etiqueta", white, rect(11, 18, 0, 0, 2), 2, 12, 0, 19);
      plate("Placa simulada", white, rect(24, 9, 0, 0, 1), 3, 0, -20, 7);
      plate("Chip decorativo", black, rect(7, 6), 2, 0, -20, 10);
      pair((s) => plate("Indicador", blue, rect(3, 4), 2, 8 * s, -20, 10));
    } else if (p.code === "O1") {
      coin("Torre central", white, 13, 66, 0, 0, 7);
      coin("Cinturón", black, 13, 7, 0, 0, 73);
      coin("Anillo azul", blue, 13, 4, 0, 0, 80);
      coin("Sección superior", white, 13, 16, 0, 0, 84);
      cap("Cápsula decorativa", white, 0, 0, 100, 13, 13, 22);
      pair((s) => {
        coin("Torre lateral", white, 6, 46, 20 * s, 0, 7);
        coin("Banda lateral", blue, 6, 4, 20 * s, 0, 53);
        cap("Remate", black, 20 * s, 0, 57, 6, 6, 9);
      });
    } else if (p.code === "TS") {
      const outline = [
        [-43, 0],
        [43, 0],
        [39, 8],
        [12, 48],
        [8, 68],
        [0, 78],
        [-8, 68],
        [-12, 48],
        [-39, 8],
      ];
      const upright = extrude(outline, 6).map((t) =>
        t.map(([x, y, z]) => [x, 3 - z, y]),
      );
      // Printed flat, displayed upright.
      plate("Silueta vertical", white, outline, 6, 0, 0, 7);
      items.at(-1).f = move(
        upright.map((t) => t.map((v) => v.map((a) => a * k))),
        0,
        0,
        7 * k,
      );
      steps[2] =
        "03 · Apoya el borde largo sobre el diámetro de la franja, de pie y centrado.";
      pair((s) => coin("Distintivo de base", blue, 5, 2, s * 19, -12, 7));
    } else {
      coin("Columna", black, 8, 25, 0, 0, 7);
      if (p.code === "AV" || p.code === "OR") {
        const bird = p.code === "OR";
        const right = bird
          ? [
              [0, -19],
              [17, -28],
              [44, -24],
              [74, -35],
              [63, -9],
              [70, -10],
              [49, 6],
              [54, 8],
              [26, 17],
              [11, 10],
              [0, 32],
            ]
          : [
              [0, -43],
              [72, 5],
              [72, 22],
              [29, 12],
              [0, 24],
            ];
        const outline = right.concat(
          right
            .slice(1, -1)
            .reverse()
            .map(([x, y]) => [-x, y]),
        );
        plate(
          bird ? "Alas desplegadas" : "Ala de exhibición",
          white,
          outline,
          5,
          0,
          0,
          32,
        );
        cap("Carenado", white, 0, -5, 37, 10, 21, 10);
        pair((s) => {
          for (let i = 0; i < (bird ? 3 : 1); i++)
            plate(
              "Detalle",
              blue,
              rect(4, bird ? 18 : 14, 0, 0, 1),
              2,
              s * (27 + i * 9),
              bird ? -7 : 0,
              37,
            );
        });
      } else if (p.code === "AE") {
        plate("Góndola", blue, rect(20, 38, 0, 0, 4), 11, 0, 0, 32);
        add(
          "Globo oval",
          white,
          turned(28, 63, [
            [0, 0.42],
            [14, 0.92],
            [19, 1],
            [25, 1],
            [35, 0.89],
            [44, 0.62],
            [49, 0.24],
          ]),
          0,
          0,
          43,
        );
        plate("Insignia", blue, oval(5, 12), 2, 0, 0, 92);
      } else if (p.code === "CX" || p.code === "TA") {
        const tandem = p.code === "TA";
        plate(
          "Cuerpo",
          white,
          rect(28, tandem ? 93 : 47, 0, 0, 9),
          13,
          0,
          0,
          32,
        );
        if (tandem) pair((s) => rotor(0, s * 31, 45, 26));
        else {
          rotor(0, 0, 45, 32);
          coin("Separador", white, 4, 9, 0, 0, 49);
          rotor(0, 0, 58, 32);
        }
      } else {
        const fan = p.code === "DF",
          tilt = p.code === "TW";
        plate(
          "Ala ornamental",
          white,
          rect(118, tilt ? 34 : 24, 0, 0, 7),
          6,
          0,
          0,
          32,
        );
        cap("Carenado", white, 0, -3, 38, 12, 29, 14);
        pair((s) => {
          if (fan) {
            add(
              "Aro exterior",
              blue,
              extrude(disk(23), 9, [disk(19)]),
              s * 40,
              0,
              38,
            );
            add(
              "Aro interior",
              black,
              extrude(disk(15), 6, [disk(11)]),
              s * 40,
              0,
              38,
            );
          } else if (tilt) {
            rotor(s * 25, 0, 38, 12);
            rotor(s * 51, 0, 38, 12);
          } else {
            plate("Góndola", blue, oval(10, 19), 10, s * 48, 0, 38);
            rotor(s * 48, 0, 48, 21);
          }
        });
      }
    }
    return {
      title,
      notice,
      parts,
      items,
      errors,
      steps,
      code: p.code,
      hardware: [
        ["Adhesivo para maquetas", 1, "Compatible con el material elegido"],
      ],
      size: bounds(items.flatMap((i) => i.f)).size,
    };
  }
  root.Mini = { catalog, sculpture };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model").BSP : window.BSP,
);
