// Biblioteca de materiales del Cóndor S1. Valores de ficha, no admisibles de diseño.
// `null` = sin dato con fuente. Unidades: kg/m³, MPa, GPa, °C, 1e-6/K.
(function (root) {
  const F = {
    acero: "https://quickparts.com/wp-content/uploads/2024/05/Steel-4130.pdf",
    al6: "https://quickparts.com/wp-content/uploads/2024/05/Aluminum-6061.pdf",
    al7: "https://quickparts.com/wp-content/uploads/2024/05/Aluminum-7075.pdf",
    toray: "https://www.toraycma.com/wp-content/uploads/2510-Prepreg-System.pdf",
    evonik: "https://products.evonik.com/assets/23/50/ROHACELL_WF_and_WF_HT_May_2026_EN_Asset_4252350.pdf",
    diab: "https://www.boatbuildercentral.com/MSDS/Diab-Divinycell-H-June-2020-rev19-SI.pdf",
    hexcel: "https://hexcel.com/wp-content/uploads/2026/01/HexWeb_HRH10_DataSheet_us.pdf",
    mgs: "https://www.cstsales.com/mgs_epoxy.html",
    vidrio: "https://www.abdcomposites.com/materials/unidirectional/glass-fiber-epoxy/",
    azom: "https://www.azom.com/article.aspx?ArticleID=2453",
    oratex: "https://g-tlac.com/oratex",
    pc: "https://www.aircraftspruce.com/catalog/pdf/lexandatasheet.pdf",
    pmma: "https://www.spartech.com/media/documents/SPA221041-Cell-Cast-Acrylic-Solutions-For-Aerospace.pdf",
    lwpla: "https://colorfabb.com/media/datasheets/tds/colorfabb/TDS_E_ColorFabb_LW-PLA.pdf",
    filamento: "https://filamentdb.app/manufacturer/bambu-lab",
    precioFil: "https://elman3d.com/guias/precio-filamento-3d-colombia/",
    spruceTubo: "https://www.aircraftspruce.com/catalog/mepages/4130tubing_un1.php",
    spruceTela: "https://www.aircraftspruce.com/catalog/cmpages/bigraphite.php",
    easy: "https://www.easycomposites.co.uk/xc110-210g-22-twill-3k-prepreg-carbon-fibre",
    rg: "https://www.r-g.de/en/art/5600H60",
    spruceNomex: "https://www.aircraftspruce.com/catalog/cmpages/01-01052.php",
  };
  const sinCol = "Sin proveedor colombiano verificado";
  // clase: isotropo | anisotropo | compuesto. conf: alta (ficha del fabricante), media (copia o distribuidor), baja.
  const m = (id, nombre, clase, familia, d) => ({
    id, nombre, clase, familia, densidad: null, traccion: null, fluencia: null, compresion: null, cortante: null,
    E: null, G: null, tMax: null, dilatacion: null, tLimite: "", ambiente: "", precio: null, colombia: sinCol,
    origen: "", fuente: null, conf: "media", nota: "", ...d,
  });
  const lista = [
    m("acero4130", "Acero AISI 4130 normalizado", "isotropo", "Metal", { densidad: 7850, traccion: 670, fluencia: 435, E: 205, G: 80, ambiente: "Se oxida: exige protección interior y exterior.", precio: { v: 7.5, moneda: "USD", unidad: "pie de tubo 3/4 × 0,035", fuente: F.spruceTubo }, origen: "Estados Unidos (distribuidor)", fuente: F.acero, nota: "Las zonas soldadas pierden resistencia. Requiere soldador calificado e inspección." }),
    m("al6061", "Aluminio 6061-T6", "isotropo", "Metal", { densidad: 2700, traccion: 310, fluencia: 276, E: 68.9, G: 26, ambiente: "Con carbono forma par galvánico: hay que aislarlo.", fuente: F.al6 }),
    m("al7075", "Aluminio 7075-T6", "isotropo", "Metal", { densidad: 2810, traccion: 572, fluencia: 503, E: 71.7, G: 26.9, ambiente: "Con carbono forma par galvánico: hay que aislarlo.", fuente: F.al7, nota: "La ficha corresponde a T6. No soldable por métodos habituales." }),
    m("carbonoUD", "Carbono UD preimpregnado Toray P707AG-15 / 2510", "anisotropo", "Fibra de carbono", { densidad: 1517, traccion: 2172, compresion: 1448, compresionHC: 1200, cortante: 154, E: 125, Ec: 112, E90: 8.41, G: 4.23, capa: 0.152, tMax: 131, tLimite: "Tg húmeda", ambiente: "La humedad y el calor bajan la compresión de 1448 a 1200 MPa.", origen: "Estados Unidos", fuente: F.toray, conf: "alta", nota: "Curado en horno. Dirección 0°. La densidad es la del laminado de ese ensayo." }),
    m("carbonoTela", "Carbono tejido preimpregnado Toray F6273C-07M / 2510", "anisotropo", "Fibra de carbono", { densidad: 1502, traccion: 912, compresion: 709, compresionHC: 474, cortante: 133, E: 55.8, Ec: 54.9, E90: 56, G: 4.21, capa: 0.218, tMax: 131, tLimite: "Tg húmeda", ambiente: "Con calor y humedad la compresión baja de 709 a 474 MPa.", precio: { v: 42.77, moneda: "GBP", unidad: "m² (XC110 210 g, equivalente)", fuente: F.easy }, origen: "Estados Unidos", fuente: F.toray, conf: "alta", nota: "El precio es de otro preimpregnado de 210 g/m², no de Toray." }),
    m("vidrio", "Fibra de vidrio E con epoxi, UD", "anisotropo", "Fibra de vidrio", { densidad: 1900, traccion: 1140, E: 45.6, fuente: F.vidrio, conf: "baja", nota: "Extremo bajo del rango publicado (1140 a 1731 MPa). La densidad viene de AZoM." }),
    m("epoxi", "Epoxi de laminación L285", "isotropo", "Resina", { densidad: 1190, traccion: 70, E: 3, tMax: 65, tLimite: "Tg acondicionada con H285", fuente: F.mgs, conf: "media", ambiente: "Un acabado oscuro al sol puede acercarse a la Tg.", nota: "Extremo bajo del rango publicado." }),
    m("rohacell51", "ROHACELL 51 WF", "isotropo", "Espuma estructural", { densidad: 52, traccion: 1.6, compresion: 0.6, cortante: 0.8, E: 0.075, G: 0.02, dilatacion: 31, tMax: 130, tLimite: "curado, a 0,7 MPa máx.", ambiente: "Absorbe humedad: secar antes de curar.", origen: "Alemania", fuente: F.evonik, conf: "alta", nota: "Mínimos de ficha: cortante 0,5 MPa y G 14 MPa." }),
    m("divinycell60", "Divinycell H60", "isotropo", "Espuma estructural", { densidad: 60, traccion: 1.8, compresion: 0.9, cortante: 0.76, E: 0.07, G: 0.02, dilatacion: 40, tMax: 70, tLimite: "servicio continuo", ambiente: "Celda cerrada. Piel exterior hasta 85 °C.", precio: { v: 25.1, moneda: "EUR", unidad: "plancha 1220 × 610 × 5 mm", fuente: F.rg }, origen: "Suecia", fuente: F.diab, conf: "alta", nota: "Máximo 90 °C de proceso: no admite preimpregnados de 120 °C." }),
    m("nomex3", "Panal Nomex HRH-10-1/8-3.0", "anisotropo", "Panal", { densidad: 48, compresion: 2.07, cortante: 1.21, cortanteW: 0.69, G: 0.041, GW: 0.024, ambiente: "Celda abierta: el agua puede entrar por cualquier grieta.", precio: { v: 380, moneda: "USD", unidad: "plancha 4 × 8 pies × 1/4 in", fuente: F.spruceNomex }, origen: "Estados Unidos", fuente: F.hexcel, conf: "alta", nota: "Valores típicos L y W convertidos de psi. La plancha con precio es de grado comercial: el vendedor indica que no es para uso aeronáutico." }),
    m("oratex", "ORATEX UL 600", "anisotropo", "Tela", { gm2: 115, traccionTela: "895 a 1250 N / 50 mm", ambiente: "Lleva color y no necesita barniz.", precio: { v: 60.32, moneda: "GBP", unidad: "metro, precio mínimo publicado", fuente: "https://www.g-tlac.com/?p=4812" }, origen: "Alemania", fuente: F.oratex, nota: "Entre 90 y 140 g/m² según color. No sostiene células rígidas por sí sola." }),
    m("policarbonato", "Policarbonato Makrolon GP", "isotropo", "Transparente", { densidad: 1200, traccion: 65.5, fluencia: 62.1, E: 2.34, G: 0.79, tMax: 132, tLimite: "deflexión a 1,8 MPa", ambiente: "Se raya y algunos disolventes lo agrietan.", fuente: F.pc, conf: "alta", nota: "Convertido de psi y °F." }),
    m("acrilico", "Acrílico colado aeronáutico MIL-PRF-5425", "isotropo", "Transparente", { densidad: 1190, traccion: 77.6, tMax: 85, tLimite: "deflexión, extremo bajo", ambiente: "Buena resistencia al sol. Se rompe en fragmentos.", fuente: F.pmma, conf: "alta", nota: "Valor medio de fabricante. La norma exige al menos 55,2 MPa." }),
    m("pla", "PLA", "anisotropo", "Impresión 3D", { precio: { v: 70000, moneda: "COP", unidad: "kg", fuente: F.precioFil }, colombia: "Disponible en tiendas nacionales", ambiente: "No apto al sol ni en cabina cerrada.", conf: "baja", nota: "Propiedades según marca: pedir la ficha del lote." }),
    m("lwpla", "LW-PLA colorFabb", "anisotropo", "Impresión 3D", { densidad: 400, densidadMax: 1240, traccion: 10.8, E: 0.86, tMax: 55, tLimite: "Tg", fuente: F.lwpla, conf: "alta", origen: "Países Bajos", ambiente: "No apto al sol.", nota: "Valores espumado. Sin espumar: 43 MPa y 3,3 GPa." }),
    m("petg", "PETG", "anisotropo", "Impresión 3D", { traccion: 51, tMax: 71, tLimite: "deflexión a 0,45 MPa", precio: { v: 71900, moneda: "COP", unidad: "kg", fuente: F.precioFil }, colombia: "Disponible en tiendas nacionales", fuente: F.filamento, conf: "baja", nota: "PETG Basic, dato de un recopilador, dirección X-Y." }),
    m("asa", "ASA", "anisotropo", "Impresión 3D", { conf: "baja", ambiente: "El más adecuado de los imprimibles comunes para exterior.", colombia: "Se vende en Colombia, sin precio verificado", nota: "Sin ficha numérica verificada." }),
    m("abs", "ABS", "anisotropo", "Impresión 3D", { traccion: 33, tMax: 87, tLimite: "deflexión a 0,45 MPa", fuente: F.filamento, conf: "baja", nota: "Dato de un recopilador, dirección X-Y." }),
    m("nylon", "Nylon", "anisotropo", "Impresión 3D", { ambiente: "Absorbe agua y cambia de medida y rigidez.", conf: "baja", nota: "Sin ficha numérica verificada." }),
    m("pahtcf", "Nylon con fibra corta de carbono PAHT-CF", "compuesto", "Impresión 3D", { traccion: 92, conf: "baja", tMax: 194, tLimite: "deflexión a 0,45 MPa", fuente: F.filamento, nota: "Dato de un recopilador, en seco y en X-Y. Entre capas resiste mucho menos." }),
    m("sandwichAla", "Sándwich del ala: tela ±45 / núcleo / tela ±45", "compuesto", "Laminado propuesto", { conf: "baja", nota: "Las propiedades se calculan en la pestaña Estructuras con los datos de sus componentes. Sin probetas." }),
  ];
  const api = { lista, fuentes: F, ver: (id) => lista.find((x) => x.id === id), clases: { isotropo: "Isotrópico", anisotropo: "Anisotrópico", compuesto: "Compuesto" } };
  if (typeof module === "object") module.exports = api;
  else root.MaterialesCondor = api;
})(typeof window === "object" ? window : globalThis);
