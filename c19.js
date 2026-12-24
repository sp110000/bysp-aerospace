// Cuadricóptero civil. Las medidas compartidas salen del registro
// maestro (projects/c19/registro.js). Coordenadas en mm.
function civilQuad(B, O, skin, R) {
  const P = R.parametros;
  const p = {
    ...B.defaults,
    n: 4,
    name: "C19 · Revisión " + R.revision,
    span: P.diametroMotores,
    leg: P.pata,
    plate: P.placa,
    thick: P.brazo,
    prop: P.helicePulgadas,
  };
  const d = B.design(p);
  d.code = R.codigo;
  d.title = R.titulo;
  const [n, encoded] = skin;
  const buf = Uint8Array.from(atob(encoded), (a) => a.charCodeAt(0)).buffer;
  const v = new Float32Array(buf, 0, n * 3),
    f = new Uint16Array(buf, n * 12);
  const points = Array.from({ length: n }, (_, i) =>
    Array.from(v.slice(3 * i, 3 * i + 3)),
  );
  const cover = Array.from({ length: f.length / 3 }, (_, j) =>
    [0, 1, 2].map((k) => points[f[3 * j + k]]),
  );
  d.items = [];
  function ref(label, f, x, y, z, color, explode = 2) {
    d.items.push({ id: "buy", label, f: B.move(f, x, y, z), color, explode });
  }
  // Volúmenes comerciales, con medidas y posición del registro.
  const formas = {
    caja: ([w, l, h]) => B.extrude(B.rect(w, l), h),
    torre: ([w, l, h]) =>
      B.extrude(
        B.rect(w, l),
        h,
        [-15.25, 15.25].flatMap((x) =>
          [-15.25, 15.25].map((y) => B.disk(2, x, y, 32)),
        ),
      ),
    cilindro: ([w, , h], lados = 64) =>
      B.extrude(B.disk(w / 2, 0, 0, lados), h),
    aro: ([w, , h]) =>
      B.extrude(B.disk(w / 2, 0, 0, 96), h, [B.disk(w / 2 - 2, 0, 0, 96)]),
  };
  for (const t of R.montaje)
    for (const [x, y, z] of t.posiciones)
      ref(
        t.volumen,
        formas[t.forma](t.medidas ?? R.volumenes[t.volumen].size, t.lados),
        x,
        y,
        z,
        t.color,
        t.separacion,
      );
  // Tornillería. Arandela con tuerca arriba y arandela con cabeza abajo.
  const M = R.fijacionM3;
  const ring = (z) =>
    B.move(
      B.extrude(B.disk(M.arandela[0] / 2, 0, 0, 32), M.arandela[1]),
      0,
      0,
      z,
    );
  const nut = B.extrude(
    B.disk(M.tuerca[0] / Math.sqrt(3), 0, 0, 6),
    M.tuerca[1],
  );
  const head = B.extrude(B.disk(M.cabeza[0] / 2, 0, 0, 24), M.cabeza[1]);
  const lift = {
    U1: [2, -2],
    U2: [2, -2.6],
    U3: [3.8, 0.8],
    U4: [0.4, -2.4],
    U5: [2, 0.8],
    U6: [6, 0.8],
  };
  for (const u of R.uniones)
    for (const [x, y] of R.puntos(u))
      for (const [k, f] of [
        [0, [...ring(0), ...B.move(nut, 0, 0, M.arandela[1])]],
        [
          1,
          [
            ...ring(-M.arandela[1]),
            ...B.move(head, 0, 0, -M.arandela[1] - M.cabeza[1]),
          ],
        ],
      ]) {
        ref(
          u.nombre + (k ? " · cabeza" : " · tuerca"),
          f,
          x,
          y,
          k ? u.zi : u.zs,
          "#c4ccd6",
          lift[u.id][k],
        );
        d.items.at(-1).union = u.id;
      }
  // Sólidos de malla de cada pieza. tools/cad_c19.py construye los mismos en STEP.
  function malla(t) {
    if (t.carenado) return cover;
    const foot = t.cilindro,
      fuera = foot ? B.disk(foot) : (t.contorno ?? B.rect(...t.rectangulo)),
      huecos = [
        ...(t.ventana ? [B.rect(...t.ventana)] : []),
        ...t.taladros.map(([x, y, r]) =>
          foot || r !== P.taladro / 2
            ? B.disk(r, x, y, 24, foot ? 0.021 : 0)
            : B.disk(r, x, y, 32, 0.031),
        ),
        ...(t.calados ?? []).map((q) => B.rect(...q)),
      ],
      base = B.extrude(fuera, t.alto, huecos);
    if (!t.refuerzos) return base;
    // Los nervios nacen de la cara superior. Esa cara se triangula con su huella
    // como hueco y cada nervio aporta paredes y tapa, sin caras internas.
    const plano = (z) => (f) => f.every((q) => q[2] === z),
      huellas = t.refuerzos.map((q) => B.rect(...q)),
      cara = B.extrude(fuera, t.alto, [...huecos, ...huellas]);
    return [
      ...base.filter((f) => !plano(t.alto)(f)),
      ...cara.filter(plano(t.alto)),
      ...huellas.flatMap((h) =>
        B.move(
          B.extrude(h, t.altoRefuerzo).filter((f) => !plano(0)(f)),
          0,
          0,
          t.alto,
        ),
      ),
    ];
  }
  d.parts = [];
  for (const t of R.piezas) {
    const f = malla(t),
      volume = B.vol(f);
    d.parts.push({
      id: t.id,
      label: t.nombre,
      f,
      color: t.color,
      volume,
      qty: t.poses.length,
      grams: (volume * 1.27) / 1000,
      ...B.bounds(f),
    });
    for (const [x, y, z, a, explode] of t.poses)
      d.items.push({
        id: t.id,
        color: t.color,
        explode,
        f: B.move(f, x, y, z, a),
      });
  }
  const shopping = R.compras.map((t) => [
    t.articulo,
    t.cantidad,
    t.unitario,
    t.nota,
    t.url,
  ]);
  const total = shopping.reduce((a, [, n, v]) => a + n * v, 0);
  d.hardware = [
    ...shopping.map(([a, n, v, b]) => [
      a,
      n,
      v.toLocaleString("es-CO") + " COP c/u · " + b,
    ]),
    ...R.pendientes.map((t) => [t.articulo, t.cantidad, t.nota]),
  ];
  const dato = (x) => x ?? "Sin dato";
  const csv =
    "\ufeff" +
    [
      [
        "Código",
        "Artículo",
        "Fabricante",
        "Clase",
        "Cantidad",
        "Unitario COP",
        "Subtotal COP",
        "IVA",
        "Transporte COP",
        "País de fabricación",
        "Consulta",
        "Estado",
        "Fuente",
      ],
      ...R.compras.map((t) => [
        t.id,
        t.articulo,
        dato(t.fabricante),
        t.clase,
        t.cantidad,
        t.unitario,
        t.cantidad * t.unitario,
        dato(t.iva),
        dato(t.transporte),
        dato(t.paisFabricacion),
        t.fecha,
        t.nota,
        t.url,
      ]),
      [
        "",
        "Subtotal parcial",
        "",
        "",
        "",
        "",
        total,
        "",
        "",
        "",
        "",
        "Sin envío ni insumos pendientes",
        "",
      ],
      ...R.pendientes.map((t) => [
        t.id,
        t.articulo,
        "Sin dato",
        t.clase,
        t.cantidad,
        "",
        "",
        "Sin dato",
        "Sin dato",
        "Sin dato",
        "",
        "Por cotizar · " + t.nota,
        "",
      ]),
    ]
      .map((r) =>
        r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"),
      )
      .join("\r\n");
  d.grams = d.parts.reduce((sum, t) => sum + t.grams * t.qty, 0);
  d.steps = [
    "01 y 02 · Presentar cuatro brazos en X sobre la quilla. Hacer coincidir los pares de taladros.",
    "03 y 04 · Cerrar con el puente. Presentar las patas por la cara inferior en las uniones exteriores.",
    "08 y 09 · Colocar las dos torres en los taladros de cola y cerrar con la plataforma. Sujetar el GNSS con dos bridas de nailon, con la flecha hacia el morro. Orientar la brújula en los ajustes.",
    "07 · Presentar el marco en los dos agujeros traseros del puente. Verificar aislamiento, antenas y retención antes de cerrar.",
    "06 · Alinear el adaptador bajo la nariz de la quilla. El volumen de cámara es ilustrativo.",
    "05 · Apoyar las orejas del carenado sobre el puente. Comprobar los cuatro orificios laterales sin forzar.",
    "Motores · Atornillar uno en cada brazo de PC Blend y llevar las tres fases por el canal entre nervios. La punta del tornillo no debe tocar las bobinas.",
    "Torre electrónica · Montar el variador abajo y la controladora encima sobre gomas, con la flecha al morro. Unirlos con el conector de 8 pines.",
    "Conexiones · Soldar las fases al variador, el XT60 y su condensador. Conectar receptor a UART2, GNSS a UART6 y brújula a I²C. Medir que no haya corto entre positivo y negativo.",
    "Primera energía · Sin hélices y con fuente limitada en corriente. Cargar ArduPilot, calibrar, comprobar el orden y el giro de cada motor, la pérdida de enlace y la parada.",
    "Batería y cierre · Centrar la batería entre las cintas, medir el centro de masas y montar el carenado. Las hélices van al final, con la batería desconectada.",
  ];
  d.desarme = [
    "Desarmar los motores, desconectar la batería y sacarla.",
    "Quitar las cuatro hélices.",
    "05 · Soltar los cuatro tornillos laterales y levantar el carenado sin forzar los pasos de cable.",
    "Etiquetar y soltar receptor, GNSS y brújula. Desconectar el conector de 8 pines.",
    "Sacar la controladora y después el variador. Desoldar las fases si se cambia un motor.",
    "Soltar los tornillos de cada motor y sacarlo con sus cables.",
    "08 y 09 · Cortar las bridas del GNSS y retirar plataforma y torres.",
    "06 y 07 · Retirar el adaptador de cámara y el marco del receptor.",
    "04, 03, 02 y 01 · Quitar patas, puente y brazos. Revisar grietas junto a los taladros antes de volver a armar.",
  ];
  // Guía para pintar la pieza impresa con el mismo dibujo del visor.
  function guia() {
    const A =
        typeof Acabado === "undefined" ? require("./core/acabado") : Acabado,
      { semilargo: L, semiancho } = P.carenado,
      t = A.trazado(-L, L, semiancho, R.codigo),
      Z = A.zonas,
      mm = (k) => (t.y(k) + L).toFixed(1).replace(".", ",");
    return `Acabado Toysco Acero. Guía visual. Los STL no contienen color.
05 · Distancias desde la punta del morro, sobre el eje longitudinal, en mm.
0 a ${mm(Z.morro)} blanco · ${mm(Z.franja[0])} a ${mm(Z.franja[1])} franja blanca con ${R.codigo} · ${mm(Z.popa)} a ${2 * L} grafito · resto acero satinado
Bandera de Colombia de ${t.bandera.ancho.toFixed(1).replace(".", ",")} × ${t.bandera.alto.toFixed(1).replace(".", ",")} mm con centro a ${mm(Z.bandera)}. Rojo hacia el morro.
Cóndor rojo de ${mm(Z.emblema[0])} a ${mm(Z.emblema[1])}. Rótulo TOYSCO AEROSPACE transversal, centrado a ${mm(R.acabado.rotuloTransversal)}, delante de las entradas de aire.
01 y 04 grafito · 02 blanco con banda roja · 03, 08 y 09 acero satinado · 06 y 07 rojo
Colores de pantalla: acero ${A.color.acero}, blanco ${A.color.blanco}, grafito ${A.color.grafito}, rojo ${A.color.rojo}, bandera #ffcd00 #003893 #ce1126. Falta elegir pinturas y comprobar su adherencia. Prototipo mecánico sin validación de vuelo. No usar pintura metálica sobre 08 ni sobre el GNSS.`;
  }
  const S =
      typeof SistemasC19 === "undefined"
        ? require("./projects/c19/sistemas")
        : SistemasC19,
    sistemas = S.calcular(R, d);
  const beds = O.pack(p, d);
  function bundle() {
    const extra = {
      "Compras-COP.csv": csv,
      ["Control-" + R.revision + ".txt"]:
        `C19 ${R.revision} · ${R.fecha} · Ajuste sin energía. Precios consultados el 22 dic 2026 en Colombia.
05 · Cuatro alivios de radio ${P.carenado.alivio.radio} y alto ${P.carenado.alivio.alto} mm sobre las uniones interiores. En la revisión B las tuercas chocaban con la pared. No mezclar cubiertas de B con este conjunto.
01 · Ranuras con 44 mm libres. Ovonic nominal 39 × 77 × 35 mm con tolerancia ±3. Medir con funda. Verificar cintas frente a brazos y tornillos.
02 · Base provisional 16 × 16 mm. Medir el patrón y la profundidad útil del motor antes de fabricar el lote. Cilindro Ø27,5 × 31,35 mm. El aro representa el diámetro nominal de 5,1 pulgadas a altura ilustrativa. No representa el cubo, la flexión o las palas.
03 · Paso de fijaciones 30,5 mm. ESC 44 × 45,6 × 8 y FC 39,4 × 41,6 × 7,8 mm con orificios de 4 mm. Alturas y centrado supuestos. Revisar USB, condensador, soldaduras y ventilación con la tapa puesta.
https://www.speedybee.com/speedybee-f405-v4-bls-55a-30x30-fc-esc-stack/
07 · Ventana de 24,5 × 17,2 mm para placa 23,7 × 16,3. Comprobar conectores y retención. El marco solo guía lateralmente.
02 · Brazo de 9 mm con canal de 15 mm entre nervios para los tres cables del motor. No mezclar con brazos de D. PETG solo sin motores en carga. Para girar motores con carga, PC Blend.
05 · Cuatro pasos de cable de 5 mm de alto junto a los alivios interiores. Proteger el cable del canto.
08 y 09 · Plataforma del GNSS sobre dos torres de 50 mm. Admite hasta 25 × 25 mm. Medida del AN122 sin publicar.
06 · Cámara provisional. El cálculo de interferencias incluye tornillería nominal de brazos, carenado, adaptador y marco. No incluye cableado, antenas, cintas ni tornillos de motor o torre. Las arandelas inferiores del adaptador tocan el volumen ilustrativo de cámara.
Antes de cualquier vuelo faltan pruebas de resistencia y vibraciones, balance, compatibilidad eléctrica, consumo y temperatura bajo carga, empuje, control y pérdida de enlace. Sin validación de cartografía ni vuelo.`,

      "Referencia/Ensamble.3mf": O.threeMF(
        { list: d.items.filter((t) => t.id !== "buy") },
        d,
      ),
      "Acabado.txt": guia(),
      "Sistemas.txt": S.informe(R, sistemas),
    };
    return O.bundle(
      p,
      d,
      beds,
      JSON.stringify(
        {
          code: R.codigo,
          revision: R.revision,
          date: R.fecha,
          scope: "dry-fit",
          parameters: P,
          maturity: "M" + R.madurez.declarado,
          material: p.material,
          bed: [p.bed, p.depth, p.height],
          beds: beds.length,
          shopping: R.compras,
          pending: R.pendientes,
          history: R.historial,
          units: "mm",
          parts: d.parts.map(({ label, id, size, qty }) => ({
            label,
            id,
            size,
            qty,
          })),
        },
        null,
        2,
      ),
      extra,
    );
  }
  // Lo que el verificador debe encontrar al reabrir el paquete.
  const esperado = {
    piezas: Object.fromEntries(d.parts.map((t) => [t.id, t.qty])),
    cama: [p.bed, p.depth, p.height],
    camas: beds.length,
    ensamble: true,
    compras: true,
  };
  return {
    p,
    d,
    sistemas,
    beds,
    bundle,
    shopping,
    total,
    csv,
    esperado,
    registro: R,
  };
}
if (typeof module === "object") module.exports = civilQuad;
