// Frozen display mesh. Positions in the print files differ from the finished
// model only by the rigid quarter-turn and translation recorded for each part.
(function (root, B, O, A) {
  const catalog = Object.fromEntries(
    A.catalog.map(([id, title]) => [id, title]),
  );
  function parse(buffer) {
    const data = new DataView(buffer),
      parts = [];
    let i = 0;
    function word() {
      const n = data.getUint16(i, true);
      i += 2;
      return n;
    }
    function float() {
      const n = data.getFloat32(i, true);
      i += 4;
      return n;
    }
    while (i < data.byteLength) {
      const n = word(),
        m = word();
      const v = Array.from({ length: n }, () => [float(), float(), float()]);
      const f = Array.from({ length: m }, () => [
        v[word()],
        v[word()],
        v[word()],
      ]);
      const colors = Array.from({ length: m }, () => {
        const n = data.getUint32(i, true);
        i += 4;
        return "#" + n.toString(16).padStart(6, "0");
      });
      if (
        !n ||
        !m ||
        v.some((p) => p.some((x) => !Number.isFinite(x))) ||
        f.some((t) => t.includes(undefined)) ||
        B.vol(f) <= 0
      )
        throw Error("Malla incorrecta");
      parts.push({ f, colors });
    }
    if (![1, 2].includes(parts.length))
      throw Error("Número de piezas incorrecto");
    const b = B.bounds(parts.flatMap((t) => t.f));
    return { parts, max: Math.max(...b.size) };
  }
  function build(p, src) {
    const k = (120 * p.scale) / 100 / src.max,
      parts = [],
      items = [],
      steps = [],
      errors = [],
      paint = [],
      split = src.parts.length === 2;
    src.parts.forEach(({ f, colors }, i) => {
      const id = i ? "02" : "01",
        sign = i ? -1 : 1,
        label = split
          ? i
            ? "Mitad izquierda"
            : "Mitad derecha"
          : "Miniatura completa";
      const map = new Map(),
        assembled = f.map((t) =>
          t.map((pt) => {
            if (!map.has(pt))
              map.set(
                pt,
                pt.map((x) => x * k),
              );
            return map.get(pt);
          }),
        );
      const rotated = split
        ? assembled.map((t) => t.map(([x, y, z]) => [-sign * z, y, sign * x]))
        : assembled;
      const { size, min } = B.bounds(rotated);
      const print = O.origin(rotated),
        color = i ? "#9baec8" : "#e0e7f1";
      if (
        Math.max(size[0], size[1]) > p.bed - 10 + 1e-6 ||
        size[2] > p.height + 1e-6
      )
        errors.push(label);
      const volume = B.vol(print);
      parts.push({
        id,
        label,
        color,
        size,
        f: print,
        qty: 1,
        grams:
          (volume * { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[p.material]) / 1000,
        min,
        sign: split ? sign : 0,
        colors,
      });
      items.push({ id, label, color, f: assembled, explode: 0 });
      const groups = new Map();
      assembled.forEach((tri, j) => {
        const c = colors[j];
        if (!groups.has(c)) groups.set(c, []);
        groups.get(c).push(tri);
      });
      for (const [c, g] of groups)
        paint.push({ id, color: c, f: g, explode: 0, metal: true });
      steps.push(
        id +
          " · " +
          label +
          " · " +
          size.map((x) => x.toFixed(2)).join(" × ") +
          " mm",
      );
    });
    return {
      code: p.code,
      title: catalog[p.code],
      items,
      paint,
      parts,
      errors,
      steps,
      hardware: [],
      size: B.bounds(items.flatMap((q) => q.f)).size,
      notice: split
        ? "Dos mitades macizas. Une las caras planas centrales tras retirar los soportes."
        : "Pieza única maciza. Revisa los soportes en el laminador.",
    };
  }
  // Transfer the original livery by projecting the upper surfaces.
  // Only the colour changes. No source triangle replaces a printable face.
  let memo;
  function topPaint(code, accent) {
    if (memo?.code === code && memo.accent === accent) return memo;
    const groups = A.geometry(code, 3),
      box = B.bounds(groups.flatMap((g) => g.f)),
      n = 768;
    const pixels = new Uint32Array(n * n),
      depth = new Float32Array(n * n).fill(-Infinity);
    const span = Math.max(...box.size),
      scale = (n - 18) / span;
    const ox = n / 2 - (box.min[0] + box.size[0] / 2) * scale,
      oy = n / 2 - (box.min[1] + box.size[1] / 2) * scale;
    for (const g of groups) {
      const paint = parseInt(
        (g.color === "#e20d2d" ? accent : g.color).slice(1),
        16,
      );
      const rgba =
        0xff000000 | ((paint & 255) << 16) | (paint & 0xff00) | (paint >>> 16);
      for (const t of g.f) {
        const [[x, y, z], [a, b, c], [d, e, f]] = t.map(([i, j, k]) => [
          i * scale + ox,
          j * scale + oy,
          k,
        ]);
        const den = (b - e) * (x - d) + (d - a) * (y - e);
        if (Math.abs(den) < 1e-7) continue;
        for (let j = Math.ceil(Math.min(y, b, e)); j <= Math.max(y, b, e); j++)
          for (
            let i = Math.ceil(Math.min(x, a, d));
            i <= Math.max(x, a, d);
            i++
          ) {
            const u = ((b - e) * (i - d) + (d - a) * (j - e)) / den,
              v = ((e - y) * (i - d) + (x - d) * (j - e)) / den;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const h = u * z + v * c + (1 - u - v) * f,
              index = i + n * j;
            if (h > depth[index]) {
              depth[index] = h;
              pixels[index] = rgba;
            }
          }
      }
    }
    return (memo = { code, accent, pixels });
  }
  function finish(d, accent) {
    const paint = topPaint(d.code, accent),
      b = B.bounds(d.items.flatMap((g) => g.f)),
      s = 750 / Math.max(...b.size);
    const ink = {
      pixels: paint.pixels,
      uv: ([x, y]) => [
        0.5 + ((x - b.min[0] - b.size[0] / 2) * s) / 768,
        0.5 + ((y - b.min[1] - b.size[1] / 2) * s) / 768,
      ],
      tint: true,
    };
    return d.paint.flatMap((o) => {
      const top = [],
        side = [];
      for (const t of o.f) {
        const n = B.normal(t);
        (n[2] > 0.32 * Math.hypot(...n) ? top : side).push(t);
      }
      const color = o.color === "#e20d2d" ? accent : o.color;
      return [
        { ...o, color, f: side },
        { ...o, color, f: top, ink },
      ];
    });
  }
  function files(p, d, beds) {
    if (!beds.length || d.errors.length) throw Error("Sin camas válidas");
    const files = { "inventario.csv": O.csv(p, d) };
    const manifest = {
      version: 16,
      modelo: p.code,
      escala: p.scale,
      unidades: "mm",
      dimensiones: d.size,
      piezas: [],
    };
    const guide = [
      d.title + " · Toysco V16 · " + p.code,
      d.notice,
      "Miniatura maciza de exposición, sin piezas móviles. Los detalles finos se engrosaron al cerrar las superficies. No se ha probado la impresión física.",
      "Importa solo las camas 3MF, solo las camas STL o solo los STL individuales. Usa mm al 100 %. Comprueba los soportes, el contacto con la cama y los detalles finos antes de imprimir.",
      "Los tonos de la vista Acabado son una referencia de pintura. Los STL no incluyen color. Acabado de acento " +
        p.accent +
        ".",
      ...d.steps,
    ];
    for (const t of d.parts)
      files["piezas/" + p.code + "-" + t.id + ".stl"] = O.stl(t.f);
    beds.forEach((bed, i) => {
      const file = "camas/" + p.code + "-" + (i + 1);
      files[file + ".stl"] = O.stl(bed.list.flatMap((o) => o.f));
      files[file + ".3mf"] = O.threeMF(bed, d);
      guide.push(
        "Cama " + (i + 1) + " · " + bed.list.map((o) => o.id).join(", "),
      );
      for (const t of bed.list) {
        const part = d.parts.find((p) => p.id === t.id);
        manifest.piezas.push({
          id: t.id,
          cama: i + 1,
          triangulos: t.f.length,
          origen: part.min,
          giroY: part.sign,
          offsetCama: [t.x, t.y],
          giroCama: t.quarter || 0,
        });
      }
    });
    files["LEEME.txt"] = guide.join("\r\n");
    files["maqueta.json"] = JSON.stringify(
      { ...manifest, ajustes: p },
      null,
      2,
    );
    return files;
  }
  root.Solid = { catalog, parse, build, files, finish };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : BSP,
  typeof module === "object" ? require("./export.js").Output : Output,
  typeof module === "object" ? require("./aero.js") : Aero,
);
