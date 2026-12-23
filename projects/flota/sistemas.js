// Arquitectura de sistemas de las 19 plataformas.
// Define qué lleva cada una y qué falta. Los equipos, el tamaño y el cálculo
// están en equipos.js.
(function (root) {
  const maqueta =
    "El tamaño y los equipos son una propuesta calculada, sin banco ni vuelo.";
  // La F405 V4 del C19 tiene 1 MB de memoria y funciones recortadas. En Copter
  // solo activa cuadricóptero, hexacóptero y octocóptero. Toda la flota propone
  // la misma H743-WING V3.
  const h7 =
    "Controladora propuesta: Matek H743-WING V3, con 2 MB de memoria y sin firmware recortado.";
  const tri =
    "La F405 V4 del C19 no sirve: su firmware de ArduPilot no activa el tricóptero. " +
    h7;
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
      "ArduPilot Copter, FRAME_CLASS " + clase + ". " + h7,
      base,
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
      "Dos motores con hélice de 10 pulgadas, cada una en su conducto",
      "Dos aletas por conducto en la corriente de salida",
      "Mezcla propia por definir. " + h7,
      base,
      "No hay una mezcla estándar para esta disposición. " + maqueta,
    ),
    AF: f(
      1,
      4,
      "Un motor tractor con hélice de 10 pulgadas",
      "Dos alerones y dos timones en V",
      "ArduPilot Plane, cola en V. " + h7,
      aire,
      "Falta la estructura interna del ala. " + maqueta,
    ),
    D18: f(
      2,
      2,
      "Dos motores tractores con hélice de 10 pulgadas",
      "Dos elevones y empuje diferencial",
      "ArduPilot Plane, ala delta. " + h7,
      aire,
      "Falta comprobar el margen estático en simulación. " + maqueta,
    ),
    L19: f(
      1,
      4,
      "Un motor tractor en el morro con hélice de 10 pulgadas",
      "Dos alerones y dos timones en V",
      "ArduPilot Plane, cola en V. " + h7,
      aire,
      "La carga alar es alta y pide una velocidad mayor. " + maqueta,
    ),
    VTOL: f(
      5,
      4,
      "Cuatro motores de sustentación y uno de crucero",
      "Dos alerones y dos timones en V",
      "ArduPilot QuadPlane. " + h7,
      aire,
      "Los cuatro motores de sustentación son peso muerto en crucero. Falta el balance de masas.",
    ),
    TR: f(
      2,
      6,
      "Dos motores en góndolas basculantes",
      "Dos servos de basculación, dos alerones y dos timones en V",
      "ArduPilot QuadPlane, bicóptero basculante. " + h7,
      aire,
      "Un atasco de góndola impide aterrizar en vertical. " + maqueta,
    ),
    TW: f(
      4,
      5,
      "Cuatro motores sobre un ala giratoria",
      "Un actuador de ala, dos alerones y dos timones en V",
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
      1,
      4,
      "Un motor con reducción que mueve el rotor principal y el de cola",
      "Tres servos de plato cíclico y uno de paso de cola",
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
    X4: multi(4, 1, "Calcular los brazos con la masa real."),
    X6: multi(
      6,
      2,
      "La silueta tiene un motor al frente: FRAME_TYPE 0. Seis motores exigen un conector y un cableado mayores que los del C19.",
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
