// Fuente única del Cóndor S1. Parámetros, variantes, piezas, fuentes y versiones.
// Todo es CONCEPTO o ESTIMACIÓN salvo lo marcado como dato de fabricante.
(function (root) {
  const fuentes = {
    ss2: ["Solar Flight · Sunseeker II", "https://www.solar-flight.com/sunseeker-ii/"],
    ss1: ["Solar Flight · Sunseeker I", "https://www.solar-flight.com/sunseeker-i/"],
    museo: ["Technik Museum Sinsheim · Sunseeker II", "https://www.technik-museum.de/en/discover/exhibits/solar-aircraft-sunseeker-ii/"],
    atlas: ["New Atlas · Sunseeker II", "https://newatlas.com/sunseeker-solar-powered-aircraft-in-paris/15512/"],
    kit1: ["Kitplanes · Alternative Energies", "https://www.kitplanes.com/alternative-energies-7/"],
    kit2: ["Kitplanes · Hear the Hum?", "https://www.kitplanes.com/hear-the-hum/"],
    rex: ["MGM COMPRO · REX 30", "https://www.mgm-compro.com/electric-motor/rex-30/"],
    rexPrecio: ["elektro-ul.de · REX 30", "https://www.elektro-ul.de/Rex30.html?language=en"],
    control: ["eBay · MGM HBC H16 usado", "https://www.ebay.com/itm/166332551541"],
    celda: ["SunPower · Maxeon Gen III", "https://midsummerwholesale.co.uk/pdfs/sunpower-back-contact-gen3-solar-cell-ds-en-a4-m3.pdf"],
    celdaPrecio: ["Longhorn Racing Solar · selección de células", "https://cloud.wikis.utexas.edu/wiki/spaces/LHRSOLAR/pages/191667136/2024+-+2026+Solar+Cell+Selection"],
    p45b: ["Molicel INR-21700-P45B · especificación", "https://www.kronium.cz/uploads/p45b-datasheet.pdf"],
    p45bEnergia: ["Battery Junction · P45B", "https://batteryjunction.com/molicel-inr21700-p45b"],
    p45bPrecio: ["NKON · P45B", "https://www.nkon.nl/en/rechargeable/molicel-inr21700-p45b-4500mah-45a.html"],
    cs22: ["EASA · CS-22 enmienda 3", "https://www.easa.europa.eu/hu/downloads/131414/en"],
    aerocivil: ["Aerocivil · Aeronaves experimentales y livianas", "https://www.aerocivil.gov.co/autoridad_aeronautica/publicaciones/3786/certificacion-de-aeronaves-experimentales-y-livianas-als/"],
    nasa: ["NASA POWER · climatología", "https://power.larc.nasa.gov/"],
    trm: ["TRM del 22 dic 2026", "https://flexigotech.com/trm-hoy-colombia.html"],
    bce: ["Cambio EUR y GBP del 22 dic 2026", "https://api.frankfurter.app/2026-12-22"],
    salario: ["Decreto 1470 de 2025", "https://normograma.mintic.gov.co/mintic/compilacion/docs/decreto_1470_2025.htm"],
    tubo: ["Aircraft Spruce · tubo 4130", "https://www.aircraftspruce.com/catalog/mepages/4130tubing_un1.php"],
    tela: ["Aircraft Spruce · carbono 282", "https://www.aircraftspruce.com/catalog/cmpages/bigraphite.php"],
    ud: ["Aircraft Spruce · carbono UD", "https://www.aircraftspruce.com/catalog/cmpages/composite_unidirectfabric.php"],
    prepreg: ["Easy Composites · XC110 210 g", "https://www.easycomposites.co.uk/xc110-210g-22-twill-3k-prepreg-carbon-fibre"],
    h60: ["R&G · Divinycell H60", "https://www.r-g.de/en/art/5600H60"],
    nomex: ["Aircraft Spruce · panal 1/4 in", "https://www.aircraftspruce.com/catalog/cmpages/01-01052.php"],
    oratex: ["LAS / G-TLAC · ORATEX UL 600", "https://www.g-tlac.com/?p=4812"],
    pla: ["Precio del filamento en Colombia, 2 dic 2026", "https://elman3d.com/guias/precio-filamento-3d-colombia/"],
  };
  const variantes = {
    sandwich: { codigo: "S1", nombre: "CÓNDOR S1 SOLAR", rol: "Arquitectura principal", texto: "Monocasco y semimonocasco de carbono con núcleo ligero, curado en moldes." },
    tubular: { codigo: "S1-T", nombre: "CÓNDOR S1-T SOLAR", rol: "Variante comparativa", texto: "Jaula central de tubo 4130, alas de compuesto con borde de ataque rígido y tela." },
  };
  // [clave, nombre, unidad, valor, mín, máx, paso, origen]
  const parametros = [
    ["b", "Envergadura", "m", 20, 14, 26, 0.5, "Objetivo"],
    ["S", "Superficie alar", "m²", 18, 12, 26, 0.5, "Objetivo"],
    ["largo", "Longitud", "m", 8, 7, 9.5, 0.1, "Objetivo"],
    ["estrecha", "Cuerda de punta entre cuerda de raíz", "", 0.5, 0.3, 1, 0.05, "Hipótesis"],
    ["piloto", "Masa del piloto", "kg", 80, 50, 110, 1, "Objetivo"],
    ["solar", "Superficie de células", "m²", 15, 0, 22, 0.5, "Objetivo"],
    ["bateria", "Energía de la batería", "kWh", 11, 2, 20, 0.5, "Objetivo"],
    ["crucero", "Velocidad verdadera de crucero", "km/h", 75, 50, 130, 1, "Hipótesis"],
    ["altura", "Altitud de crucero", "m", 2500, 500, 5000, 100, "Hipótesis"],
    ["pSubida", "Potencia de subida en el eje", "kW", 12, 5, 25, 0.5, "Hipótesis"],
    ["reserva", "Reserva de batería", "%", 20, 5, 50, 1, "Hipótesis"],
    ["viento", "Viento de cola (+) o de cara (−)", "km/h", 0, -40, 40, 1, "Hipótesis"],
    ["hora", "Hora solar de despegue", "h", 9, 6, 15, 0.5, "Hipótesis"],
    ["mes", "Mes", "", 1, 1, 12, 1, "Hipótesis"],
    ["termica", "Ascendencia media de la térmica", "m/s", 1.5, 0, 5, 0.1, "Hipótesis"],
    ["dT", "Diferencia con la temperatura estándar", "°C", 15, -10, 25, 1, "Hipótesis"],
    ["forzada", "Ala con transición forzada", "%", 100, 0, 100, 5, "Hipótesis"],
    ["etaHelice", "Rendimiento de la hélice en crucero", "", 0.78, 0.5, 0.9, 0.01, "Hipótesis"],
    ["etaHeliceSub", "Rendimiento de la hélice en subida", "", 0.65, 0.4, 0.85, 0.01, "Hipótesis"],
    ["etaMotor", "Rendimiento de motor y controlador", "", 0.86, 0.6, 0.95, 0.01, "Hipótesis"],
    ["paracaidas", "Paracaídas balístico", "kg", 10, 0, 20, 1, "Hipótesis"],
    ["contrapeso", "Contrapeso de los alerones", "% del equilibrio", 50, 0, 100, 5, "Hipótesis"],
  ];
  const opciones = {
    arquitectura: [["sandwich", "S1 · sándwich de carbono"], ["tubular", "S1-T · jaula 4130"]],
    nucleo: [["rohacell51", "ROHACELL 51 WF"], ["divinycell60", "Divinycell H60"], ["nomex3", "Panal Nomex 48 kg/m³"]],
    proceso: [["preimpregnado", "Preimpregnado, horno y vacío"], ["humedo", "Laminado húmedo y vacío"]],
    lugar: [["valledupar", "Valledupar"], ["bogota", "Bogotá"], ["villavicencio", "Villavicencio"], ["riohacha", "Riohacha"], ["rionegro", "Rionegro"]],
    nubes: [["media", "Promedio del mes"], ["despejado", "Despejado"], ["cubierto", "Cubierto (25 % del despejado)"]],
    modo: [["propulsado", "Vuelo propulsado"], ["termico", "Planeo en térmicas"]],
  };
  const base = { arquitectura: "sandwich", nucleo: "rohacell51", proceso: "preimpregnado", lugar: "valledupar", nubes: "media", modo: "propulsado", ...Object.fromEntries(parametros.map((p) => [p[0], p[3]])) };
  // NASA POWER, climatología. kWh/m²·día en plano horizontal, enero a diciembre.
  const sol = {
    valledupar: { lat: 10.46, elev: 169, real: [5.5277, 5.8997, 5.587, 5.1672, 5.0242, 5.3686, 5.5402, 5.4175, 5.2267, 4.7798, 4.6198, 5.0988], limpio: 6.9053 },
    bogota: { lat: 4.7, elev: 2548, real: [4.9236, 4.8634, 4.5098, 4.4542, 4.4765, 4.5036, 4.5866, 4.6322, 4.866, 4.7105, 4.507, 4.6457], limpio: 7.0634 },
    villavicencio: { lat: 4.14, elev: 467, real: [4.7794, 4.7426, 4.1412, 3.9463, 4.0502, 4.0034, 3.9286, 4.0709, 4.5682, 4.5559, 4.441, 4.5624], limpio: 7.0178 },
    riohacha: { lat: 11.54, elev: 5, real: [5.2694, 5.766, 5.8342, 5.6414, 5.4036, 5.7881, 6.072, 6.0355, 5.628, 5.0623, 4.7496, 4.8787], limpio: 6.7164 },
    rionegro: { lat: 6.17, elev: 2125, real: [4.7621, 4.8578, 4.5977, 4.6166, 4.9286, 5.2589, 5.4919, 5.549, 5.3674, 4.746, 4.4225, 4.5173], limpio: 7.062 },
  };
  const motor = { nombre: "MGM COMPRO REX 30", pico: 25, continua: [15, 17], par: 70, rpm: 6000, masa: 5.25, diametro: 216, tension: [63, 800], fuente: "rex" };
  const celda = { nombre: "SunPower Maxeon Gen III, Premium", wp: 3.64, ef: 0.237, coefT: -0.003, fuente: "celda" };
  const acum = { nombre: "Molicel INR-21700-P45B", wh: 16.2, g: 70, a: 45, v: 3.6, fuente: "p45b" };
  // Hipótesis de masa sin ficha. Se muestran como tales y se pueden corregir aquí.
  const H = {
    celdaM2: 0.4, encapsulado: 0.45, soporteTubular: 0.55, paquete: 1.35, adhesivo: 0.15, pintura: 0.12, humedo: 1.25,
    uniones: 0.12, tren: 6.5, mandos: 7, asiento: 4, instrumentos: 2.5, cableado: 3.5, controlador: 2, helice: 2.6, mppt: 2.5,
    cupulaMm: 3, avionica: 60, reduccion: 0.5,
  };
  const referencia = {
    titulo: "Sunseeker II: qué dicen las fuentes",
    filas: [
      ["Envergadura", "16 m (museo) · 17 m (New Atlas) · 56 ft, 17,1 m (Kitplanes)", ["museo", "atlas", "kit2"]],
      ["Masa", "115 kg (museo) · 120 kg en vacío (New Atlas) · 506 lb, 230 kg máxima (Kitplanes)", ["museo", "atlas", "kit2"]],
      ["Motor", "5,5 kW desde 2006 (museo) · 5 kW (New Atlas)", ["museo", "atlas"]],
      ["Crucero", "Unos 55 km/h", ["museo"]],
      ["Células", "Integradas en la estructura del ala, no pegadas encima", ["ss2"]],
      ["Hélice", "Basculante, detrás de la cola", ["ss2"]],
      ["Materiales, núcleo y laminado", "No documentados en las fuentes consultadas", []],
      ["Sunseeker I", "Estructura de unas 100 lb, 45 kg (Kitplanes)", ["kit1"]],
    ],
  };
  const versiones = [
    ["S1-T V1", "Gemelo digital visual", "Hecho", "Modelo 3D por piezas, vistas, cabina, despiece y radiografía."],
    ["S1-T V2", "Geometría paramétrica", "Hecho", "Los parámetros regeneran la geometría, las áreas y las masas."],
    ["S1-T V3", "Biblioteca de materiales", "Hecho", "Materiales con fuente e incertidumbre. Lo que falta aparece como «sin dato»."],
    ["S1-T V4", "Modelo aerodinámico preliminar", "Hecho", "XFOIL 2D, línea sustentadora y resistencia por componentes."],
    ["S1-T V5", "Simulación energética", "Hecho", "Vuelo minuto a minuto con sol, batería, viento y térmicas."],
    ["S1-T V6", "Análisis estructural preliminar", "Hecho", "Viga del ala, sándwich y contraste con CalculiX. No es cálculo de certificación."],
    ["S1-T V7", "Presupuesto y fabricación experimental", "Parcial", "Precios publicados y partidas sin cotizar. Sin fabricación."],
    ["S1-T V8", "Integración y validación de software", "Hecho", "Pruebas automáticas de cálculo, geometría y página."],
    ["S1 rev. A", "Cambio de arquitectura", "Hecho", "El sándwich de carbono pasa a principal y el tubular queda como comparación. Masas y costos recalculados por separado."],
    ["S1 rev. A1", "Flameo, divergencia y torsión del ala", "Hecho", "Ala y alerón con aerodinámica no estacionaria. VD corregida según CS 22.335(f)."],
    ["S1 rev. A2", "Contrapeso de los alerones", "Hecho", "Lastre al 50 % del equilibrio, sumado a la masa, el centro de gravedad y el modelo 3D."],
  ];
  const api = { fuentes, variantes, parametros, opciones, base, sol, motor, celda, acum, H, referencia, versiones, revision: "A", madurez: "M1", presupuesto: 200e6, cambio: { USD: 3405.82, EUR: 3405.82 * 1.069, GBP: 3405.82 * 1.2786, COP: 1 } };
  if (typeof module === "object") module.exports = api;
  else root.RegistroCondor = api;
})(typeof window === "object" ? window : globalThis);
