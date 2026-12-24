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
    revision: "E",
    fecha: "2026-12-23",
    titulo: "C19 · Inspección y cartografía",
    alcance: "Prototipo en desarrollo. Sin ensayos de vuelo registrados.",
    unidades: "mm",
    ejes: "Origen en el centro de la cara inferior de los brazos. −Y nariz, +Y cola, +Z arriba.",
    parametros: {
      diametroMotores: 310,
      pata: 55,
      helicePulgadas: 5.1,
      placa: 3,
      brazo: 9,
      // Dos nervios sobre el brazo. El canal entre ellos guía los cables.
      nervio: { desde: 69, hastaMotor: 16, ancho: 3, y: 9, alto: 8 },
      gnss: { x: 22.5, y: 69, centro: 88, torre: 50, placa: 3 },
      taladro: 3.4,
      angulos: [45, 135, 225, 315],
      unionInterior: 43,
      unionExterior: 56,
      carenado: {
        semilargo: 72,
        semiancho: 32,
        alto: 45,
        pared: 2,
        // Fracción del semilargo donde empiezan los casquetes elípticos.
        nariz: 0.57,
        cola: 0.42,
        oreja: { x: 39, y: 10, espesor: 2.5, x0: 29, x1: 44, largo: 32 },
        entradas: { y: [34, 40, 46], ancho: 28, paso: 2.6, z: 23 },
        // Alivio para arandela Ø7 y tuerca M3 en las cuatro uniones interiores.
        alivio: { radio: 4.5, alto: 8 },
        // Cuatro pasos bajos para los cables de motor, junto a los alivios.
        pasoCable: { x: [27, 34], y: [18, 29], alto: 5 },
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
    // Delante de las entradas de aire. Fracción de la longitud del carenado.
    acabado: { rotuloTransversal: 0.703 },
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
      "GNSS máximo": {
        size: [25, 25, 13],
        origen: "estimacion",
        nota: "El vendedor del AN122 no publica medidas. Reserva para el módulo comparable más grande encontrado, de 25 × 25 mm.",
      },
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
        "TOYSCO-C19-C01",
        "T-Motor Velox V2 V2207 1750KV 6S",
        4,
        75000,
        "Solo 3 publicados. Confirmar base M3 16 × 16, rosca y eje",
        "https://www.jj-hobbies.com/producto/motor-t-motor-v2207-1750kv-6s/",
        { fabricante: "T-Motor" },
      ),
      compra(
        "TOYSCO-C19-C02",
        "SpeedyBee F405 V4 + BLS 55A 4 en 1",
        1,
        565250,
        "Bajo pedido 8–15 días. Revisar aisladores y conectores",
        jj + "categoria-producto/electronica/controladoras-de-vuelo-y-esc",
        { fabricante: "SpeedyBee" },
      ),
      compra(
        "TOYSCO-C19-C03",
        "Ovonic 6S 1300 mAh 130C XT60",
        1,
        105500,
        "Confirmar dimensiones con salida de cables",
        md + "bateria-ovonic-6s-1300mah-130c/",
        { fabricante: "Ovonic" },
      ),
      compra(
        "TOYSCO-C19-C04",
        "RadioMaster RP4TD ELRS 2.4 GHz",
        1,
        154700,
        "Falta retención y paso de antenas",
        jj + "producto/receptor-de-diversidad-radiomaster-rp4td-elrs-de-24-ghz",
        { fabricante: "RadioMaster" },
      ),
      compra(
        "TOYSCO-C19-C05",
        "Gemfan Vanover 5136 juego de 4",
        1,
        16660,
        "Verificar cubo, eje, sentidos y carga en banco",
        jj + "categoria-producto/fpv/helices",
        { fabricante: "Gemfan" },
      ),
      compra(
        "TOYSCO-C19-C06",
        "GNSS Quescan AN122 Mini",
        1,
        75000,
        "Va en la plataforma 08 con dos bridas. Falta medir la placa completa",
        md + "gps-m10-an122-mini-quescan/",
        { fabricante: "Quescan" },
      ),
      compra(
        "TOYSCO-C19-C07",
        "Tierra · RadioMaster Pocket ELRS 2.4 GHz",
        1,
        523600,
        "Preventa. Faltan celdas",
        jj +
          "producto/radio-control-radiomaster-pocket-elrs-2-4ghz-transparente",
        { fabricante: "RadioMaster" },
      ),
      compra(
        "TOYSCO-C19-C08",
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
        "TOYSCO-C19-C09",
        "Cinta de sujeción",
        2,
        "Ancho máximo 14 mm · ranuras de 4 mm",
      ],
      [
        "TOYSCO-C19-C10",
        "Almohadilla de batería",
        1,
        "6 mm de referencia · aislar de la tornillería",
      ],
      [
        "TOYSCO-C19-C11",
        "Juego de cableado y conectores",
        1,
        "Verificar polaridad, corriente y recorrido",
      ],
      [
        "TOYSCO-C19-C12",
        "Tornillo de motor M3",
        16,
        "Brazo de 9 mm + rosca admitida por el fabricante",
      ],
      [
        "TOYSCO-C19-C13",
        "Tornillo M3 interior",
        4,
        "Espesor a sujetar 15 mm + arandelas y tuerca",
      ],
      [
        "TOYSCO-C19-C14",
        "Tornillo M3 exterior",
        4,
        "Espesor a sujetar 70 mm + arandelas y tuerca. Longitud poco habitual en M3. Confirmar que existe proveedor antes de fijar el diseño. Cabeza por debajo y tuerca arriba.",
      ],
      [
        "TOYSCO-C19-C15",
        "Tuerca autoblocante M3",
        8,
        "Uniones de brazo. Extremos salientes hacia arriba",
      ],
      ["TOYSCO-C19-C16", "Arandela M3", 16, "Dos por unión de brazo"],
      [
        "TOYSCO-C19-C17",
        "Separadores y aisladores para torre",
        4,
        "Confirmar altura real y paso M3 en aisladores de 4 mm",
      ],
      [
        "TOYSCO-C19-C18",
        "Fijación M3 del marco y retención aislada",
        2,
        "Tornillo, tuerca y dos arandelas por juego",
      ],
      [
        "TOYSCO-C19-C19",
        "Celdas 18650 para emisora",
        2,
        "Confirmar modelo admitido",
      ],
      [
        "TOYSCO-C19-C20",
        "Cámara y almacenamiento",
        1,
        "Volumen ilustrativo. Pendientes óptica, sincronización, fijación y calibración",
      ],
      [
        "TOYSCO-C19-C21",
        "Fijaciones carenado y adaptador",
        8,
        "Tornillo, tuerca y dos arandelas por juego. Confirmar longitud y acceso",
      ],
      [
        "TOYSCO-C19-C22",
        "Fijación M3 de las torres del GNSS",
        2,
        "Espesor a sujetar 56 mm. Tornillo o varilla roscada M3, tuerca y dos arandelas por juego",
      ],
      [
        "TOYSCO-C19-C23",
        "Brida de nailon para el GNSS",
        2,
        "Ancho máximo 2,5 mm. Sin partes metálicas junto a la brújula",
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
        "M2 · Los sólidos STEP existen y coinciden con los STL. El responsable del proyecto aprobó el modelo como provisional el 23 dic 2026, sin revisarlo en CAD. Esa revisión sigue pendiente.",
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
        commit: "3da9ad8",
        cambio:
          "Cuatro alivios en la base del carenado. En B, las tuercas y arandelas de las uniones interiores invadían la pared unos 51 mm³ cada una e impedían asentar la cubierta. Tornillería incluida en el control de interferencias.",
      },
      {
        revision: "D",
        fecha: "2026-12-23",
        commit: "693f0bf",
        cambio:
          "El carenado se obtiene del sólido exacto y deja de tener facetas gruesas. Cambia el STL 05 en menos de 0,13 mm. Acabado de acero, cóndor y bandera de Colombia en el visor y en la guía de pintura.",
      },
      {
        revision: "E",
        fecha: "2026-12-23",
        cambio:
          "Brazo de 9 mm con dos nervios y canal de cables. Cuatro pasos de cable en el carenado: en D la pared cerraba el camino al variador. Plataforma y dos torres para el GNSS. Los brazos de D no son compatibles. Para girar motores con carga, el brazo debe imprimirse en PC Blend.",
      },
    ],
  };
  // Todo lo que depende de los parámetros. Coordenadas de pieza con apoyo en Z = 0.
  // taladros: [x, y, radio]. calados: [ancho, largo, x, y, chaflán de esquina].
  // poses: [x, y, z, giro en radianes, separación en el despiece].
  function derivar(P) {
    const giros = P.angulos.map((g) => (g * Math.PI) / 180);
    const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    const m3 = P.taladro / 2,
      G = P.gnss,
      mastil = P.diametroMotores / 2,
      cima = P.brazo + P.placa,
      adaptador = 3;
    const par = (x, ys) => ys.flatMap((y) => [-x, x].map((u) => [u, y, m3]));
    const brazos = giros.flatMap((a) =>
      [P.unionInterior, P.unionExterior].map((r) => [...polar(a, r), m3]),
    );
    const placa = [
      [-50, -44],
      [-23, -78],
      [23, -78],
      [50, -44],
      [50, 44],
      [22, 76],
      [-22, 76],
      [-50, 44],
    ];
    const grafito = "#34455f",
      blanco = "#eef3fa",
      rojo = "#ca1036";
    const piezas = [
      {
        id: "01",
        nombre: "Quilla y soporte de cámara",
        color: grafito,
        contorno: placa,
        alto: P.placa,
        taladros: [...brazos, ...par(12, [-66, -42])],
        calados: [-1, 1].flatMap((s) =>
          [-11, 11].map((y) => [4, 15, s * 24, y, 0.75]),
        ),
        poses: [[0, 0, -P.placa, 0, -1]],
      },
      {
        id: "02",
        nombre: "Brazo C19",
        color: blanco,
        contorno: [
          [32, -8],
          [35, -11],
          [mastil - 21, -11],
          [mastil - 12, -16],
          [mastil + 10, -16],
          [mastil + 17, -9],
          [mastil + 17, 9],
          [mastil + 10, 16],
          [mastil - 12, 16],
          [mastil - 21, 11],
          [35, 11],
          [32, 8],
        ],
        alto: P.brazo,
        refuerzos: [-1, 1].map((s) => {
          const N = P.nervio,
            fin = mastil - N.hastaMotor;
          return [fin - N.desde, N.ancho, (fin + N.desde) / 2, s * N.y];
        }),
        altoRefuerzo: P.nervio.alto,
        taladros: [
          [P.unionInterior, 0, m3],
          [P.unionExterior, 0, m3],
          [mastil, 0, 3.6],
          ...[-8, 8].flatMap((y) =>
            [mastil - 8, mastil + 8].map((x) => [x, y, m3]),
          ),
        ],
        poses: giros.map((a) => [0, 0, 0, a, 0]),
      },
      {
        id: "03",
        nombre: "Puente superior",
        color: "#a5b2bf",
        contorno: placa,
        alto: P.placa,
        taladros: [
          ...brazos,
          ...par(15.25, [-15.25, 15.25]),
          ...par(17, [39]),
          ...par(G.x, [G.y]),
          ...par(P.carenado.oreja.x, [-P.carenado.oreja.y, P.carenado.oreja.y]),
          [0, 0, 6.5],
        ],
        poses: [[0, 0, P.brazo, 0, 1]],
      },
      {
        id: "04",
        nombre: "Pata",
        color: grafito,
        cilindro: 7,
        alto: P.pata,
        taladros: [[0, 0, m3]],
        poses: giros.map((a) => [
          ...polar(a, P.unionExterior),
          -P.placa - P.pata,
          0,
          -2,
        ]),
      },
      {
        id: "05",
        nombre: "Carenado Colombia",
        color: blanco,
        carenado: true,
        poses: [[0, 0, cima, 0, 3.2]],
      },
      {
        id: "06",
        nombre: "Adaptador óptico de banco",
        color: rojo,
        rectangulo: [38, 36, 0, 0, 4],
        alto: adaptador,
        taladros: [...par(12, [-12, 12]), [0, 0, 8]],
        calados: [-1, 1].map((s) => [3, 14, s * 13, 0, 0.6]),
        poses: [[0, -54, -P.placa - adaptador, 0, -1.8]],
      },
      {
        id: "07",
        nombre: "Marco del receptor RP4TD",
        color: rojo,
        rectangulo: [41, 22, 0, 0, 2],
        alto: 3,
        ventana: [24.5, 17.2, 0, 0, 0],
        taladros: par(17, [0]),
        poses: [[0, 39, cima, 0, 1.6]],
      },
      {
        id: "08",
        nombre: "Plataforma del GNSS",
        color: "#a5b2bf",
        // Rodea la cola del carenado para poder retirarlo sin desmontarla.
        contorno: [
          [-27, -19],
          [-18, -19],
          [-18, -10.5],
          [18, -10.5],
          [18, -19],
          [27, -19],
          [27, -9],
          [19, -1],
          [19, 18.5],
          [-19, 18.5],
          [-19, -1],
          [-27, -9],
        ].map(([x, y]) => [x, y + G.centro - 4]),
        alto: G.placa,
        taladros: par(G.x, [G.y]),
        calados: [-1, 1].map((s) => [2.5, 12, s * 15, G.centro, 0.5]),
        poses: [[0, 0, cima + G.torre, 0, 5]],
      },
      {
        id: "09",
        nombre: "Torre del GNSS",
        color: grafito,
        cilindro: 4,
        alto: G.torre,
        taladros: [[0, 0, m3]],
        poses: [-1, 1].map((s) => [s * G.x, G.y, cima, 0, 3]),
      },
    ];
    // zs y zi son las caras de apoyo superior e inferior del paquete unido.
    const uniones = [
      {
        id: "U1",
        nombre: "Unión interior de brazo",
        polar: P.unionInterior,
        zs: cima,
        zi: -P.placa,
      },
      {
        id: "U2",
        nombre: "Unión exterior y pata",
        polar: P.unionExterior,
        zs: cima,
        zi: -P.placa - P.pata,
      },
      {
        id: "U3",
        nombre: "Orejas del carenado",
        xy: [P.carenado.oreja.x, P.carenado.oreja.y],
        y0: 0,
        zs: cima + P.carenado.oreja.espesor,
        zi: P.brazo,
      },
      {
        id: "U4",
        nombre: "Adaptador óptico",
        xy: [12, 12],
        y0: -54,
        zs: 0,
        zi: -P.placa - adaptador,
      },
      {
        id: "U5",
        nombre: "Marco del receptor",
        xy: [17, 0],
        y0: 39,
        zs: cima + 3,
        zi: P.brazo,
      },
      {
        id: "U6",
        nombre: "Torres del GNSS",
        xy: [G.x, 0],
        y0: G.y,
        zs: cima + G.torre + G.placa,
        zi: P.brazo,
      },
    ];
    // Volúmenes comerciales montados. Las medidas están en `volumenes`.
    // separacion es el desplazamiento en el despiece.
    const enMotores = (z) => giros.map((a) => [...polar(a, mastil), z]);
    const aislante = registro.volumenes.Aislante.size[2],
      bateria = registro.volumenes["Ovonic máximo"].size[2],
      motor = registro.volumenes.V2207.size[2],
      bajoAdaptador = -P.placa - adaptador;
    const montaje = [
      {
        volumen: "ESC",
        forma: "torre",
        color: "#354057",
        separacion: 2,
        posiciones: [[0, 0, cima + 3]],
      },
      {
        volumen: "FC",
        forma: "torre",
        color: "#118375",
        separacion: 2.6,
        posiciones: [[0, 0, cima + 14]],
      },
      {
        volumen: "RP4TD",
        forma: "caja",
        color: "#19685e",
        separacion: 2.3,
        posiciones: [[0, 39, cima]],
      },
      {
        volumen: "GNSS máximo",
        forma: "caja",
        color: "#c98a1b",
        separacion: 6,
        posiciones: [[0, G.centro, cima + G.torre + G.placa]],
      },
      {
        volumen: "Ovonic máximo",
        forma: "caja",
        color: "#242e41",
        separacion: -2,
        posiciones: [[0, 7, -P.placa - aislante - bateria]],
      },
      {
        volumen: "Aislante",
        forma: "caja",
        color: "#c98a1b",
        separacion: -1.3,
        posiciones: [[0, 7, -P.placa - aislante]],
      },
      {
        volumen: "V2207",
        forma: "cilindro",
        color: "#344257",
        separacion: 1,
        posiciones: enMotores(P.brazo),
      },
      {
        volumen: "Barrido nominal",
        forma: "aro",
        medidas: [P.helicePulgadas * 25.4, P.helicePulgadas * 25.4, 0.6],
        color: "#c91e42",
        separacion: 1.6,
        posiciones: enMotores(P.brazo + motor),
      },
      {
        volumen: "Cámara provisional",
        forma: "caja",
        medidas: [21, 22, 15],
        color: "#c98a1b",
        separacion: -2.5,
        posiciones: [[0, -54, bajoAdaptador - 15]],
      },
      {
        volumen: "Cámara provisional",
        forma: "cilindro",
        medidas: [14, 14, 6],
        lados: 24,
        color: "#8a5c0d",
        separacion: -2.5,
        posiciones: [[0, -54, bajoAdaptador - 21]],
      },
    ];
    // Mazo plano de tres cables 20 AWG de un motor. Eje inferior del mazo en el
    // primer cuadrante; los otros son simétricos. Rodea la tuerca exterior.
    const enBrazo = (r, z) => [r * Math.SQRT1_2, r * Math.SQRT1_2, z],
      apoyo = 0.2;
    const cable = {
      radio: 2.7,
      alto: 1.8,
      origen: "estimacion",
      ruta: [
        enBrazo(mastil - P.nervio.hastaMotor - 1, P.brazo + apoyo),
        enBrazo(P.nervio.desde + 6, P.brazo + apoyo),
        enBrazo(P.nervio.desde + 1, cima + apoyo),
        [47, 36, cima + apoyo],
        [34, 23, cima + apoyo],
        [24, 23, cima + apoyo],
      ],
    };
    // Centros XY de una unión, en el orden de los cuadrantes.
    const puntos = (u) =>
      u.polar
        ? giros.map((a) => polar(a, u.polar))
        : [-1, 1].flatMap((s) =>
            (u.xy[1] ? [-1, 1] : [0]).map((k) => [
              s * u.xy[0],
              u.y0 + k * u.xy[1],
            ]),
          );
    return { parametros: P, piezas, uniones, montaje, cable, puntos };
  }
  // Variante con otros parámetros. Sirve para comprobar la propagación.
  registro.con = (cambios) => ({
    ...registro,
    ...derivar({ ...registro.parametros, ...cambios }),
  });
  Object.assign(registro, derivar(registro.parametros));
  if (typeof module === "object") module.exports = registro;
  else root.RegistroC19 = registro;
})(typeof window === "undefined" ? globalThis : window);
