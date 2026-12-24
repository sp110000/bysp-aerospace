(function (root, B) {
  const { normal, move, bounds } = B;
  function stl(f) {
    let buffer = new ArrayBuffer(84 + 50 * f.length),
      data = new DataView(buffer),
      i = 84;
    data.setUint32(80, f.length, true);
    for (let t of f) {
      const n = normal(t),
        len = Math.hypot(...n);
      for (let v of [...n.map((x) => x / len), ...t.flat()]) {
        data.setFloat32(i, v, true);
        i += 4;
      }
      i += 2;
    }
    return new Uint8Array(buffer);
  }
  function origin(f) {
    const m = bounds(f).min;
    return move(f, -m[0], -m[1], -m[2]);
  }
  function pack(p, d) {
    const byLength = packOrder(p, d, (t) => Math.max(t.size[0], t.size[1]));
    const byArea = packOrder(p, d, (t) => t.size[0] * t.size[1]);
    return byArea.length <= byLength.length ? byArea : byLength;
  }
  function packOrder(p, d, metric) {
    if (d.errors.length) return [];
    const beds = [];
    const fits = (a, b) =>
      a.x >= b.x &&
      a.y >= b.y &&
      a.x + a.w <= b.x + b.w &&
      a.y + a.h <= b.y + b.h;
    function occupy(bed, x, y, w, h) {
      const free = [];
      for (let r of bed.free) {
        const right = r.x + r.w,
          end = r.y + r.h;
        if (x >= right || y >= end || x + w <= r.x || y + h <= r.y) {
          free.push(r);
          continue;
        }
        if (x > r.x) free.push({ ...r, w: x - r.x });
        if (x + w < right) free.push({ ...r, x: x + w, w: right - x - w });
        if (y > r.y) free.push({ ...r, h: y - r.y });
        if (y + h < end) free.push({ ...r, y: y + h, h: end - y - h });
      }
      bed.free = free.filter(
        (a, i) =>
          !free.some((b, j) => j !== i && fits(a, b) && (!fits(b, a) || i > j)),
      );
    }
    const order = d.parts.slice().sort((a, b) => metric(b) - metric(a));
    for (const piece of order) {
      const options = [0, Math.PI / 2].map((a) => {
        let f = origin(move(piece.f, 0, 0, 0, a)),
          [w, h] = bounds(f).size;
        return {
          w: Math.ceil(w - 1e-6),
          h: Math.ceil(h - 1e-6),
          quarter: a ? 1 : 0,
          f,
        };
      });
      for (let i = 0; i < piece.qty; i++) {
        for (let j = 0; j <= beds.length; j++) {
          if (!beds[j])
            beds.push({
              free: [{ x: 5, y: 5, w: p.bed - 5, h: p.depth - 5 }],
              list: [],
            });
          const bed = beds[j];
          let best = null,
            score = Infinity;
          for (const r of bed.free)
            for (const o of options) {
              let dx = r.w - o.w - 5,
                dy = r.h - o.h - 5;
              if (Math.min(dx, dy) < 0) continue;
              let v = Math.min(dx, dy) * 2000 + Math.max(dx, dy);
              if (v < score) {
                score = v;
                best = { x: r.x, y: r.y, ...o };
              }
            }
          if (best) {
            const { x, y, w, h, f } = best;
            bed.list.push({
              id: piece.id,
              quarter: best.quarter,
              x,
              y,
              w,
              h,
              f: move(f, x, y, 0),
            });
            occupy(bed, x, y, w + 5, h + 5);
            break;
          }
          if (!bed.list.length) throw Error("La pieza excede la cama");
        }
      }
    }
    return beds;
  }
  function threeMF(bed, d) {
    const objects = [],
      items = [];
    bed.list.forEach(({ f, id }, i) => {
      const vertices = [],
        map = new Map(),
        triangles = [];
      for (let t of f) {
        const ids = t.map((pt) => {
          const key = pt.map((x) => +x.toFixed(6)).join(",");
          if (!map.has(key)) {
            map.set(key, vertices.length);
            const [x, y, z] = key.split(",");
            vertices.push(
              '<vertex x="' + x + '" y="' + y + '" z="' + z + '"/>',
            );
          }
          return map.get(key);
        });
        triangles.push(
          '<triangle v1="' +
            ids[0] +
            '" v2="' +
            ids[1] +
            '" v3="' +
            ids[2] +
            '"/>',
        );
      }
      const label = d.parts.find((t) => t.id === id).label;
      objects.push(
        '<object type="model" id="' +
          (i + 1) +
          '" name="' +
          id +
          " " +
          label +
          '"><mesh><vertices>' +
          vertices.join("") +
          "</vertices><triangles>" +
          triangles.join("") +
          "</triangles></mesh></object>",
      );
      items.push('<item objectid="' + (i + 1) + '"/>');
    });
    const xml = '<?xml version="1.0" encoding="UTF-8"?>';
    return zip(
      {
        "[Content_Types].xml":
          xml +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
        "_rels/.rels":
          xml +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
        "3D/3dmodel.model":
          xml +
          '<model unit="millimeter" xml:lang="es" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>' +
          objects.join("") +
          "</resources><build>" +
          items.join("") +
          "</build></model>",
      },
      true,
    );
  }
  const encode = (s) => new TextEncoder().encode(s);
  const table = Array.from({ length: 256 }, (_, x) => {
    for (let b = 0; b < 8; b++) x = (x >>> 1) ^ (x & 1 ? 0xedb88320 : 0);
    return x;
  });
  function zip(files, raw = false) {
    const local = [],
      central = [];
    let offset = 0,
      size = 0;
    const u16 = (x) => [x & 255, (x >>> 8) & 255],
      u32 = (x) => [...u16(x), ...u16(x >>> 16)];
    for (const [filename, content] of Object.entries(files)) {
      const name = encode(filename),
        data = typeof content === "string" ? encode(content) : content;
      let crc = -1;
      for (let b of data) crc = (crc >>> 8) ^ table[(crc ^ b) & 255];
      const info = [
        20,
        0,
        0,
        8,
        0,
        0,
        0,
        0,
        33,
        0,
        ...u32(~crc),
        ...u32(data.length),
        ...u32(data.length),
        ...u16(name.length),
        0,
        0,
      ];
      const header = Uint8Array.from([80, 75, 3, 4, ...info, ...name]);
      const dir = Uint8Array.from([
        80,
        75,
        1,
        2,
        20,
        0,
        ...info,
        ...Array(10).fill(0),
        ...u32(offset),
        ...name,
      ]);
      local.push(header, data);
      central.push(dir);
      offset += header.length + data.length;
      size += dir.length;
    }
    const n = u16(central.length);
    const chunks = [
      ...local,
      ...central,
      Uint8Array.from([
        80,
        75,
        5,
        6,
        0,
        0,
        0,
        0,
        ...n,
        ...n,
        ...u32(size),
        ...u32(offset),
        0,
        0,
      ]),
    ];
    if (raw) {
      let data = new Uint8Array(size + offset + 22),
        pos = 0;
      for (let c of chunks) {
        data.set(c, pos);
        pos += c.length;
      }
      return data;
    }
    return new Blob(chunks, { type: "application/zip" });
  }
  function csv(p, d) {
    let rows = [
      [
        "Origen",
        "Componente",
        "Cantidad total",
        "Detalle",
        "Masa maciza total (g)",
        "Material total (COP, a " + p.price + " COP/kg configurado)",
      ],
    ];
    for (let t of d.parts)
      rows.push([
        "Imprimir",
        t.id + " " + t.label,
        t.qty * p.qty,
        p.material,
        (t.grams * t.qty * p.qty).toFixed(2),
        Math.round((t.grams * t.qty * p.qty * p.price) / 1000),
      ]);
    for (let [name, num, info] of d.hardware)
      rows.push(["Comprar", name, num * p.qty, info, "", ""]);
    return (
      "\ufeff" +
      rows
        .map((r) =>
          r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"),
        )
        .join("\r\n")
    );
  }
  function bundle(p, d, beds, project, extra = {}) {
    if (!beds.length) throw Error("Sin camas válidas");
    const files = {
      ...extra,
      "proyecto.json": project,
      "componentes.csv": csv(p, d),
    };
    for (let t of d.parts)
      files["piezas/" + t.id + "_" + t.qty + "x.stl"] = stl(origin(t.f));
    beds.forEach(
      (bed, i) =>
        (files["camas/cama_" + (i + 1) + ".stl"] = stl(
          bed.list.flatMap((x) => x.f),
        )),
    );
    beds.forEach(
      (bed, i) => (files["camas/cama_" + (i + 1) + ".3mf"] = threeMF(bed, d)),
    );
    if (d.fit) {
      files["Ajuste-C1.txt"] = d.fit;
      files["Referencia/Ensamble.3mf"] = threeMF(
        { list: d.items.filter((t) => t.id !== "buy") },
        d,
      );
    }
    files["LEEME.txt"] = [
      "Toysco Aerospace OS · " + d.title + " · Prototipo de banco",
      "Unidades en milímetros. El STL no contiene unidades. Importar al 100 %.",
      "Elegir UNA opción para cada modelo: imprimir todas las camas una vez (3MF o STL, no ambos) o usar los STL individuales según sus cantidades. Repetir " +
        p.qty +
        " vez/veces en total.",
      "Cada archivo de cama contiene piezas independientes. Mantener la disposición de los cuerpos en el laminador. Cama " +
        p.bed +
        " × " +
        p.depth +
        " × " +
        p.height +
        " mm. Margen y separación nominal de 5 mm. Revisar faldas, bordes y zonas excluidas.",
      "Material de referencia " +
        p.material +
        ". El laminador determina el consumo real. La lista CSV corresponde al lote entero.",
      ...beds.map(
        (b, i) =>
          "Cama " +
          (i + 1) +
          " · códigos " +
          b.list.map((x) => x.id).join(", "),
      ),
      ...d.parts.map(
        (t) =>
          t.id +
          " · " +
          t.label +
          " × " +
          t.qty +
          " · " +
          t.size.map((x) => x.toFixed(1)).join(" × ") +
          " mm",
      ),
      "Comprobación de encaje en seco, sin energía ni hélices:",
      d.notice || "",
      "Confirmar medidas de los componentes reales. Holgura diametral de los orificios M3 " +
        p.play +
        " mm.",
      ...(d.steps || [
        "Alinear la base 01, los brazos 02 y la placa 03. Las ranuras de las cintas quedan abajo. Pasar las cintas antes de cerrar el conjunto.",
        "Presentar las patas 04 bajo las uniones externas y verificar la tornillería. Aislar los contactos de la batería de extremos y bordes. Ajustar el apoyo de espuma a las cabezas.",
        "Presentar la torre y la cubierta 05. Comprobar interferencias con cableado, disipación, tornillos, periféricos y componentes reales. Las figuras comerciales son ilustrativas.",
      ]),
      "No incluye hélices impresas, configuración eléctrica, G-code ni validación de vuelo. Los márgenes geométricos no garantizan resistencia, estabilidad, empuje ni seguridad. No volar sin revisión de ingeniería y ensayos independientes.",
    ].join("\r\n");
    return zip(files);
  }
  root.Output = { threeMF, pack, bundle, stl, origin, csv, zip };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : window.BSP,
);
