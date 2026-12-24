// Motor de ensamble por piezas. Sirve para cualquier cohete o aeronave: recibe piezas {id, conj, masa, clase, tras:[ids]}
// y dice qué se puede montar, qué se puede quitar, en qué orden y qué falta. No guarda nada ni toca la pantalla.
(function (root) {
  const CLASES = ["FABRICAR", "IMPRIMIR", "MECANIZAR", "COMPRAR", "SUBCONTRATAR", "INVESTIGAR"], PAIS = ["si", "preparar", "no"];
  function errores(partes, conjuntos) {
    const e = [], por = new Map(); for (const p of partes) { if (por.has(p.id)) e.push(`${p.id}: repetida`); por.set(p.id, p); }
    for (const p of partes) { if (!CLASES.includes(p.clase)) e.push(`${p.id}: clase desconocida`); if (!PAIS.includes(p.pais)) e.push(`${p.id}: origen desconocido`); if (!conjuntos.some((c) => c[0] === p.conj)) e.push(`${p.id}: conjunto desconocido`); if (p.masa !== null && !(p.masa > 0)) e.push(`${p.id}: masa inválida`); for (const t of p.tras) if (!por.has(t)) e.push(`${p.id}: falta ${t}`); }
    return e;
  }
  // Recibe las piezas en el orden deseado y lo respeta mientras las dependencias lo permitan.
  function ordena(partes) { const o = [], s = new Set(); let resto = partes.slice(); while (resto.length) { const i = resto.findIndex((p) => p.tras.every((t) => s.has(t))); if (i < 0) throw new Error("Dependencias en círculo: " + resto.map((p) => p.id).join(", ")); const [p] = resto.splice(i, 1); o.push(p); s.add(p.id); } return o; }
  function crea(entrada, conjuntos) {
    const e = errores(entrada, conjuntos); if (e.length) throw new Error(e.join("; "));
    const orden = ordena(entrada), por = new Map(orden.map((p) => [p.id, p])), usan = new Map(orden.map((p) => [p.id, []])); for (const p of orden) for (const t of p.tras) usan.get(t).push(p.id);
    const falta = (id, S) => por.get(id).tras.filter((t) => !S.has(t)), estorba = (id, S) => usan.get(id).filter((t) => S.has(t));
    const conDeps = (ids) => { const s = new Set(), v = (id) => { if (!s.has(id)) { por.get(id).tras.forEach(v); s.add(id); } }; ids.forEach(v); return s; };
    const api = {
      orden, por, conjuntos, falta, estorba,
      monta(id, S) { if (!por.has(id) || S.has(id) || falta(id, S).length) return S; return new Set([...S, id]); },
      quita(id, S) { if (!S.has(id) || estorba(id, S).length) return S; const n = new Set(S); n.delete(id); return n; },
      siguiente: (S) => orden.find((p) => !S.has(p.id) && !falta(p.id, S).length) ?? null,
      ultima: (S) => orden.findLast((p) => S.has(p.id) && !estorba(p.id, S).length) ?? null,
      // Monta un conjunto entero con todo lo que necesita antes.
      montaConjunto: (c, S) => new Set([...S, ...conDeps(orden.filter((p) => p.conj === c).map((p) => p.id))]),
      // Descarta ids desconocidos y piezas sin su apoyo: un archivo viejo nunca deja un armado imposible.
      limpia: (ids) => { const q = new Set(ids), S = new Set(); for (const p of orden) if (q.has(p.id) && p.tras.every((t) => S.has(t))) S.add(p.id); return S; },
      masa: (S) => orden.reduce((a, p) => a + (S.has(p.id) ? p.masa ?? 0 : 0), 0),
      izaje: (c) => orden.reduce((a, p) => a + (p.conj === c ? p.masa ?? 0 : 0), 0),
      resumen() { const m = orden.reduce((a, p) => a + (p.masa ?? 0), 0), parte = (f) => { const l = orden.filter(f), k = l.reduce((a, p) => a + (p.masa ?? 0), 0); return { piezas: l.length, masa: k, porciento: (k / m) * 100 }; }; return { piezas: orden.length, masa: m, propio: parte((p) => p.propio), pais: Object.fromEntries(PAIS.map((q) => [q, parte((p) => p.pais === q)])), clase: Object.fromEntries(CLASES.map((q) => [q, parte((p) => p.clase === q)])) }; },
    };
    return api;
  }
  const api = { CLASES, PAIS, errores, ordena, crea }; if (typeof module === "object") module.exports = api; else root.Ensamble = api;
})(typeof window === "object" ? window : globalThis);
