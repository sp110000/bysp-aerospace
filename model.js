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
  const vol = (f) => f.reduce((v, t) => v + (normal(t)[2] * t[0][2]) / 2, 0);
  const presets = { 4: [310, 6], 6: [380, 6], 8: [440, 6] };
  const defaults = {
    n: 4,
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
  function design(p) {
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
    addBuy("Hélice CW", n / 2, prop + " pulgadas · comercial");
    addBuy("Hélice CCW", n / 2, prop + " pulgadas · comercial");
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
    return { parts, hardware, items, grams, errors, gap, body, D };
  }
  root.BSP = { defaults, presets, design, bounds, normal, move, vol };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./earcut.min.js") : window.earcut,
);
