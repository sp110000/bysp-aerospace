// Definición maestra del C19. Geometría, visor, inventario, comprobaciones y
// documentación leen de aquí. Longitudes en mm, precios en COP.
(function (root) {
  const consulta = "2026-12-22";
  const jj = "https://jjtronicshop.com/",
    md = "https://www.mdronecolombia.com/product/";
  // Origen de una dimensión: plano | fabricante | medicion | estimacion.
  const manualTorre =
    "https://www.speedybee.com/speedybee-f405-v4-bls-55a-30x30-fc-esc-stack/";
  const compra = (id, articulo, cantidad, unitario, nota, url, extra = {}) => ({
    id,
    articulo,
    cantidad,
    unitario,
    nota,
    url,
    clase: "COMPRAR",
    fecha: consulta,
    // Datos que el proveedor no ha confirmado. null se imprime como "Sin dato".
    iva: null,
    transporte: null,
    paisFabricacion: null,
    ...extra,
  });
  const registro = {
    codigo: "C19",
    revision: "C",
    fecha: "2026-12-23",
    titulo: "C19 · Inspección y cartografía",
    alcance: "Montaje en seco. Sin validación de vuelo.",
    unidades: "mm",
    ejes: "Origen en el centro de la cara inferior de los brazos. −Y nariz, +Y cola, +Z arriba.",
    parametros: {
      diametroMotores: 310,
      pata: 55,
      helicePulgadas: 5.1,
      placa: 3,
      brazo: 7,
      taladro: 3.4,
      angulos: [45, 135, 225, 315],
      unionInterior: 43,
      unionExterior: 56,
      carenado: {
        semilargo: 72,
        semiancho: 32,
        alto: 45,
        pared: 2,
        oreja: { x: 39, y: 10, espesor: 2.5 },
        // Alivio para arandela Ø7 y tuerca M3 en las cuatro uniones interiores.
        alivio: { radio: 4.5, alto: 8 },
      },
    },
    // Envolventes nominales. DIN 125 M3: Ø7 × 0,5. DIN 985 M3: 5,5 entre caras × 4.
    // Cabeza cilíndrica M3: Ø5,5 × 3. Pendientes de medir en el lote comprado.
    fijacionM3: {
      arandela: [7, 0.5],
      tuerca: [5.5, 4],
      cabeza: [5.5, 3],
      origen: "fabricante",
      fuente: "DIN 125 y DIN 985, valores nominales de catálogo",
    },
    // zs y zi son las caras de apoyo superior e inferior del paquete unido.
    uniones: [
      {
        id: "U1",
        nombre: "Unión interior de brazo",
        polar: 43,
        zs: 10,
        zi: -3,
      },
      { id: "U2", nombre: "Unión exterior y pata", polar: 56, zs: 10, zi: -58 },
      {
        id: "U3",
        nombre: "Orejas del carenado",
        xy: [39, 10],
        y0: 0,
        zs: 12.5,
        zi: 7,
      },
      {
        id: "U4",
        nombre: "Adaptador óptico",
        xy: [12, 12],
        y0: -54,
        zs: 0,
        zi: -6,
      },
      {
        id: "U5",
        nombre: "Marco del receptor",
        xy: [17, 0],
        y0: 39,
        zs: 13,
        zi: 7,
      },
    ],
    volumenes: {
      ESC: {
        size: [44, 45.6, 8],
        origen: "fabricante",
        fuente: manualTorre,
        nota: "Altura montada publicada como 16,1 y 18,3 mm según la copia del manual. El modelo supone 18,8 mm.",
      },
      FC: {
        size: [39.4, 41.6, 7.8],
        origen: "fabricante",
        fuente: manualTorre,
      },
      RP4TD: {
        size: [23.7, 16.3, 4],
        origen: "fabricante",
        fuente: "Ficha comercial transcrita en la revisión B",
        nota: "Medir conectores y antenas.",
      },
      "Ovonic máximo": {
        size: [42, 80, 38],
        origen: "fabricante",
        fuente: "Nominal 39 × 77 × 35 mm con tolerancia de +3 mm por eje",
        nota: "Medir con funda y salida de cables.",
      },
      V2207: {
        size: [27.5, 27.5, 31.35],
        origen: "fabricante",
        fuente:
          "https://www.getfpv.com/t-motor-velox-v2-v2207-1750kv-1950kv-2550kv-motor.html",
        nota: "La ficha consultada no publica el patrón de fijación 16 × 16. Los vendedores difieren en el eje, 4 o 5 mm.",
      },
      Aislante: { size: [42, 80, 6], origen: "estimacion" },
      "Cámara provisional": { size: [21, 22, 21], origen: "estimacion" },
      "Barrido nominal": { size: [129.54, 129.54, 0.6], origen: "estimacion" },
    },
    // Contactos conocidos que siguen abiertos. Uno nuevo hace fallar el control.
    interferenciasAbiertas: [
      {
        entre: ["U4", "Cámara provisional"],
        motivo:
          "Las arandelas inferiores del adaptador invaden las esquinas del volumen ilustrativo de cámara. Se resuelve al elegir una cámara real.",
      },
    ],
    compras: [
      compra(
        "BYSP-C19-C01",
        "T-Motor Velox V2 V2207 1750KV 6S",
        4,
        75000,
        "Solo 3 publicados. Confirmar base M3 16 × 16, rosca y eje",
        "https://www.jj-hobbies.com/producto/motor-t-motor-v2207-1750kv-6s/",
        { fabricante: "T-Motor" },
      ),
      compra(
        "BYSP-C19-C02",
        "SpeedyBee F405 V4 + BLS 55A 4 en 1",
        1,
        565250,
        "Bajo pedido 8–15 días. Revisar aisladores y conectores",
        jj + "categoria-producto/electronica/controladoras-de-vuelo-y-esc",
        { fabricante: "SpeedyBee" },
      ),
      compra(
        "BYSP-C19-C03",
        "Ovonic 6S 1300 mAh 130C XT60",
        1,
        105500,
        "Confirmar dimensiones con salida de cables",
        md + "bateria-ovonic-6s-1300mah-130c/",
        { fabricante: "Ovonic" },
      ),
      compra(
        "BYSP-C19-C04",
        "RadioMaster RP4TD ELRS 2.4 GHz",
        1,
        154700,
        "Falta retención y paso de antenas",
        jj + "producto/receptor-de-diversidad-radiomaster-rp4td-elrs-de-24-ghz",
        { fabricante: "RadioMaster" },
      ),
      compra(
        "BYSP-C19-C05",
        "Gemfan Vanover 5136 juego de 4",
        1,
        16660,
        "Verificar cubo, eje, sentidos y carga en banco",
        jj + "categoria-producto/fpv/helices",
        { fabricante: "Gemfan" },
      ),
      compra(
        "BYSP-C19-C06",
        "GNSS Quescan AN122 Mini",
        1,
        75000,
        "Sin soporte. Falta medir la placa completa",
        md + "gps-m10-an122-mini-quescan/",
        { fabricante: "Quescan" },
      ),
      compra(
        "BYSP-C19-C07",
        "Tierra · RadioMaster Pocket ELRS 2.4 GHz",
        1,
        523600,
        "Preventa. Faltan celdas",
        jj +
          "producto/radio-control-radiomaster-pocket-elrs-2-4ghz-transparente",
        { fabricante: "RadioMaster" },
      ),
      compra(
        "BYSP-C19-C08",
        "Tierra · HOTA D6 Pro",
        1,
        474810,
        "Bajo pedido. Verificar cables",
        jj + "marca/hota",
        { fabricante: "HOTA" },
      ),
    ],
    // Sin cotización. unitario ausente, nunca cero.
    pendientes: [
      [
        "BYSP-C19-C09",
        "Cinta de sujeción",
        2,
        "Ancho máximo 14 mm · ranuras de 4 mm",
      ],
      [
        "BYSP-C19-C10",
        "Almohadilla de batería",
        1,
        "6 mm de referencia · aislar de la tornillería",
      ],
      [
        "BYSP-C19-C11",
        "Juego de cableado y conectores",
        1,
        "Verificar polaridad, corriente y recorrido",
      ],
      [
        "BYSP-C19-C12",
        "Tornillo de motor M3",
        16,
        "Brazo de 7 mm + rosca admitida por el fabricante",
      ],
      [
        "BYSP-C19-C13",
        "Tornillo M3 interior",
        4,
        "Espesor a sujetar 13 mm + arandelas y tuerca",
      ],
      [
        "BYSP-C19-C14",
        "Tornillo M3 exterior",
        4,
        "Espesor a sujetar 68 mm + arandelas y tuerca. Longitud poco habitual en M3. Confirmar que existe proveedor antes de fijar el diseño. Cabeza por debajo y tuerca arriba.",
      ],
      [
        "BYSP-C19-C15",
        "Tuerca autoblocante M3",
        8,
        "Uniones de brazo. Extremos salientes hacia arriba",
      ],
      ["BYSP-C19-C16", "Arandela M3", 16, "Dos por unión de brazo"],
      [
        "BYSP-C19-C17",
        "Separadores y aisladores para torre",
        4,
        "Confirmar altura real y paso M3 en aisladores de 4 mm",
      ],
      [
        "BYSP-C19-C18",
        "Fijación M3 del marco y retención aislada",
        2,
        "Tornillo, tuerca y dos arandelas por juego",
      ],
      [
        "BYSP-C19-C19",
        "Celdas 18650 para emisora",
        2,
        "Confirmar modelo admitido",
      ],
      [
        "BYSP-C19-C20",
        "Cámara y almacenamiento",
        1,
        "Volumen ilustrativo. Pendientes óptica, sincronización, fijación y calibración",
      ],
      [
        "BYSP-C19-C21",
        "Fijaciones carenado y adaptador",
        8,
        "Tornillo, tuerca y dos arandelas por juego. Confirmar longitud y acceso",
      ],
    ].map(([id, articulo, cantidad, nota]) => ({
      id,
      articulo,
      cantidad,
      nota,
      clase: id.endsWith("C20") ? "INVESTIGAR" : "PENDIENTE DE VALIDACIÓN",
    })),
    // Declarado por el proyecto. core/madurez.js comprueba que la evidencia lo sostiene.
    madurez: {
      declarado: 1,
      evidencia: [
        { nivel: 0, tipo: "concepto", ref: "c19.html", fecha: "2026-12-22" },
        {
          nivel: 1,
          tipo: "prueba-software",
          ref: "tests/paquete.test.cjs",
          fecha: "2026-12-23",
        },
      ],
      bloqueos: [
        "M2 · El carenado se genera por script como malla. Falta un sólido paramétrico con exportación STEP.",
        "M3 · Ninguna dimensión comercial se ha medido sobre una pieza física.",
        "M4 · No hay registro de piezas impresas.",
      ],
    },
    historial: [
      {
        revision: "A",
        fecha: "2026-12-22",
        commit: "304051e",
        cambio: "Prototipo mecánico inicial.",
      },
      {
        revision: "B",
        fecha: "2026-12-22",
        commit: "c36f48f",
        cambio: "Integración dimensional, marco RP4TD e inventario COP.",
      },
      {
        revision: "C",
        fecha: "2026-12-23",
        cambio:
          "Cuatro alivios en la base del carenado. En B, las tuercas y arandelas de las uniones interiores invadían la pared unos 51 mm³ cada una e impedían asentar la cubierta. Tornillería incluida en el control de interferencias.",
      },
    ],
  };
  // Centros XY de una unión, en el orden de los cuadrantes.
  registro.puntos = (u) =>
    u.polar
      ? registro.parametros.angulos.map((g) => {
          const a = (g * Math.PI) / 180;
          return [Math.cos(a) * u.polar, Math.sin(a) * u.polar];
        })
      : [-1, 1].flatMap((s) =>
          (u.xy[1] ? [-1, 1] : [0]).map((k) => [
            s * u.xy[0],
            u.y0 + k * u.xy[1],
          ]),
        );
  if (typeof module === "object") module.exports = registro;
  else root.RegistroC19 = registro;
})(typeof window === "undefined" ? globalThis : window);
