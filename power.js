(function (root, B, O) {
  "use strict";
  const supported = (p) => [4, 6, 8].includes(p.n);
  const groups = {
    "01 · Propulsión y alimentación": [
      ["ref", "Motor, hélice, batería y fuente del ensayo"],
      ["protocol", "Código del protocolo y condiciones"],
      ["seconds", "Duración del punto · s"],
      ["mass", "Masa total medida · g"],
      ["thrust", "Empuje sostenido por motor · gf"],
      ["amps", "Corriente DC por canal en ese punto · A"],
      ["volts", "Tensión bajo carga · V"],
      ["aux", "Consumo auxiliar desde batería · A"],
      ["esc", "Límite continuo por canal · A"],
      ["bus", "Límite continuo del conjunto ESC/PDB · A"],
      ["pack", "Límite continuo batería · A"],
      ["loom", "Límite arnés y conectores · A"],
      ["maxV", "Batería a plena carga · V"],
      ["limitV", "Menor máximo admitido en el bus · V"],
      ["height", "Altura instalada de torre · mm"],
    ],
    "02 · Bobinado de muestra": [
      ["lot", "Estator, lote y plano de bobinado"],
      ["turns", "Espiras por bobina", 1],
      ["series", "Bobinas en serie por fase", 1],
      ["parallel", "Hilos en paralelo por espira", 1],
      ["diam", "Diámetro sin esmalte · mm"],
      ["length", "Longitud media de espira · mm"],
      ["tails", "Terminales por fase e hilo · mm"],
      ["ab", "R AB medida a 20 °C · mΩ"],
      ["bc", "R BC medida a 20 °C · mΩ"],
      ["ca", "R CA medida a 20 °C · mΩ"],
      ["reserve", "Reserva adicional de cobre · % (opcional)"],
      ["copperPrice", "Cobre · COP/kg (opcional)"],
    ],
    "03 · Evidencias de banco": [
      ["fit", "Encaje, fijaciones y aislamiento"],
      ["supply", "Alimentación, polaridad y sensores"],
      ["order", "Orden y giro sin hélices"],
      ["loss", "Pérdida de enlace y batería baja en simulación"],
      ["log", "Informe térmico, vibración y cargas"],
    ],
  };
  const fields = Object.values(groups).flat();
  function ok([k, , integer], v) {
    if (
      k === "ref" ||
      k === "protocol" ||
      k === "lot" ||
      groups["03 · Evidencias de banco"].some((a) => a[0] === k)
    )
      return typeof v === "string" && v.length <= 160;
    return (
      Number.isFinite(v) &&
      v <=
        (integer
          ? 10000
          : k === "reserve"
            ? 100
            : k === "copperPrice"
              ? 100000000
              : 1000000) &&
      v >= (["aux", "tails", "reserve"].includes(k) ? 0 : 0.0001) &&
      (!integer || Number.isInteger(v))
    );
  }
  function signature(p) {
    return JSON.stringify([
      p.n,
      p.span,
      p.prop,
      p.width,
      p.thick,
      p.plate,
      p.leg,
      p.motor,
      p.fc,
      p.play,
      p.material,
      B.reference(p),
    ]);
  }
  function stale(p) {
    return !!p.power?.geometry && p.power.geometry !== signature(p);
  }
  function valid(x) {
    return (
      x === undefined ||
      (!!x &&
        typeof x === "object" &&
        !Array.isArray(x) &&
        Object.entries(x).every(([k, v]) =>
          k === "geometry"
            ? typeof v === "string" && v.length <= 200
            : fields.some((f) => f[0] === k && ok(f, v)),
        ))
    );
  }
  function report(p) {
    if (stale(p))
      return "Geometría o material modificado. Datos anteriores suspendidos. Restaura la configuración original o inicia otra ficha. Solo banco.";
    const x = p.power || {},
      out = [],
      issues = [],
      has = (...keys) => keys.every((k) => x[k] != null);
    const show = (key, v, unit) =>
      out.push(key + " · " + Number(v.toPrecision(5)) + " " + unit);
    if (x.mass) show("Equilibrio ideal por rotor", x.mass / p.n, "gf");
    if (x.mass && x.thrust) {
      const ratio = (p.n * x.thrust) / x.mass;
      show("Empuje estático / peso", ratio, "×");
      if (ratio <= 1) issues.push("El punto ensayado no supera el peso.");
    }
    if (has("amps", "aux")) {
      const motors = p.n * x.amps,
        total = motors + x.aux;
      show("Demanda simultánea estimada", total, "A");
      if (x.volts) show("Potencia de entrada", total * x.volts, "W");
      for (const [k, a, name] of [
        ["esc", x.amps, "ESC por canal"],
        ["bus", motors, "conjunto de canales"],
        ["pack", total, "batería"],
        ["loom", total, "arnés"],
      ]) {
        if (x[k] && a >= x[k])
          issues.push("Sin margen de corriente en " + name + ".");
      }
    }
    if (x.maxV > x.limitV) issues.push("Sobretensión en el bus.");
    if (x.volts > x.maxV)
      issues.push("Tensión de ensayo mayor que la de plena carga.");
    if (x.height >= 25) issues.push("Sin holgura vertical en torre de 25 mm.");
    if (has("turns", "series", "parallel", "diam", "length", "tails")) {
      const m = (x.turns * x.series * x.length + x.tails) / 1000,
        area = ((Math.PI * x.diam ** 2) / 4) * x.parallel;
      const r = (17.241 * m) / area;
      show("Hilo para tres fases sin merma", 3 * m * x.parallel, "m");
      show("Cobre teórico por motor", 3 * m * area * 8.96, "g");
      const count = p.n * p.qty;
      const multiplier = count * (1 + (x.reserve ?? 0) / 100);
      const kg = (3 * m * area * 8.96 * multiplier) / 1000;
      if (count > 0) {
        out.push(
          "Lote de " + count + " motores · reserva " + (x.reserve ?? 0) + " %",
        );
        show("Hilo del lote", 3 * m * x.parallel * multiplier, "m");
        show("Cobre del lote", kg, "kg");
        if (x.copperPrice)
          out.push(
            "Costo teórico del cobre · " +
              Math.ceil(kg * x.copperPrice).toLocaleString("es-CO") +
              " COP",
          );
      }
      show("R por fase a 20 °C", r, "mΩ");
      show("Entre líneas en estrella", 2 * r, "mΩ");
      show("Entre líneas en triángulo", (2 * r) / 3, "mΩ");
    }
    if (has("ab", "bc", "ca")) {
      const values = [x.ab, x.bc, x.ca];
      show(
        "Dispersión entre líneas (rango/media)",
        (300 * (Math.max(...values) - Math.min(...values))) /
          (x.ab + x.bc + x.ca),
        "%",
      );
    }
    for (const [group, rows] of Object.entries(groups)) {
      const missing = rows.filter(
        ([k]) =>
          !["reserve", "copperPrice"].includes(k) &&
          (x[k] == null || x[k] === ""),
      ).length;
      if (missing)
        issues.push(
          group.split(" · ")[1] + " · " + missing + " campos pendientes",
        );
    }
    if (B.reference(p))
      out.unshift(
        "X4 6S · Nazgul F5 5.1 · penetración nominal de M3×8 sin arandela: " +
          (8 - p.thick) +
          " mm. Medir rosca útil y distancia al bobinado.",
      );
    return [
      ...out,
      ...issues,
      "Solo banco · sin autorización de vuelo. Los límites continuos no cubren transitorios ni temperatura.",
    ].join("\n");
  }
  function tooling(p) {
    const { rect, disk, extrude } = B;
    const parts = [];
    function add(id, name, qty, outer, h, holes) {
      const f = extrude(outer, h, holes);
      parts.push({
        id,
        label: name,
        qty,
        f,
        size: B.bounds(f).size,
        volume: B.vol(f),
      });
    }
    const square = (pitch, d) =>
      [-1, 1].flatMap((i) =>
        [-1, 1].map((j) =>
          disk((d + p.play) / 2, (i * pitch) / 2, (j * pitch) / 2, 24, 0.03),
        ),
      );
    const m3 = (x = 0, y = 0) => disk((3 + p.play) / 2, x, y, 24, 0.03);
    add("T01", "Galga de bancada de motor", 1, rect(36, 36, 0, 0, 3), 2, [
      disk(4),
      ...square(p.motor, p.motor === 12 ? 2 : 3),
    ]);
    add("T02", "Galga de torre", 1, rect(45, 37, 0, 0, 2), 2, [
      disk(6),
      ...square(p.fc, 3),
    ]);
    add("T03", "Separador de maqueta", 4, disk(3.5), 5, [m3()]);
    add("T04", "Arandela de presentación", 4, disk(4), 1, [m3()]);
    add(
      "T05",
      "Peine trifásico de enhebrado",
      p.n,
      rect(24, 9, 0, 0, 2),
      3,
      [-7, 0, 7].map((x) => disk(2, x)),
    );
    add(
      "T06",
      "Guía de amarre de arnés",
      p.n,
      rect(p.width, 14, 0, 0, 2),
      2,
      [-1, 1].map((i) => rect(3, 8, i * (p.width / 2 - 4), 0, 0.5)),
    );
    add(
      "T07",
      "Plantilla de almohadilla de batería",
      1,
      B.reference(p) ? rect(39, 77, 0, 0, 3) : rect(30, 60, 0, 0, 3),
      1.5,
      [],
    );
    add("T08", "Testigo de espacio de torre", 1, rect(10, 10, 0, 0, 1), 25, [
      m3(),
    ]);
    add("T09", "Brida de carrete de cobre", 2, disk(24), 3, [
      disk(4.3),
      disk(1.6, 19),
      disk(1.6, -19),
    ]);
    add("T10", "Núcleo de carrete para eje M8", 1, disk(14), 24, [disk(4.3)]);
    add(
      "T11",
      "Plantilla de bobina de muestra",
      1,
      rect(36, 20, 0, 0, 2),
      4,
      [-10, 10].map((x) => m3(x)),
    );
    add("T12", "Poste de bobina de muestra", 2, disk(4), 16, [m3()]);
    return parts;
  }
  const guide = `Útiles de taller, no instalar en vuelo. STL en mm, al 100 %. Un juego por banco. Verificar tolerancias y retirar rebabas.
T01–02 comprobar centros con calibre y tornillería real. T03–04 simular espaciado. T05–06 presentar cables desconectados y bridas. T07 reproduce la huella nominal del perfil actual. T08 comprobar hueco antes de instalar la torre.
T09–10 montar entre arandelas en eje M8 de banco, sin accionamiento. T11–12 unir con dos M3 y tuercas. Redondear y pulir postes, comprobar que no lesionen esmalte. La muestra no reproduce un diente de estator.
Registrar plano de fases, sentido, terminación, aislamiento y lote. Medir longitud media sobre el estator real. Usar cobre desnudo para sección y diámetro esmaltado para verificar ocupación. Fórmula para una rama por fase con hilos idénticos en paralelo, fases equilibradas. Medir resistencias Kelvin con motor aislado del ESC, comprobar aislamiento al núcleo según ficha. No deducir KV ni corriente admisible de esta estimación.
Mantener motor experimental separado del patrón comercial. Antes de integrar exigir revisión de aislamiento, retención, equilibrado dinámico, temperatura y ensayo instrumentado con contención.
Sin energía ni hélices revisar encaje y polaridad. Verificar lógica con fuente limitada según fabricante, sin hélices. Comprobar salida por salida contra el mapa del firmware elegido. Simular fallos antes de ensayos físicos. Detener ante calor, vibración, reinicios o datos incoherentes. Sin habilitación para vuelo.`;
  function wiring(p) {
    const rows = [
      ["Origen", "Destino", "Control"],
      [
        "Batería",
        "Medición y distribución DC",
        "Polaridad, aislamiento y capacidad total",
      ],
      ["Distribución", "ESC", "Confirmar condensador y tensión según revisión"],
      [
        "Alimentación compatible",
        "Controladora",
        "Verificar pinout y regulación, evitar doble alimentación",
      ],
      [
        "Receptor",
        "UART de controladora",
        "Protocolo, nivel, tierra y pérdida de enlace",
      ],
      ["GNSS y brújula externos", "UART e I2C", "Orientación e interferencia"],
      [
        "Sensores de corriente y tensión",
        "Controladora",
        "Calibrar con instrumento externo",
      ],
    ];
    for (let i = 1; i <= p.n; i++)
      rows.push(
        [
          "Salida " + i,
          "Canal ESC " + i,
          "Señal y referencia común, verificar mapa lógico",
        ],
        [
          "ESC " + i,
          "Motor " + i,
          "Tres fases, identificar posición y giro sin hélice",
        ],
      );
    return rows.map((r) => r.join(";")).join("\r\n");
  }
  function files(p) {
    if (!supported(p)) return {};
    const parts = tooling(p);
    const files = {
      "banco/LEEME.txt": guide,
      "banco/informe.txt": report(p),
      "banco/conexiones.csv": wiring(p),
      "banco/utiles.csv": [
        "Código;Útil;Cantidad por juego;X mm;Y mm;Z mm",
        ...parts.map((t) =>
          [t.id, t.label, t.qty, ...t.size.map((a) => a.toFixed(2))].join(";"),
        ),
      ].join("\r\n"),
    };
    for (const t of parts)
      files["banco/" + t.id + "_" + t.qty + "x.stl"] = O.stl(O.origin(t.f));
    return files;
  }
  root.Power = {
    signature,
    stale,
    supported,
    valid,
    fields,
    groups,
    ok,
    report,
    tooling,
    files,
    wiring,
  };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : window.BSP,
  typeof module === "object" ? require("./export.js").Output : window.Output,
);
