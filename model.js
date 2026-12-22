(function (root, triangulate) {
  "use strict";
  const pi = Math.PI,
    tau = 2 * pi;
  const disk = (r, x = 0, y = 0, n = 24, phase = 0) =>
    Array.from({ length: n }, (_, i) => [
      x + r * Math.cos(phase + (tau * i) / n),
      y + r * Math.sin(phase + (tau * i) / n),
    ]);
  const rect = (w, d, x = 0, y = 0, b = 0) =>
    (b
      ? [
          [w / 2 - b, d / 2],
          [-w / 2 + b, d / 2],
          [-w / 2, d / 2 - b],
          [-w / 2, -d / 2 + b],
          [-w / 2 + b, -d / 2],
          [w / 2 - b, -d / 2],
          [w / 2, -d / 2 + b],
          [w / 2, d / 2 - b],
        ]
      : [
          [w / 2, d / 2],
          [-w / 2, d / 2],
          [-w / 2, -d / 2],
          [w / 2, -d / 2],
        ]
    ).map(([u, v]) => [u + x, v + y]);
  function extrude(outer, h, holes = []) {
    const rings = [outer, ...holes.map((a) => a.slice().reverse())],
      xy = rings.flat(),
      top = xy.map((p) => [...p, h]),
      bottom = xy.map((p) => [...p, 0]);
    let f = [],
      start = 0,
      cuts = [];
    for (const ring of rings) {
      if (start) cuts.push(start);
      for (let j = 0; j < ring.length; j++) {
        const a = start + j,
          b = start + ((j + 1) % ring.length);
        f.push([bottom[a], bottom[b], top[b]], [bottom[a], top[b], top[a]]);
      }
      start += ring.length;
    }
    const ids = triangulate(xy.flat(), cuts);
    for (let i = 0; i < ids.length; i += 3) {
      const [a, b, c] = ids.slice(i, i + 3);
      f.push([top[a], top[b], top[c]], [bottom[c], bottom[b], bottom[a]]);
    }
    return f;
  }
  function bounds(f) {
    const min = [Infinity, Infinity, Infinity],
      max = min.map((n) => -n);
    for (let t of f)
      for (let p of t)
        for (let j = 0; j < 3; j++) {
          min[j] = Math.min(min[j], p[j]);
          max[j] = Math.max(max[j], p[j]);
        }
    return { min, size: max.map((n, j) => n - min[j]) };
  }
  const move = (f, x, y, z, a = 0) => {
    let c = Math.cos(a),
      s = Math.sin(a);
    return f.map((t) =>
      t.map(([u, v, w]) => [x + c * u - s * v, y + s * u + c * v, z + w]),
    );
  };
  const normal = ([p, q, r]) => {
    let a = q.map((v, i) => v - p[i]),
      b = r.map((v, i) => v - p[i]);
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  };
  const vol = (f) =>
    f.reduce(
      (v, t) => v + (normal(t)[2] * (t[0][2] + t[1][2] + t[2][2])) / 3 / 2,
      0,
    );
  const presets = {
    9: [150, 6],
    0: [140, 6],
    1: [260, 2],
    2: [380, 4],
    3: [310, 6],
    5: [400, 3.5],
    4: [310, 6],
    6: [380, 6],
    8: [440, 6],
  };
  const defaults = {
    n: 4,
    reach: 84,
    finish: "Titanio",
    accent: "Azul",
    badge: "BySP",
    pedestal: 36,
    plinth: 78,
    span: 310,
    prop: 6,
    width: 21,
    thick: 7,
    plate: 3,
    leg: 46,
    motor: 16,
    fc: 30.5,
    play: 0.4,
    bed: 220,
    depth: 220,
    height: 250,
    material: "PETG",
    price: 80000,
    qty: 1,
  };
  function radial(p) {
    const { n, span, prop, width, thick, plate, leg, motor, fc, play } = p,
      R = span / 2,
      D = prop * 25.4,
      parts = [],
      hardware = [],
      items = [],
      errors = [];
    const angles = Array.from({ length: n }, (_, i) => (tau * i) / n + pi / n);
    const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    const m3 = (x, y) => disk((3 + play) / 2, x, y, 24, 0.021);
    const bolts = angles.flatMap((a) => [38, 51].map((r) => m3(...at(a, r))));
    const corners = (gap) =>
      [-1, 1].flatMap((i) =>
        [-1, 1].map((j) => [(i * gap) / 2, (j * gap) / 2]),
      );
    const stack = corners(fc).map((pt) => m3(...pt));
    const slots = [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => rect(4, 15, 21 * i, 13 * j, 0.75)),
    );
    const w = width / 2;
    const frame = disk(58, 0, 0, 32, pi / 32);
    const arm = [
      [32, -w + 2],
      [34, -w],
      [R - 21, -w],
      [R - 12, -16],
      [R + 10, -16],
      [R + 17, -9],
      [R + 17, 9],
      [R + 10, 16],
      [R - 12, 16],
      [R - 21, w],
      [34, w],
      [32, w - 2],
    ];
    function add(id, label, f, qty, color) {
      const b = bounds(f),
        part = { id, label, f, qty, color, ...b, volume: vol(f) };
      parts.push(part);
      return part;
    }
    const lower = add(
      "01",
      "Base de batería",
      extrude(frame, plate, [...bolts, ...slots]),
      1,
      "#487ec7",
    );
    const beam = add(
      "02",
      "Brazo universal",
      extrude(arm, thick, [
        m3(38, 0),
        m3(51, 0),
        disk(3.6, R, 0),
        ...corners(motor).map(([x, y]) =>
          disk(((motor === 12 ? 2 : 3) + play) / 2, R + x, y, 24, 0.053),
        ),
      ]),
      n,
      "#76b8ff",
    );
    const upper = add(
      "03",
      "Placa de control",
      extrude(frame, plate, [...bolts, ...stack, disk(6.5)]),
      1,
      "#a7d4ff",
    );
    const foot = add(
      "04",
      "Pata tubular",
      extrude(disk(7), leg, [m3(0, 0)]),
      n,
      "#609ce7",
    );
    const lid = add(
      "05",
      "Cubierta ventilada",
      extrude(rect(48, 48, 0, 0, 8), 2.5, [
        ...stack,
        ...[-5, 0, 5].map((y) => rect(29, 2.5, 0, y, 1)),
      ]),
      1,
      "#328aff",
    );
    const place = (part, x, y, z, a, explode) =>
      items.push({
        id: part.id,
        color: part.color,
        f: move(part.f, x, y, z, a),
        explode,
      });
    const buy = (f, color, x, y, z, a = 0, explode = 0) =>
      items.push({ id: "buy", color, f: move(f, x, y, z, a), explode });
    const z = thick + plate;
    place(lower, 0, 0, -plate, 0, -1);
    place(upper, 0, 0, thick, 0, 1);
    place(lid, 0, 0, z + 25, 0, 2.6);
    buy(
      extrude(rect(30, 60, 0, 0, 3), 26),
      "#293952",
      0,
      0,
      -plate - 32,
      0,
      -2,
    );
    buy(extrude(rect(30, 60), 6), "#495872", 0, 0, -plate - 6, 0, -2);
    for (let y of [-13, 13])
      buy(extrude(rect(32, 10), 1), "#ffb661", 0, y, -plate - 33, 0, -2);
    for (let [x, y] of corners(fc))
      buy(extrude(disk(2.6, 0, 0, 10), 25), "#e9ae61", x, y, z, 0, 1.5);
    for (let j of [7, 16])
      buy(
        extrude(rect(fc + 6, fc + 6, 0, 0, 3), 2),
        "#1ea796",
        0,
        0,
        z + j,
        0,
        1.6,
      );
    angles.forEach((a, i) => {
      const [x, y] = at(a, R),
        [u, v] = at(a, 51);
      place(beam, 0, 0, 0, a, 0);
      place(foot, u, v, -plate - leg, 0, -2.6);
      for (let r of [38, 51])
        buy(extrude(disk(3, 0, 0, 6), 2), "#364961", ...at(a, r), z, a, 1);
      buy(extrude(disk(14), 4), "#324660", x, y, thick, a, 1);
      buy(extrude(disk(12), 9), "#db9653", x, y, thick + 4, a, 1);
      buy(extrude(disk(14), 7), "#334767", x, y, thick + 13, a, 1);
      const twist = a + (i % 2 ? 0.65 : -0.65);
      for (let j = 0; j < 2; j++) {
        const blade = [
          [2, -3],
          [D * 0.33, -7],
          [D * 0.48, -4],
          [D * 0.5, 0],
          [D * 0.47, 3],
          [D * 0.26, 6],
          [2, 3],
        ];
        buy(
          extrude(blade, 1.8),
          i === 0 || i === n - 1 ? "#4fafff" : "#8097b7",
          x,
          y,
          thick + 22,
          twist + j * pi,
          2,
        );
      }
      buy(extrude(disk(5), 7), "#d9ecff", x, y, thick + 20, 0, 2);
    });
    const gap = span * Math.sin(pi / n) - D,
      body = R - D / 2 - 58;
    if (gap < 5)
      errors.push(
        "Hélices vecinas: deja 5 mm o más. Aumenta el diámetro del chasis o reduce la hélice.",
      );
    if (body < 5)
      errors.push(
        "Hélice próxima al cuerpo. Aumenta el diámetro entre motores o reduce la hélice.",
      );
    for (let part of parts) {
      const [x, y, h] = part.size;
      if (
        h > p.height ||
        !(
          (x <= p.bed - 10 && y <= p.depth - 10) ||
          (y <= p.bed - 10 && x <= p.depth - 10)
        )
      )
        errors.push(
          part.label +
            " fuera de la cama útil. Revisa la impresora o las dimensiones.",
        );
    }
    const density = { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[p.material];
    parts.forEach((t) => {
      t.grams = (t.volume * density) / 1000;
    });
    const grams = parts.reduce((s, t) => s + t.grams * t.qty, 0);
    const addBuy = (name, num, info) => hardware.push([name, num, info]);
    addBuy(
      "Motor sin escobillas",
      n,
      "Patrón cuadrado " + motor + " mm · confirmar eje y base",
    );
    addBuy("Hélice CW", Math.ceil(n / 2), prop + " pulgadas · comercial");
    addBuy("Hélice CCW", Math.floor(n / 2), prop + " pulgadas · comercial");
    addBuy(
      "Controladora de vuelo",
      1,
      n + " salidas · patrón " + fc + " mm M3",
    );
    addBuy("Canal ESC", n, "Individual o integrado · dimensionar con el motor");
    addBuy("Distribución de energía", 1, "Puede estar integrada en el ESC");
    addBuy("Receptor y antena", 1, "Compatible con la emisora");
    addBuy(
      "Batería",
      1,
      "Referencia 30 × 60 × 26 mm · confirmar dimensiones y compatibilidad",
    );
    addBuy("Cinta de sujeción", 2, "Ancho máximo 14 mm · ranuras de 4 mm");
    addBuy(
      "Almohadilla de batería",
      1,
      "6 mm de referencia · aislar de la tornillería",
    );
    addBuy(
      "Juego de cableado y conectores",
      1,
      "Verificar polaridad, corriente y recorrido",
    );
    addBuy(
      "Tornillo de motor M" + (motor === 12 ? 2 : 3),
      4 * n,
      "Brazo de " + thick + " mm + rosca admitida por el fabricante",
    );
    addBuy(
      "Tornillo M3 interior",
      n,
      "Espesor a sujetar " + (thick + 2 * plate) + " mm + arandelas y tuerca",
    );
    addBuy(
      "Tornillo M3 exterior",
      n,
      "Espesor a sujetar " +
        (thick + 2 * plate + leg) +
        " mm + arandelas y tuerca. Usar cabeza plana de apoyo por debajo y tuerca arriba.",
    );
    addBuy(
      "Tuerca autoblocante M3",
      2 * n,
      "Colocar los extremos salientes hacia arriba",
    );
    addBuy("Arandela M3", 4 * n, "Dos por unión");
    addBuy(
      "Kit de separadores y fijaciones M3",
      4,
      "Altura total de torre 25 mm con placas y cubierta aparte",
    );
    const notice =
      n === 3
        ? "Y3 con tres soportes fijos para medir encaje. El mecanismo de guiñada trasero y su adaptación no están incluidos."
        : "";
    if (n === 3)
      addBuy(
        "Mecanismo de guiñada",
        1,
        "Requiere un soporte trasero adaptado y servo. Los sentidos de hélice son ilustrativos.",
      );
    return {
      parts,
      hardware,
      items,
      grams,
      errors,
      gap,
      body,
      D,
      notice,
      dimension: n === 3 ? "Círculo de ejes" : "Entre motores",
    };
  }
  // Escultura de sobremesa. Las piezas se presentan sobre caras planas.
  function deltaDisplay(p) {
    const k = p.span / 140,
      H = p.pedestal,
      parts = [],
      items = [],
      errors = [];
    const density = { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[p.material];
    function add(label, f, color, x, y, z, explode) {
      const id = String(parts.length + 1).padStart(2, "0");
      const volume = vol(f),
        part = {
          label,
          id,
          f,
          color,
          qty: 1,
          volume,
          grams: (volume * density) / 1000,
          ...bounds(f),
        };
      parts.push(part);
      items.push({ id, color, f: move(f, x, y, z), explode });
      const [w, d, h] = part.size;
      if (
        h > p.height ||
        Math.min(w, d) > Math.min(p.bed, p.depth) - 10 + 1e-6 ||
        Math.max(w, d) > Math.max(p.bed, p.depth) - 10 + 1e-6
      )
        errors.push(
          label +
            " fuera del volumen útil. Reduce la maqueta o ajusta la cama.",
        );
    }
    function shape(outline, h) {
      return extrude(
        outline.map(([x, y]) => [x * k, y * k]),
        h,
      );
    }
    if (p.n === 9) {
      const metal = {
          Titanio: "#a5bacf",
          Grafito: "#627591",
          Cobre: "#d08b67",
        }[p.finish],
        ink = { Azul: "#168fff", Coral: "#ff6759", Violeta: "#976aff" }[
          p.accent
        ],
        deck = H + 4;
      // A sculpted wave on a plinth. All reliefs have flat glue faces.
      const wave = (x) => 18 * x * x - 5;
      const ribbon = (w, h) =>
        disk(1, 0, 0, 80).map(([x, y]) => [w * x, h * y + wave((w * x) / 70)]);
      add("Manto ondulado", shape(ribbon(70, 31), 5 * k), metal, 0, 0, deck, 1);
      const oval = disk(1, 0, 0, 48).map(([x, y]) => [19 * k * x, 21 * k * y]);
      const dome = extrude(oval, k).filter((t) => !t.every((q) => q[2] === k));
      let ring = oval.map((v) => [...v, k]);
      for (let j = 1; j < 10; j++) {
        const angle = (j * pi) / 20;
        const next = oval.map(([x, y]) => [
          x * Math.cos(angle),
          y * Math.cos(angle),
          k * (1 + 13 * Math.sin(angle)),
        ]);
        ring.forEach((a, i) => {
          const b = (i + 1) % ring.length;
          dome.push([a, ring[b], next[b]], [a, next[b], next[i]]);
        });
        ring = next;
      }
      ring.forEach((a, i) =>
        dome.push([a, ring[(i + 1) % ring.length], [0, 0, 14 * k]]),
      );
      add("Cúpula opalina", dome, "#245289", 0, -5 * k, deck + 5 * k, 3);
      for (const side of [-1, 1]) {
        const arc = disk(1, 0, 0, 64).map(([a, b]) => {
          const x = side * 41 + 18 * a;
          return [x, wave(x / 70) + 6 * b + side * 8 * a];
        });
        add(
          side < 0 ? "Onda izquierda" : "Onda derecha",
          shape(arc, 2 * k),
          ink,
          0,
          0,
          deck + 5 * k,
          2,
        );
      }
      for (const t of items) t.metallic = true;
      add("Columna", extrude(disk(10), H), "#435571", 0, 0, 4, 0);
      add(
        "Peana oval",
        extrude(
          disk(1, 0, 0, 64).map(([x, y]) => [(x * p.plinth) / 2, y * 34]),
          4,
        ),
        "#192d48",
        0,
        0,
        0,
        -1,
      );
      add("Luz decorativa", extrude(disk(4), 1.5), ink, 0, -22, 4, 0);
      if (p.badge === "BySP")
        add(
          "Insignia BySP",
          extrude(
            [
              [0, -8],
              [10, 6],
              [4, 6],
              [0, 0],
              [-4, 6],
              [-10, 6],
            ],
            1.6,
          ),
          ink,
          0,
          22,
          4,
          0,
        );
      return {
        parts,
        items,
        errors,
        display: true,
        dimension: "Ancho de maqueta",
        grams: parts.reduce((s, t) => s + t.grams, 0),
        metric: "Altura total " + (deck + 19 * k).toFixed(1) + " mm",
        hardware: [
          ["Adhesivo para maquetas", 1, "Compatible con el filamento elegido."],
        ],
        notice:
          "Escultura de sobremesa. La luz y los reflejos son virtuales. Elige el filamento de cada pieza en tu laminador.",
        steps: [
          "Imprime las piezas por su base plana. Prueba la posición sin adhesivo primero.",
          "Centra la columna 05 sobre la peana 06. Sitúa la luz 07 a 22 mm del centro y la insignia opcional al lado opuesto, a la misma distancia.",
          "Pega el manto 01 centrado en la columna con los extremos hacia la insignia. La cúpula 02 va a " +
            (5 * k).toFixed(1) +
            " mm del centro hacia la luz. Alinea las ondas 03 y 04 como en la vista superior.",
          "Acabado " +
            p.finish +
            " · Acento " +
            p.accent +
            " · Insignia " +
            p.badge,
        ],
      };
    }
    const right = [
      [3, -54],
      [9, -43],
      [18, -20],
      [34, -3],
      [65, 18],
      [70, 25],
      [68, 34],
      [38, 25],
      [22, 22],
      [12, 25],
      [7, 32],
    ];
    const mirrored = (a) =>
      a
        .slice()
        .reverse()
        .map(([x, y]) => [-x, y]);
    const base = 5 + H,
      deck = base + 4;
    add(
      "Silueta Delta D1",
      shape([...right, ...mirrored(right)], 4),
      "#aedcff",
      0,
      0,
      base,
      0,
    );
    const dome = extrude(
      disk(1, 0, 0, 32).map(([x, y]) => [9 * x * k, 24 * y * k]),
      1,
    );
    // Cupula ornamental facetada de sección decreciente.
    const rings = [1, 0.96, 0.83, 0.6, 0.32].map((scale, i) =>
      disk(1, 0, 0, 32).map(([x, y]) => [
        9 * k * scale * x,
        24 * k * scale * y,
        1 + k * i * 2.4,
      ]),
    );
    const cap = dome.filter((t) => !t.every((v) => v[2] === 1));
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      for (let r = 1; r < rings.length; r++) {
        let a = rings[r - 1],
          b = rings[r];
        cap.push([a[i], a[j], b[j]], [a[i], b[j], b[i]]);
      }
      cap.push([rings[4][i], rings[4][j], [0, 0, 1 + 10 * k]]);
    }
    add("Cúpula decorativa", cap, "#258afa", 0, -10 * k, deck, 1.3);
    const stripe = [
      [15, -13],
      [29, 1],
      [60, 22],
      [48, 17],
      [24, 6],
      [15, -4],
    ];
    add(
      "Relieve izquierdo",
      shape(mirrored(stripe), 1.6),
      "#326fc2",
      0,
      0,
      deck,
      0.6,
    );
    add("Relieve derecho", shape(stripe, 1.6), "#326fc2", 0, 0, deck, 0.6);
    add("Columna", extrude(rect(14, 18, 0, 0, 3), H), "#6283b3", 0, 2, 5, -0.8);
    add(
      "Peana",
      extrude(rect(p.plinth, 56, 0, 0, 10), 5),
      "#345177",
      0,
      0,
      0,
      -1.8,
    );
    add(
      "Indicador de la peana",
      extrude(disk(4), 1.5),
      "#4af4c4",
      0,
      -20,
      5,
      -1.6,
    );
    return {
      parts,
      items,
      errors,
      display: true,
      dimension: "Ancho de maqueta",
      grams: parts.reduce((s, t) => s + t.grams, 0),
      metric: "Altura total " + (deck + 1 + 10 * k).toFixed(1) + " mm",
      hardware: [
        [
          "Adhesivo para maquetas",
          1,
          "Compatible con el material elegido. Sin electrónica física.",
        ],
      ],
      notice:
        "Escultura estática sobre peana. La luz es una simulación educativa. Sin sistemas de vuelo.",
      steps: [
        "Imprime las siete piezas con su cara plana sobre la cama. Comprueba el encaje antes de pegar.",
        "Centra la columna 05 en la peana 06 a 2 mm hacia atrás. Coloca el disco 07 sobre la peana a 20 mm del centro hacia el frente.",
        "Orienta la punta de 01 hacia el disco. El eje de la columna queda a " +
          (54 * k + 2).toFixed(1) +
          " mm de la punta. Fija la cúpula 02 centrada a " +
          (44 * k).toFixed(1) +
          " mm de la punta y los relieves 03 y 04 en espejo según el visor.",
      ],
    };
  }

  const families = {
    9: ["BySP Delta D2 Concept", "D2"],
    0: ["BySP Delta D1", "D1"],
    1: ["Rotor único", "H1"],
    2: ["Ala fija", "AF"],
    3: ["Tricóptero", "Y3"],
    4: ["Cuadricóptero", "X4"],
    5: ["Híbrido VTOL", "VTOL"],
    6: ["Hexacóptero", "X6"],
    8: ["Octocóptero", "X8"],
  };
  const isWing = (n) => n === 2 || n === 5;
  function design(p) {
    let d =
      p.n === 0 || p.n === 9
        ? deltaDisplay(p)
        : isWing(p.n) || p.n === 1
          ? airframe(p)
          : radial(p);
    d.title = families[p.n][0];
    d.code = families[p.n][1];
    return d;
  }
  function airframe(p) {
    const parts = [],
      items = [],
      hardware = [],
      errors = [],
      steps = [];
    const { n, span, plate: t, play, motor, prop } = p;
    const vtol = n === 5,
      heli = n === 1,
      D = prop * 25.4;
    const bolt = (x, y) => disk((3 + play) / 2, x, y, 24, 0.021);
    const motorHoles = (y = 0) => [
      disk(3.6, 0, y),
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b) =>
          disk(
            ((motor === 12 ? 2 : 3) + play) / 2,
            (a * motor) / 2,
            y + (b * motor) / 2,
            20,
            0.063,
          ),
        ),
      ),
    ];
    const palette = [
      "#6aa9fa",
      "#b2deff",
      "#87c6ff",
      "#4d8dda",
      "#76baff",
      "#4d9afe",
      "#6baffa",
      "#b2deff",
    ];
    function part(label, f, qty = 1) {
      const color = palette[parts.length % palette.length],
        id = String(parts.length + 1).padStart(2, "0");
      const obj = { label, f, qty, id, color, ...bounds(f), volume: vol(f) };
      parts.push(obj);
      return obj;
    }
    const orient = (f, axis) =>
      !axis
        ? f
        : f.map((tri) =>
            tri.map(([x, y, z]) => (axis === "side" ? [z, x, y] : [x, -z, y])),
          );
    function put(obj, x, y, z, explode, axis, angle = 0) {
      items.push({
        id: obj.id,
        color: obj.color,
        f: move(orient(obj.f, axis), x, y, z, angle),
        explode,
      });
    }
    function ref(f, x, y, z, color, ex = 1, axis, angle = 0) {
      put({ id: "buy", color, f }, x, y, z, ex, axis, angle);
    }
    function rotor(x, y, z, diam, axis, angle, rad = 11, h = 18) {
      const a =
        axis === "side" ? [h, 0, 0] : axis === "nose" ? [0, -h, 0] : [0, 0, h];
      ref(extrude(disk(rad), h), x, y, z, "#243d5d", 1, axis);
      ref(
        extrude(disk(rad + 0.6), h * 0.25),
        x + a[0] * 0.55,
        y + a[1] * 0.55,
        z + a[2] * 0.55,
        "#f4a853",
        1,
        axis,
      );
      const r = diam / 2,
        b = Math.min(8, diam * 0.053);
      const shape = extrude(
        [
          [-r, -b * 0.4],
          [-r + 3, -b],
          [-4, -b * 0.45],
          [r - 4, -b * 0.8],
          [r, b * 0.4],
          [r - 3, b],
          [4, b * 0.45],
          [-r + 4, b * 0.8],
        ],
        2,
      );
      ref(
        move(shape, 0, 0, 0, angle),
        x + a[0],
        y + a[1],
        z + a[2],
        axis ? "#4caaff" : "#91c1ed",
        2,
        axis,
      );
      ref(
        extrude(disk(rad * 0.48), 5),
        x + a[0],
        y + a[1],
        z + a[2],
        "#deeaff",
        2,
        axis,
      );
    }
    let metric, notice, dimension;
    if (heli) {
      dimension = "Rotor principal";
      const tail = span / 2 + 42,
        side = t + 15;
      const cabin = [
        [-67, 0],
        [-54, -12],
        [43, -12],
        [62, 0],
        [62, 20],
        [31, 33],
        [-23, 33],
        [-58, 22],
        [-67, 10],
      ];
      const holes = [
        [-41, 0],
        [26, 0],
        [33, 12],
        [51, 12],
        [-18, 26],
        [18, 26],
      ];
      const sidewall = part(
        "Costado de cabina",
        extrude(cabin, t, [
          ...holes.map((pt) => bolt(...pt)),
          rect(28, 12, -31, 13, 3),
          rect(22, 12, 2, 13, 3),
        ]),
        2,
      );
      const skid = part(
        "Patín lateral",
        extrude(
          [
            [-64, -32],
            [-55, -37],
            [57, -37],
            [57, -31],
            [38, -31],
            [31, 4],
            [21, 4],
            [30, -31],
            [-43, -31],
            [-36, 4],
            [-46, 4],
            [-51, -31],
            [-56, -31],
            [-64, -26],
          ],
          t,
          [bolt(-41, 0), bolt(26, 0)],
        ),
        2,
      );
      for (let s of [-1, 1]) {
        put(sidewall, s === 1 ? 15 : -side, 0, 0, s * 0.5, "side");
        put(skid, s === 1 ? side : -side - t, 0, 0, -1.4, "side");
      }
      const boom = part(
        "Cola con deriva",
        extrude(
          [
            [24, 4],
            [tail - 15, 6],
            [tail - 8, -7],
            [tail + 9, -7],
            [tail + 9, 39],
            [tail + 1, 39],
            [tail - 13, 17],
            [24, 20],
          ],
          t,
          [bolt(33, 12), bolt(51, 12), disk(3, tail, 13)],
        ),
      );
      put(boom, -t / 2, 0, 0, 0.8, "side");
      const bridge = part(
        "Bancada superior",
        extrude(rect(48, 48, 0, 0, 5), t, motorHoles()),
      );
      put(bridge, 0, 0, 33, 1.3);
      for (const [y, z] of holes) {
        const r = extrude(disk(3, 0, 0, 12), 30);
        if (z !== 12) ref(r, -15, y, z, "#c3d3e2", 0, "side");
        else
          for (const x of [-15, t / 2])
            ref(
              extrude(disk(3, 0, 0, 12), 15 - t / 2),
              x,
              y,
              z,
              "#c3d3e2",
              0,
              "side",
            );
      }
      rotor(0, 0, 33 + t, span, null, 0.28, 11, 26);
      rotor(t / 2, tail, 13, prop * 25.4, "side", 1.05, 5, 10);
      metric = "Cola a " + tail + " mm del eje";
      if (tail - D / 2 - span / 2 < 5)
        errors.push(
          "Reduce el diámetro del rotor de cola para separar los discos proyectados.",
        );
      notice =
        "Bancada de presentación. Cabezal, transmisión, rotor de cola y controles son referencias comerciales.";
      hardware.push(
        [
          "Separador entre costados",
          4,
          "30 mm · dos inferiores y dos superiores",
        ],
        ["Separador de cola", 4, 15 - t / 2 + " mm · dos por unión"],
        [
          "Juego de fijaciones M3",
          6,
          "Dos patines, dos uniones de cola y dos de cabina",
        ],
        [
          "Fijación de bancada",
          1,
          "Unión superficial de maqueta a los costados",
        ],
        [
          "Conjunto de rotor principal",
          1,
          "Diámetro " + span + " mm · bancada cuadrada " + motor + " mm",
        ],
        [
          "Rotor de cola y soporte lateral",
          1,
          "Diámetro ilustrativo " + D.toFixed(1) + " mm",
        ],
        [
          "Cabezal y transmisión",
          1,
          "Pendiente de adaptación a componentes reales",
        ],
      );
      steps.push(
        "Colocar los costados 01 paralelos, con 30 mm interiores. Presentar un patín 02 al exterior de cada uno en las dos uniones inferiores.",
        "Centrar 03 entre los costados mediante cuatro separadores de " +
          (15 - t / 2) +
          " mm. El orificio trasero es de referencia.",
        "Centrar la bancada 04 sobre los bordes superiores en torno al eje principal. La unión de maqueta requiere fijación superficial independiente.",
      );
    } else {
      dimension = "Envergadura";
      const half = span / 2,
        X = Math.round(span * 0.3),
        reach = p.reach;
      const rootHoles = [-1, 1].flatMap((s) =>
        [-20, 20].map((y) => bolt(13 * s, y)),
      );
      const base = part(
        "Fuselaje central",
        extrude(rect(50, 186, 0, 0, 6), t, [
          ...rootHoles,
          bolt(0, 62),
          bolt(0, 80),
          rect(24 + play, t + play, 0, -84),
          ...[-1, 1].flatMap((s) =>
            [-70, -52].map((y) => rect(3, 11, s * 18, y, 0.6)),
          ),
        ]),
      );
      put(base, 0, 0, 0, 0);
      for (let s of [-1, 1]) {
        let outline = [
          [0, -44],
          [half - 10, -13],
          [half, -5],
          [half, 31],
          [half - 8, 39],
          [0, 44],
        ];
        if (s < 0) outline = outline.map(([x, y]) => [-x, y]).reverse();
        let drill = [bolt(s * 13, -20), bolt(s * 13, 20)];
        if (vtol) drill.push(bolt(s * X, -12), bolt(s * X, 16));
        const wing = part(
          s < 0 ? "Semiala izquierda" : "Semiala derecha",
          extrude(outline, t, drill),
        );
        put(wing, 0, 0, t, 1.2);
      }
      const boom = part(
        "Larguero de cola",
        extrude(
          rect(22, 139, 0, 121.5, 3),
          t,
          [62, 80, 157, 182].map((y) => bolt(0, y)),
        ),
      );
      put(boom, 0, 0, -t, -1);
      const stabilizer = part(
        "Estabilizador horizontal",
        extrude(
          [
            [-82, 179],
            [-71, 157],
            [0, 146],
            [71, 157],
            [82, 179],
            [78, 189],
            [-78, 189],
          ],
          t,
          [bolt(0, 157), bolt(0, 182), rect(t + play, 14 + play, 0, 169.5)],
        ),
      );
      put(stabilizer, 0, 0, 0, 0.7);
      const fin = part(
        "Deriva con pestaña",
        extrude(
          [
            [148, 0],
            [162.5, 0],
            [162.5, -t],
            [176.5, -t],
            [176.5, 0],
            [189, 0],
            [187, 49],
            [175, 49],
          ],
          t,
        ),
      );
      put(fin, -t / 2, 0, t, 2, "side");
      const nose = part(
        "Mamparo delantero",
        extrude(
          [
            [-12, -t],
            [12, -t],
            [12, 0],
            [20, 0],
            [20, 32],
            [14, 38],
            [-14, 38],
            [-20, 32],
            [-20, 0],
            [-12, 0],
          ],
          t,
          motorHoles(19),
        ),
      );
      put(nose, 0, -84 + t / 2, t, 1, "nose");
      rotor(0, -84 - t / 2, t + 19, D, "nose", 0.68);
      ref(extrude(rect(30, 29, 0, -61, 4), 16), 0, 0, t, "#283b54", 1.1);
      ref(extrude(rect(30, 38, 0, 0, 6), 12), 0, 0, 2 * t, "#296e9e", 1.7);
      hardware.push(
        [
          "Motor de morro y hélice",
          1,
          "Patrón cuadrado " +
            motor +
            " mm · hélice de referencia " +
            prop +
            " pulgadas",
        ],
        [
          "Uniones M3 con arandelas y tuercas",
          vtol ? 12 : 8,
          "Dos espesores de " + t + " mm por unión",
        ],
        ["Fijación de maqueta", 2, "Pestañas del mamparo y de la deriva"],
        ["Cintas de batería", 2, "Ancho máximo 10 mm"],
        ["Mandos y servos", 1, "Juego por definir · las superficies son fijas"],
      );
      steps.push(
        "Unir 02 y 03 sobre el fuselaje 01, con las raíces en el centro y dos orificios por semiala.",
        "Presentar 04 bajo la zona trasera de 01 y 05 encima del extremo de 04. Introducir la pestaña de 06 en la ranura de 05.",
        "Encajar 07 en la ranura delantera de 01. Las pestañas requieren fijación independiente. Mantener elevada la nariz en un soporte de banco.",
      );
      metric = "Semialas de " + half + " mm · perfil plano";
      notice =
        "Alas planas para comprobar el montaje. Sin perfil aerodinámico validado, bisagras ni superficies móviles.";
      if (vtol) {
        const h = reach + 16;
        const rail = part(
          "Brazo de sustentación",
          extrude(rect(32, h * 2, 0, 0, 6), t, [
            bolt(0, -12),
            bolt(0, 16),
            ...motorHoles(-reach),
            ...motorHoles(reach),
          ]),
          2,
        );
        for (let s of [-1, 1]) {
          put(rail, s * X, 0, 0, -1.4);
          for (let j of [-1, 1])
            rotor(s * X, j * reach, t, D, null, j * s * 0.46);
        }
        const gap = Math.min(2 * reach - D, 2 * X - D, X - D);
        metric =
          "Margen proyectado mínimo entre rotores " + gap.toFixed(1) + " mm";
        if (gap < 5)
          errors.push(
            "Aumenta la envergadura o reduce las hélices para separar las proyecciones de los rotores.",
          );
        hardware.push(
          ["Motor de sustentación", 4, "Patrón cuadrado " + motor + " mm"],
          [
            "Hélice de sustentación",
            4,
            "Referencia " +
              prop +
              " pulgadas · verificar sentidos y compatibilidad",
          ],
        );
        steps.push(
          "Alinear cada brazo 08 bajo su semiala con dos uniones. Confirmar el sentido por el par de orificios asimétricos. No se modela transición de vuelo.",
        );
      }
      hardware.push([
        "Tornillo de motor M" + (motor === 12 ? 2 : 3),
        vtol ? 20 : 4,
        "Espesor de base " + t + " mm · verificar profundidad de rosca",
      ]);
    }
    hardware.push([
      "Electrónica y alimentación",
      1,
      "Conjunto de referencia pendiente de integración y dimensionamiento",
    ]);
    const density = { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[p.material];
    for (let a of parts) {
      a.grams = (a.volume * density) / 1000;
      let [x, y, z] = a.size;
      if (
        z > p.height ||
        !(
          (x <= p.bed - 10 && y <= p.depth - 10) ||
          (y <= p.bed - 10 && x <= p.depth - 10)
        )
      )
        errors.push(a.label + " fuera de la cama útil.");
    }
    return {
      parts,
      items,
      hardware,
      errors,
      steps,
      dimension,
      metric,
      notice,
      grams: parts.reduce((a, b) => a + b.grams * b.qty, 0),
    };
  }

  root.BSP = {
    families,
    isWing,
    defaults,
    presets,
    design,
    bounds,
    normal,
    move,
    vol,
  };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./earcut.min.js") : window.earcut,
);
