// Toysco Hidrógeno: datos publicados, hipótesis, límites y listas de la empresa que licúa hidrógeno.
(function (root) {
  const fuentes = {
    doe: ["DOE 9013 · energía para comprimir y licuar", "https://www.hydrogen.energy.gov/docs/hydrogenprogramlibraries/pdfs/9013_energy_requirements_for_hydrogen_gas_compression.pdf"],
    costo: ["DOE 19001 · licuefacción actual", "https://www.hydrogen.energy.gov/pdfs/19001_hydrogen_liquefaction_costs.pdf"],
    pem: ["DOE · metas de electrólisis PEM", "https://www.energy.gov/eere/fuelcells/technical-targets-proton-exchange-membrane-electrolysis"],
    hylial: ["Air Liquide · licuadores de 1 a 60 t al día", "https://engineering-technologies.airliquide.com/technologies/hydrogen-syngas/hydrogen-liquefier-small-mid-scale"],
    kennedy: ["NASA · evaporación de los tanques de Kennedy", "https://ntrs.nasa.gov/api/citations/20110014372/downloads/20110014372.pdf"],
    iso: ["ISO 14687:2025 · calidad del hidrógeno", "https://standards.iteh.ai/catalog/standards/iso/a734a145-fd3b-4ba9-8fbc-023451f3cf1e/iso-14687-2025"],
    nz: ["Borrador neozelandés con la tabla de ISO 14687:2019", "https://consultations.standards.govt.nz/draft-standards/hydrogen-standards-pc/user_uploads/dz-14687.pdf"],
    osha: ["OSHA 1910.103 · hidrógeno licuado", "https://www.law.cornell.edu/cfr/text/29/1910.103"],
    nasa: ["NASA · seguridad con hidrógeno", "https://www.nasa.gov/wp-content/uploads/2025/01/chapter-06.pdf"],
    d1347: ["Decreto 1347 de 2021 · accidentes mayores", "https://quimicos.minambiente.gov.co/wp-content/uploads/2021/12/DECRETO-1347-DEL-26-DE-OCTUBRE-DE-2021.pdf"],
    d1476: ["Decreto 1476 de 2022 · hidrógeno", "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=191408"],
    minas: ["Minenergía · normas de hidrógeno", "https://www.minenergia.gov.co/es/ecosistema-hidrogeno-colombia/h2-en-colombia/normatividad/"],
  };
  // [clave, nombre, unidad, valor, mín, máx, paso, origen, fuente]
  const parametros = [
    ["cap", "Producción de la planta", "kg al día", 1000, 10, 60000, 10, "Hipótesis", null],
    ["disp", "Días del año en marcha", "%", 90, 10, 100, 1, "Hipótesis", null],
    ["sec", "Energía para licuar", "kWh/kg", 12, 3.9, 25, 0.1, "Publicado, 10 a 13", "doe"],
    ["elec", "Energía para hacer el hidrógeno del agua", "kWh/kg", 55, 40, 80, 0.5, "Publicado", "pem"],
    ["tanque", "Capacidad total de tanques", "kg", 20000, 100, 1000000, 100, "Hipótesis", null],
    ["ner", "Evaporación de un tanque lleno", "% al día", 0.17, 0.01, 5, 0.01, "Estimado desde Kennedy", "kennedy"],
    ["lleno", "Llenado máximo permitido", "%", 90, 50, 95, 1, "Hipótesis", null],
    ["dT", "Calentamiento del agua de enfriamiento", "°C", 10, 3, 20, 1, "Hipótesis", null],
    ["tarifa", "Tarifa de energía, 0 si no la tienes", "COP/kWh", 0, 0, 5000, 1, "La escribes tú", null],
  ];
  const fisica = { rho: 70.8, hierve: -253, ideal: 3.9, agua: 18.015 / 2.016, pci: 33.3, umbral: 50000, galon: 0.003785411784 };
  // Grado D, tipo II (líquido). [clave, nombre, unidad, límite, es mínimo]
  const calidad = [["indice", "Pureza de hidrógeno", "%", 99.97, true], ["agua", "Agua", "ppm", 5], ["oxigeno", "Oxígeno", "ppm", 5], ["nitrogeno", "Nitrógeno", "ppm", 300], ["helio", "Helio", "ppm", 300], ["co2", "Dióxido de carbono", "ppm", 2], ["co", "Monóxido de carbono", "ppm", 0.2], ["hc", "Hidrocarburos sin metano", "ppm", 2], ["azufre", "Azufre total", "ppm", 0.004], ["amoniaco", "Amoniaco", "ppm", 0.1], ["polvo", "Partículas", "mg/kg", 1]];
  // Distancias mínimas de OSHA, tabla H-4, en pies. Columnas: hasta 3.500, 15.000 y 30.000 galones.
  const distancias = [["Edificio resistente al fuego", 5, 5, 5], ["Edificio no combustible", 25, 50, 75], ["Otros edificios", 50, 75, 100], ["Ventanas y tomas de aire", 75, 75, 75], ["Líquidos inflamables", 50, 75, 100], ["Otro tanque de hidrógeno líquido", 5, 5, 5], ["Otros gases inflamables", 50, 75, 100], ["Oxígeno líquido", 100, 100, 100], ["Sólidos combustibles", 50, 75, 100], ["Llamas y soldadura", 50, 50, 50], ["Grupos de personas", 75, 75, 75]];
  const ronda = [["alivio", "Válvulas de alivio y venteo sin hielo ni agua"], ["tierra", "Tanques y tuberías conectados a tierra"], ["ignicion", "Zona sin llamas, soldadura ni equipos que den chispa"], ["aire", "Sin aire líquido goteando en tubería mal aislada"], ["detector", "Detectores de hidrógeno y alarma probados"], ["salida", "Accesos, ventilación y salidas libres"], ["aviso", "Avisos de hidrógeno licuado visibles"]];
  const carga = [["tierra", "Camión y tanque unidos a tierra"], ["zona", "Zona despejada y sin fuentes de ignición"], ["purga", "Manguera purgada y sin fugas"], ["alivio", "Alivio del camión funcionando"], ["guia", "Conductor autorizado y papeles completos"]];
  const tramites = [["Programa de Prevención de Accidentes Mayores", "Aplica desde 50 t de hidrógeno en el sitio. También se suman otras sustancias peligrosas.", "d1347"], ["Proyecto de hidrógeno e incentivos", "La Ley 2099 y su decreto definen el hidrógeno verde y azul y sus beneficios.", "d1476"], ["Transporte por carretera", "El decreto pide actualizar los requisitos para llevar hidrógeno. Confirma la regla vigente.", "d1476"], ["Permiso ambiental y uso del suelo", "No confirmamos qué licencia exige una planta de este tamaño. Consulta a la autoridad ambiental y al municipio.", "minas"], ["Bomberos y plan de emergencia", "Consulta al cuerpo de bomberos del municipio.", null]];
  const proceso = [["Agua", "Se limpia hasta quedar casi pura."], ["Electrólisis", "La electricidad separa hidrógeno y oxígeno."], ["Purificación", "Se quitan agua y oxígeno: en frío se congelan y tapan la planta."], ["Preenfriado", "Nitrógeno frío lo baja a unos −193 °C."], ["Enfriado final", "Se enfría más y un catalizador lo pasa a parahidrógeno, para que no se evapore solo."], ["Tanque", "Queda líquido a −253 °C, en un tanque de doble pared al vacío."]];
  const base = Object.fromEntries(parametros.map((p) => [p[0], p[3]])), api = { fuentes, parametros, fisica, calidad, distancias, ronda, carga, tramites, proceso, base, revision: "B", madurez: "M1" };
  if (typeof module === "object") module.exports = api; else root.RegistroHidrogeno = api;
})(typeof window === "object" ? window : globalThis);
