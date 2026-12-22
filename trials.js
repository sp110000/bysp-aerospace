(function (root, P) {
  "use strict";
  const limit = 80;
  const roles = ["Patrón comercial", "Bobinado propio"];
  const needed = ["ref", "protocol", "seconds", "thrust", "volts", "amps"];
  const present = (v) => (typeof v === "string" ? !!v.trim() : v > 0);
  const complete = (x) => needed.every((k) => present(x[k]));
  function valid(rows) {
    return (
      rows === undefined ||
      (Array.isArray(rows) &&
        rows.length <= limit &&
        rows.every(
          (r) =>
            r &&
            Object.keys(r).every((k) => ["at", "role", "data"].includes(k)) &&
            roles.includes(r.role) &&
            typeof r.at === "string" &&
            Number.isFinite(Date.parse(r.at)) &&
            new Date(r.at).toISOString() === r.at &&
            !!r.data &&
            P.valid(r.data) &&
            !!r.data.geometry &&
            complete(r.data) &&
            (r.role === roles[0] || !!r.data.lot?.trim()),
        ))
    );
  }
  function capture(p, role) {
    if (!P.supported(p) || P.stale(p))
      throw Error("Restaura el diseño asociado o duplica con ficha vacía.");
    if ((p.trials?.length || 0) >= limit)
      throw Error("Historial lleno. Exporta JSON e inicia otro proyecto.");
    const data = { ...p.power, geometry: P.signature(p) };
    const missing = needed.filter((k) => !present(data[k]));
    if (role === roles[1] && !data.lot?.trim()) missing.push("lot");
    if (missing.length)
      throw Error(
        "Falta completar " +
          missing.map((k) => P.fields.find((f) => f[0] === k)[1]).join(", ") +
          ".",
      );
    const r = { at: new Date().toISOString(), role, data };
    if (!valid([r]))
      throw Error("Ficha inválida. Revisa datos y tipo de muestra.");
    return r;
  }
  function metrics({ data: x }) {
    const watts = x.amps * x.volts;
    return { watts, yield: x.thrust / watts };
  }
  function compare(a, b) {
    if (!a || !b) return "Elige dos registros.";
    if (a.role === b.role) return "Selecciona un patrón y un bobinado propio.";
    const keys = ["geometry", "protocol", "seconds", "thrust", "volts"];
    const mismatch = keys.filter((k) => a.data[k] !== b.data[k]);
    if (mismatch.length)
      return (
        "Sin comparación por diferencias en " +
        mismatch
          .map((k) =>
            k === "geometry" ? "diseño" : P.fields.find((f) => f[0] === k)[1],
          )
          .join(", ") +
        "."
      );
    const [ref, test] = a.role === roles[0] ? [a, b] : [b, a];
    const delta = (metrics(test).watts / metrics(ref).watts - 1) * 100;
    return (
      "Potencia eléctrica del bobinado propio frente al patrón · " +
      (delta > 0 ? "+" : "") +
      delta.toFixed(2) +
      " % al mismo empuje. Confirma condiciones e incertidumbre antes de interpretar."
    );
  }
  function cell(v) {
    let s = String(v ?? "").replace(/[\r\n\t]/g, " ");
    if (typeof v === "string" && /^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  }
  function csv(p) {
    const rows = [
      [
        "Registro",
        "Guardado UTC",
        "Muestra",
        "Diseño actual",
        "Configuración",
        "Potencia DC por canal (W)",
        "Empuje por potencia (gf/W)",
        ...P.fields.map((f) => f[1]),
      ],
    ];
    (p.trials || []).forEach((r, i) => {
      const m = metrics(r);
      rows.push([
        i + 1,
        r.at,
        r.role,
        r.data.geometry === P.signature(p) ? "Sí" : "No",
        r.data.geometry,
        m.watts,
        m.yield,
        ...P.fields.map(([k]) => r.data[k]),
      ]);
    });
    return "\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  }
  function files(p) {
    return p.trials?.length ? { "banco/ensayos.csv": csv(p) } : {};
  }
  root.Trials = { limit, roles, valid, capture, metrics, compare, csv, files };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./power.js").Power : window.Power,
);
