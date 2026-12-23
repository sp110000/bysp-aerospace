// Arquitectura de sistemas de las 17 plataformas con motorización prevista.
// Define qué lleva cada una y qué falta. No contiene prestaciones: ninguna
// está dimensionada. D18 y L19 son estudios de forma y quedan fuera.
(function (root) {
  const maqueta =
    "El modelo mide 160 mm y es una maqueta a escala. Hay que fijar masa y tamaño reales antes de elegir equipos.";
  // La F405 V4 del C19 tiene 1 MB de memoria y funciones recortadas. En Copter
  // solo activa cuadricóptero, hexacóptero y octocóptero.
  const h7 =
    "Se propone una controladora con procesador H7 y 2 MB de memoria, para no depender de un firmware recortado.";
  const tri =
    "La F405 V4 del C19 no sirve: su firmware de ArduPilot no activa el tricóptero. Se propone una controladora H7 de 2 MB.";
  const base = "Dos unidades inerciales, barómetro, GNSS con brújula";
  const aire = base + " y sonda de velocidad del aire";
  // motores y servos son cantidades de la arquitectura propuesta.
  const f = (
    motores,
    servos,
    propulsion,
    mandos,
    control,
    sensores,
    falta,
  ) => ({
    motores,
    servos,
    salidas: motores + servos,
    propulsion,
    mandos,
    control,
    sensores,
    falta,
  });
  const multi = (n, clase, falta) =>
    f(
      n,
      0,
      n + " motores eléctricos con hélice fija y un variador por motor",
      "Diferencia de giro entre motores",
      "ArduPilot Copter, FRAME_CLASS " + clase + ". Sirve la F405 V4 del C19.",
      "Una unidad inercial y barómetro en la placa, GNSS con brújula",
      falta,
    );
  const flota = {
    O1: f(
      2,
      2,
      "Dos motores eléctricos en las góndolas laterales",
      "Dos superficies en el arco posterior y empuje diferencial",
      "ArduPilot Plane. " + h7,
      aire,
      "Falta demostrar que la configuración de arcos es estable. " + maqueta,
    ),
    TS: f(
      2,
      2,
      "Dos motores de tracción en el borde de ataque",
      "Dos elevones dentro de la corriente de las hélices",
      "ArduPilot Plane, tailsitter de dos motores. " + h7,
      aire,
      "Hay que simular la transición entre vertical y crucero. " + maqueta,
    ),
    AV: f(
      1,
      2,
      "Un motor propulsor en la popa",
      "Dos elevones",
      "ArduPilot Plane, ala volante. " + h7,
      aire,
      "El centro de masas admite poco margen sin cola. " + maqueta,
    ),
    DF: f(
      2,
      4,
      "Dos ventiladores entubados completos de fabricante",
      "Dos aletas por conducto en la corriente de salida",
      "Mezcla propia por definir. " + h7,
      base,
      "No hay una mezcla estándar para esta disposición. " + maqueta,
    ),
    AF: f(
      1,
      4,
      "Un motor tractor con hélice plegable",
      "Dos alerones y dos timones en V",
      "ArduPilot Plane, cola en V. " + h7,
      aire,
      "Fijar masa, perfil y velocidad de crucero para dimensionar el motor.",
    ),
    VTOL: f(
      5,
      4,
      "Cuatro motores de sustentación y uno de crucero",
      "Dos alerones y dos superficies de cola",
      "ArduPilot QuadPlane. " + h7,
      aire,
      "Los cuatro motores de sustentación son peso muerto en crucero. Falta el balance de masas.",
    ),
    TR: f(
      2,
      5,
      "Dos motores en góndolas basculantes",
      "Dos servos de basculación, dos alerones y un elevador",
      "ArduPilot QuadPlane, bicóptero basculante. " + h7,
      aire,
      "Un atasco de góndola impide aterrizar en vertical. " + maqueta,
    ),
    TW: f(
      4,
      4,
      "Cuatro motores sobre un ala giratoria",
      "Un actuador de ala, dos alerones y un elevador",
      "Ala basculante, por evaluar en ArduPilot QuadPlane. " + h7,
      aire + ", más sensor de ángulo del ala",
      "El actuador del ala es un punto único de fallo. " + maqueta,
    ),
    OR: f(
      1,
      2,
      "Un motor con reducción y biela para batir las alas",
      "Dos servos de cola",
      "Control experimental, sin soporte estándar",
      "Unidad inercial, barómetro y sensor de posición de la biela",
      "La fatiga de la transmisión y la membrana manda sobre el resto. " +
        maqueta,
    ),
    AE: f(
      2,
      2,
      "Dos motores pequeños orientables",
      "Un servo de orientación y otro de timón",
      "ArduPilot Blimp cubre aletas, no esta disposición. Mezcla por definir",
      base + " y presión de la envolvente",
      "El gas, el volumen y la masa deciden si flota. " + maqueta,
    ),
    H1: f(
      2,
      3,
      "Un motor principal con reducción y uno de cola",
      "Tres servos de plato cíclico",
      "ArduPilot Copter, helicóptero. " + h7,
      base + " y revoluciones del rotor",
      "Usar cabeza de rotor y palas de fabricante. Son piezas críticas.",
    ),
    CX: f(
      2,
      2,
      "Dos motores, uno por rotor",
      "Dos servos de plato cíclico inferior",
      "Helicóptero coaxial, mezcla por definir. " + h7,
      base + " y revoluciones de ambos rotores",
      "Comprobar que las palas no se tocan bajo carga. " + maqueta,
    ),
    TA: f(
      1,
      6,
      "Un motor con transmisión que sincroniza ambos rotores",
      "Tres servos por rotor",
      "ArduPilot Copter, helicóptero doble en tándem. " + h7,
      base + " y revoluciones del rotor",
      "Los rotores se solapan: sin sincronización mecánica chocan. " + maqueta,
    ),
    Y3: f(
      3,
      1,
      "Tres motores eléctricos con un variador cada uno",
      "Un servo inclina el motor de cola",
      "ArduPilot Copter, FRAME_CLASS 7. " + tri,
      base,
      "El servo de cola es un punto único de fallo.",
    ),
    X4: multi(4, 1, "Dimensionar motor, hélice y batería con la masa real."),
    X6: multi(
      6,
      2,
      "Seis motores exigen un conector y un cableado mayores que los del C19.",
    ),
    X8: multi(
      8,
      3,
      "Ocho motores exigen repartir la energía en dos ramas y revisar el calor.",
    ),
  };
  const filas = (id) => {
    const s = flota[id];
    return s
      ? [
          ["Propulsión", s.propulsion],
          ["Mandos", s.mandos],
          ["Control", s.control],
          ["Sensores", s.sensores],
          [
            "Salidas de control",
            `${s.salidas} · ${s.motores} de motor y ${s.servos} de servo`,
          ],
          ["Falta", s.falta],
        ]
      : [];
  };
  const api = { flota, filas };
  if (typeof module === "object") module.exports = api;
  else root.SistemasFlota = api;
})(typeof window === "undefined" ? globalThis : window);
