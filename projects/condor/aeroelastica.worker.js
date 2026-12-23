// Análisis de flameo en segundo plano. Primero el ala con el mando fijo, luego el alerón.
importScripts(...["materiales", "registro", "polares", "calculo", "geometria", "aeroelastica"].map((n) => n + ".js" + location.search));
onmessage = ({ data: { id, P, materiales } }) => {
  try {
    for (const m of MaterialesCondor.lista) Object.assign(m, materiales[m.id] ?? {});
    postMessage({ id, r: AeroelasticaCondor.resumen(P, { fijo: true }) });
    postMessage({ id, fin: true, r: AeroelasticaCondor.resumen(P) });
  } catch (e) { postMessage({ id, error: String(e.message) }); }
};
