// Programa de sensores inerciales Toysco. Estado real de cada etapa.
(function (root) {
  const F = {
    icm: "https://invensense.tdk.com/products/icm-42688-p/",
    hwdef: "https://github.com/ArduPilot/ardupilot/blob/master/libraries/AP_HAL_ChibiOS/hwdef/MatekH743/hwdef.dat",
    mumps: "https://www.cmc.ca/poly-mems-multi-user/",
    europractice: "https://europractice-ic.com/schedules-prices-2025/",
  };
  const etapas = [
    { id: "S0", nombre: "Sensor comercial", estado: "En el diseño", hecho: "Las dos unidades inerciales de la H743-WING en las 19 aeronaves.", falta: "Comprar una controladora y medir su ruido con esta herramienta." },
    { id: "S1", nombre: "Placa Toysco con chip comercial", estado: "Circuito dibujado", hecho: "Esquema y circuito impreso de 20 × 20 mm en KiCad, con reglas de diseño sin errores y archivos de fabricación.", falta: "Revisión por una persona, fabricar, soldar y medir." },
    { id: "S2", nombre: "Calibración propia", estado: "Preparado", hecho: "Programa de seis posiciones, giro conocido y ruido de Allan. Cubo de calibración para imprimir.", falta: "Una mesa giratoria de velocidad conocida y registros reales." },
    { id: "S3", nombre: "Acelerómetro Toysco", estado: "Cálculo inicial", hecho: "Calculadora de masa, muelle, capacidad y ruido.", falta: "Elementos finitos, máscaras, obleas compartidas y circuito de lectura." },
    { id: "S4", nombre: "Giroscopio Toysco", estado: "Cálculo inicial", hecho: "Calculadora de excitación, lectura y ruido.", falta: "Primero cerrar S3. Necesita encapsulado al vacío y control de amplitud." },
    { id: "S5", nombre: "IMU Toysco completa", estado: "Sin empezar", hecho: "Trama de datos definida, la misma para S1 y S5.", falta: "Unir S3 y S4, y ensayar temperatura, vibración y golpe." },
  ];
  // Valores típicos de la ficha DS-000347. Sirven de meta para S3 y S4.
  const referencia = [
    ["Ruido del giroscopio", "0,0028 °/s/√Hz"],
    ["Ruido del acelerómetro", "70 µg/√Hz"],
    ["Error de escala", "±0,5 %"],
    ["Sesgo inicial del giroscopio", "±0,5 °/s"],
    ["Sesgo inicial del acelerómetro", "±20 mg"],
    ["Rango", "±2000 °/s y ±16 g"],
  ];
  // Patillas de la tabla 9 de la ficha DS-000347.
  const red = [
    ["U1", "1", "AP_SDO", "MISO"],
    ["U1", "2", "RESV", "GND"],
    ["U1", "3", "RESV", "GND"],
    ["U1", "4", "INT1", "INT"],
    ["U1", "5", "VDDIO", "3V3"],
    ["U1", "6", "GND", "GND"],
    ["U1", "7", "RESV", "GND"],
    ["U1", "8", "VDD", "3V3"],
    ["U1", "9", "INT2 / FSYNC / CLKIN", "SYNC"],
    ["U1", "10", "RESV", "GND"],
    ["U1", "11", "RESV", "GND"],
    ["U1", "12", "AP_CS", "CS"],
    ["U1", "13", "AP_SCLK", "SCK"],
    ["U1", "14", "AP_SDI", "MOSI"],
    ["C1", "1", "0,1 µF en VDD", "3V3"],
    ["C1", "2", "", "GND"],
    ["C2", "1", "2,2 µF en VDD", "3V3"],
    ["C2", "2", "", "GND"],
    ["C3", "1", "10 nF en VDDIO", "3V3"],
    ["C3", "2", "", "GND"],
    ["R1", "1", "10 kΩ, mantiene CS en alto", "3V3"],
    ["R1", "2", "", "CS"],
    ["R2", "1", "10 kΩ, SYNC a tierra sin uso", "SYNC"],
    ["R2", "2", "", "GND"],
    ["J1", "1", "Conector", "3V3"],
    ["J1", "2", "Conector", "CS"],
    ["J1", "3", "Conector", "SCK"],
    ["J1", "4", "Conector", "MOSI"],
    ["J1", "5", "Conector", "MISO"],
    ["J1", "6", "Conector", "INT"],
    ["J1", "7", "Conector", "SYNC"],
    ["J1", "8", "Conector", "GND"],
    ["J1", "MP", "Fijación del conector", "GND"],
  ];
  const materiales = [
    ["U1", "TDK ICM-42688-P, LGA-14 de 2,5 × 3 × 0,91 mm", 1],
    ["C1", "Condensador X7R 0603 de 0,1 µF", 1],
    ["C2", "Condensador X7R 0603 de 2,2 µF", 1],
    ["C3", "Condensador X7R 0603 de 10 nF", 1],
    ["R1, R2", "Resistencia 0603 de 10 kΩ", 2],
    ["J1", "Conector JST SM08B-SRSS-TB, 8 pines, paso de 1 mm", 1],
  ];
  // El controlador del chip ya existe en ArduPilot. Estas líneas son una
  // propuesta sin compilar para una copia del hwdef de la MatekH743.
  const hwdef = [
    "# Chip boca arriba con X al morro y Z hacia arriba: ArduPilot pide media vuelta de alabeo.",
    "# IMU Toysco en el puerto SPI3 externo. Propuesta sin compilar ni probar.",
    "SPIDEV toysco_imu SPI3 DEVID2 EXT_CS2 MODE3 2*MHZ 16*MHZ",
    "IMU Invensensev3 SPI:toysco_imu ROTATION_ROLL_180",
  ].join("\n");
  const montaje = [
    "Revisar el diseño con una persona de electrónica antes de pedir la placa.",
    "Soldar U1 por reflujo con plantilla. El punto del chip coincide con el triángulo de la placa, abajo a la izquierda de U1.",
    "Soldar C1, C2, C3, R1, R2 y el conector J1.",
    "Sin conectar nada, medir que no haya corto entre 3V3 (1) y GND (8).",
    "Alimentar con 3,3 V y corriente limitada. No usar 5 V: el chip admite hasta 3,6 V.",
    "Conectar cada pin de J1 a la señal del mismo nombre en SPI3, con CS a CS2. SYNC e INT quedan libres. Cable corto.",
    "Fijar con tornillos M2 de cabeza de hasta 3,8 mm, sin doblar la placa, y la flecha X hacia el morro.",
    "Compilar ArduPilot con las líneas propuestas y comprobar cada eje con el cubo. Para desarmar, quitar la energía, el cable y los tornillos.",
  ];
  const trama = [
    ["0", "2", "Inicio", "0xB5 0x1D"],
    ["2", "1", "Versión", "1"],
    ["3", "1", "Sensor", "1 comercial, 2 Toysco"],
    ["4", "2", "Número de serie de la trama", "Entero sin signo"],
    ["6", "4", "Tiempo", "µs"],
    ["10", "12", "Giro X, Y, Z", "Entero de 32 bits, millonésimas de °/s"],
    ["22", "12", "Aceleración X, Y, Z", "Entero de 32 bits, µg"],
    ["34", "2", "Temperatura", "Centésimas de °C"],
    ["36", "2", "Estado", "Bits: 0 saturado, 1 calibrado, 2 fallo"],
    ["38", "2", "CRC-16 CCITT", "Bytes 0 a 37"],
  ];
  // Cubo de 60 mm. La placa va en un hueco con salida lateral para el cable, de
  // modo que las seis caras apoyan. Un solo sólido cerrado.
  function cubo(B) {
    const { extrude, disk, move } = B,
      z = 48,
      agujeros = [-7.4, 7.4].flatMap((x) => [-7.4, 7.4].map((y) => disk(0.9, x, y, 16))),
      base = [[-30, -30], [30, -30], [30, 30], [7, 30], [-7, 30], [-30, 30]],
      marco = [[-30, -30], [30, -30], [30, 30], [7, 30], [7, 12], [12, 12], [12, -12], [-12, -12], [-12, 12], [-7, 12], [-7, 30], [-30, 30]],
      fondo = [[7, 30], [-7, 30], [-7, 12], [-12, 12], [-12, -12], [12, -12], [12, 12], [7, 12]],
      junta = (t) => t.every((p) => p[2] === z);
    return [
      ...extrude(base, z, agujeros).filter((t) => !junta(t)),
      ...move(extrude(marco, 60 - z), 0, 0, z).filter((t) => !junta(t)),
      ...extrude(fondo, z, agujeros).filter(junta),
    ];
  }
  const api = { etapas, referencia, red, materiales, hwdef, montaje, trama, cubo, fuentes: F };
  if (typeof module === "object") module.exports = api;
  else root.SensoresToysco = api;
})(typeof window === "undefined" ? globalThis : window);
