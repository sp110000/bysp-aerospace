// Diseño preliminar de sistemas del C19. Datos con origen y cálculo reproducible.
// Es una estimación de escritorio: no sustituye banco, simulación ni vuelo.
(function (root) {
  const F = {
    tmotor: "https://www.ligpower.com/product/v2207-v2-fpv-motor.html",
    speedybee:
      "https://www.speedybee.com/speedybee-f405-v4-bls-55a-30x30-fc-esc-stack/",
    ardupilot: "https://ardupilot.org/copter/docs/common-speedybeef4-v3.html",
    placa:
      "https://github.com/ArduPilot/ardupilot/blob/master/libraries/AP_HAL_ChibiOS/hwdef/speedybeef4v4/hwdef.dat",
    parametros: "https://ardupilot.org/copter/docs/parameters.html",
    dshot: "https://ardupilot.org/copter/docs/common-esc-telemetry.html",
    bateria:
      "https://www.mdronecolombia.com/product/bateria-ovonic-6s-1300mah-130c/",
    gnss: "https://www.mdronecolombia.com/product/gps-m10-an122-mini-quescan/",
    receptor:
      "https://cdn.shopify.com/s/files/1/0609/8324/7079/files/RP4TD.pdf",
    helice:
      "https://www.getfpv.com/gemfan-vanover-5136-3-blade-propeller-set-of-4.html",
    xt60: "https://docs.holybro.com/power-module-and-pdb/power-module/connector-and-wire-rating",
    pc: "https://storage.googleapis.com/prusa3d-content-prod-14e8-wordpress-forum-prod/2024/12/4bd867e3-technisches-datenblatt-prusament_pcblend-2.pdf",
    petg: "https://cdn.shopify.com/s/files/1/1745/6181/files/PETG_TechSheet_ENG.pdf",
  };
  // Tabla del fabricante para V2207 V2 1750KV: [acelerador %, gf, V, A, rpm, W].
  // Se omite la fila del 65 % con T5143S: repite la corriente del 60 %.
  const ensayo = {
    T5143S: [
      [50, 546.27, 23.77, 6.79, 18740, 161.38],
      [55, 632.89, 23.69, 8.56, 20236, 202.88],
      [60, 740.45, 23.58, 10.87, 21842, 256.48],
      [70, 943.32, 23.38, 15.66, 24628, 366.1],
      [75, 1061.21, 23.27, 18.62, 25890, 433.4],
      [80, 1140.46, 23.17, 20.92, 26895, 484.67],
      [85, 1249.5, 23.02, 24.05, 28151, 553.73],
      [90, 1343.13, 22.86, 27.15, 29125, 620.7],
      [95, 1427.46, 22.67, 30.54, 30101, 692.38],
      [100, 1507.11, 22.51, 34.11, 31085, 767.59],
    ],
    T5146: [
      [50, 631.3, 23.75, 6.6, 18257, 156.78],
      [55, 728.37, 23.67, 8.6, 19762, 203.67],
      [60, 848.61, 23.54, 11.01, 21153, 259.08],
      [65, 964.03, 23.43, 13.59, 22456, 318.39],
      [70, 1084.83, 23.32, 16.44, 23912, 383.25],
      [75, 1205.04, 23.2, 19.56, 24974, 453.71],
      [80, 1316.56, 23.07, 22.73, 26124, 524.34],
      [85, 1413.27, 22.94, 25.42, 27065, 583.13],
      [90, 1523.67, 22.74, 29.16, 28047, 662.96],
      [95, 1556.51, 22.54, 32.55, 28888, 733.7],
      [100, 1636.43, 22.34, 36, 29442, 804.31],
    ],
  };
  const datos = {
    estado: "ESTIMACIÓN",
    fuentes: F,
    ensayo,
    // [componente, cantidad, gramos por unidad, volumen de montaje, origen, fuente]
    masas: [
      ["Motor V2207 con cable", 4, 35.1, "V2207", "fabricante", F.tmotor],
      ["Hélice 5136", 4, 4.3, "Barrido nominal", "fabricante", F.helice],
      ["Variador BLS 55A", 1, 23.5, "ESC", "fabricante", F.speedybee],
      ["Controladora F405 V4", 1, 10.5, "FC", "fabricante", F.speedybee],
      ["Batería 6S 1300 mAh", 1, 200, "Ovonic máximo", "fabricante", F.bateria],
      ["Receptor con antenas", 1, 1.4, "RP4TD", "fabricante", F.receptor],
      ["GNSS AN122", 1, 10, "GNSS máximo", "estimacion"],
      ["Tornillería, cableado y cintas", 1, 60, null, "estimacion"],
    ],
    bateria: { voltios: 22.2, ah: 1.3, util: 0.8 },
    // Consumo de aviónica sin dato publicado. Reserva hasta medir.
    avionica: 5,
    xt60: { continua: 30, instantanea: 60 },
    // Probetas impresas en horizontal. densidad g/cm³, modulo y resistencia MPa,
    // deflexion °C a 0,45 MPa. PETG da fluencia; PC Blend, resistencia a tracción.
    materiales: {
      PETG: { densidad: 1.27, modulo: 1500, resistencia: 47, deflexion: 68 },
      "PC Blend": {
        densidad: 1.22,
        modulo: 1900,
        resistencia: 63,
        deflexion: 113,
      },
    },
    // El brazo toca el motor. El resto sigue en PETG.
    materialServicio: { "02": "PC Blend" },
    temperaturaMotor: 92,
    cableMotor: 150,
    cargas: [0, 100, 200],
    // [bloque, función, elección, origen]
    arquitectura: [
      [
        "Energía",
        "Batería 6S 1300 mAh con XT60, directa al variador. Condensador de 1000 µF incluido con la torre.",
        "fabricante",
      ],
      [
        "Propulsión",
        "Cuatro V2207 1750KV con hélice de 5,1 pulgadas y variador de 55 A continuos por canal.",
        "fabricante",
      ],
      [
        "Control",
        "SpeedyBee F405 V4 con ArduPilot Copter. Hay firmware específico para esta placa. Memoria de 1 MB, con funciones recortadas.",
        "fabricante",
      ],
      [
        "Inercial y altura",
        "Acelerómetro y giróscopo ICM42688P y barómetro, integrados en la placa.",
        "fabricante",
      ],
      [
        "Posición y rumbo",
        "AN122 con receptor u-blox M10 y brújula QMC5883L. Va en la plataforma 08, sobre la cola y por encima del carenado.",
        "fabricante",
      ],
      [
        "Mando",
        "RP4TD ELRS por CRSF. Dos antenas separadas del metal y la batería.",
        "fabricante",
      ],
      [
        "Registro",
        "Tarjeta microSD de la controladora. Tensión y corriente medidas por la torre.",
        "fabricante",
      ],
      [
        "Carga útil",
        "Cámara por elegir. Para cartografía hace falta disparo por distancia y marca de tiempo de cada foto.",
        "estimacion",
      ],
    ],
    // [desde, hacia, señal, conductor o ajuste]
    conexiones: [
      ["Batería", "Variador", "Potencia 6S", "12 AWG, XT60"],
      ["Variador", "Motores 1 a 4", "Trifásica", "20 AWG del motor, 150 mm"],
      [
        "Variador",
        "Controladora",
        "Batería, corriente y DShot M1 a M4",
        "Conector de 8 pines de la torre",
      ],
      [
        "Controladora",
        "Receptor",
        "5 V, GND, UART2 TX y RX",
        "CRSF, cable cruzado",
      ],
      [
        "Controladora",
        "GNSS",
        "5 V, GND, UART6 TX y RX",
        "u-blox, cable cruzado",
      ],
      ["Controladora", "Brújula", "I²C SDA y SCL", "Mismo mazo del GNSS"],
      [
        "Controladora",
        "Cámara",
        "Disparo por salida libre",
        "Pendiente de elegir cámara",
      ],
    ],
    // Propuesta para revisar a mano. No se entrega como archivo cargable.
    ajustes: [
      ["FRAME_CLASS", "1", "Cuadricóptero"],
      [
        "FRAME_TYPE",
        "12",
        "Orden de motores BetaFlightX, valor de fábrica de esta placa",
      ],
      ["MOT_PWM_TYPE", "5", "DShot300, admitido por el variador"],
      [
        "BATT_AMP_PERVLT",
        "25",
        "Escala de la V4 en el código de ArduPilot. La página web muestra 52,7",
      ],
      ["MOT_BAT_CURR_MAX", "60", "Límite instantáneo del XT60"],
      ["BATT_CAPACITY", "1300", "mAh"],
      ["BATT_LOW_MAH", "260", "Reserva del 20 %"],
      ["BATT_FS_LOW_ACT", "2", "Regreso con batería baja"],
      ["FS_THR_ENABLE", "1", "Regreso si se pierde el mando"],
      ["FENCE_ENABLE", "1", "Límite geográfico activo"],
      ["SERIAL2_PROTOCOL", "23", "Receptor"],
      ["SERIAL6_PROTOCOL", "5", "GNSS"],
      [
        "INS_HNTCH_MODE",
        "1",
        "Filtro por acelerador. El firmware BLHeli_S oficial no envía rpm",
      ],
    ],
  };
  const interpola = (tabla, col, x, y) => {
    for (let i = 1; i < tabla.length; i++) {
      const a = tabla[i - 1],
        b = tabla[i];
      if (x >= a[col] && x <= b[col])
        return a[y] + ((b[y] - a[y]) * (x - a[col])) / (b[col] - a[col]);
    }
    throw Error("Punto fuera de la tabla del fabricante");
  };
  // Potencia eléctrica por motor. Bajo la tabla se extrapola con T^1,5
  // desde el primer punto, que es la ley del disco actuador.
  function potencia(tabla, gf) {
    const [, t0, , , , w0] = tabla[0];
    return gf < t0 ? w0 * (gf / t0) ** 1.5 : interpola(tabla, 1, gf, 5);
  }
  const centroide = (f) => {
    let v = 0;
    const c = [0, 0, 0];
    for (const [a, b, d] of f) {
      const w =
        (a[0] * (b[1] * d[2] - b[2] * d[1]) +
          a[1] * (b[2] * d[0] - b[0] * d[2]) +
          a[2] * (b[0] * d[1] - b[1] * d[0])) /
        6;
      v += w;
      for (let i = 0; i < 3; i++) c[i] += (w * (a[i] + b[i] + d[i])) / 4;
    }
    return c.map((x) => x / v);
  };
  // R es el registro y d el conjunto montado de c19.js.
  function calcular(R, d) {
    const P = R.parametros,
      S = datos,
      g = 9.80665;
    const puntos = [],
      material = (id) => S.materialServicio[id] ?? "PETG";
    for (const t of d.parts)
      for (const it of d.items.filter((x) => x.id === t.id))
        puntos.push([
          (t.volume * S.materiales[material(t.id)].densidad) / 1000,
          centroide(it.f),
        ]);
    const impresa = puntos.reduce((s, [m]) => s + m, 0);
    let sinPosicion = 0;
    for (const [, n, m, vol] of S.masas) {
      const sitio = vol && R.montaje.find((x) => x.volumen === vol);
      if (!sitio) {
        sinPosicion += n * m;
        continue;
      }
      if (sitio.posiciones.length !== n) throw Error("Cantidad de " + vol);
      const alto = (sitio.medidas ?? R.volumenes[vol].size)[2];
      for (const [x, y, z] of sitio.posiciones)
        puntos.push([m, [x, y, z + alto / 2]]);
    }
    const situada = puntos.reduce((s, [m]) => s + m, 0),
      cg = [0, 1, 2].map(
        (i) => puntos.reduce((s, [m, c]) => s + m * c[i], 0) / situada,
      ),
      vacia = situada + sinPosicion;
    const energia = S.bateria.voltios * S.bateria.ah,
      util = energia * S.bateria.util,
      tablas = Object.entries(S.ensayo);
    const vuelo = S.cargas.map((carga) => {
      const masa = vacia + carga,
        w = tablas.map(([, t]) => 4 * potencia(t, masa / 4) + S.avionica);
      return {
        carga,
        masa,
        vatios: [Math.min(...w), Math.max(...w)],
        amperios: Math.max(...w) / S.bateria.voltios,
        minutos: [(60 * util) / Math.max(...w), (60 * util) / Math.min(...w)],
      };
    });
    // Empuje con el conjunto limitado a la corriente instantánea del XT60.
    const porMotor = (S.xt60.instantanea - S.avionica / S.bateria.voltios) / 4,
      empujeLimitado =
        4 * Math.min(...tablas.map(([, t]) => interpola(t, 3, porMotor, 1))),
      ultimo = tablas.map(([, t]) => t.at(-1));
    // Brazo en voladizo desde la unión exterior hasta el eje del motor, con su
    // sección real en cada punto. x se mide desde el motor.
    const brazo = R.piezas.find((t) => t.id === "02"),
      mat = S.materiales[material("02")],
      mastil = P.diametroMotores / 2,
      ancho = 2 * Math.abs(brazo.contorno[1][1]),
      largo = mastil - P.unionExterior,
      h = P.brazo,
      nervios = brazo.refuerzos ?? [],
      hn = brazo.altoRefuerzo ?? 0;
    const seccion = (x) => {
      const zona = nervios.filter(
        ([l, , c]) => Math.abs(mastil - x - c) <= l / 2,
      );
      // [área, altura del centro, inercia propia]
      const cuerpos = [
        [ancho * h, h / 2, (ancho * h ** 3) / 12],
        ...zona.map(([, w]) => [w * hn, h + hn / 2, (w * hn ** 3) / 12]),
      ];
      const A = cuerpos.reduce((s, c) => s + c[0], 0),
        z = cuerpos.reduce((s, c) => s + c[0] * c[1], 0) / A;
      return {
        A,
        I: cuerpos.reduce((s, c) => s + c[2] + c[0] * (c[1] - z) ** 2, 0),
        fibra: Math.max(z, h + (zona.length ? hn : 0) - z),
      };
    };
    const fuerza = (Math.max(...ultimo.map((u) => u[1])) * g) / 1000,
      N = 2000;
    let flecha = 0,
      tension = 0,
      volumen = 0;
    for (let k = 0; k < N; k++) {
      const x = ((k + 0.5) * largo) / N,
        q = seccion(x);
      flecha += (((fuerza * x * x) / (mat.modulo * q.I)) * largo) / N;
      tension = Math.max(tension, (fuerza * x * q.fibra) / q.I);
      volumen += (q.A * largo) / N;
    }
    // En la unión exterior el taladro quita sección.
    tension = Math.max(
      tension,
      (fuerza * largo * (h / 2)) / (((ancho - P.taladro) * h ** 3) / 12),
    );
    const rigidez = fuerza / flecha,
      masa = (id) => S.masas.find((m) => m[3] === id)[2],
      punta =
        masa("V2207") +
        masa("Barrido nominal") +
        ((33 / 140) * volumen * mat.densidad) / 1000;
    // Cable desde el borde del motor, por la ruta del registro, hasta la cara
    // superior del variador.
    const esc = R.volumenes.ESC.size,
      zEsc = R.montaje.find((t) => t.volumen === "ESC").posiciones[0][2],
      ruta = R.cable.ruta;
    const cable =
      ruta
        .slice(1)
        .reduce(
          (s, p, k) => s + Math.hypot(...p.map((x, c) => x - ruta[k][c])),
          0,
        ) +
      (mastil -
        Math.hypot(ruta[0][0], ruta[0][1]) -
        R.volumenes.V2207.size[0] / 2) +
      (zEsc + esc[2] - ruta.at(-1)[2]);
    return {
      impresa,
      vacia,
      sinPosicion,
      cg,
      energia,
      util,
      vuelo,
      corrienteMaxima: 4 * Math.max(...ultimo.map((u) => u[3])),
      empujeLimitado,
      relacion: vuelo.map((v) => empujeLimitado / v.masa),
      brazo: {
        largo,
        ancho,
        espesor: h,
        fuerza,
        tension,
        flecha,
        frecuencia: Math.sqrt((rigidez * 1000) / (punta / 1000)) / 2 / Math.PI,
        material: material("02"),
      },
      cable,
    };
  }
  const n = (x, k = 0) =>
    x.toLocaleString("es-CO", {
      minimumFractionDigits: k,
      maximumFractionDigits: k,
    });
  // Conclusiones que salen de los números. Cambian si cambia el diseño.
  function hallazgos(r) {
    const S = datos,
      b = r.brazo,
      mat = S.materiales[b.material];
    return [
      r.corrienteMaxima > S.xt60.instantanea && [
        "Conector",
        `A fondo, los motores piden ${n(r.corrienteMaxima)} A. El XT60 admite ${S.xt60.continua} A continuos y ${S.xt60.instantanea} A menos de un minuto. El diseño limita la corriente a ${S.xt60.instantanea} A.`,
      ],
      [
        "Calor en el brazo",
        S.temperaturaMotor < mat.deflexion
          ? `El fabricante mide ${S.temperaturaMotor} °C en el motor tras un minuto a fondo. El PETG se ablanda bajo carga a ${S.materiales.PETG.deflexion} °C y sirve solo para el montaje en seco. Con motores, el brazo debe ser de ${b.material}, que llega a ${mat.deflexion} °C. Falta medirlo.`
          : `El motor alcanza ${S.temperaturaMotor} °C y ${b.material} se ablanda a ${mat.deflexion} °C.`,
      ],
      [
        "Rigidez del brazo",
        `En ${b.material}, a empuje máximo, la punta sube unos ${n(b.flecha, 1)} mm con ${n(b.tension, 1)} MPa, frente a ${mat.resistencia} MPa de resistencia. Vibra a unos ${n(b.frecuencia)} Hz. En la revisión D eran 5,5 mm y 41 Hz. Falta ensayo de vibración.`,
      ],
      [
        "Cable de motor",
        `El recorrido por el canal hasta el variador mide unos ${n(r.cable)} mm y el cable, ${S.cableMotor} mm.${r.cable < S.cableMotor ? "" : " Hay que alargarlo."}`,
      ],
      [
        "Hélice sin ensayo",
        "No hay tabla publicada del motor con la Gemfan 5136. El cálculo usa T5143S y T5146, del mismo fabricante que el motor.",
      ],
      [
        "Autonomía corta para cartografía",
        `Entre ${n(r.vuelo.at(-1).minutos[0])} y ${n(r.vuelo[0].minutos[1])} minutos de vuelo estacionario según la carga útil. Un motor de menos revoluciones con hélice mayor daría más, pero exige otro chasis.`,
      ],
    ].filter(Boolean);
  }
  function informe(R, r) {
    const rango = ([a, b], k = 0) => n(a, k) + " a " + n(b, k);
    return [
      `C19 ${R.revision} · Diseño preliminar de sistemas · ${datos.estado}`,
      "Cálculo de escritorio. Sin banco, simulación ni vuelo. Un responsable competente debe revisarlo antes de energizar.",
      "",
      "MASAS (g)",
      `Piezas impresas macizas, brazos en PC Blend · ${n(r.impresa, 1)} · estimación`,
      ...datos.masas.map(
        ([a, q, m, , o]) => `${a} × ${q} · ${n(q * m, 1)} · ${o}`,
      ),
      `Total sin cámara · ${n(r.vacia, 1)}`,
      `Centro de masas en mm, sin cables, tornillería ni cámara · X ${n(r.cg[0], 1)} · Y ${n(r.cg[1], 1)} · Z ${n(r.cg[2], 1)}`,
      "",
      "VUELO ESTACIONARIO",
      ...r.vuelo.map(
        (v, i) =>
          `Carga ${v.carga} g · masa ${n(v.masa)} g · ${rango(v.vatios)} W · ${rango(v.minutos, 1)} min · empuje/peso ${n(r.relacion[i], 1)}`,
      ),
      `Energía ${n(r.energia, 1)} Wh, ${datos.bateria.util * 100} % aprovechable. Bajo ${n(datos.ensayo.T5143S[0][1])} gf por motor se extrapola con T^1,5.`,
      "",
      "ARQUITECTURA",
      ...datos.arquitectura.map(([a, b]) => a + " · " + b),
      "",
      "CONEXIONES",
      ...datos.conexiones.map((c) => c.join(" · ")),
      "",
      "AJUSTES PROPUESTOS DE ARDUPILOT, PARA REVISAR A MANO",
      ...datos.ajustes.map((c) => c.join(" · ")),
      "",
      "HALLAZGOS",
      ...hallazgos(r).map((c) => c.join(" · ")),
      "",
      "FUENTES, consultadas el 23 dic 2026",
      ...Object.values(F),
    ].join("\n");
  }
  const api = { datos, calcular, hallazgos, informe, potencia };
  if (typeof module === "object") module.exports = api;
  else root.SistemasC19 = api;
})(typeof window === "undefined" ? globalThis : window);
