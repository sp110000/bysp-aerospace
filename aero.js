// Geometry in arbitrary concept units. x across the wings, -y forward, z up.
const Aero = (() => {
  const catalog = [
    [
      "O1",
      "Orbital O1",
      "Orbital",
      "Dos arcos de sección variable enlazan el fuselaje con las góndolas laterales.",
    ],
    [
      "TS",
      "Tailsitter",
      "Vertical",
      "Ala en delta con doble deriva y cuatro apoyos. Alterna entre crucero y posición vertical.",
    ],
    [
      "AV",
      "Ala volante",
      "Ala fija",
      "El fuselaje se funde con un ala en flecha de espesor decreciente.",
    ],
    [
      "DF",
      "Ducted fan",
      "Vertical",
      "Dos conductos de labio redondeado rodean los rotores.",
    ],
    [
      "AF",
      "Ala fija",
      "Ala fija",
      "Semialas afinadas y estabilizadores en V sobre un cuerpo fusiforme.",
    ],
    [
      "VTOL",
      "VTOL",
      "Vertical",
      "Góndolas longitudinales enlazan cuatro puntos de sustentación.",
    ],
    [
      "TR",
      "Tiltrotor",
      "Vertical",
      "Dos góndolas en las puntas del ala, representadas en crucero.",
    ],
    [
      "TW",
      "Tiltwing",
      "Vertical",
      "Ala elevada con cuatro góndolas y empenaje doble.",
    ],
    [
      "OR",
      "Ornitóptero",
      "Ala fija",
      "La curvatura cambia desde el hombro hasta las puntas de las plumas.",
    ],
    [
      "AE",
      "Aerostático",
      "Aerostático",
      "Una envolvente alargada con popa estrecha y aletas en cruz.",
    ],
    [
      "H1",
      "Helicóptero",
      "Rotor",
      "Cabina ovoide, botalón estrecho y estabilizador en la cola.",
    ],
    [
      "CX",
      "Coaxial",
      "Rotor",
      "Dos planos de rotor concéntricos dejan libre la cola compacta.",
    ],
    [
      "TA",
      "Tándem",
      "Rotor",
      "Dos rotores escalonados sobre una célula de sección oval.",
    ],
    [
      "Y3",
      "Tricóptero",
      "Multirrotor",
      "Tres carenados curvos conectan el núcleo con las puntas.",
    ],
    [
      "X4",
      "Cuadricóptero",
      "Multirrotor",
      "Cuatro brazos de sección lenticular y cabina baja.",
    ],
    [
      "X6",
      "Hexacóptero",
      "Multirrotor",
      "Seis brazos con bordes redondeados y extremos estrechos.",
    ],
    [
      "X8",
      "Octocóptero",
      "Multirrotor",
      "Ocho góndolas se distribuyen alrededor de una cubierta abombada.",
    ],
    [
      "D18",
      "Delta D18",
      "Estudios de forma",
      "Una silueta triangular compacta con dos hélices laterales, cabina panorámica y acentos en las puntas.",
    ],
    [
      "L19",
      "Línea L19",
      "Estudios de forma",
      "Fuselaje largo de nariz redondeada, ventanillas en banda y alas en flecha. Una cola en V remata la silueta.",
    ],
  ];
  const isStudy = (code) => code === "D18" || code === "L19";
  const finishes = [
    ["Polar", "#eef5ff", "#1574fa", "#59ddff"],
    ["Grafito", "#465771", "#0ed9b5", "#bcfff5"],
    ["Titanio", "#b8bdc8", "#fb6327", "#ffd49b"],
    ["Colombia", "#f7f9ff", "#e20d2d", "#67d9ff"],
  ];
  const { sin, cos, PI, sqrt } = Math,
    T = PI * 2;
  function geometry(code, finish = 3, lite = false) {
    const [, white, red, light] = finishes[finish],
      carbon = "#18253a",
      glass = "#0b2139",
      silver = "#879aad",
      black = "#09111d";
    const groups = new Map();
    function grid(n, m, point, color, cap = false) {
      if (lite) {
        n = Math.max(4, Math.ceil(n * 0.55));
        m = Math.max(6, Math.ceil(m * 0.56));
      }
      let a;
      for (let i = 0; i <= n; i++) {
        const b = Array.from({ length: m + 1 }, (_, j) => point(i / n, j / m));
        if (cap && (i === 0 || i === n)) {
          const center = [0, 1, 2].map(
            (k) => b.slice(0, m).reduce((sum, v) => sum + v[k], 0) / m,
          );
          if (!groups.has(carbon)) groups.set(carbon, []);
          for (let j = 0; j < m; j++)
            groups
              .get(carbon)
              .push(i ? [center, b[j + 1], b[j]] : [center, b[j], b[j + 1]]);
        }
        if (i)
          for (let j = 0; j < m; j++) {
            const c =
              typeof color === "function"
                ? color((i - 0.5) / n, (j + 0.5) / m)
                : color;
            if (!groups.has(c)) groups.set(c, []);
            groups
              .get(c)
              .push([a[j], b[j], b[j + 1]], [a[j], b[j + 1], a[j + 1]]);
          }
        a = b;
      }
    }
    function flag(surface) {
      if (finish !== 3) return;
      grid(12, 8, surface, (u, v) =>
        v < 0.5 ? "#ffce02" : v < 0.75 ? "#003893" : "#ce1126",
      );
    }
    function body(x, y, z, w, l, h, c, tilt = 0) {
      grid(
        38,
        32,
        (u, v) => {
          const t = -cos(PI * u),
            r = sin(PI * u) * (1 - 0.29 * t);
          return [
            x + w * r * cos(T * v),
            y + l * t,
            z + h * r * sin(T * v) + tilt * t,
          ];
        },
        c,
      );
      if (!x && !y && w > 10) {
        const stamp = (a, b) => {
          const t = 0.236 + 0.31 * b,
            phi = PI / 2 + (0.5 - a) * 0.78,
            r = sqrt(1 - t * t) * (1 - 0.29 * t);
          return [
            w * r * cos(phi),
            l * t,
            z + h * r * sin(phi) + tilt * t + 0.22,
          ];
        };
        flag((u, v) => stamp(u, 0.52 - 0.53 * v));
        if (!lite) {
          const glyphs = [
            "111101101110101101111",
            "000000101101111001110",
            "111100100111001001111",
            "111101101111100100100",
          ];
          glyphs.forEach((bits, i) =>
            [...bits].forEach((bit, j) => {
              if (bit === "0") return;
              grid(
                1,
                1,
                (u, v) =>
                  stamp(
                    0.02 + 0.064 * (4 * i + (j % 3) + u),
                    0.96 - 0.049 * (Math.floor(j / 3) + v),
                  ),
                finish === 1 ? silver : carbon,
              );
            }),
          );
        }
      }
    }
    const suit = (u, v) =>
      v > 0.55
        ? carbon
        : u < 0.105
          ? black
          : u > 0.83
            ? carbon
            : u > 0.78
              ? red
              : v < 0.055 || v > 0.445
                ? red
                : white;
    function cabin(l = 100, w = 23, h = 17, z = 0) {
      body(0, 0, z, w, l, h, suit);
      body(0, -l * 0.31, z + h * 0.69, w * 0.68, l * 0.445, h * 0.62, (u, v) =>
        u > 0.83
          ? white
          : u > 0.77 || u < 0.135
            ? carbon
            : u > 0.74
              ? red
              : u > 0.54 && u < 0.57
                ? black
                : v < 0.065 || v > 0.435
                  ? black
                  : glass,
      );
      for (const s of [-1, 1]) {
        body(
          s * w * 0.84,
          -l * 0.23,
          z + 0.38 * h,
          w * 0.16,
          l * 0.47,
          h * 0.18,
          (u) => (u < 0.38 ? light : carbon),
        );
        body(
          s * w * 0.55,
          l * 0.28,
          z + h * 0.58,
          w * 0.12,
          l * 0.38,
          h * 0.16,
          red,
        );
      }
    }
    function wing(s, span, station, paint, base = 0) {
      // Cosine spacing resolves the rounded leading edge and the thin trailing edge.
      grid(
        40,
        36,
        (u, v) => {
          const [lead, chord, z, depth, bank = 0] = station(u),
            t = (1 - cos(T * v)) / 2;
          const foil =
            5 *
            (0.2969 * sqrt(t) -
              0.126 * t -
              0.3516 * t * t +
              0.2843 * t ** 3 -
              0.1036 * t ** 4);
          const q = depth * (foil * (v < 0.5 ? 1 : -1) + 0.11 * sin(PI * t));
          return [
            s * (base + span * u + q * sin(bank)),
            lead + t * chord,
            z + q * cos(bank),
          ];
        },
        (u, v) => {
          const t = (1 - cos(T * v)) / 2;
          return paint
            ? paint(u, t, v < 0.5)
            : u > 0.945
              ? carbon
              : u > 0.835 || (u > 0.755 && u < 0.78)
                ? red
                : t > 0.91
                  ? carbon
                  : t < 0.018
                    ? silver
                    : white;
        },
        true,
      );
    }
    function fin(s, x, y, z, h, l, dx) {
      const surf = (u, v) => [
        s * (x + dx * u ** 1.25 + sin(T * v) * (1 - u * 0.87) * 2.2),
        y + l * (0.52 * u + 0.5 * (1 - cos(T * v)) * (1 - 0.76 * u)),
        z + h * u,
      ];
      grid(
        24,
        22,
        surf,
        (u, v) =>
          u > 0.91
            ? carbon
            : u > 0.69 || (u > 0.57 && u < 0.61)
              ? red
              : v > 0.425 && v < 0.575
                ? carbon
                : white,
        true,
      );
      if (h > 0)
        flag((a, b) => {
          const u = 0.53 - 0.19 * b,
            pt = surf(u, 0.142 + 0.086 * (s === 1 ? a : 1 - a));
          pt[0] += s * 0.18;
          return pt;
        });
    }
    function prop(x, y, z, r, axis = 0, count = 3, phase = 0) {
      const map = (a, b, c) =>
        axis === 1
          ? [x + a, y - c, z + b]
          : axis === 2
            ? [x + c, y + a, z + b]
            : [x + a, y + b, z + c];
      for (let k = 0; k < count; k++) {
        const a = (T * k) / count + phase;
        grid(
          13,
          10,
          (u, v) => {
            const t = 0.065 + 0.935 * u,
              w = r * (0.035 + 0.045 * sin(PI * u));
            const q = w * cos(T * v) + r * 0.102 * u * u;
            return map(
              r * t * cos(a) - q * sin(a),
              r * t * sin(a) + q * cos(a),
              w * 0.23 * sin(T * v) + q * 0.14,
            );
          },
          (u) => (u > 0.92 ? red : u > 0.86 ? white : carbon),
          true,
        );
      }
      grid(
        18,
        20,
        (u, v) =>
          map(
            r * 0.122 * sin(PI * u) * cos(T * v),
            r * 0.122 * sin(PI * u) * sin(T * v),
            -r * 0.22 * cos(PI * u),
          ),
        (u) => (u < 0.38 ? carbon : u < 0.48 ? red : white),
      );
    }
    function duct(x, y, z, r) {
      grid(
        56,
        18,
        (u, v) => {
          const q = r * (1 + 0.098 * cos(T * v));
          return [
            x + q * cos(T * u),
            y + q * sin(T * u),
            z + r * 0.21 * sin(T * v),
          ];
        },
        (u, v) =>
          v > 0.28 && v < 0.72 ? carbon : u > 0.65 && u < 0.84 ? red : white,
      );
      prop(x, y, z + 3, r * 0.88, 0, 7);
    }
    function tail(start = 56, span = 44) {
      for (const s of [-1, 1])
        wing(s, span, (u) => [
          start + 27 * u,
          31 - 23 * u,
          5 + 21 * u,
          5 - 4 * u,
          0,
        ]);
    }
    function arm(x, y, z) {
      const a = Math.atan2(y, x);
      grid(
        20,
        16,
        (u, v) => {
          const b = (10 - 6 * u) * cos(T * v) + 8 * sin(PI * u);
          return [
            x * u - b * sin(a),
            y * u + b * cos(a),
            z * u + (5 - 2 * u) * sin(T * v) + 3 * sin(PI * u),
          ];
        },
        (u, v) =>
          u > 0.82
            ? carbon
            : u > 0.67 || (u > 0.59 && u < 0.62)
              ? red
              : v > 0.5
                ? carbon
                : white,
        true,
      );
    }
    function motor(x, y, z, r, phase = 0) {
      body(x, y, z, 8, 12, 8, (u, v) =>
        v > 0.5 ? carbon : u < 0.3 ? red : white,
      );
      prop(x, y, z + 10, r, 0, 3, phase);
    }
    // Two free-form display sculptures in arbitrary scene coordinates.
    if (code === "D18") {
      cabin(99, 20, 16);
      for (const s of [-1, 1]) {
        wing(
          s,
          68,
          (u) => [
            -24 + 8 * u - 7 * sin(PI * u),
            110 - 89 * u + 3 * sin(PI * u),
            2 + 4 * u ** 4,
            18 - 12 * u,
          ],
          (u, t) =>
            u > 0.94 || t > 0.945
              ? carbon
              : t < 0.09 || u > 0.82 || Math.abs(t - 0.69 + 0.29 * u) < 0.032
                ? red
                : white,
        );
        body(s * 61, 3, 5, 10, 35, 10, suit);
        prop(s * 61, -34, 5, 28, 1, 3, s * 0.73);
        fin(s, 16, 46, 5, 19, 38, 12);
      }
      body(0, -86, -2, 9, 12, 8, glass);
      body(0, -96, -2, 4, 3, 4, light);
    } else if (code === "L19") {
      body(0, 0, 0, 16, 147, 16, (u, v) =>
        u < 0.128 ? red : u < 0.146 ? carbon : suit(u, v),
      );
      body(0, -90, 8, 12, 35, 10, (u, v) =>
        u > 0.67 ? white : u > 0.63 ? red : glass,
      );
      for (const s of [-1, 1]) {
        wing(s, 91, (u) => [
          -20 + 64 * u - 8 * sin(PI * u),
          67 - 49 * u,
          1 + 6 * u ** 2 + 8 * u ** 14,
          13 - 10 * u,
        ]);
        wing(
          s,
          37,
          (u) => [97 + 29 * u, 36 - 26 * u, 2 + 17 * u, 8 - 6 * u],
          (u, t) => (u > 0.9 ? carbon : u > 0.67 || t < 0.07 ? red : white),
        );
        for (let j = 0; j < 6; j++) {
          const y = -55 + 11 * j,
            r = Math.sqrt(1 - (y / 147) ** 2) * (1 - (0.29 * y) / 147);
          body(s * 15.35 * r, y, 4, 1.2, 4.3, 3, glass);
        }
        body(s * 12, 8, -6, 3, 70, 3, red);
      }
    } else if (code === "O1") {
      cabin(124, 23, 17);
      for (const s of [-1, 1]) {
        // A closed, swept loop with a clear slot between the front and aft elements.
        wing(
          s,
          111,
          (u) => [
            -88 + 119 * u ** 1.43,
            81 - 61 * u + 18 * u ** 8,
            3 + 12 * u ** 3,
            16 - 10 * u,
          ],
          (u, t) =>
            u > 0.96
              ? carbon
              : t > 0.88
                ? carbon
                : t < 0.045
                  ? silver
                  : t < 0.18 || (t > 0.7 && t < 0.745)
                    ? red
                    : white,
        );
        wing(
          s,
          111,
          (u) => [
            43 + 10 * u - 16 * u ** 3 - 62 * (1 - u) ** 9,
            61 - 40 * u + 8 * u ** 7,
            -3 + 18 * u ** 3,
            13 - 8 * u,
          ],
          (u, t) => (t > 0.79 ? carbon : t > 0.59 || t < 0.055 ? red : white),
        );
        body(s * 106, 46, 15, 8, 33, 7, suit);
        body(s * 27, 46, 2, 13, 62, 12, suit, 5);
        grid(
          18,
          24,
          (u, v) => {
            const r = 8.4 - 2 * u + 0.55 * sin(PI * u);
            return [s * 27 + r * cos(T * v), 82 + 26 * u, 6 + r * sin(T * v)];
          },
          (u, v) =>
            u > 0.91
              ? black
              : u > 0.81
                ? light
                : u > 0.63
                  ? carbon
                  : u > 0.55
                    ? silver
                    : black,
          true,
        );
        fin(s, 24, 35, 6, 31, 63, 19);
      }
    } else if (code === "TS") {
      cabin(100, 19, 16);
      for (const s of [-1, 1]) {
        wing(s, 98, (u) => [
          -68 + 94 * u,
          143 - 103 * u,
          3 + 7 * u * u,
          21 - 16 * u,
        ]);
        for (const up of [-1, 1]) fin(s, 57, 28, 5, up * 34, 76, 13);
        body(s * 60, 25, 6, 10, 63, 10, suit);
        prop(s * 60, -39, 6, 38, 1, 3, s * 0.51);
      }
    } else if (code === "AV" || code === "OR") {
      const bird = code === "OR";
      cabin(bird ? 56 : 65, 18, 11);
      for (const s of [-1, 1]) {
        wing(s, 147, (u) =>
          bird
            ? [
                -28 + 48 * u ** 3 - 14 * sin(PI * u),
                62 - 55 * u,
                21 * sin(T * u * 0.77),
                13 - 12 * u,
              ]
            : [
                -60 + 102 * u,
                116 - 108 * u - 23 * sin(PI * u),
                10 * u ** 4,
                21 - 20 * u,
              ],
        );
        if (bird)
          for (let j = 0; j < 6; j++)
            wing(
              s,
              69 - j * 6,
              (u) => [
                j * 2 + u * (32 + j * 3),
                17 - 16 * u,
                21 * sin(((T * (69 - j * 3)) / 147) * 0.77) -
                  36 * u +
                  3 * sin(PI * u),
                4 - 3.7 * u,
              ],
              (u, t) => (u > 0.68 ? red : t > 0.65 ? carbon : white),
              69 - j * 3,
            );
      }
    } else if (code === "DF") {
      cabin(84, 21, 17);
      for (const s of [-1, 1]) {
        arm(s * 64, 0, -6);
        duct(s * 64, 0, 4, 40);
        fin(s, 12, 36, 4, 24, 42, 18);
      }
    } else if (["AF", "VTOL", "TR", "TW"].includes(code)) {
      cabin(91, 15, 14);
      const span = code === "AF" ? 163 : 133;
      for (const s of [-1, 1]) {
        wing(s, span, (u) => [
          -35 + 26 * u ** 1.5,
          55 - 37 * u,
          6 + 10 * u ** 3,
          10 - 7 * u,
        ]);
        if (code === "VTOL") {
          body(s * 78, 0, 7, 5, 85, 5, suit);
          for (const t of [-1, 1]) motor(s * 78, t * 72, 10, 36, s * t);
        }
        if (code === "TR" || code === "TW")
          for (const pos of code === "TR" ? [128] : [52, 112]) {
            const z = 6 + 10 * (pos / span) ** 3;
            body(s * pos, -12, z, 9, 36, 9, suit);
            prop(s * pos, -48, z, code === "TR" ? 51 : 27, 1, 4, 0.25 * s);
          }
      }
      tail();
      if (code === "AF") prop(0, -93, 0, 36, 1);
    } else if (code === "AE") {
      body(0, 0, 0, 42, 137, 43, (u, v) =>
        v > 0.62 && v < 0.87
          ? carbon
          : (v > 0.44 && v < 0.53) || v > 0.955 || v < 0.045
            ? red
            : white,
      );
      body(0, -17, -41, 13, 45, 11, suit);
      for (const s of [-1, 1]) {
        fin(s, 0, 62, 0, s * 54, 76, 0);
        wing(s, 60, (u) => [57 + 37 * u, 73 - 46 * u, 0, 10 - 8 * u]);
      }
    } else if (["H1", "CX", "TA"].includes(code)) {
      const tan = code === "TA",
        cx = code === "CX";
      cabin(tan ? 106 : 66, 24, 23);
      if (tan)
        for (const s of [-1, 1]) {
          body(0, 65 * s, 19 + s * 9, 15, 32, 15, suit);
          prop(0, s * 69, 38 + 11 * s, 83, 0, 3, 0.3 * s);
        }
      else {
        body(0, 74, 2, 8, 76, 8, suit, 7);
        fin(1, 0, 103, 6, 36, 44, 0);
        grid(
          5,
          16,
          (u, v) => [
            3 * cos(T * v),
            -4 + 3 * sin(T * v),
            12 + u * (cx ? 45 : 24),
          ],
          silver,
          true,
        );
        prop(0, -4, 36, 100, 0, 4, 0.25);
        if (cx) prop(0, -4, 57, 100, 0, 4, 0.92);
        else prop(6, 132, 20, 19, 2, 4);
        tail(81, 27);
      }
    } else {
      const n = +code[1],
        radius = n === 3 ? 89 : 91;
      cabin(48, 24, 15);
      for (let j = 0; j < n; j++) {
        const a = (T * j) / n + (n === 3 ? PI / 2 : PI / n),
          x = radius * cos(a),
          y = radius * sin(a);
        arm(x, y, 2);
        motor(x, y, 3, Math.min(45, radius * sin(PI / n) * 0.89), j * 0.47);
      }
    }
    return [...groups].map(([color, f]) => ({
      color,
      f,
      explode: 0,
      metal: true,
    }));
  }
  return { catalog, finishes, geometry, isStudy };
})();
if (typeof module === "object") module.exports = Aero;
