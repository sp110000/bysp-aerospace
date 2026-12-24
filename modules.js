// Units in the asset are common scene coordinates. Only rigid transforms after scaling.
(function (root, B, O) {
  function orient(mesh) {
    const { min, size } = B.bounds(mesh),
      max = min.map((x, i) => x + size[i]);
    let best = 0,
      rotate = (p) => p;
    for (let k = 0; k < 3; k++)
      for (let sign of [1, -1]) {
        let area = 0;
        for (const tri of mesh)
          if (
            tri.every((p) => Math.abs(p[k] - (sign > 0 ? min : max)[k]) < 1e-5)
          )
            area += Math.abs(B.normal(tri)[k]);
        if (area > best) {
          best = area;
          rotate = (p) => [p[(k + 1) % 3], sign * p[(k + 2) % 3], sign * p[k]];
        }
      }
    return O.origin(mesh.map((t) => t.map(rotate)));
  }
  function read(code, buffer, scale = 0.6) {
    const d = new DataView(buffer),
      length = d.getUint32(0, true);
    const meta = JSON.parse(
      new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
    );
    let offset = 4 + length;
    const parts = meta.map(([label, group, vec, color, n, m], i) => {
      const vertices = Array.from({ length: n }, () =>
        Array.from({ length: 3 }, () => {
          offset += 4;
          return scale * d.getFloat32(offset - 4, true);
        }),
      );
      const mesh = Array.from({ length: m }, () =>
        Array.from({ length: 3 }, () => {
          offset += 2;
          return vertices[d.getUint16(offset - 2, true)];
        }),
      );
      const f = orient(mesh),
        id = code + "-" + String(i + 1).padStart(2, "0");
      const file =
        id +
        "-" +
        label
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Za-z0-9]+/g, "-") +
        ".stl";
      return {
        id,
        label,
        file,
        group,
        vec,
        color,
        mesh,
        f,
        size: B.bounds(f).size,
        qty: 1,
        sample: group === "Muestrario",
      };
    });
    if (offset !== buffer.byteLength) throw Error("Datos incompletos");
    return { code, parts, errors: [], scale };
  }
  function pack(model, bed, height) {
    if (model.parts.some((p) => p.size[2] > height))
      throw Error("Altura insuficiente");
    return O.pack({ bed, depth: bed, height }, model);
  }
  const note =
    "Estudio volumétrico estático. Los componentes electrónicos son sólidos inertes. Sin conexiones, fijaciones ni validación de vuelo. Revisar espesores, orientación, apoyos y tolerancias en el laminador antes de imprimir.";
  function files(model, beds) {
    const files = {},
      rows = ["ID;Grupo;Pieza;Ancho_mm;Fondo_mm;Alto_mm;Cama;Archivo"];
    for (const p of model.parts) {
      files["STL/" + p.file] = O.stl(p.f);
      rows.push(
        [
          p.id,
          p.group,
          p.label,
          ...p.size.map((x) => x.toFixed(3)),
          1 + beds.findIndex((b) => b.list.some((t) => t.id === p.id)),
          p.file,
        ].join(";"),
      );
    }
    beds.forEach((b, i) => {
      files["Camas/" + (i + 1) + ".3mf"] = O.threeMF(b, model);
      files["Camas/" + (i + 1) + ".stl"] = O.stl(b.list.flatMap((t) => t.f));
    });
    if (model.parameters) {
      files["Ajustes.json"] = JSON.stringify(model.parameters, null, 2);
      files["Referencia/Ensamble.3mf"] = O.threeMF(
        { list: model.items },
        model,
      );
    }
    files["Inventario.csv"] = "\ufeff" + rows.join("\r\n");
    files["Leer.txt"] = [
      "Toysco Aerospace · " + model.code,
      "Milímetros · " + Math.round(model.scale / 0.006) + " % del estudio",
      note,
      "La referencia 3MF conserva posiciones montadas. Imprimir únicamente las camas o las piezas. Presentar la bandeja en el alojamiento central y apoyar la tapa sobre los dos extremos elevados. Verificar las juntas antes de cualquier fijación superficial.",
      "STL contiene las piezas individuales. Camas agrupa las mismas piezas. Elige una sola versión.",
      "https://aerospace.historiasclinicas.net/#estudio/" + model.code,
    ].join("\r\n");
    return files;
  }
  root.Modules = { read, pack, files, note, orient };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : BSP,
  typeof module === "object" ? require("./export.js").Output : Output,
);
