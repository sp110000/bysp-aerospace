// Procurement scope, never an approval to fly. No powertrain is assigned by silhouette.
const Supply18 = (() => {
  const px = "https://docs.px4.io/v1.18/en/dev_airframes/",
    ap = "https://ardupilot.org/ardupilot/docs/common-all-vehicle-types.html";
  const profiles = {
    O1: [
      "Tapa de inspección y útiles de medición",
      "Arquitectura de sustentación sin definir",
      "Sin selección",
      "Faltan superficies de control y ensayos de la configuración de arcos.",
    ],
    TS: [
      "Plantillas de contorno y carenados de prueba",
      "Conjunto de propulsión eléctrico y servos de fabricante",
      "PX4 · Tailsitter",
      "Falta demostrar el control durante la transición.",
    ],
    AV: [
      "Plantilla de costillas y tapa de acceso",
      "Grupo eléctrico de avión, ESC y servos",
      "PX4 · avión",
      "El centro de masas queda atrasado y pide lastre en el morro.",
    ],
    DF: [
      "Galga del conducto y tapa exterior",
      "Ventilador entubado completo con variador compatible",
      "Control por definir",
      "Falta caracterizar el conjunto en su conducto real.",
    ],
    AF: [
      "Plantillas de costillas y tapas de inspección",
      "Motor, hélice de fabricante, ESC y servos",
      "PX4 · avión",
      "La cola en V y el centro de gravedad requieren verificación.",
    ],
    D18: [
      "Plantillas de contorno, tapa de acceso y carenados de motor",
      "Dos motores con hélice de fabricante, dos ESC y servos",
      "ArduPilot · avión con elevones",
      "Falta medir el centro de masas y el empuje instalado.",
      ap,
    ],
    L19: [
      "Plantillas de costillas y tapa de acceso",
      "Motor, hélice de fabricante, ESC y servos",
      "ArduPilot · avión con cola en V",
      "Falta medir el centro de masas y la velocidad de pérdida.",
      ap,
    ],
    VTOL: [
      "Guías de cable y tapas de góndola",
      "Conjuntos eléctricos de sustentación y crucero, ESC y servos",
      "PX4 · VTOL estándar",
      "Falta verificar masas y transición en simulación.",
    ],
    TR: [
      "Cubiertas y galgas de recorrido",
      "Góndolas comerciales basculantes, variadores y actuadores",
      "PX4 · Tiltrotor",
      "Falta caracterizar holgura y comportamiento ante atasco.",
    ],
    TW: [
      "Plantillas del ala y tapas",
      "Grupo eléctrico y mecanismo de giro con sensores",
      "Sin soporte específico confirmado",
      "El ala completa cambia de orientación. Requiere modelo dinámico propio.",
    ],
    OR: [
      "Guías de inspección y plantillas de membrana",
      "Transmisión, rodamientos, actuador y membranas",
      "Control experimental",
      "Faltan ciclos de fatiga y validación del mecanismo de batido.",
    ],
    AE: [
      "Soporte ligero de instrumentación de banco",
      "Envolvente estanca, válvulas y actuadores",
      "ArduPilot Blimp · referencia de aletas",
      "Verificar flotabilidad. El ejemplo de aletas activas no equivale a esta envolvente.",
      ap,
    ],
    H1: [
      "Cubiertas y plantillas de inspección",
      "Cabezal, transmisión, rotores, servos y accionamiento comercial",
      "ArduPilot · Heli",
      "Faltan datos de vibración, fatiga y transmisión de cola.",
      ap,
    ],
    CX: [
      "Útiles de inspección y cubiertas",
      "Cabezal coaxial, transmisión, palas y actuadores",
      "ArduPilot · Heli dual por evaluar",
      "Se debe identificar la cinemática del cabezal real.",
      ap,
    ],
    TA: [
      "Plantillas de alineación y tapas",
      "Mecánica de rotores en tándem y actuadores",
      "ArduPilot · Heli dual",
      "Falta verificar la sincronización mecánica y los espacios libres.",
      ap,
    ],
    Y3: [
      "Guías de cables y protector de receptor",
      "Tres grupos motor, hélice y ESC, más actuador de cola",
      "PX4 · tricóptero",
      "Validar el mecanismo de cola y sus límites.",
    ],
  };
  for (const n of [4, 6, 8])
    profiles["X" + n] = [
      "Soportes auxiliares, guías de cable y tapas de banco",
      n +
        " motores BLDC, " +
        n +
        " canales ESC y " +
        n +
        " hélices comerciales",
      "PX4 · multirrotor",
      {
        4: "El X500 V2 comercial y el X4 de banco tienen geometrías distintas.",
        6: "Faltan mediciones simultáneas de los seis canales.",
        8: "Revisar proximidad de discos y carga térmica conjunta.",
      }[n],
    ];
  function gap(n, span, prop) {
    if (
      ![3, 4, 6, 8].includes(n) ||
      ![span, prop].every((x) => Number.isFinite(x) && x > 0)
    )
      throw Error("Datos fuera de rango");
    return span * Math.sin(Math.PI / n) - 25.4 * prop;
  }
  const common = [
    [
      "Comprar",
      "Controladora con IMU y barómetro, receptor y enlace compatibles. GNSS y brújula según misión.",
    ],
    [
      "Comprar",
      "Batería ensamblada con ficha de descarga, cargador compatible, módulo de potencia y arnés. Selección pendiente de tensión, corriente, volumen y masa.",
    ],
    [
      "Comprar",
      "Tornillería, conectores, rodamientos y elementos estructurales de especificación conocida.",
    ],
    [
      "Calificar en taller",
      "Probetas de material y bobinado de muestra. Comparar con motor comercial antes de decidir fabricación propia.",
    ],
  ];
  function rows(id) {
    const [print, buy, brain, limit, url = px] = profiles[id];
    const out = [
      ["Imprimir para banco", print],
      ["Propulsión a cotizar", buy],
      ["Control a evaluar", brain],
      ["Pendiente", limit],
    ];
    out.push(...common, ["Documentación", url]);
    return out;
  }
  // User-entered ranges from the equipment datasheets, on separate DC rails.
  function review(v) {
    const pairs = [
      ["pack", "Batería bajo carga y a plena carga"],
      ["esc", "Entrada de todos los ESC"],
      ["power", "Entrada del módulo de alimentación"],
      ["rail", "Salida regulada del módulo"],
      ["fc", "Entrada de la controladora y periféricos"],
    ];
    const fields = pairs
      .flatMap(([id]) => [id + "Min", id + "Max"])
      .concat(["demand", "supply", "load", "capacity"]);
    const missing = fields.filter((k) => !Number.isFinite(v[k]) || v[k] <= 0);
    const issues = [];
    for (const [k, label] of pairs)
      if (v[k + "Min"] > v[k + "Max"])
        issues.push(label + " · intervalo invertido");
    for (const [out, input, label] of [
      ["pack", "esc", "Batería y ESC"],
      ["pack", "power", "Batería y módulo"],
      ["rail", "fc", "Regulador y controladora"],
    ]) {
      if (
        v[out + "Min"] < v[input + "Min"] ||
        v[out + "Max"] > v[input + "Max"]
      )
        issues.push(label + " · tensión fuera de rango");
    }
    if (v.demand > v.supply)
      issues.push("Bus principal · corriente continua insuficiente");
    if (v.load > v.capacity)
      issues.push("Salida regulada · corriente continua insuficiente");
    return { missing, issues };
  }
  return { profiles, rows, gap, review };
})();
if (typeof module === "object") module.exports = Supply18;
