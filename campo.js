// Equipo terrestre. Ningún elemento de este paquete se instala en la aeronave.
(function (root, B, O) {
  function kit(side = 140, clearance = 0.25) {
    if (
      !Number.isInteger(side) ||
      side < 80 ||
      side > 200 ||
      !(clearance >= 0.15 && clearance <= 0.5)
    )
      throw Error("Revisa los parámetros.");
    const tile = B.extrude(
      B.rect(side, side),
      3,
      [-1, 1].flatMap((i) => [
        B.disk(2.1, i * (side / 2 - 10), side / 2 - 10),
        B.disk(2.1, i * (side / 2 - 10), 10 - side / 2),
      ]),
    );
    const bridge = B.extrude(
      B.rect(18, 40, 0, 0, 3),
      3,
      [-10, 10].map((y) => B.disk(2 + clearance, 0, y)),
    );
    const files = {};
    const parts = [
      ["Panel blanco", tile, 2],
      ["Panel grafito", tile, 2],
      ["Unión inferior", bridge, 4],
    ];
    const d = {
      parts: parts.map(([label, f, qty], i) => ({
        id: "P" + (1 + i),
        label,
        qty,
        f: O.origin(f),
        size: B.bounds(f).size,
      })),
    };
    for (const p of d.parts) files[p.id + "-" + p.qty + "x.stl"] = O.stl(p.f);
    const poses = [];
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        poses.push({
          id: x * y > 0 ? "P1" : "P2",
          f: B.move(tile, (x * side) / 2, (y * side) / 2, 3),
        });
    for (const s of [-1, 1]) {
      poses.push({ id: "P3", f: B.move(bridge, s * (side - 10), 0, 0) });
      poses.push({
        id: "P3",
        f: B.move(bridge, 0, s * (side - 10), 0, Math.PI / 2),
      });
    }
    files["Referencia-ensamblada.3mf"] = O.threeMF({ list: poses }, d);
    files["Montaje.txt"] = [
      "BySP Aerospace · C19 · Diana terrestre",
      "Dimensiones en mm. Panel de " +
        side +
        " por lado, conjunto de " +
        2 * side +
        " por lado. Espesor de panel y unión 3 mm cada uno.",
      "1. Imprime a escala 100 % sobre cara plana. P1 blanco mate dos veces, P2 grafito mate dos veces y P3 cuatro veces. El 3MF es solo referencia de montaje.",
      "2. Presenta los colores iguales en diagonales opuestas. Los cuatro vértices interiores determinan el punto central.",
      "3. Coloca un puente P3 por debajo de cada costura en el extremo exterior. Fija con ocho tornillos M4 de 14 mm, arandelas y tuercas. Prueba primero un orificio. Si no encaja, no fuerces el plástico.",
      "4. Verifica con regla ambas diagonales, el lado real y la planitud. Apoya el conjunto sobre una superficie estable con espacio para las fijaciones inferiores. Evita reflejos y desplazamientos.",
      "5. Registra el identificador y la medición independiente del centro. La diana por sí sola no ofrece precisión geodésica. Prototipo sin ensayo físico. Nunca instalar en una aeronave.",
    ].join("\r\n");
    return files;
  }
  root.groundKit = kit;
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : BSP,
  typeof module === "object" ? require("./export.js").Output : Output,
);
