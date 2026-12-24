// Lista de piezas del Jaguar R1 y de su nave. Las medidas y masas salen de estructura.js y nave.js; aquí se decide
// quién diseña cada pieza, cómo se hace, si hoy se puede hacer en Colombia y después de cuál se monta.
(function (root) {
  const nodo = typeof module === "object", X = nodo ? require("./estructura") : root.EstructuraJaguar, Z = nodo ? require("../../core/ensamble") : root.Ensamble;
  const fuentes = {
    tecni: ["Unilibre · soldadura TIG en Tecnitanques", "https://repository.unilibre.edu.co/bitstream/handle/10901/8086/6.%20Analisis%20del%20proceso%20de%20soldadura%20GTAW.pdf?sequence=2&isAllowed=y"],
    cotecmar: ["Defensa.com · bloques de casco de COTECMAR", "https://www.defensa.com/colombia/cotecmar-termina-construccion-bloques-casco-futura-patrullera"],
    ciac: ["CIAC · producción de estructuras", "https://ciac.gov.co/productos-y-servicios/lineas-produccion-estructuras"],
    alutions: ["Alutions · extrusión de aluminio", "https://alutions.tecnoglass.com/products/overview"],
    acero: ["ANM · retos del acero en Colombia, 2024", "https://mineriaencolombia.anm.gov.co/sites/default/files/docupromocion/Documento%20Retos%20y%20Oportunidades%20del%20Acero%2019-11-2024%20SC%20ba_compressed.pdf"],
    lamina: ["Importaciones de lámina inoxidable, 2025", "https://tradeanalytics.app/datos/subpartida/721933"],
    oxigeno: ["ANDI · productores de oxígeno", "https://www.andi.com.co/Home/Noticia/15811-productores-y-comercializadores-de-oxig"],
    hidrogeno: ["OGJ · hidrógeno verde en Cartagena", "https://www.ogj.com/energy-transition/news/55341146/ecopetrol-advances-green-hydrogen-plant-at-cartagena-refinery"],
    carga: ["Colombia Ágil · permiso de carga extradimensionada", "https://www.colombiaagil.gov.co/tramites/intervenciones/permiso-de-circulacion-para-carga-extrapesada-o-ex"],
  };
  const conjuntos = [["tanques1", "Tanques de la primera etapa"], ["base1", "Motores y patas"], ["inter", "Interetapa y aletas"], ["tanques2", "Tanques de la segunda etapa"], ["base2", "Motor y equipos de la segunda etapa"], ["nave", "Nave alada"], ["final", "Unión final"]];
  const pais = { si: "Hay talleres con trabajos parecidos", preparar: "Hay que crear el proceso aquí", no: "Hoy hay que importarlo" };
  // Cada tipo: [clase, origen, diseño propio, material, cómo se hace, cómo se une, qué se revisa, qué se importa]
  const inox = "Acero inoxidable 301, media dureza", lam = "Lámina de acero inoxidable", tipos = {
    anillo: ["FABRICAR", "si", true, inox, "Cortar la lámina a medida, rolarla y soldar una costura vertical.", "Soldadura circular con el anillo de abajo.", "Espesor, redondez y radiografía de la soldadura.", lam],
    cupula: ["FABRICAR", "preparar", true, inox, "Cortar gajos con la plantilla, darles forma sobre un molde y soldarlos.", "Soldadura circular con el anillo vecino.", "Forma contra plantilla, radiografía y fuga con helio.", lam],
    cupulaComun: ["FABRICAR", "preparar", true, inox, "Dos capas de gajos con aislante en medio.", "Soldadura circular entre los dos tanques.", "Fuga con helio por ambos lados.", lam],
    largueros: ["FABRICAR", "si", true, inox, "Doblar perfiles y cortarlos a medida.", "Soldadura por puntos en la pared.", "Rectitud y puntos de muestra rotos en laboratorio.", lam],
    panel: ["FABRICAR", "si", true, inox, "Rolar la piel y soldarle refuerzos y aros.", "Pernos en un aro.", "Diámetro, planitud del aro y soldaduras.", lam],
    empuje: ["MECANIZAR", "si", true, "Acero inoxidable en placa y tubo", "Soldar la estructura y mecanizar los asientos de los motores.", "Soldadura y pernos.", "Posición de cada asiento y ultrasonido.", "Placa de acero inoxidable"],
    motor: ["INVESTIGAR", "preparar", true, "Por definir por el equipo de propulsión", "Diseño propio de Toysco, sin empezar.", "Pernos y conexiones de tubería.", "Banco de pruebas autorizado.", "Aleaciones especiales"],
    tubo: ["FABRICAR", "si", true, "Tubo de acero inoxidable", "Doblar, soldar con TIG y limpiar para oxígeno.", "Bridas con sello metálico.", "Presión, fuga con helio y limpieza.", "Tubo de acero inoxidable"],
    valvula: ["COMPRAR", "no", false, "Válvulas criogénicas", "Comprar primero; diseñar las propias después.", "Bridas.", "Certificado, fuga y apertura en frío.", "Válvulas terminadas"],
    brida: ["MECANIZAR", "si", true, "Acero inoxidable", "Tornear bocas y bridas; doblar la canaleta de cables.", "Soldadura y pernos.", "Medidas y fuga.", "Barra y lámina de acero inoxidable"],
    pata: ["FABRICAR", "preparar", true, "Fibra de carbono con herrajes de acero", "Laminar, curar y montar amortiguador.", "Bisagra con pasador.", "Carga estática y caída.", "Fibra de carbono y resina"],
    rejilla: ["MECANIZAR", "preparar", true, "Titanio", "Mecanizar de bloque.", "Eje con rodamiento y motor eléctrico.", "Medidas, grietas y giro completo.", "Titanio"],
    electronica: ["FABRICAR", "preparar", true, "Placas propias en caja de aluminio", "Diseñar la placa y montar los componentes.", "Soportes con amortiguación.", "Vibración, vacío y temperatura.", "Circuitos integrados y sensores"],
    bateria: ["COMPRAR", "no", false, "Celdas de iones de litio", "Comprar celdas; armar el paquete y su control aquí.", "Soportes atornillados.", "Capacidad, temperatura y vibración.", "Celdas"],
    espuma: ["SUBCONTRATAR", "preparar", true, "Espuma de poliuretano", "Proyectar y rebajar a 2,5 cm.", "Adherida a la pared.", "Adherencia en frío.", "Resinas"],
    orienta: ["INVESTIGAR", "preparar", true, "Por definir", "Propulsores pequeños propios, sin empezar.", "Pernos.", "Banco autorizado.", "Válvulas"],
    alu: ["FABRICAR", "si", true, "Aluminio 2024", "Cortar, doblar y remachar.", "Remaches y pernos.", "Medidas y remaches.", "Lámina de aluminio 2024"],
    cabina: ["FABRICAR", "preparar", true, "Aluminio 2024", "Formar y unir un cuerpo que no pierde aire.", "Soportes a la quilla.", "Presión a dos veces la de uso y fuga.", "Lámina de aluminio 2024"],
    tren: ["MECANIZAR", "preparar", true, "Acero de alta resistencia y aluminio", "Mecanizar patas; comprar llantas y frenos.", "Pasadores a la quilla.", "Caída y frenado.", "Acero especial, llantas y frenos"],
    tufroc: ["INVESTIGAR", "no", true, "TUFROC", "La forma es nuestra. El material es de NASA y pide licencia.", "Fijación mecánica con sello.", "Chorro de plasma.", "Material de protección térmica"],
    teja: ["INVESTIGAR", "no", true, "Teja de fibra de sílice", "Mecanizar cada teja con su forma. El material hay que desarrollarlo o comprarlo.", "Pegada sobre fieltro.", "Tracción de cada teja y chorro de plasma.", "Material de protección térmica"],
    manta: ["INVESTIGAR", "no", true, "Manta de fibra de sílice", "Cortar y coser.", "Pegada.", "Tracción y calor.", "Tela de sílice"],
    vital: ["COMPRAR", "no", false, "Equipos certificados", "Comprar e integrar.", "Soportes a la cabina.", "Ensayo completo con cabina cerrada.", "Equipos de soporte vital"],
    actuador: ["MECANIZAR", "preparar", true, "Motor eléctrico y husillo", "Mecanizar y montar.", "Pernos.", "Fuerza, recorrido y vida útil.", "Imanes y rodamientos"],
    termico: ["FABRICAR", "preparar", true, "Tubo y placas de aluminio", "Soldar circuitos y radiador.", "Soportes.", "Fuga y temperatura.", "Bombas y fluido"],
    union: ["INVESTIGAR", "preparar", true, "Pernos y resortes", "Mecanismo que sujeta y suelta. Sin diseñar.", "Pernos.", "Separación repetida en tierra.", "Acero especial"],
    pintura: ["SUBCONTRATAR", "si", true, "Pintura para acero", "Limpiar, enmascarar y pintar.", "Sobre la pared.", "Espesor y adherencia.", "Resinas"],
    cofia: ["FABRICAR", "preparar", true, "Fibra de carbono y núcleo", "Laminar dos mitades sobre molde.", "Mecanismo de apertura.", "Apertura y vibración.", "Fibra de carbono y resina"],
  };
  const mm = (x, d = 0) => (x * 1000).toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: d });
  // Lámina plana de un anillo: largo sobre la fibra media.
  const desarrollo = (r, t) => 2 * Math.PI * (r - t / 2);
  function partes(P, E, NV) {
    const l = [], r = E.r, val = (f, k) => f.filter((q) => q[3] === k).reduce((a, q) => a + q[1], 0);
    const pon = (id, conj, tipo, nombre, masa, tras, medida = "Por definir", ex = {}) => { const [clase, pa, propio, material, hace, une, revisa, importa] = tipos[tipo]; l.push({ id, conj, tipo, nombre, masa, tras: tras.filter(Boolean), medida, clase, pais: pa, propio, material, hace, une, revisa, importa, ...ex }); return id; };
    const tanque = (conj, cs, cu) => { let a = cu[0]; const cup = (q, tras) => pon(q.id, conj, /común/.test(q.nombre) ? "cupulaComun" : "cupula", q.nombre, q.masa, tras, `Diámetro ${mm(2 * r)} mm, pared ${mm(q.t, 1)} mm`, { t: q.t }); a = cup(cu[0], []); cs.forEach((c, i) => { for (const n of c.anillos) a = pon(`${c.id}-a${n.n}`, conj, "anillo", `Anillo ${n.n} de ${c.nombre.toLowerCase()}`, n.masa, [a], `Lámina de ${mm(desarrollo(r, n.t))} × ${mm(n.h)} × ${mm(n.t, 1)} mm`, { t: n.t, plano: [desarrollo(r, n.t), n.h] }); a = cup(cu[i + 1], [a]); }); return a; };
    // Primera etapa.
    const f1 = tanque("tanques1", E.cil.slice(0, 2), E.cupulas.slice(0, 3)), v1 = (k) => val(E.e1, k), v2 = (k) => val(E.e2, k), dia = `Diámetro ${mm(2 * r)} mm`;
    pon("largueros1", "tanques1", "largueros", "Largueros y aros, primera etapa", v1("largueros"), [f1], `Largo ${mm(E.L.ch4a + E.L.loxa)} mm`); pon("canaleta", "tanques1", "brida", "Canaleta, bocas y bridas, primera etapa", v1("bridas"), ["largueros1"]); pon("faldon", "base1", "panel", "Faldón de motores", v1("faldon"), [f1], `${dia}, alto ${mm(E.L.faldon)} mm, pared ${mm(E.secos.faldon, 1)} mm`); pon("empuje1", "base1", "empuje", "Estructura de empuje, primera etapa", v1("empuje"), ["faldon"], `Para ${P.n1} motores`);
    pon("tubos1", "base1", "tubo", "Tuberías de la primera etapa", v1("tuberias") / 2, ["empuje1", "largueros1"]); pon("valvulas1", "base1", "valvula", "Válvulas de la primera etapa", v1("tuberias") / 2, ["tubos1"]); for (let i = 1; i <= P.n1; i++) pon("tm1-" + i, "base1", "motor", `Motor TM-1 número ${i}`, v1("motores") / P.n1, ["empuje1", "valvulas1"], `${Math.round(P.empuje).toLocaleString("es-CO")} kN en tierra`);
    for (let i = 0; i < 4; i++) pon("pata-" + i, "base1", "pata", `Pata de aterrizaje ${i + 1}`, v1("patas") / 4, ["empuje1"], `Largo ${mm(4.1 * r)} mm`);
    pon("electronica1", "inter", "electronica", "Electrónica de la primera etapa", v1("electronica") / 2, [f1]); pon("bateria1", "inter", "bateria", "Baterías de la primera etapa", v1("electronica") / 2, [f1]); pon("inter", "inter", "panel", "Interetapa", v1("inter"), ["electronica1", "bateria1"], `${dia}, alto ${mm(E.L.inter)} mm, pared ${mm(E.secos.interetapa, 1)} mm`); for (let i = 0; i < 4; i++) pon("rejilla-" + i, "inter", "rejilla", `Aleta de rejilla ${i + 1}`, v1("rejillas") / 4, ["inter"], `${mm(1.7 * r / 2)} × ${mm(2.3 * r / 2)} mm`);
    // Segunda etapa.
    const f2 = tanque("tanques2", E.cil.slice(2), E.cupulas.slice(3)); pon("largueros2", "tanques2", "largueros", "Largueros, aros y bridas, segunda etapa", v2("largueros") + v2("bridas"), [f2], `Largo ${mm(E.L.comb + E.L.loxb)} mm`); if (v2("espuma")) pon("espuma", "tanques2", "espuma", "Aislamiento del hidrógeno", v2("espuma"), ["largueros2"], "Espesor 25 mm");
    pon("empuje2", "base2", "empuje", "Estructura de empuje, segunda etapa", v2("empuje"), ["largueros2"], "Para un motor"); pon("tubos2", "base2", "tubo", "Tuberías de la segunda etapa", v2("tuberias") / 2, ["empuje2"]); pon("valvulas2", "base2", "valvula", "Válvulas de la segunda etapa", v2("tuberias") / 2, ["tubos2"]); pon("motor2", "base2", "motor", `Motor ${P.comb2 === "hidrogeno" ? "TH-2" : "TM-2"}`, v2("motores"), ["empuje2", "valvulas2"], `${Math.round(P.empuje2).toLocaleString("es-CO")} kN en vacío`); pon("orientacion2", "base2", "orienta", "Propulsores de orientación", v2("orientacion"), ["largueros2", v2("espuma") && "espuma"]); pon("electronica2", "base2", "electronica", "Electrónica de la segunda etapa", v2("electronica") / 2, [f2]); pon("bateria2", "base2", "bateria", "Baterías de la segunda etapa", v2("electronica") / 2, [f2]);
    const cof = P.cofia * 1000, alada = P.cabeza !== "cofia" && NV; pon("adaptador", "base2", "panel", "Adaptador de la nave", alada ? Math.max(E.adaptador, cof) : E.adaptador, ["electronica2", "bateria2"], `${dia}, alto ${mm(E.L.adap)} mm, pared ${mm(E.secos.adaptador, 1)} mm`);
    // Nave. La estructura calculada se lleva a la masa reservada: la diferencia queda como margen dentro de cada pieza.
    let punta = "cofia";
    if (alada) {
      const S = X.nave(P, NV), k = S.supuesta / (S.masa - S.l.at(-1)[1]), e = (n) => S.l.find((q) => q[0].startsWith(n))[1] * k, m = (n) => NV.masas.find((q) => q[0].startsWith(n))[1], [tn, tv, tm] = NV.tps, an = Math.min(1, (2 * Math.PI * P.rn ** 2) / tn[1]), F = NV.F;
      pon("cuadernas", "nave", "alu", "Quilla y cuadernas", e("Cuadernas") + e("Largueros") + e("Pozos") + e("Unión"), [], `Largo ${mm(F.L)} mm`); pon("cabina", "nave", "cabina", "Cabina presurizada", e("Cabina"), ["cuadernas"], `Pared ${mm(S.tc, 1)} mm`); pon("soporte", "nave", "vital", "Soporte vital y asientos", m("Cabina"), ["cabina"]); pon("tren", "nave", "tren", "Tren de aterrizaje y frenos", m("Tren"), ["cuadernas"], "Triciclo"); pon("tp3", "nave", "motor", "Dos motores TP-3 con sus tanques", m("Motores"), ["cuadernas"], `${Math.round(NV.empuje / 2).toLocaleString("es-CO")} N cada uno`); pon("tp4", "nave", "orienta", "Dieciséis propulsores TP-4", null, ["tp3"], "Masa incluida en el TP-3");
      pon("electronica3", "nave", "electronica", "Electrónica de la nave", m("Electrónica"), ["cuadernas"]); pon("bateria3", "nave", "bateria", "Baterías de la nave", m("Baterías"), ["cuadernas"]); pon("termico", "nave", "termico", "Control de temperatura", m("Control"), ["electronica3", "bateria3"]); pon("alas", "nave", "alu", "Alas delta", e("Alas"), ["cuadernas"], `${F.envergadura.toLocaleString("es-CO", { maximumFractionDigits: 1 })} m de punta a punta, piel ${mm(S.tala, 1)} mm`); pon("actuadores", "nave", "actuador", "Actuadores de mando", m("Actuadores"), ["alas"]); pon("elevones", "nave", "alu", "Elevones", e("Elevones"), ["actuadores"]);
      pon("nave", "nave", "alu", "Piel del fuselaje, con mantas", e("Piel") + tm[2], ["soporte", "tren", "tp4", "termico", "elevones"], "Piel de 1,6 mm", { importa: "Lámina de aluminio 2024 y manta de sílice" }); pon("puertas", "nave", "alu", "Escotilla, puertas y ventanas", e("Puertas"), ["nave"]); pon("derivas", "nave", "alu", "Derivas", e("Derivas"), ["nave"]); pon("vientre", "nave", "teja", "Tejas del vientre", tv[2], ["nave"], `${tv[1].toLocaleString("es-CO", { maximumFractionDigits: 0 })} m² de ${NV.vientre.map((q) => (q.e * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })).join(", ")} cm`); pon("nariz", "nave", "tufroc", "Nariz", tn[2] * an, ["vientre"], `Radio ${mm(P.rn)} mm`); pon("bordes", "nave", "tufroc", "Bordes de ataque", tn[2] * (1 - an), ["vientre"], "Radio 120 mm"); punta = null;
    }
    // Unión final.
    const de = (c) => l.filter((p) => p.conj === c).map((p) => p.id); pon("union12", "final", "union", "Unión entre etapas", null, [...de("inter"), ...de("base1"), ...de("base2"), "canaleta"], dia); if (punta) pon("cofia", "final", "cofia", "Cofia de carga", Math.max(1, cof - E.adaptador), ["union12"], `Largo ${mm(E.L.punta)} mm`); else pon("union3", "final", "union", "Unión de la nave con el cohete", null, ["union12", ...de("nave")]); pon("pintura", "final", "pintura", "Pintura, bandera y rótulos", null, [punta ?? "union3"], "Masa sin calcular");
    return l;
  }
  const arma = (P, E, NV) => Z.crea(partes(P, E, NV), conjuntos);
  // Quién podría hacer qué. La evidencia es pública; no hay acuerdos, visitas ni cotizaciones.
  const talleres = [
    ["Tanques y tuberías", "Tecnitanques", "Sellos ASME para recipientes a presión y soldadura TIG de tanques inoxidables para frío extremo.", "Soldar pared delgada de alta resistencia y ensayar cada costura.", "tecni"],
    ["Etapas completas", "COTECMAR, Cartagena", "Armó 18 bloques de un buque con 657 t de acero. Trabaja por bloques, como este cohete.", "Tolerancias mucho más finas y una nave limpia para oxígeno.", "cotecmar"],
    ["Nave, patas y paneles", "CIAC, Bogotá", "Fabrica estructuras de avión, materiales compuestos y partes de tren.", "Cabina presurizada y ensayos para reentrada.", "ciac"],
    ["Perfiles de aluminio", "Alutions, Barranquilla", "Extruye perfiles de aluminio para arquitectura.", "Aleaciones aeronáuticas y certificados de cada lote.", "alutions"],
    ["Electrónica y sensores", "Toysco", "La placa Toysco-IMU-1 ya está diseñada.", "Fabricarla, ensayarla y subir a grado espacial.", null],
  ];
  // Lo que hoy frena el 100 % colombiano y cómo se resuelve.
  const camino = [
    ["Lámina de acero inoxidable", "Se importa casi toda; el acero colombiano es sobre todo para construcción.", "Importar bobinas y hacer aquí corte, rolado y soldadura. Buscar una acería que quiera laminar inoxidable.", ["acero", "lamina"]],
    ["Motores", "No existe ninguno propio ni un banco autorizado.", "Empezar por el TP-4, el más pequeño, con universidades y autorización.", []],
    ["Oxígeno líquido", "Había nueve plantas con 618 t al día en 2021.", "Alcanza: un lanzamiento carga unas {lox} t. Falta almacenarlo en el sitio.", ["oxigeno"]],
    ["Hidrógeno líquido", "Hay hidrógeno en desarrollo en Cartagena, pero no encontramos planta que lo licúe.", "Montar un licuador pequeño, o volver a metano en la segunda etapa.", ["hidrogeno"]],
    ["Metano líquido", "Hay gas natural. No confirmamos una planta de licuado en operación.", "Purificar y licuar gas nacional.", []],
    ["Tejas y nariz", "No encontramos quien haga estos materiales en Colombia.", "Investigación con universidades y ensayo en un laboratorio de plasma extranjero.", []],
    ["Chips, sensores y celdas", "Se fabrican en pocos países.", "Diseñar y armar aquí las placas. Comprar los chips.", []],
    ["Transporte", "Los anillos de {d} m superan los 3,6 m a partir de los que la carga ancha pide permiso con más requisitos.", "Hacer los anillos junto al sitio de armado y llevar solo bobinas.", ["carga"]],
  ];
  const csv = (A) => ["orden,id,conjunto,pieza,masa_kg,medida,material,clase,diseno_toysco,origen_hoy,se_importa,como_se_hace,union,revision,despues_de", ...A.orden.map((p, i) => [i + 1, p.id, A.conjuntos.find((c) => c[0] === p.conj)[1], p.nombre, p.masa === null ? "" : p.masa.toFixed(1), p.medida, p.material, p.clase, p.propio ? "si" : "no", pais[p.pais], p.importa, p.hace, p.une, p.revisa, p.tras.join(" ")].map((x) => `"${String(x).replace(/"/g, '""')}"`).join())].join("\r\n");
  // Gajo plano de una cúpula: media anchura según el arco medido desde el polo. Preforma: la doble curva se da en el molde.
  function gajo(r, n = Math.ceil((2 * Math.PI * r) / 1.2), pasos = 24) { const b = X.hip.cupula * r, q = [[0, 0]]; let s = 0, u = [0, b]; const N = pasos * 40; for (let i = 1; i <= N; i++) { const a = (i * Math.PI) / 2 / N, p = [r * Math.sin(a), b * Math.cos(a)]; s += Math.hypot(p[0] - u[0], p[1] - u[1]); u = p; if (i % 40 === 0) q.push([(Math.PI * p[0]) / n, s]); } return { n, largo: s, ancho: (2 * Math.PI * r) / n, contorno: [...q, ...q.slice(1).reverse().map(([x, y]) => [-x, y])] }; }
  // DXF R12 en milímetros: una lámina por anillo y un gajo de cúpula. Contornos netos, sin sobrante de soldadura.
  function dxf(A, r) {
    const o = [], g = (...x) => { for (let i = 0; i < x.length; i += 2) o.push(x[i], x[i + 1]); }, pol = (p, c) => { g(0, "POLYLINE", 8, c, 66, 1, 70, 1, 10, 0, 20, 0, 30, 0); for (const [x, y] of p) g(0, "VERTEX", 8, c, 10, (x * 1000).toFixed(3), 20, (y * 1000).toFixed(3), 30, 0); g(0, "SEQEND", 8, c); }, txt = (x, y, h, s) => g(0, "TEXT", 8, "ROTULOS", 10, x * 1000, 20, y * 1000, 30, 0, 40, h * 1000, 1, s);
    g(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES"); let y = 0; for (const p of A.orden) if (p.plano) { const [a, h] = p.plano; pol([[0, y], [a, y], [a, y + h], [0, y + h]], "ANILLOS"); txt(0.2, y + 0.2, 0.15, `${p.id} pared ${(p.t * 1000).toFixed(1)} mm`); y += h + 0.4; }
    const q = gajo(r); pol(q.contorno.map(([x, z]) => [x - 2, z]), "GAJOS"); txt(-2.4, -0.4, 0.15, `Gajo de cupula, ${q.n} por cupula`); g(0, "ENDSEC", 0, "EOF"); return o.join("\r\n") + "\r\n";
  }
  const api = { fuentes, conjuntos, pais, tipos, partes, arma, talleres, camino, csv, gajo, dxf, desarrollo }; if (nodo) module.exports = api; else root.PartesJaguar = api;
})(typeof window === "object" ? window : globalThis);
