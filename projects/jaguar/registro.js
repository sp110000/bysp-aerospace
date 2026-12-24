// Fuente única del Jaguar R1: datos públicos de cohetes reales, hipótesis propias y versiones.
// SI: kg, m, s, N. Lo publicado lleva fuente. Lo demás es HIPÓTESIS y se puede editar.
(function (root) {
  const fuentes = {
    guia: ["SpaceX · Falcon User's Guide, mayo de 2025", "https://www.spacex.com/assets/media/falcon-users-guide-2025-05-09.pdf"],
    f9: ["Wikipedia · Falcon 9 Full Thrust (ficha de Espace & Exploration n.º 39)", "https://en.wikipedia.org/wiki/Falcon_9_Full_Thrust"],
    f9web: ["SpaceX · Falcon 9", "https://www.spacex.com/vehicles/falcon-9/"],
    f9barco: ["Payload · capacidad usada en Falcon 9", "https://payloadspace.com/underutilized-capacity-on-dedicated-customer-falcon-9-rides-payload-research/"],
    merlin: ["Wikipedia · Merlin", "https://en.wikipedia.org/wiki/SpaceX_Merlin"],
    raptor: ["Wikipedia · Raptor", "https://en.wikipedia.org/wiki/SpaceX_Raptor"],
    zq3: ["Wikipedia · Zhuque-3", "https://en.wikipedia.org/wiki/Zhuque-3"],
    tq12: ["Wikipedia · TQ-12", "https://en.wikipedia.org/wiki/TQ-12"],
    starship: ["Wikipedia · Starship", "https://en.wikipedia.org/wiki/SpaceX_Starship"],
    glenn: ["Wikipedia · New Glenn", "https://en.wikipedia.org/wiki/New_Glenn"],
    neutron: ["Wikipedia · Neutron", "https://en.wikipedia.org/wiki/Rocket_Lab_Neutron"],
    terran: ["Wikipedia · Terran R", "https://en.wikipedia.org/wiki/Terran_R"],
    nova: ["Wikipedia · Nova", "https://en.wikipedia.org/wiki/Stoke_Space_Nova"],
    cz12a: ["Wikipedia · Long March 12A", "https://en.wikipedia.org/wiki/Long_March_12A"],
    tianlong: ["Wikipedia · Tianlong-3", "https://en.wikipedia.org/wiki/Tianlong-3"],
    vulcan: ["Wikipedia · Vulcan Centaur", "https://en.wikipedia.org/wiki/Vulcan_Centaur"],
    ariane: ["Wikipedia · Ariane 6", "https://en.wikipedia.org/wiki/Ariane_6"],
    be3: ["Wikipedia · BE-3", "https://en.wikipedia.org/wiki/BE-3"],
    sivb: ["Wikipedia · S-IVB, etapa del Saturn V", "https://en.wikipedia.org/wiki/S-IVB"],
    rl10: ["Wikipedia · RL10", "https://en.wikipedia.org/wiki/RL10"],
    reuso: ["Wikipedia · programa de reutilización de SpaceX", "https://en.wikipedia.org/wiki/SpaceX_reusable_launch_system_development_program"],
    patentes: ["IAM · patentes para Starlink, secretos para cohetes", "https://www.iam-media.com/index.php/trade-secrets/article/patents-starlink-secrets-rockets-spacexs-ip-playbook"],
  };
  // Vehículo público con el que se contrasta el modelo. Isp del Merlin: cifras de 2013, las últimas publicadas.
  const falcon = {
    nombre: "Falcon 9", d: 3.66, largo: 70,
    e1: { seca: 22200, prop: 410900, n: 9, F: 845e3, ispSL: 282, ispV: 311 }, e2: { seca: 4000, prop: 107500, n: 1, F: 981e3, ispV: 348 }, cofia: 1700,
    publicado: { desechable: 22800, barco: 17500, corte1: 145, corte2: 514, cofia: 195, maxQ: 67 },
  };
  // Metas de los motores Toysco: empuje e impulso publicados de motores reales. No son motores que se vayan a comprar.
  const motores = {
    tq12: { nombre: "Metano, clase TQ-12A", F: 800e3, F2: 944e3, n1: 9, ispSL: 284.5, ispV: 316, vac: 337, conf: "Empujes publicados del Zhuque-3. El impulso es el del TQ-12 anterior; el de vacío de la primera etapa se estima.", fuente: "tq12" },
    zenith: { nombre: "Metano, clase Zenith", F: 444e3, F2: 944e3, n1: 16, ispSL: 310, ispV: 345, vac: 337, conf: "Empuje e impulso publicados por Stoke Space, repartidos entre sus 7 motores. Está en desarrollo. La segunda etapa conserva las cifras de la clase TQ.", fuente: "nova" },
    completo: { nombre: "Metano, ciclo completo a este tamaño", F: 800e3, F2: 944e3, n1: 9, ispSL: 327, ispV: 347, vac: 367, conf: "Este motor no existe. Lleva el impulso de la clase Raptor 2 (347 s publicados; tierra y tobera larga son hipótesis) al empuje de un TQ-12A.", fuente: "raptor" },
  };
  // Combustible de la segunda etapa. Un motor. eps: masa vacía, % de la etapa.
  const arriba = {
    hidrogeno: { nombre: "Hidrógeno", F: 889.5e3, isp: 445, eps: 10.9, conf: "Empuje e impulso publicados del BE-3U, uno solo. La masa vacía sale del cálculo de estructura; el S-IVB, con 109 t de propelente, tenía un 11 %. Mezcla del RL10, 5,88 a 1.", fuentes: ["be3", "sivb", "rl10"] },
    metano: { nombre: "Metano", F: 944e3, isp: 337, eps: 7.7, conf: "Empuje publicado del TQ-15A e impulso del TQ-12 de vacío. La masa vacía sale del cálculo de estructura.", fuentes: ["zq3", "tq12"] },
  };
  // [clave, nombre, unidad, valor, mín, máx, paso, origen]
  const parametros = [
    ["nave", "Masa de la nave", "t", 10, 0.5, 40, 0.5, "Objetivo"],
    ["d", "Diámetro", "m", 4.2, 2, 9, 0.1, "Hipótesis"],
    ["prop1", "Propelente de la primera etapa", "t", 400, 20, 3400, 5, "Hipótesis"],
    ["prop2", "Propelente de la segunda etapa", "t", 80, 5, 1500, 1, "Hipótesis"],
    ["n1", "Motores de la primera etapa", "", 9, 1, 33, 1, "Hipótesis"],
    ["empuje", "Empuje de cada motor en tierra", "kN", 800, 50, 2500, 5, "Publicado"],
    ["empuje2", "Empuje de la segunda etapa", "kN", 889.5, 50, 2700, 5, "Publicado"],
    ["ispSL", "Impulso específico en tierra", "s", 284.5, 240, 360, 0.5, "Publicado"],
    ["ispV", "Impulso específico en vacío, primera etapa", "s", 316, 260, 380, 0.5, "Hipótesis"],
    ["isp2", "Impulso específico de la segunda etapa", "s", 445, 280, 470, 0.5, "Publicado"],
    ["eps1", "Masa seca de la primera etapa", "% de la etapa", 8.8, 4, 15, 0.1, "Cálculo de estructura"],
    ["eps2", "Masa seca de la segunda etapa", "% de la etapa", 10.9, 3, 18, 0.1, "Cálculo de estructura"],
    ["cofia", "Cofia o adaptador de la nave", "t", 1.5, 0, 10, 0.1, "Hipótesis"],
    ["orbita", "Altitud de la órbita", "km", 300, 180, 800, 10, "Objetivo"],
    ["lat", "Latitud del lanzamiento", "°", 11.5, 0, 60, 0.5, "Hipótesis"],
    ["gMax", "Aceleración máxima", "g", 4, 2.5, 6, 0.1, "Hipótesis"],
    ["rn", "Radio de la nariz de la nave", "m", 0.6, 0.2, 1.5, 0.05, "Hipótesis"],
    ["bq", "Inclinación lateral en el planeo", "°", 60, 30, 70, 1, "Hipótesis"],
  ];
  // Otras configuraciones con cifras publicadas: masa al despegue y carga en órbita baja, kg.
  const otros = [["Falcon 9, no regresa", 549054, 22800, "f9web"], ["Zhuque-3E, no regresa", 654500, 21300, "zq3"], ["Zhuque-3E, vuelve a la base", 654500, 12500, "zq3"], ["Long March 12A, no regresa", 437000, 9000, "cz12a"], ["Nova Pathfinder, no regresa", 227000, 7000, "nova"]];
  // Competidores, consultados el 24 de diciembre de 2026. Masa al despegue y carga en órbita baja en kg; null: sin dato publicado.
  // [cohete, empresa, estado, qué recupera, masa, carga, motores de la primera etapa, combustible, fuente]
  const competidores = [
    ["Falcon 9", "SpaceX, Estados Unidos", "En servicio", "Primera etapa, en barco", 549054, 17500, 9, "Queroseno", "f9barco"],
    ["Starship, bloque 3", "SpaceX, Estados Unidos", "En vuelos de prueba", "Las dos etapas, por diseño", 5300000, 100000, 33, "Metano", "starship"],
    ["New Glenn 7×2", "Blue Origin, Estados Unidos", "Voló 3 veces y aterrizó 2. Parado desde la explosión en banco de mayo de 2026", "Primera etapa, en barco", null, 45000, 7, "Metano; hidrógeno arriba", "glenn"],
    ["Neutron", "Rocket Lab, Estados Unidos", "En desarrollo, primer vuelo en 2027", "Primera etapa con la cofia, en barco", null, 13000, 9, "Metano", "neutron"],
    ["Terran R", "Relativity Space, Estados Unidos", "En desarrollo", "Primera etapa", null, 23500, 13, "Metano", "terran"],
    ["Nova Pathfinder", "Stoke Space, Estados Unidos", "En desarrollo, primer vuelo en 2027", "Las dos etapas, por diseño", 227000, 3000, 7, "Metano; hidrógeno arriba", "nova"],
    ["Zhuque-3E", "LandSpace, China", "Versión futura. El Zhuque-3 inicial aterrizó en agosto de 2026", "Primera etapa, lejos", 654500, 18300, 9, "Metano", "zq3"],
    ["Long March 12A", "SAST, China", "Llegó a órbita en 2025; no logró aterrizar", "Primera etapa", 437000, 6000, 7, "Metano", "cz12a"],
    ["Tianlong-3", "Space Pioneer, China", "Falló su primer vuelo, en abril de 2026", "Primera etapa, por diseño. La carga no aclara si incluye el regreso", 590000, 17000, 9, "Queroseno", "tianlong"],
    ["Vulcan Centaur", "ULA, Estados Unidos", "En servicio", "Nada", 546700, 27200, 2, "Metano y aceleradores sólidos; hidrógeno arriba", "vulcan"],
    ["Ariane 64", "ArianeGroup, Europa", "En servicio", "Nada", 860000, 21650, 1, "Hidrógeno y aceleradores sólidos", "ariane"],
  ];
  // Ideas de los competidores que se prueban en el Jaguar.
  const ideas = [
    ["Dieciséis motores Toysco con el nivel del Zenith, de Stoke Space", { n1: 16, empuje: 444, ispSL: 310, ispV: 345 }, "Empuje e impulso publicados. El motor está en desarrollo. La segunda etapa no cambia.", "nova"],
    ["Volver a metano en la segunda etapa", { comb2: "metano", empuje2: 944, isp2: 337, eps2: 7.7 }, "Un solo combustible y un cohete más corto, a cambio de carga.", "zq3"],
  ];
  // Lo que falta para llevar algo real, y más aún personas.
  const pendientes = [["Motores", "Serán propiedad de Toysco. Hoy solo están sus requisitos. Falta el equipo de propulsión, el banco de pruebas autorizado y los ensayos."], ["Escape de la tripulación", "Un cohete tripulado necesita sacar a la nave ante una falla en cualquier momento. No está diseñado."], ["Regreso de la nave", "Hay un primer cálculo de planeo, calor y tejas. Faltan estabilidad y control, túnel de viento, CFD, uniones entre tejas, daño por golpes y ensayos en chorro de plasma."], ["Estructura", "Hay un primer cálculo de paredes, cúpulas y pandeo. Faltan elementos finitos, soldaduras ensayadas, vibración, fatiga, cargas del aterrizaje y prueba de presión."], ["Fabricación en Colombia", "La lista de piezas dice qué se puede hacer aquí y qué hay que importar o desarrollar. No hay acuerdos ni cotizaciones con ningún taller."], ["Hidrógeno", "Hierve a −253 °C, se escapa con facilidad y ocupa mucho espacio. Falta calcular el aislamiento y las pérdidas en espera."], ["Guiado y aterrizaje", "Solo se presupuesta el propelente del regreso. No hay control ni navegación."], ["Seguridad en tierra", "Oxígeno, metano e hidrógeno líquidos exigen instalaciones y zonas de exclusión autorizadas."], ["Permisos", "Lanzamiento, espacio aéreo, seguro y registro del objeto espacial. Consulta a la Fuerza Aeroespacial, la Aerocivil y la Cancillería."], ["Presupuesto", "Sin precio. No hay cotizaciones y no se inventan."]];
  const opciones = {
    mision: [["orbita", "Órbita baja"], ["espacio", "Salto al espacio, 100 km"], ["estratosfera", "Estratosfera, 40 km"]],
    regreso: [["barco", "Aterriza lejos, en barco o plataforma"], ["base", "Vuelve al punto de partida"], ["desechable", "No regresa"]],
    motor: [["tq12", "Toysco TM-1, meta nivel TQ-12A"], ["zenith", "Toysco TM-1, meta nivel Zenith, 16 motores"], ["completo", "Toysco TM-1, meta de ciclo completo"]],
    comb2: [["hidrogeno", "Hidrógeno"], ["metano", "Metano"]],
    cabeza: [["nave", "Nave alada"], ["cofia", "Cofia de carga"]],
  };
  const base = { mision: "orbita", regreso: "barco", motor: "tq12", comb2: "hidrogeno", cabeza: "nave", ...Object.fromEntries(parametros.map((p) => [p[0], p[3]])) };
  const api = { fuentes, falcon, motores, arriba, parametros, opciones, otros, competidores, ideas, pendientes, base, revision: "D", madurez: "M1" };
  if (typeof module === "object") module.exports = api; else root.RegistroJaguar = api;
})(typeof window === "object" ? window : globalThis);
