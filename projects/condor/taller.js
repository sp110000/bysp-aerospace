// Modo Taller del Cóndor S1: cómo se obtiene cada parte y quién debe revisarla.
(function (root) {
  const clases = { local: "Fabricación local", importar: "Importar", mecanizar: "Mecanizar", composites: "Materiales compuestos", imprimir: "Impresión 3D", util: "Utillaje", prototipo: "Prototipo no resistente", especial: "Fabricación especializada" };
  // [parte, clases, inspección profesional, variante o "", cómo]
  const partes = [
    ["Pieles sándwich del ala", ["composites", "especial"], true, "sandwich", "Moldes hembra de media semiala. Vacío y horno."],
    ["Cordones de carbono UD", ["composites", "especial"], true, "", "Útil largo y recto. Probetas de cada lote."],
    ["Alma y costillas", ["composites", "local"], true, "", "Placa sándwich cortada con plantilla."],
    ["Góndola sándwich", ["composites", "especial"], true, "sandwich", "Dos mitades en molde y unión pegada."],
    ["Jaula de tubo 4130", ["local", "mecanizar", "especial"], true, "tubular", "Bocas de pescado, soldadura TIG e inspección de cada nudo."],
    ["Tela ORATEX del ala", ["importar", "local"], true, "tubular", "Adhesivo y planchado según el fabricante."],
    ["Tubo de cola", ["composites", "especial"], true, "", "Enrollado sobre mandril."],
    ["Empenaje y superficies móviles", ["composites", "local"], true, "", "Sándwich fino. Equilibrado de masas."],
    ["Herrajes de unión del ala", ["mecanizar", "especial"], true, "", "Material con certificado y control dimensional."],
    ["Cúpula de acrílico", ["especial", "local"], true, "", "Termoformado sobre molde. Sin distorsión óptica."],
    ["Motor REX 30 y controlador", ["importar"], true, "", "No se modifican. Banco antes de instalar."],
    ["Hélice", ["especial", "importar"], true, "", "A un fabricante de hélices."],
    ["Batería", ["especial", "importar"], true, "", "Carcasa, ventilación, fusibles y gestión de celdas. Riesgo de incendio."],
    ["Laminado solar", ["composites", "especial"], true, "", "Encapsulado flexible. Prueba de aislamiento."],
    ["Asiento, arnés y su anclaje", ["composites", "importar"], true, "", "Cargas de aterrizaje de emergencia sin calcular."],
    ["Tren y freno", ["mecanizar", "importar"], true, "", "Rueda y freno comerciales."],
    ["Instrumentos y radio", ["importar"], true, "", "Equipos aprobados según la autoridad."],
    ["Plantillas, guías y soportes de corte", ["imprimir", "util", "local"], false, "", "PETG o ASA. No vuelan."],
    ["Machos y cunas de molde", ["util", "local", "mecanizar"], false, "", "Fresado CNC en espuma o MDF, o impresión por tramos."],
    ["Maqueta de cabina a tamaño real", ["prototipo", "local"], false, "", "Madera y cartón: ergonomía y visibilidad."],
    ["Maqueta de exposición", ["imprimir", "prototipo"], false, "", "STL y 3MF de esta página."],
  ];
  // Herramientas evaluadas: [nombre, licencia, para qué, decisión]
  const herramientas = [
    ["XFOIL 6.99", "GPL", "Perfiles 2D", "En uso, fuera del navegador"],
    ["CalculiX 2.21", "GPL", "Elementos finitos", "En uso para el contraste del ala"],
    ["JavaScript y WebGL2", "Estándar web", "Cálculo y modelo 3D", "En uso, sin librerías nuevas"],
    ["Python 3", "PSF", "Guiones de cálculo", "En uso"],
    ["NumPy y SciPy", "BSD", "Álgebra y ajuste", "No hicieron falta aquí"],
    ["FreeCAD, Open CASCADE y CadQuery", "LGPL / Apache", "Sólidos STEP", "Siguiente paso: superficies maestras. El C19 ya usa CadQuery"],
    ["OpenVSP", "NOSA", "Paneles y resistencia mojada", "Siguiente contraste del modelo aerodinámico"],
    ["OpenFOAM", "GPL", "CFD", "No ejecutado. Requiere malla y horas de cálculo"],
    ["Gmsh y ParaView", "GPL / BSD", "Mallado y visualización", "No ejecutados. La malla del ala la crea el guion"],
    ["Three.js y WebAssembly", "MIT / estándar", "Visor", "No necesarios: el visor propio pesa menos"],
  ];
  const riesgos = [
    ["Flameo", "Calculado para el ala. El S1 necesita el contrapeso de los alerones: sin él aparece antes de 1,2 VD. Cola, timones y tubo de cola siguen sin calcular, y falta el ensayo de vibración en tierra."],
    ["Incendio de la batería", "Sin ensayo de propagación ni diseño de carcasa."],
    ["Pandeo de la piel", "CalculiX da un factor cercano al 1,5 exigido y aún baja al refinar la malla."],
    ["Pérdida y barrena", "El método no predice el comportamiento después de la pérdida."],
    ["Cola y hélice", "La estela de la góndola y la deriva sobre la hélice no está calculada."],
    ["Protección del piloto", "Anclajes, asiento y proa sin cálculo de impacto."],
  ];
  const evidencias = [
    ["M1 · Modelo digital", "Modelo y cálculo reproducibles", true],
    ["M2 · CAD paramétrico", "Superficies y sólidos STEP revisados por un diseñador", false],
    ["M3 · Revisión dimensional", "Planos y tolerancias firmados", false],
    ["M4 · Prototipo fabricado", "Probetas y elementos construidos", false],
    ["M5 · Inspección física", "Registro dimensional y de laminado", false],
    ["M6 · Ensayos de banco", "Carga estática, vibración y motor en banco", false],
    ["M7 · Validación especializada", "Informe de un ingeniero aeronáutico y trámite ante Aerocivil", false],
  ];
  const api = { clases, partes, herramientas, riesgos, evidencias };
  if (typeof module === "object") module.exports = api; else root.TallerCondor = api;
})(typeof window === "object" ? window : globalThis);
