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
    reuso: ["Wikipedia · programa de reutilización de SpaceX", "https://en.wikipedia.org/wiki/SpaceX_reusable_launch_system_development_program"],
    patentes: ["IAM · patentes para Starlink, secretos para cohetes", "https://www.iam-media.com/index.php/trade-secrets/article/patents-starlink-secrets-rockets-spacexs-ip-playbook"],
  };
  // Vehículo público con el que se contrasta el modelo. Isp del Merlin: cifras de 2013, las últimas publicadas.
  const falcon = {
    nombre: "Falcon 9", d: 3.66, largo: 70,
    e1: { seca: 22200, prop: 410900, n: 9, F: 845e3, ispSL: 282, ispV: 311 }, e2: { seca: 4000, prop: 107500, n: 1, F: 981e3, ispV: 348 }, cofia: 1700,
    publicado: { desechable: 22800, barco: 17500, corte1: 145, corte2: 514, cofia: 195, maxQ: 67 },
  };
  // Motores: solo empuje e impulso publicados. Son referencias de clase; ninguno está a la venta ni elegido.
  const motores = {
    tq12: { nombre: "Metano, clase TQ-12A", F: 800e3, F2: 944e3, ispSL: 284.5, ispV: 316, vac: 337, conf: "Empujes publicados del Zhuque-3. El impulso es el del TQ-12 anterior; el de vacío de la primera etapa se estima.", fuente: "tq12" },
    completo: { nombre: "Metano, ciclo completo a este tamaño", F: 800e3, F2: 944e3, ispSL: 327, ispV: 347, vac: 367, conf: "Este motor no existe. Lleva el impulso de la clase Raptor 2 (347 s publicados; tierra y tobera larga son hipótesis) al empuje de un TQ-12A.", fuente: "raptor" },
  };
  // [clave, nombre, unidad, valor, mín, máx, paso, origen]
  const parametros = [
    ["nave", "Masa de la nave", "t", 10, 0.5, 40, 0.5, "Objetivo"],
    ["d", "Diámetro", "m", 4.2, 2, 9, 0.1, "Hipótesis"],
    ["prop1", "Propelente de la primera etapa", "t", 400, 20, 3400, 5, "Hipótesis"],
    ["prop2", "Propelente de la segunda etapa", "t", 90, 5, 1500, 1, "Hipótesis"],
    ["n1", "Motores de la primera etapa", "", 9, 1, 33, 1, "Hipótesis"],
    ["empuje", "Empuje de cada motor en tierra", "kN", 800, 50, 2500, 5, "Publicado"],
    ["empuje2", "Empuje de la segunda etapa", "kN", 944, 50, 2700, 5, "Publicado"],
    ["ispSL", "Impulso específico en tierra", "s", 284.5, 240, 360, 0.5, "Publicado"],
    ["ispV", "Impulso específico en vacío, primera etapa", "s", 316, 260, 380, 0.5, "Hipótesis"],
    ["isp2", "Impulso específico de la segunda etapa", "s", 337, 280, 385, 0.5, "Publicado"],
    ["eps1", "Masa seca de la primera etapa", "% de la etapa", 6.5, 4, 15, 0.1, "Hipótesis"],
    ["eps2", "Masa seca de la segunda etapa", "% de la etapa", 5, 3, 15, 0.1, "Hipótesis"],
    ["cofia", "Cofia o adaptador de la nave", "t", 1.5, 0, 10, 0.1, "Hipótesis"],
    ["orbita", "Altitud de la órbita", "km", 300, 180, 800, 10, "Objetivo"],
    ["lat", "Latitud del lanzamiento", "°", 11.5, 0, 60, 0.5, "Hipótesis"],
    ["gMax", "Aceleración máxima", "g", 4, 2.5, 6, 0.1, "Hipótesis"],
  ];
  // Otros cohetes con cifras publicadas: masa al despegue y carga en órbita baja, kg.
  const otros = [["Falcon 9, no regresa", 549054, 22800, "f9web"], ["Falcon 9, aterriza en barco", 549054, 17500, "f9barco"], ["Zhuque-3E, no regresa", 654500, 21300, "zq3"], ["Zhuque-3E, aterriza lejos", 654500, 18300, "zq3"], ["Zhuque-3E, vuelve a la base", 654500, 12500, "zq3"]];
  // Lo que falta para llevar algo real, y más aún personas.
  const pendientes = [["Motores", "No existen en Colombia y no se diseñan aquí. Haría falta un proveedor autorizado o un programa nacional con banco de pruebas."], ["Escape de la tripulación", "Un cohete tripulado necesita sacar a la nave ante una falla en cualquier momento. No está diseñado."], ["Reentrada de la nave", "El vientre oscuro es una reserva de espacio para la protección térmica. No hay cálculo térmico ni estabilidad."], ["Estructura", "Las masas secas son hipótesis. Falta calcular paredes, pandeo, presión y uniones."], ["Guiado y aterrizaje", "Solo se presupuesta el propelente del regreso. No hay control ni navegación."], ["Seguridad en tierra", "Oxígeno y metano líquidos exigen instalaciones y zonas de exclusión autorizadas."], ["Permisos", "Lanzamiento, espacio aéreo, seguro y registro del objeto espacial. Consulta a la Fuerza Aeroespacial, la Aerocivil y la Cancillería."], ["Presupuesto", "Sin precio. No hay cotizaciones y no se inventan."]];
  const opciones = {
    mision: [["orbita", "Órbita baja"], ["espacio", "Salto al espacio, 100 km"], ["estratosfera", "Estratosfera, 40 km"]],
    regreso: [["barco", "Aterriza lejos, en barco o plataforma"], ["base", "Vuelve al punto de partida"], ["desechable", "No regresa"]],
    motor: [["tq12", "Clase TQ-12A (metano)"], ["completo", "Ciclo completo (hipotético)"]],
    cabeza: [["nave", "Nave alada"], ["cofia", "Cofia de carga"]],
  };
  const base = { mision: "orbita", regreso: "barco", motor: "tq12", cabeza: "nave", ...Object.fromEntries(parametros.map((p) => [p[0], p[3]])) };
  const api = { fuentes, falcon, motores, parametros, opciones, otros, pendientes, base, revision: "A", madurez: "M1" };
  if (typeof module === "object") module.exports = api; else root.RegistroJaguar = api;
})(typeof window === "object" ? window : globalThis);
