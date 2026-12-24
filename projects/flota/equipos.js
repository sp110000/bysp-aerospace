// Equipos de las 19 plataformas motorizadas: selección, colocación y cuentas.
//
// El tamaño real propuesto sale de la silueta de aero.js y de una hélice o un
// rotor comercial: escala = radio comercial / radio dibujado. Es un diseño
// preliminar de escritorio. No hay banco, simulación ni vuelo detrás.
(function (root) {
  const nodo = typeof module === "object",
    Silueta = nodo ? require("../../aero") : Aero;
  let Cascos = {};
  try {
    Cascos = nodo ? require("./cascos") : (root.CascosFlota ?? {});
  } catch (e) {
    // La primera pasada de tools/cascos_flota.py todavía no los tiene.
    if (e.code !== "MODULE_NOT_FOUND") throw e;
  }
  const { PI, sqrt, max, min, hypot } = Math;
  const L = "https://www.ligpower.com/product/";
  const F = {
    pdbHex: "https://www.mateksys.com/?portfolio=pdb-hex",
    fchub: "https://www.mateksys.com/?portfolio=fchub-12s",
    at2312: L + "at2312-long-shaft-fixed-wing-motor.html",
    at2321: L + "at2321-long-shaft-fixed-wing-bldc-motor.html",
    at2814: L + "at2814-long-shaft-fixed-wing-motor.html",
    at2820: L + "at2820-long-shaft-fixed-wing-motor.html",
    edf: "https://www.turbines-rc.com/en/turbines-rc-fd/3228-edf-ducted-fan-fd-model-pro-70mm-12-blades-6s-motor-2100kv-ccw.html",
    esc100: "https://www.hobbywing.com/en/products/skywalker-v2-series",
    esc40:
      "https://wiki.openelab.io/drone-fpv/hobbywing-skywalker-v2-brushless-esc-speed-controller",
    b4s52:
      "https://www.grepow.com/uav-battery/tattu-g-tech-4s-5200mah-14-8v-35c-lipo-drone-battery.html",
    b4s23:
      "https://www.readymaderc.com/products/details/tattu-2300-45c-4s1p-xt60",
    b6s50:
      "https://www.buddyrc.com/products/gens-ace-5000mah-22-2v-60c-6s1p-g-tech-lipo-battery-pack-with-ec5-plug",
    fc: "https://ardupilot.org/copter/docs/common-matekh743-wing.html",
    gnss: "https://www.mateksys.com/?portfolio=m10-5883",
    velocidad: "https://www.mateksys.com/?portfolio=aspd-4525",
    servo:
      "https://www.racedayquads.com/products/emax-es08ma-ii-12g-analog-metal-gear-servo",
    receptor:
      "https://cdn.shopify.com/s/files/1/0609/8324/7079/files/RP4TD.pdf",
    apc: "https://www.apcprop.com/product/11x5-5e/",
    trex: "https://www.air-rc.com/aircraft/Align_T-REX-470LT_TREX470LT",
    funciones:
      "https://github.com/ArduPilot/ardupilot/blob/master/libraries/SRV_Channel/SRV_Channel.h",
  };
  // Tablas del fabricante con 4S: [acelerador %, gf, V, A, rpm, W].
  const ensayo = {
    "AT2312 8×6": [
      [40, 448, 14.96, 5.26, 7213, 78.57],
      [45, 509, 14.94, 6.1, 7686, 90.87],
      [50, 575, 14.93, 7.04, 8093, 104.93],
      [55, 634, 14.91, 8.03, 8461, 119.61],
      [60, 692, 14.9, 9.17, 8808, 136.48],
      [65, 754, 14.86, 10.32, 9186, 153.04],
      [70, 821, 14.83, 11.6, 9554, 171.92],
      [75, 907, 14.77, 13.6, 10069, 200.64],
      [80, 1005, 14.69, 15.88, 10479, 233.04],
      [90, 1181, 14.59, 21.03, 11205, 306.57],
      [100, 1222, 14.53, 22.44, 11400, 326.02],
    ],
    "AT2321 10×4,7": [
      [40, 696, 15.19, 6.4, 5762, 97.06],
      [45, 789, 15.16, 7.57, 6108, 114.61],
      [50, 874, 15.13, 8.81, 6428, 133.17],
      [55, 957, 15.1, 10.06, 6723, 151.81],
      [60, 1049, 15.06, 11.52, 7044, 173.62],
      [65, 1157, 15.02, 13.4, 7381, 201.23],
      [70, 1271, 14.97, 15.49, 7759, 231.53],
      [75, 1393, 14.91, 17.8, 8101, 265.19],
      [80, 1522, 14.84, 20.77, 8481, 308.05],
      [90, 1752, 14.66, 26.58, 9143, 389.58],
      [100, 1800, 14.58, 28.86, 9378, 420.61],
    ],
    "AT2814 10×5,5": [
      [40, 687, 15.19, 6.54, 6433, 99.39],
      [45, 763, 15.17, 7.72, 6833, 117.1],
      [50, 857, 15.15, 8.96, 7179, 135.73],
      [55, 946, 15.12, 10.24, 7470, 154.86],
      [60, 1021, 15.1, 11.45, 7775, 172.98],
      [65, 1113, 15.08, 12.9, 8086, 194.54],
      [70, 1234, 15.04, 14.98, 8515, 225.3],
      [75, 1375, 15.0, 17.28, 8915, 259.18],
      [80, 1523, 14.95, 20.11, 9356, 300.72],
      [85, 1702, 14.9, 23.55, 9791, 350.72],
      [90, 1831, 14.84, 26.79, 10216, 397.61],
      [95, 1984, 14.79, 29.89, 10464, 442.0],
      [100, 1976, 14.79, 29.81, 10453, 440.87],
    ],
    "AT2814 11×5,5": [
      [40, 744, 15.18, 6.83, 6028, 103.71],
      [45, 847, 15.16, 8.18, 6411, 123.93],
      [50, 946, 15.13, 9.55, 6750, 144.57],
      [55, 1037, 15.11, 10.93, 7078, 165.2],
      [60, 1154, 15.08, 12.68, 7407, 191.16],
      [65, 1305, 15.04, 15.03, 7773, 226.09],
      [70, 1456, 14.99, 17.61, 8171, 264.01],
      [75, 1598, 14.95, 20.26, 8565, 302.96],
      [80, 1781, 14.89, 23.65, 8948, 352.3],
      [90, 2099, 14.77, 31.16, 9729, 460.18],
      [100, 2216, 14.72, 34.23, 9927, 503.64],
    ],
  };
  // medidas: ancho, fondo y alto en mm. Las cifras de "estimacion" son reservas
  // de espacio y masa, no datos de fabricante, y se pintan en ámbar.
  const c = (grupo, nombre, forma, medidas, gramos, origen, fuente, mas = {}) => ({
    grupo,
    nombre,
    forma,
    medidas,
    gramos,
    origen,
    fuente,
    ...mas,
  });
  const fab = "fabricante",
    ven = "vendedor",
    est = "estimacion";
  const motor = (n, d, l, g, f) =>
    c("Propulsión", n, "motor", [d, d, l], g, fab, f);
  const helice = (pulgadas, paso, g, origen) =>
    c(
      "Propulsión",
      `Hélice ${String(pulgadas).replace(".", ",")}×${String(paso).replace(".", ",")}`,
      "helice",
      [pulgadas * 25.4, pulgadas * 25.4, 10],
      g,
      origen,
      F.apc,
      { paso: paso * 25.4, nota: "Diámetro y paso reales. La forma de la pala y la altura del cubo son ilustrativas." },
    );
  const catalogo = {
    AT2312: motor("T-Motor AT2312 KV1150", 28.4, 44.5, 60, F.at2312),
    AT2321: motor("T-Motor AT2321 KV950", 28.8, 56, 93, F.at2321),
    AT2814: motor("T-Motor AT2814 KV900", 35.2, 54.5, 108, F.at2814),
    AT2820: motor("T-Motor AT2820 KV880", 35.2, 63.5, 139, F.at2820),
    H8: helice(8, 6, 13, est),
    H10: helice(10, 4.7, 18, est),
    H10B: helice(10, 5.5, 18, est),
    H11: helice(11, 5.5, 23, fab),
    EDF70: c("Propulsión", "Ventilador entubado 70 mm, 12 palas, 6S 2100KV", "edf", [75.7, 75.7, 60], 178, ven, F.edf, {
      palas: 12,
      nota: "Diámetro exterior publicado. La longitud de 60 mm es una reserva.",
    }),
    ESC40: c("Propulsión", "Variador Skywalker 40A V2, 3-4S", "variador", [25, 60, 8], 36, ven, F.esc40),
    ESC100: c("Propulsión", "Variador Skywalker 100A V2, 3-6S", "variador", [36, 85, 9], 92, fab, F.esc100),
    B4S52: c("Energía", "Batería Tattu 4S 5200 mAh 35C", "bateria", [45, 133, 33.5], 436.5, fab, F.b4s52, { v: 14.8, ah: 5.2, descarga: 35 }),
    B4S23: c("Energía", "Batería Tattu 4S 2300 mAh 45C", "bateria", [36, 106, 31], 224, ven, F.b4s23, { v: 14.8, ah: 2.3, descarga: 45 }),
    B6S50: c("Energía", "Batería Gens Ace 6S 5000 mAh 60C", "bateria", [45, 164.5, 47], 755, ven, F.b6s50, { v: 22.2, ah: 5, descarga: 60 }),
    FC: c("Electrónica", "Controladora Matek H743-WING V3", "controladora", [36, 54, 13], 30, fab, F.fc, {
      nota: "Procesador H7 de 2 MB, dos unidades inerciales, barómetro, medida de corriente, tres reguladores y 13 salidas.",
    }),
    // total: corriente continua de la placa. toma: de cada salida. escala: A por V.
    PDBHEX: c("Energía", "Distribución Matek PDB-HEX", "distribucion", [40, 49, 6], 12, fab, F.pdbHex, { total: 140, toma: 60, tomas: 6, escala: 80 }),
    FCHUB: c("Energía", "Distribución Matek FCHUB-12S V2", "distribucion", [50, 55, 6], 21, fab, F.fchub, { total: 280, toma: 70, tomas: 4, escala: 133.3 }),
    RX: c("Controles", "Receptor RP4TD ELRS de 2,4 GHz", "receptor", [16.3, 23.7, 4], 1.4, fab, F.receptor, {
      nota: "Enlace CRSF con la emisora de tierra. La altura es una reserva.",
    }),
    GNSS: c("Sensores", "GNSS y brújula Matek M10-5883", "gnss", [23, 23, 10], 9, fab, F.gnss),
    ASPD: c("Sensores", "Velocidad del aire Matek ASPD-4525", "velocidad", [16, 20, 8], 3.5, est, F.velocidad, {
      nota: "Masa publicada. Medidas de la placa sin publicar.",
    }),
    PITOT: c("Sensores", "Tubo de Pitot del ASPD-4525", "pitot", [4, 90, 4], 5, est, F.velocidad, {
      nota: "Incluido con el sensor. Medida y masa sin publicar.",
    }),
    SERVO: c("Controles", "Servo EMAX ES08MA II", "servo", [11.5, 23, 24], 12, ven, F.servo),
    IMU1: c("Sensores", "Espacio para IMU Toysco", "imu", [20, 20, 6], 4, est, null, {
      nota: "Reservado para la placa propia. Hasta tenerla se usan las dos unidades inerciales de la controladora.",
    }),
    RPM: c("Sensores", "Captador de revoluciones", "captador", [12, 16, 8], 4, est),
    ANG: c("Sensores", "Sensor magnético de ángulo", "captador", [16, 16, 8], 5, est),
    ALETA: c("Controles", "Aleta de chorro", "aleta", [180, 36, 4], 12, est),
    R470: c("Propulsión", "Rotor de 850 mm con palas de 380", "rotor", [850, 850, 20], 0, fab, F.trex, {
      nota: "Medidas de la mecánica comercial T-REX 470L. Su masa va incluida en la transmisión.",
    }),
    RC470: c("Propulsión", "Rotor de cola de 181 mm", "rotorCola", [181, 181, 12], 0, fab, F.trex),
    M470: c("Propulsión", "Mecánica comercial tipo T-REX 470L, con motor y servos", "transmision", [52, 120, 74], 871, fab, F.trex, {
      nota: "Masa publicada del helicóptero sin batería, unos 871 g. Incluye su propio fuselaje, así que la cuenta es conservadora. Las medidas del bloque son una reserva.",
    }),
    MCOAX: c("Propulsión", "Cabeza coaxial con dos reducciones", "transmision", [64, 120, 80], 600, est, null, {
      nota: "Sin producto elegido. Masa y medidas reservadas.",
    }),
    MTAN: c("Propulsión", "Caja de rotor con eje de sincronización", "transmision", [60, 110, 70], 450, est, null, {
      nota: "Sin producto elegido. Masa y medidas reservadas.",
    }),
    BATIDO: c("Propulsión", "Reductora y manivela de batido", "batido", [56, 44, 50], 120, est, null, {
      nota: "Mecanismo propio por diseñar y ensayar a fatiga.",
    }),
    BANDEJA: c("Estructura", "Bandeja de equipos", "bandeja", [60, 160, 2.5], 0, est, null, {
      nota: "Pieza propia. Su masa va en la estructura.",
    }),
  };
  const adelante = [90, 0, 0],
    atras = [-90, 0, 0];
  // Orden y giro de motores de ArduPilot: rumbo horario desde el morro → [motor,
  // giro]. 1 es antihorario visto desde arriba. De AP_MotorsMatrix.cpp.
  const matriz = {
    4: { 45: [1, 1], "-135": [2, 1], "-45": [3, -1], 135: [4, -1] },
    6: { 0: [1, -1], 180: [2, 1], "-120": [3, -1], 60: [4, 1], "-60": [5, 1], 120: [6, -1] },
    8: { "22.5": [1, -1], "-157.5": [2, -1], "67.5": [3, 1], "157.5": [4, 1], "-22.5": [5, 1], "-112.5": [6, 1], "-67.5": [7, -1], "112.5": [8, -1] },
  };
  // Con el morro en -y y z arriba, +x es la izquierda de la aeronave.
  const rumbo = (x, y) => Math.round((((Math.atan2(-x, -y) * 180) / PI + 540) % 360 - 180) * 10) / 10;
  const enMatriz = (n, x, y) => {
    const g = rumbo(x, y);
    return matriz[n][g === -180 ? 180 : g];
  };
  // Coordenadas en unidades de aero.js. Cada modelo se escala con k al colocar.
  // tipo: ala, sustentacion (se sostiene con sus motores), rotor o globo.
  const dos = (f) => [-1, 1].flatMap((s) => f(s));
  const aro = (n, r, fase) =>
    Array.from({ length: n }, (_, j) => {
      const a = (2 * PI * j) / n + fase;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
  const mm = (pulgadas) => (pulgadas * 25.4) / 2;
  const multi = (n, r, fase, k, hallazgos) => ({
    k,
    tipo: "sustentacion",
    empuje: ["AT2321 10×4,7", n],
    motor: "AT2321",
    helice: "H10",
    esc: ["ESC40", n],
    bateria: "B4S52",
    mandos: [],
    puestos: aro(n, r, fase).map(([x, y]) => {
      // El tricóptero no sigue la matriz: 1 derecha, 2 izquierda y 4 cola.
      const [motor, giro] = n === 3 ? [y > 1 ? 4 : x < 0 ? 1 : 2, y > 1 ? -1 : x < 0 ? 1 : -1] : enMatriz(n, x, y);
      return { x, y, z: 5, motor, giro };
    }),
    centro: 0,
    piel: 9,
    hallazgos,
  });
  const modelos = {
    O1: {
      k: 4,
      motivo: "ventilador de 75,7 mm dentro de góndolas de 26 unidades",
      tipo: "ala",
      empuje: ["EDF", 2],
      esc: ["ESC100", 2],
      anchoMax: 126,
      bateria: "B6S50",
      // [ala, u0, u1, t0, función izquierda, función derecha]
      mandos: [[1, 0.42, 0.8, 0.72, "Elevón", 77, 78]],
      extra: () => dos((s) => [["EDF70", s * 27, 30, 2, atras, {}, true]]),
      hallazgos: [
        "La toma del ventilador queda detrás del ala delantera. El empuje instalado será menor que el publicado y hay que medirlo.",
      ],
    },
    TS: {
      k: mm(11) / 38,
      motivo: "hélice de 11 pulgadas en el rotor dibujado",
      tipo: "sustentacion",
      crucero: true,
      empuje: ["AT2814 11×5,5", 2],
      motor: "AT2814",
      helice: "H11",
      esc: ["ESC40", 2],
      bateria: "B4S52",
      mandos: [[0, 0.36, 0.86, 0.72, "Elevón", 77, 78]],
      // La hélice dibujada cortaba la raíz del ala: se adelanta 13 unidades.
      puestos: dos((s) => [{ x: s * 60, y: -52, z: 6, eje: adelante, giro: s }]),
      capotas: dos((s) => [{ a: [s * 60, -49, 6], b: [s * 60, 0, 6] }]),
      hallazgos: ["En vertical manda el chorro sobre los elevones. Falta simular la transición."],
    },
    AV: {
      k: 4,
      motivo: "envergadura de unos 1,2 m para la carga alar de un ala volante pequeña",
      tipo: "ala",
      empuje: ["AT2312 8×6", 1],
      motor: "AT2312",
      helice: "H8",
      esc: ["ESC40", 1],
      bateria: "B4S52",
      mandos: [[0, 0.42, 0.88, 0.7, "Elevón", 77, 78]],
      puestos: [{ x: 0, y: 67, z: 0, eje: atras, giro: -1 }],
      hallazgos: ["Sin cola, el margen del centro de masas es estrecho. Medirlo antes de cualquier ensayo."],
    },
    DF: {
      k: mm(10) / 35.2,
      motivo: "hélice de 10 pulgadas dentro del conducto dibujado",
      tipo: "sustentacion",
      empuje: ["AT2814 10×5,5", 2],
      motor: "AT2814",
      helice: "H10B",
      esc: ["ESC40", 2],
      bateria: "B4S52",
      mandos: [],
      centro: 0,
      puestos: dos((s) => [{ x: s * 64, y: 0, z: 7, eje: [0, 0, 0], giro: s }]),
      extra: () =>
        dos((s) =>
          [-12, 12].flatMap((y) => [
            ["ALETA", s * 64, y, -19, [0, 0, 0], { medidas: [252, 36, 4] }],
            ["SERVO", s * 64 + 41, y, -15, [0, 90, 90], { nombre: `Servo · aleta ${y < 0 ? "delantera" : "trasera"} ${s < 0 ? "derecha" : "izquierda"}` }],
          ]),
        ),
      hallazgos: [
        "El empuje es el de la hélice libre. El conducto puede sumar o restar según la holgura de punta, de unos 3 mm.",
        "ArduPilot no trae una mezcla para dos conductos con cuatro aletas. Hay que escribirla y simularla.",
      ],
    },
    AF: {
      k: mm(10) / 36,
      motivo: "hélice de 10 pulgadas en el rotor dibujado",
      tipo: "ala",
      empuje: ["AT2321 10×4,7", 1],
      motor: "AT2321",
      helice: "H10",
      esc: ["ESC40", 1],
      bateria: "B4S52",
      mandos: [
        [0, 0.5, 0.9, 0.72, "Alerón", 4, 4],
        [1, 0.42, 0.92, 0.66, "Timón en V", 79, 80],
      ],
      puestos: [{ x: 0, y: -93, z: 0, eje: adelante, giro: 1 }],
      pitotAla: 0.62,
      hallazgos: [],
    },
    D18: {
      k: mm(10) / 28,
      motivo: "hélices de 10 pulgadas en los rotores dibujados",
      tipo: "ala",
      empuje: ["AT2321 10×4,7", 2],
      motor: "AT2321",
      helice: "H10",
      esc: ["ESC40", 2],
      bateria: "B4S52",
      mandos: [[0, 0.3, 0.74, 0.72, "Elevón", 77, 78]],
      puestos: dos((s) => [{ x: s * 61, y: -40, z: 5, eje: adelante, giro: s }]),
      capotas: dos((s) => [{ a: [s * 61, -36, 5], b: [s * 61, 0, 5] }]),
      hallazgos: [],
    },
    L19: {
      k: 4.4,
      motivo: "envergadura de unos 0,8 m para alojar la batería y la electrónica",
      tipo: "ala",
      empuje: ["AT2321 10×4,7", 1],
      motor: "AT2321",
      helice: "H10",
      esc: ["ESC40", 1],
      bateria: "B4S52",
      mandos: [
        [0, 0.5, 0.88, 0.72, "Alerón", 4, 4],
        [1, 0.3, 0.88, 0.66, "Timón en V", 79, 80],
      ],
      puestos: [{ x: 0, y: -150, z: 0, eje: adelante, giro: 1 }],
      pitotAla: 0.7,
      hallazgos: ["La silueta no dibujaba propulsión. Se propone un motor eléctrico en el morro."],
    },
    VTOL: {
      k: mm(10) / 36,
      motivo: "hélices de sustentación de 10 pulgadas en el rotor dibujado",
      tipo: "sustentacion",
      crucero: true,
      empuje: ["AT2321 10×4,7", 4],
      motor: "AT2321",
      helice: "H10",
      esc: ["ESC40", 5],
      bateria: "B4S52",
      centro: 0,
      mandos: [
        [0, 0.68, 0.92, 0.72, "Alerón", 4, 4],
        [1, 0.42, 0.92, 0.66, "Timón en V", 79, 80],
      ],
      puestos: dos((s) => [-72, 72].map((y) => {
        const [motor, giro] = enMatriz(4, s * 72, y);
        return { x: s * 78, y, z: 10, motor, giro };
      })),
      extra: () => [
        ["AT2312", 0, -91, 0, adelante, { nombre: "Motor de crucero AT2312 KV1150", desde: 0.86 }],
        ["H8", 0, -91, 0, adelante, {}],
      ],
      pitotAla: 0.86,
      hallazgos: ["El motor de crucero no aparecía en la silueta. Se propone en el morro, con hélice de 8 pulgadas."],
    },
    TR: {
      k: mm(11) / 51,
      motivo: "hélice de 11 pulgadas en el rotor dibujado",
      tipo: "sustentacion",
      crucero: true,
      empuje: ["AT2814 11×5,5", 2],
      motor: "AT2814",
      helice: "H11",
      esc: ["ESC40", 2],
      bateria: "B4S52",
      centro: -12,
      mandos: [
        [0, 0.42, 0.82, 0.72, "Alerón", 4, 4],
        [1, 0.42, 0.92, 0.66, "Timón en V", 79, 80],
      ],
      puestos: dos((s) => [{ x: s * 128, y: -48, z: 14.9, eje: adelante, giro: s }]),
      extra: () =>
        dos((s) => [["SERVO", s * 128, -10, 14.9, [0, 90, 0], { dx: -12, nombre: "Servo de basculación", funcion: s > 0 ? 75 : 76 }, true]]),
      hallazgos: [
        "Un servo de 12 g no está comprobado para bascular una góndola de unos 130 g. Falta calcular el par con el efecto giroscópico.",
      ],
    },
    TW: {
      k: mm(8) / 27,
      motivo: "cuatro hélices de 8 pulgadas en los rotores dibujados",
      tipo: "sustentacion",
      crucero: true,
      empuje: ["AT2312 8×6", 4],
      motor: "AT2312",
      helice: "H8",
      esc: ["ESC40", 4],
      bateria: "B4S52",
      centro: -12,
      mandos: [
        [0, 0.5, 0.78, 0.72, "Alerón", 4, 4],
        [1, 0.42, 0.92, 0.66, "Timón en V", 79, 80],
      ],
      puestos: dos((s) =>
        [52, 112].map((x) => ({ x: s * x, y: -48, z: 6 + 10 * (x / 133) ** 3, eje: adelante, giro: x > 60 ? s : -s })),
      ),
      extra: () => [
        ["SERVO", 7.5, 14, 8.6, [0, 90, 0], { nombre: "Actuador de giro del ala", funcion: 41, reserva: true }],
        ["ANG", -7, 14, 8, [0, 0, 0], {}],
      ],
      hallazgos: [
        "En vertical los cuatro motores quedan en línea y no controlan el cabeceo. Falta un rotor de cola o una superficie dentro del chorro.",
        "El actuador del ala está representado por un servo pequeño. Hace falta un actuador de más par, por calcular y elegir.",
      ],
    },
    OR: {
      k: 4,
      motivo: "envergadura de unos 1,2 m",
      tipo: "batido",
      // Deja libre el hueco del mecanismo de batido.
      desde: -20,
      esc: ["ESC40", 1],
      bateria: "B4S23",
      mandos: [],
      extra: () => [
        ["BATIDO", 0, -38, -6, [0, 0, 0], {}, true],
        ["AT2312", 0, -32.2, 0, atras, {}, true],
        ["ANG", 9.5, -34, -3, [0, 0, 0], { nombre: "Sensor de posición de la biela" }, true],
        ...dos((s) => [["SERVO", s * 4, 42, -3.2, [0, 0, 0], { nombre: "Servo de cola" }, true]]),
      ],
      hallazgos: [
        "No hay tabla de empuje para un ala batiente. La sustentación y el consumo no se pueden estimar con estos datos.",
        "La silueta no tiene plano de cola. Los dos servos quedan colocados, pero falta diseñar la superficie que mueven.",
      ],
    },
    AE: {
      k: 12.2,
      motivo: "volumen de helio que sostiene la masa a la altitud de Bogotá",
      tipo: "globo",
      empuje: ["AT2312 8×6", 2],
      motor: "AT2312",
      helice: "H8",
      esc: ["ESC40", 2],
      bateria: "B4S23",
      cabina: { l: 45, w: 13, h: 11, y: -17, z: -41, elipsoide: true },
      mandos: [],
      puestos: dos((s) => [{ x: s * 30, y: -21, z: -51, eje: adelante, giro: s }]),
      extra: () => [
        ["SERVO", 0, 2, -45, [0, 0, 0], { nombre: "Servo de orientación de motores" }, true],
        ["SERVO", 0, 9, -45, [0, 0, 0], { nombre: "Servo de timón" }, true],
      ],
      piel: 0.45,
      hallazgos: [
        "La envolvente se supone de película de 45 g/m². Falta elegir material, válvula y sensor de presión.",
        "ArduPilot Blimp cubre aletas móviles, no esta disposición de motores.",
      ],
    },
    H1: {
      k: 425 / 100,
      motivo: "rotor comercial de 850 mm en el rotor dibujado",
      tipo: "rotor",
      rotores: 1,
      discos: 1,
      bateria: "B6S50",
      esc: ["ESC100", 1],
      // Batería bajo la transmisión, para no adelantar el centro de masas.
      apila: true,
      bandeja: { y: -31, z: -5, ancho: 190 },
      bateriaZ: -8.4,
      mandos: [],
      centro: -4,
      extra: () => [
        ["M470", 0, -4, -8, [0, 0, 0], { mastil: 187 }],
        ["R470", 0, -4, 36, [0, 0, 20], {}],
        ["RC470", 11, 138, 20, [0, 90, 0], {}],
        ["RPM", 8, 14, -3, [0, 0, 0], {}, true],
      ],
      salidasPropias: [
        ["Plato cíclico, servo 1", 33],
        ["Plato cíclico, servo 2", 34],
        ["Plato cíclico, servo 3", 35],
        ["Paso de cola", 36],
        ["Variador del rotor", 31],
      ],
      hallazgos: ["La mecánica comercial trae dos palas. La silueta dibuja cuatro."],
    },
    CX: {
      k: 425 / 100,
      motivo: "rotores comerciales de 850 mm en los rotores dibujados",
      tipo: "rotor",
      rotores: 2,
      discos: 1,
      bateria: "B6S50",
      esc: ["ESC100", 2],
      apila: true,
      bandeja: { y: -32.2, z: -5, ancho: 180 },
      imuDetras: true,
      bateriaZ: -8.4,
      mandos: [],
      centro: -4,
      extra: () => [
        ["MCOAX", 0, -4, -8, [0, 0, 0], { mastil: 276 }],
        ["R470", 0, -4, 36, [0, 0, 20], {}],
        ["R470", 0, -4, 57, [0, 0, 70], { giro: -1 }],
        ...dos((s) => [
          ["AT2820", s * 14, -4, -12, [0, 0, 0], {}, true],
          ["SERVO", s * 13, 8, -8, [0, 0, 0], { nombre: "Servo de plato cíclico" }, true],
          ["RPM", s * 12, 14, -3, [0, 0, 0], {}, true],
        ]),
      ],
      hallazgos: [
        "Los dos rotores distan 89 mm. Falta calcular la flexión de las palas para saber si se pueden tocar.",
        "No hay cabeza coaxial comercial elegida ni mezcla estándar comprobada.",
      ],
    },
    TA: {
      k: 425 / 83,
      motivo: "rotores comerciales de 850 mm en los rotores dibujados",
      tipo: "rotor",
      rotores: 2,
      discos: 2,
      distancia: 138,
      bateria: "B6S50",
      esc: ["ESC100", 1],
      mandos: [],
      centro: 0,
      extra: () => [
        ...dos((s) => [
          ["MTAN", 0, 69 * s, -4, [0, 0, 0], { mastil: s < 0 ? 158 : 270 }],
          ["R470", 0, 69 * s, s < 0 ? 27 : 49, [0, 0, s < 0 ? 0 : 90], { giro: s }],
          ...[-7, 0, 7].map((x) => ["SERVO", x, 69 * s + (s < 0 ? 15 : -15), -6, [0, 0, 0], { nombre: "Servo de plato cíclico" }, true]),
          ["RPM", 9, 69 * s, 11, [0, 0, 0], {}],
        ]),
        ["AT2820", 0, 42, -12, [0, 0, 0], {}, true],
      ],
      salidasPropias: [
        ...[1, 2, 3].map((i) => [`Rotor delantero, servo ${i}`, 32 + i]),
        ...[4, 5, 6].map((i) => [`Rotor trasero, servo ${i - 3}`, 32 + i]),
        ["Variador del rotor", 31],
      ],
      hallazgos: [
        "Los discos se solapan. El eje de sincronización es crítico y no hay un producto elegido.",
      ],
    },
    Y3: {
      ...multi(3, 89, PI / 2, mm(10) / 45, [
        "El servo inclina el motor de cola. Es un punto único de fallo y su soporte está sin diseñar.",
      ]),
      motivo: "hélice de 10 pulgadas en el rotor dibujado",
      extra: () => [["SERVO", 0, 66, 6.6, [0, 90, 0], { nombre: "Servo del motor de cola", funcion: 39 }]],
    },
    X4: { ...multi(4, 91, PI / 4, mm(10) / 45, []), apila: true, bateriaZ: 3 / (mm(10) / 45), motivo: "hélice de 10 pulgadas en el rotor dibujado" },
    X6: { ...multi(6, 91, PI / 6, mm(10) / 40.495, []), apila: true, bateriaZ: 0.25 / (mm(10) / 40.495), motivo: "hélice de 10 pulgadas en el rotor dibujado" },
    X8: { ...multi(8, 91, PI / 8, mm(10) / (91 * Math.sin(PI / 8) * 0.89), []), motivo: "hélice de 10 pulgadas en el rotor dibujado" },
  };
  // Leyes de forma del dibujo, sin duplicarlas aquí.
  const memoria = {};
  function forma(id) {
    if (memoria[id]) return memoria[id];
    const alas = [],
      r = { fuselaje: null, alas };
    Silueta.geometry(id, 3, true, () => {}, {
      limpio: true,
      fuselaje: (x) => (r.fuselaje ??= x),
      ala: (x) => x.s > 0 && x.base === 0 && alas.push(x),
    });
    return (memoria[id] = r);
  }
  // Punto del ala: u a lo largo de la envergadura, t en la cuerda.
  function punto(a, s, u, t) {
    const [y, cuerda, z, d, giro = 0] = a.station(u),
      q = Silueta.perfil(t, d)[1];
    return [s * (a.base + a.span * u + q * Math.sin(giro)), y + t * cuerda, z + q * Math.cos(giro)];
  }
  // Contorno cerrado de una superficie móvil entre dos estaciones.
  function movil(id, [n, u0, u1, t0], s, holgura = 0, minimo = 0.2) {
    const a = forma(id).alas[n],
      N = 12,
      T = 10,
      filas = [];
    for (let i = 0; i <= N; i++) {
      const u = u0 - holgura / a.span + ((u1 - u0 + (2 * holgura) / a.span) * i) / N,
        [y, cuerda, z, d] = a.station(u),
        ini = t0 - holgura / cuerda,
        fin = holgura ? 1.02 : 1,
        arriba = [],
        abajo = [];
      for (let j = 0; j <= T; j++) {
        const t = ini + ((fin - ini) * j) / T,
          [e, q] = Silueta.perfil(min(t, 1), d, minimo),
          g = holgura ? max(e, minimo) + 0.6 * holgura + 0.4 : max(e, 0.06);
        arriba.push([s * (a.base + a.span * u), y + t * cuerda, z + q + g]);
        abajo.unshift([s * (a.base + a.span * u), y + t * cuerda, z + q - g]);
      }
      const r = [...arriba, ...abajo];
      filas.push([...r, r[0]]);
    }
    return filas;
  }
  function interpola(tabla, g) {
    const p = tabla[0];
    if (g <= p[1]) {
      const w = p[5] * (g / p[1]) ** 1.5;
      return { w, a: w / p[2], extrapolado: true };
    }
    if (g > tabla.at(-1)[1]) return null;
    const i = tabla.findIndex((f) => f[1] >= g),
      [a, b] = [tabla[i - 1], tabla[i]],
      f = (g - a[1]) / (b[1] - a[1]);
    return { w: a[5] + f * (b[5] - a[5]), a: a[3] + f * (b[3] - a[3]), extrapolado: false };
  }
  const hipotesis = {
    piel: 7,
    varios: 0.08,
    util: 0.8,
    clmax: 1.1,
    cola: 0.6,
    margen: 0.08,
    figura: 0.6,
    motorRotor: 0.75,
    helio: 1.02,
    aire: 1.225,
    pared: 2,
    texto: [
      "Piel de 7 g/dm² en alas y fuselaje, 9 en multirrotores y 0,45 en la envolvente del aerostato.",
      "Cableado y tornillería, 8 % de la masa del resto.",
      "Batería aprovechada al 80 %.",
      "Coeficiente de sustentación máximo de 1,1.",
      "La superficie trasera cuenta al 60 % en el punto neutro. Margen estático objetivo del 8 % de la cuerda media.",
      "Rotores grandes: factor de mérito 0,6 y rendimiento eléctrico 0,75.",
      "Sustentación neta del helio, 1,02 kg/m³ al nivel del mar. En Bogotá es cerca de un cuarto menor.",
    ],
  };
  function alar(id, k) {
    const { alas } = forma(id);
    if (!alas.length) return null;
    const N = 200;
    const datos = alas.map((a) => {
      let S = 0,
        M = 0,
        Y = 0,
        c2 = 0;
      for (let i = 0; i < N; i++) {
        const [y, cu] = a.station((i + 0.5) / N),
          s = (2 * cu * a.span) / N;
        S += s;
        M += s * (y + cu / 4);
        c2 += cu * s;
        Y += s * y;
      }
      return { S, ac: M / S, cma: c2 / S };
    });
    const [ppal, ...resto] = datos;
    let peso = ppal.S,
      np = ppal.S * ppal.ac;
    for (const r of resto) {
      peso += hipotesis.cola * r.S;
      np += hipotesis.cola * r.S * r.ac;
    }
    np /= peso;
    return {
      superficie: datos.reduce((s, x) => s + x.S, 0) * k * k * 1e-6,
      cma: ppal.cma * k,
      neutro: np * k,
      objetivo: (np - hipotesis.margen * ppal.cma) * k,
    };
  }
  // La misma ley longitudinal que Aero.fairing, con t entre -1 y 1.
  const radioFuselaje = (t) =>
    t < -0.57
      ? sqrt(max(0, 1 - ((t + 0.57) / 0.43) ** 2))
      : t > 0.42
        ? sqrt(max(0, 1 - ((t - 0.42) / 0.58) ** 2))
        : 1;
  const redondo = (x, n = 1) => +x.toFixed(n);
  function calcular(id) {
    const m = modelos[id];
    if (!m) return null;
    const k = m.k,
      f = forma(id),
      cab = m.cabina ?? { ...f.fuselaje, y: 0 },
      casco = Cascos[id],
      lista = [];
    const pon = (ref, x, y, z, giro = [0, 0, 0], mas = {}, dentro = false) => {
      const { desde, funcion, reserva, giro: sentido, mastil, medidas, nombre } = mas,
        b = catalogo[ref];
      const e = {
        ref,
        ...b,
        ...(nombre && { nombre }),
        ...(medidas && { medidas }),
        ...(reserva && { origen: est }),
        opciones: { ...(sentido && { giro: sentido }), ...(mastil && { mastil }) },
        x,
        y,
        z,
        giro,
        dentro,
        funcion,
      };
      lista.push(e);
      return e;
    };
    // Motores con su hélice en el plano dibujado.
    for (const p of m.puestos ?? []) {
      const largo = catalogo[m.motor].medidas[2],
        alto = 0.86 * largo,
        eje = p.eje ?? [0, 0, 0],
        d = eje[0] === 90 ? [0, -1, 0] : eje[0] === -90 ? [0, 1, 0] : [0, 0, 1],
        vertical = d[2] === 1 && id !== "DF",
        base = vertical ? [p.x * k, p.y * k, p.z * k] : [p.x, p.y, p.z].map((v, i) => v * k - alto * d[i]);
      pon(m.motor, ...base, eje);
      pon(m.helice, ...base.map((v, i) => v + alto * d[i]), eje, { giro: p.giro });
    }
    for (const [ref, x, y, z, giro, mas, dentro] of m.extra?.() ?? []) {
      const q = [x * k + (mas.dx ?? 0), y * k, z * k];
      if (mas.desde) q[1] += mas.desde * catalogo[ref].medidas[2];
      pon(ref, ...q, giro, mas, dentro);
    }
    // Servos de las superficies móviles, tumbados dentro del ala.
    const movibles = [];
    for (const v of m.mandos)
      for (const s of [-1, 1]) {
        const a = f.alas[v[0]],
          u = v[1] + 0.3 * (v[2] - v[1]),
          [x, y, z] = punto(a, s, u, v[3] < 0.7 ? 0.28 : 0.42);
        pon("SERVO", x * k - 12, y * k, z * k, [0, 90, 0], {
          nombre: `Servo · ${v[4][0].toLowerCase() + v[4].slice(1)} ${s > 0 ? "izquierdo" : "derecho"}`,
          funcion: s > 0 ? v[5] : v[6],
        });
        movibles.push({ nombre: `${v[4]} ${s > 0 ? "izquierdo" : "derecho"}`, def: v, s });
      }
    // Bandeja central: batería debajo, electrónica encima.
    const bat = catalogo[m.bateria],
      [bw, bl, bh] = bat.medidas,
      { l, w, h, z: z0 = 0 } = cab,
      pared = hipotesis.pared + 1.5,
      alto = bh + 1 + 2.5 + 3 + 13,
      zb = m.bateriaZ ? m.bateriaZ * k - bh : z0 * k - alto / 2,
      zt = m.bandeja ? m.bandeja.z * k : zb + bh + 1;
    const semi = (z) => (w * k - pared) * sqrt(max(0, 1 - ((z - z0 * k) / (h * k - pared)) ** 2));
    const amperios = m.empuje
        ? m.empuje[1] * (ensayo[m.empuje[0]]?.at(-1)[3] ?? 70) + (id === "VTOL" ? ensayo["AT2312 8×6"].at(-1)[3] : 0)
        : id === "OR" ? 40 : 100 * m.esc[1],
      reparto = reparte(amperios, m.esc[1]),
      porPlaca = !reparto;
    const electronica = [
      ...(m.imuDetras ? [] : ["GNSS", "IMU1"]),
      "RX",
      ...(m.mandos.length && id !== "DF" ? ["ASPD"] : []),
      "FC",
      ...(reparto ? [reparto.ref] : []),
      ...Array(m.esc[1]).fill(m.esc[0]),
      ...(m.imuDetras ? ["GNSS", "IMU1"] : []),
    ];
    const ancho = min(2 * semi(zt + 18) - 4, 2 * semi(zt) - 2, m.bandeja?.ancho ?? m.anchoMax ?? 150),
      renglones = [];
    // Con poco largo, la controladora va sobre la placa de distribución.
    const apilada = m.apila && reparto ? reparto.ref : null,
      sube = apilada ? catalogo[apilada].medidas[2] + 2 : 0;
    for (const ref of electronica) {
      if (ref === apilada) continue;
      const [cw, cd] = (apilada && ref === "FC" ? [0, 1].map((i) => max(catalogo.FC.medidas[i], catalogo[apilada].medidas[i])) : catalogo[ref].medidas),
        real = ref === "RX" ? cw + 14 : cw + 4,
        fondo = ref === "RX" ? 62 : cd;
      // El primer renglón con hueco, sin estirarlo.
      let r = renglones.find((r) => r.ancho + real <= ancho && (r.fondo >= fondo || r === renglones.at(-1)));
      if (!r) renglones.push((r = { ancho: 0, fondo: 0, items: [] }));
      r.items.push({ ref, x: r.ancho + (ref === "RX" ? cw / 2 + 2 : real / 2) });
      r.ancho += real;
      r.fondo = max(r.fondo, fondo);
    }
    const largo = renglones.reduce((s, r) => s + r.fondo + 3, 5),
      anchoB = min(ancho, max(...renglones.map((r) => r.ancho)) + 4);
    // Radio relativo del fuselaje en y.
    const radio = (y) => {
      const t = (y / k - cab.y) / l;
      if (Math.abs(t) >= 1) return 0;
      if (cab.elipsoide) return sqrt(1 - t * t) * (1 - 0.29 * t);
      return radioFuselaje(t);
    };
    const cabe = (y, d, w2, z1, z2) =>
      (!m.desde || y - d / 2 > m.desde * k) &&
      [y - d / 2, y + d / 2].every((e) =>
        [z1, z2].every((z) => {
          const q = radio(e);
          return q > 0 && (w2 / (w * k * q - pared)) ** 2 + ((z - z0 * k) / (h * k * q - pared)) ** 2 < 1 && w * k * q > pared && h * k * q > pared;
        }),
      );
    // Posiciones posibles de la bandeja y de la batería, cada milímetro. cajas:
    // [centro en y respecto al conjunto, fondo, semiancho, z inferior, superior].
    const sitios = (...cajas) => {
      const o = [];
      for (let y = (cab.y - l) * k; y <= (cab.y + l) * k; y++)
        if (cajas.every(([dy, d, ...resto]) => cabe(y + dy, d, ...resto))) o.push(y);
      return o;
    };
    let avance = 4 - largo / 2;
    const cajas = renglones.map((r) => {
      const c = [avance + r.fondo / 2, r.fondo, r.ancho / 2 - 1.5, zt, zt + (r.items.some((i) => i.ref === "FC") ? 18.5 + sube : 12.5)];
      avance += r.fondo + 3;
      return c;
    });
    const sitioBat = sitios([0, bl, bw / 2, zb, zb + bh]),
      sitioBan = m.bandeja ? [m.bandeja.y * k] : sitios([0, largo, anchoB / 2, zt, zt + 2.5], ...cajas);
    if (!sitioBat.length || !sitioBan.length) throw Error(id + ": los equipos no caben en el fuselaje");
    // Masas y objetivo del centro de masas.
    const areaDm2 = casco ? casco.area * k * k * 1e-4 : 0,
      estructura =
        areaDm2 * (m.piel ?? hipotesis.piel) +
        (casco?.areaCabina ?? 0) * k * k * 1e-4 * hipotesis.piel,
      gBan = electronica.reduce((s, r) => s + catalogo[r].gramos, 0),
      gPitot = electronica.includes("ASPD") ? catalogo.PITOT.gramos : 0,
      equipos = lista.reduce((s, e) => s + e.gramos, 0) + gBan + gPitot + bat.gramos,
      varios = hipotesis.varios * (equipos + estructura),
      masa = equipos + estructura + varios,
      a = m.tipo === "ala" || m.crucero ? alar(id, k) : null,
      objetivo =
        m.tipo === "globo" ? (casco?.centro ?? 0) * k : m.centro !== undefined ? m.centro * k : a ? a.objetivo : cab.y * k;
    const momento = () =>
      lista.reduce((s, e) => s + e.gramos * centroY(e), 0) + (estructura + varios) * (casco?.y ?? 0) * k;
    // Primero equilibra la batería. La bandeja solo se mueve si hace falta.
    const fijo = momento(),
      medio = (cab.y - (cab.elipsoide ? 0.15 : 0.075) * l) * k,
      acota = (v, l) => max(l[0], min(l.at(-1), v));
    let yc = 0,
      yb = 0,
      mejor = Infinity;
    for (const y of sitioBan) {
      const b = acota((objetivo * masa - fijo - gBan * y) / bat.gramos, sitioBat),
        error = Math.abs((fijo + gBan * y + bat.gramos * b) / masa - objetivo),
        coste = 1000 * max(0, error - 0.5) + Math.abs(y - medio);
      if (coste < mejor) [mejor, yc, yb] = [coste, y, b];
    }
    pon("BANDEJA", 0, yc, zt, [0, 0, 0], { medidas: [redondo(anchoB), redondo(largo), 2.5] }, true);
    let y = yc - largo / 2 + 4;
    for (const r of renglones) {
      for (const i of r.items) {
        pon(i.ref, i.x - r.ancho / 2, y + r.fondo / 2, zt + 2.5 + (i.ref === "FC" ? 3 + sube : 0.5), [0, 0, 0], {}, true);
        if (apilada && i.ref === "FC") pon(apilada, i.x - r.ancho / 2, y + r.fondo / 2, zt + 3, [0, 0, 0], {}, true);
      }
      y += r.fondo + 3;
    }
    // Pitot en la punta del morro, o en el ala si hay hélice delante.
    if (electronica.includes("ASPD")) {
      if (m.pitotAla) {
        const [x, py, pz] = punto(f.alas[0], -1, m.pitotAla, 0);
        pon("PITOT", x * k, py * k - 32, pz * k);
      } else pon("PITOT", 0, -l * k - 32, z0 * k);
    }
    pon(m.bateria, 0, yb, zb, [0, 0, 0], {}, true);
    const cg = momento() / masa;
    // Resultados con unidades explícitas.
    const res = [],
      hallazgos = [],
      pesoN = (masa / 1000) * 9.81;
    const fila = (n, v, nota = "") => res.push([n, v, nota]);
    const n1 = (x, d = 1) => x.toFixed(d).replace(".", ",");
    fila("Masa al despegue", `${n1(masa / 1000, 2)} kg`, `${Math.round(equipos)} g de equipos, ${Math.round(estructura)} g de estructura y ${Math.round(varios)} g de cableado y tornillería`);
    let relacion = null,
      minutos = null;
    if (m.empuje) {
      const [t, n] = m.empuje,
        tabla = ensayo[t],
        tope = tabla ? tabla.at(-1) : [100, 2300, 22.2, 70, null, 1764],
        T = n * tope[1],
        extra = id === "VTOL" ? ensayo["AT2312 8×6"].at(-1)[3] : 0,
        I = n * tope[3] + extra,
        limite = bat.ah * bat.descarga;
      relacion = T / masa;
      fila("Empuje estático máximo", `${n1(T / 1000, 2)} kgf`, tabla ? `${n} × ${tope[1]} gf, tabla del fabricante con 4S` : `${n} × ${tope[1]} gf, dato del vendedor`);
      if (m.tipo !== "globo") fila("Empuje entre peso", n1(relacion, 2));
      fila("Corriente máxima", `${Math.round(I)} A`, `La batería admite ${Math.round(limite)} A continuos según su ficha`);
      if (I > limite) hallazgos.push(`A pleno acelerador harían falta ${Math.round(I)} A y la batería admite ${Math.round(limite)} A. Limitar la corriente o poner dos baterías.`);
      if (m.tipo === "sustentacion") {
        const p = interpola(tabla, masa / n);
        if (!p) hallazgos.push("El empuje no alcanza para sostener la masa.");
        else {
          minutos = (bat.v * bat.ah * hipotesis.util * 60) / (n * p.w);
          fila("Potencia en estacionario", `${Math.round(n * p.w)} W`, `${n1(n * p.a)} A en total${p.extrapolado ? ". Bajo la tabla, extrapolado con exponente 1,5" : ""}`);
          fila("Tiempo en estacionario", `${n1(minutos)} min`, "Sin viento ni reserva, con 80 % de la batería");
        }
        if (relacion < 1.5) hallazgos.push(`Empuje entre peso de ${n1(relacion, 2)}. Por debajo de 1,5 no queda margen para controlar.`);
        if (I > 60) hallazgos.push(`Un solo XT60 no basta para ${Math.round(I)} A. Repartir la energía en ramas o usar un conector mayor.`);
      } else if (m.tipo === "ala") {
        const fl = tabla?.[0];
        if (fl) {
          minutos = (bat.ah * hipotesis.util * 60) / (n * fl[3]);
          fila("Tiempo al 40 % de acelerador", `${n1(minutos)} min`, `${n1(n * fl[3])} A en banco estático. En vuelo cambia`);
        } else {
          minutos = (bat.ah * hipotesis.util * 60) / (n * tope[3]);
          fila("Tiempo a plena potencia", `${n1(minutos)} min`, "Única corriente publicada del ventilador");
        }
        if (I > 60) hallazgos.push(`Un solo XT60 no basta para ${Math.round(I)} A.`);
      }
    }
    if (m.tipo === "rotor") {
      const R = 0.425,
        A1 = PI * R * R;
      let A = A1;
      if (m.discos === 2) {
        const d = (m.distancia * k) / 1000,
          sol = d < 2 * R ? 2 * R * R * Math.acos(d / (2 * R)) - (d / 2) * sqrt(4 * R * R - d * d) : 0;
        A = 2 * A1 - sol;
        fila("Solape de discos", `${Math.round((100 * sol) / A1)} %`, `Ejes a ${Math.round(d * 1000)} mm, rotores de 850 mm`);
      }
      const P = pesoN ** 1.5 / sqrt(2 * hipotesis.aire * A) / hipotesis.figura / hipotesis.motorRotor;
      minutos = (bat.v * bat.ah * hipotesis.util * 60) / P;
      fila("Potencia en estacionario", `${Math.round(P)} W`, "Teoría de cantidad de movimiento, no medición");
      fila("Tiempo en estacionario", `${n1(minutos)} min`, "Sin viento ni reserva, con 80 % de la batería");
    }
    if (m.tipo === "globo" && casco) {
      const m3 = casco.gas * k ** 3 * 1e-9,
        kg = m3 * hipotesis.helio,
        bog = kg * 0.74;
      fila("Volumen de helio", `${n1(m3, 2)} m³`);
      fila("Sustentación neta", `${n1(kg, 2)} kg al nivel del mar`, `Unos ${n1(bog, 2)} kg en Bogotá`);
      fila("Diferencia con la masa", `${n1((kg - masa / 1000) * 1000, 0)} g`, "Positivo sube. Se corrige con lastre");
      if (bog < masa / 1000) hallazgos.push("En Bogotá no flota con este tamaño.");
      relacion = kg / (masa / 1000);
    }
    if (a) {
      const carga = pesoN / a.superficie,
        v = sqrt((2 * carga) / (hipotesis.aire * hipotesis.clmax));
      fila("Superficie alar", `${n1(a.superficie * 100, 1)} dm²`, "Suma de las superficies sustentadoras, en planta");
      fila("Velocidad de pérdida", `${n1(v)} m/s`, "Estimada al nivel del mar");
      if (m.centro !== undefined) {
        const dif = m.centro * k - a.objetivo;
        if (Math.abs(dif) > 0.05 * a.cma)
          hallazgos.push(
            `El centro de los motores de sustentación queda ${Math.round(Math.abs(dif))} mm ${dif > 0 ? "detrás" : "delante"} del centro que pide el ala. ${dif > 0 ? "En crucero sería inestable" : "En crucero cargaría la cola"}. Hay que mover el ala o los motores.`,
          );
      }
    }
    fila("Centro de masas", `y = ${Math.round(cg)} mm`, `Objetivo ${Math.round(objetivo)} mm. Batería en y = ${Math.round(yb)} mm`);
    if (a) fila("Margen estático", `${n1((100 * (a.neutro - cg)) / a.cma)} %`, "De la cuerda media, con punto neutro estimado");
    if (Math.abs(cg - objetivo) > 0.015 * l * 2 * k) {
      const morro = (cab.y - 0.85 * l) * k,
        lastre = (masa * (cg - objetivo)) / (objetivo - morro);
      hallazgos.push(
        `Los equipos no llegan a equilibrar: el centro de masas queda ${Math.round(Math.abs(cg - objetivo))} mm ${cg > objetivo ? "detrás" : "delante"} del objetivo.${lastre > 0 ? ` Harían falta unos ${Math.round(lastre)} g de lastre en el morro.` : ""}`,
      );
    }
    if (reparto) {
      const p = catalogo[reparto.ref];
      fila("Distribución", `${Math.round(amperios)} de ${p.total} A`, `${p.nombre.replace("Distribución ", "")}. Hasta ${Math.round(reparto.porToma)} A por toma, que admite ${p.toma} A continuos`);
    }
    // Brújula junto a la potencia: dato geométrico, no una medida magnética.
    const g = lista.find((e) => e.ref === "GNSS"),
      cerca = min(...lista.filter((e) => /^(ESC|B\d|PDB|FCHUB)/.test(e.ref)).map((e) => hypot(e.x - g.x, e.y - g.y, e.z - g.z)));
    if (cerca < 100) hallazgos.push(`La brújula queda a ${Math.round(cerca)} mm entre centros del equipo de potencia más cercano. Comprobar la interferencia magnética o elevar el GNSS.`);
    hallazgos.push(...m.hallazgos);
    return {
      id,
      k,
      motivo: m.motivo,
      tipo: m.tipo,
      lista,
      movibles,
      capotas: m.capotas ?? [],
      cabina: cab,
      masa,
      masas: { equipos, estructura, varios },
      cg,
      objetivo,
      relacion,
      minutos,
      amperios,
      porPlaca,
      reparto: reparto && { ...reparto, apilada: !!apilada },
      bateria: m.bateria,
      esc: m.esc,
      ala: a,
      resultados: res,
      hallazgos,
      salidas: salidas(id, m, lista),
      dimensiones: casco ? casco.medidas.map((x) => Math.round(x * k)) : null,
    };
  }
  // La controladora admite 90 A continuos y dos variadores. Por encima, la placa
  // de distribución más ligera con un 10 % de margen en total y en cada toma.
  const MARGEN = 1.1;
  function reparte(amperios, n) {
    if (amperios <= 90 && n <= 2) return null;
    const a = amperios / n;
    for (const ref of ["PDBHEX", "FCHUB"]) {
      const p = catalogo[ref],
        porEsc = Math.ceil((a * MARGEN) / p.toma),
        escs = porEsc > 1 ? 1 : Math.min(Math.floor(p.toma / (a * MARGEN)), Math.ceil(n / p.tomas)),
        usadas = porEsc > 1 ? n * porEsc : Math.ceil(n / escs);
      if (amperios * MARGEN <= p.total && usadas <= p.tomas) return { ref, porEsc, escs, usadas, porToma: (a * escs) / porEsc };
    }
    throw Error("Ninguna placa de distribución admite " + amperios + " A");
  }
  // Centro del componente a lo largo de y, según cómo está girado.
  function centroY(e) {
    const h = e.medidas[2];
    if (e.giro[0] === 90) return e.y - h / 2;
    if (e.giro[0] === -90) return e.y + h / 2;
    return e.y;
  }
  // Las salidas de la H743-WING comparten frecuencia por grupos: 1-2, 3-6, 7-10,
  // 11-12 y 13. Los motores de sustentación no se mezclan con servos en un grupo.
  const grupoSalida = (n) => [2, 6, 10, 12, 13].findIndex((x) => n <= x);
  const numera = (o, deMotor, separa) => {
    const inicio = separa && deMotor < o.length ? [2, 6, 10, 12, 13].find((x) => x >= deMotor) + 1 : deMotor + 1;
    return o.map(([n, f], i) => [i < deMotor ? i + 1 : inicio + i - deMotor, n, f]);
  };
  // Salidas de la controladora con la función de ArduPilot, si existe.
  function salidas(id, m, lista) {
    if (m.salidasPropias) return m.salidasPropias.map(([n, f], i) => [i + 1, n, f]);
    const o = [],
      estandar = !["DF", "OR", "AE", "CX"].includes(id);
    if (id === "OR") o.push(["Variador del batido", null]);
    if (id === "CX") o.push(["Variador del rotor superior", null], ["Variador del rotor inferior", null]);
    (m.puestos ?? []).forEach((p, i) => {
      let fn = null;
      if (["TS", "TR", "D18"].includes(id)) fn = p.x > 0 ? 73 : 74;
      else if (["AV", "AF", "L19"].includes(id)) fn = 70;
      else if (p.motor) fn = 32 + p.motor;
      const lado = Math.abs(p.x) < 1 ? "" : p.x > 0 ? " izquierdo" : " derecho",
        largo = Math.abs(p.y) < 1 || !p.motor ? "" : p.y < 0 ? " delantero" : " trasero",
        giro = p.giro > 0 ? "antihorario" : "horario";
      o.push([`Motor${p.motor ? " " + p.motor : ""}${largo}${lado} · ${p.motor && id !== "Y3" && id !== "VTOL" ? `rumbo ${String(rumbo(p.x, p.y)).replace(".", ",")}°, ` : ""}${p.eje?.[0] ? "visto desde la hélice, " : ""}${giro}`, fn]);
    });
    if (m.puestos?.[0].motor) o.sort((a, b) => a[1] - b[1]);
    if (id === "O1") o.push(["Ventilador izquierdo", 73], ["Ventilador derecho", 74]);
    const deMotor = o.length;
    if (id === "VTOL") o.push(["Motor de crucero", 70]);
    for (const e of lista) if (e.ref === "SERVO") o.push([e.nombre, estandar ? (e.funcion ?? null) : null]);
    return numera(o, deMotor, m.tipo === "sustentacion");
  }
  const ids = Object.keys(modelos);
  const api = { ids, modelos, catalogo, ensayo, hipotesis, fuentes: F, grupoSalida, reparte, calcular, forma, movil, interpola, radio: radioFuselaje };
  if (nodo) module.exports = api;
  else root.EquiposFlota = api;
})(typeof window === "undefined" ? globalThis : window);
