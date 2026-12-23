// Escala M0–M8. El software solo puede sostener M1. M2 exige que una persona revise
// el sólido, y desde M3 se añade evidencia física con huella del documento.
(function (root) {
  const niveles = [
    ["Concepto", ["concepto"]],
    ["Modelo digital", ["prueba-software"]],
    ["CAD paramétrico", ["solido-parametrico"]],
    ["Revisión dimensional", ["medicion"]],
    ["Prototipo fabricado", ["registro-fabricacion"]],
    ["Inspección física", ["informe-inspeccion"]],
    ["Ensayos de banco documentados", ["informe-ensayo"]],
    ["Validación especializada", ["dictamen-externo"]],
    ["Producto liberado para fabricación", ["acta-liberacion"]],
  ];
  const fecha = (s) =>
    /^\d{4}-\d{2}-\d{2}$/.test(s ?? "") &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  function defecto(e) {
    const n = niveles[e?.nivel];
    if (!n || !Number.isInteger(e.nivel)) return "nivel desconocido";
    if (!n[1].includes(e.tipo))
      return `M${e.nivel} no admite evidencia "${e.tipo}"`;
    if (typeof e.ref !== "string" || !e.ref.trim()) return "falta referencia";
    if (!fecha(e.fecha)) return "fecha inválida";
    if (e.nivel >= 2) {
      if (typeof e.responsable !== "string" || !e.responsable.trim())
        return `M${e.nivel} exige responsable humano`;
      if (e.nivel >= 3 && !/^[0-9a-f]{64}$/.test(e.sha256 ?? ""))
        return `M${e.nivel} exige huella SHA-256 del documento`;
    }
    return null;
  }
  function evaluar({ declarado, evidencia }) {
    const errores = [],
      cubiertos = new Set();
    for (const e of evidencia) {
      const fallo = defecto(e);
      if (fallo) errores.push(fallo);
      else cubiertos.add(e.nivel);
    }
    // Un nivel solo cuenta si todos los anteriores están cubiertos.
    let sostenido = -1;
    while (cubiertos.has(sostenido + 1)) sostenido++;
    if (!Number.isInteger(declarado) || declarado > sostenido)
      errores.push(
        `Se declara M${declarado} y la evidencia sostiene ${sostenido < 0 ? "ningún nivel" : "M" + sostenido}`,
      );
    return {
      ok: !errores.length,
      sostenido,
      errores,
      nombre: niveles[declarado]?.[0] ?? "Desconocido",
    };
  }
  const api = { niveles: niveles.map(([n]) => n), evaluar };
  if (typeof module === "object") module.exports = api;
  else root.Madurez = api;
})(typeof window === "undefined" ? globalThis : window);
