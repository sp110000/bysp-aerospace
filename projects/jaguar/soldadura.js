// Plan de probetas de soldadura del tanque del Jaguar: placas, cortes, exigencia del diseño y evaluación de resultados. SI salvo en las medidas de taller, en mm.
(function (root) {
  const nodo = typeof module === "object", E = nodo ? require("./estructura") : root.EstructuraJaguar;
  const fuentes = {
    manual: ["NASA · manual del acero 301, figura 12.2", "https://ntrs.nasa.gov/api/citations/19720022812/downloads/19720022812.pdf"],
    e8: ["ASTM E8/E8M · tracción de metales", "https://store.astm.org/standards/e8_e8m"],
    azom: E.fuentes.azom301,
    westarco: ["ONAC 12-LAB-038 · West Arco, Bogotá", "https://onac.org.co/certificados/12-LAB-038.pdf"],
    sena: ["ONAC 18-LAB-018 · SENA, Bogotá", "https://onac.org.co/certificados/18-LAB-018.pdf"],
    ucv: ["Universidad Central de Venezuela · cámara fría para tracción", "https://saber.ucv.ve/jspui/handle/10872/6981"],
  };
  // Lectura propia de la figura 12.2: 301 laminado 60 %, 0,635 mm, a tope con TIG. [°C, rotura de la soldadura en MPa, eficiencia mínima y máxima en %]
  const publicado = [[27, 1230, 75, 80], [-196, 2030, 91, 95], [-253, 1410, 57, 62]];
  // Probeta de lámina de 12,5 mm. Cumple los mínimos leídos en E8M-99; R es mayor para evitar roturas en el cambio de ancho.
  const pro = { L: 220, W: 12.5, C: 20, A: 60, R: 25, G: 50 }, corte = 6, paso = pro.C + corte, sobra = 30;
  // [id, fase, espesor, unión, sentido de la fuerza, para qué]
  const placas = [
    ["P01", 1, 2, "Sin soldar", "laminado", "Saber cuánto resiste la lámina comprada"],
    ["P02", 1, 2, "TIG", "laminado", "Costura vertical, la más cargada"],
    ["P03", 1, 2, "Láser", "laminado", "Comparar con TIG, si el taller tiene láser"],
    ["P04", 2, 1.2, "Sin soldar", "laminado", "Lámina más delgada"],
    ["P05", 2, 1.2, "Proceso elegido", "laminado", "Pared de la segunda etapa"],
    ["P06", 2, 3, "Sin soldar", "laminado", "Lámina gruesa"],
    ["P07", 2, 3, "Proceso elegido", "laminado", "Pared baja de la primera etapa"],
    ["P08", 2, 2, "Sin soldar", "cruzado", "La lámina cambia según el sentido"],
    ["P09", 2, 2, "Proceso elegido", "cruzado", "Costura circular entre anillos"],
    ["P10", 3, 2, "Proceso elegido", "laminado", "Repetir otro día"],
    ["P11", 3, 2, "Proceso elegido", "laminado", "Repetir con otra persona soldando"],
    ["P12", 3, 2, "Proceso elegido", "laminado", "Repetir con otro lote de lámina"],
  ].map(([id, fase, t, union, sentido, para]) => ({ id, fase, t, union, sentido, para, soldada: union !== "Sin soldar" }));
  const fases = [[1, "¿Sirve?", "Lámina de 2 mm. Si ninguna soldadura llega, se para aquí y se cambia el diseño."], [2, "¿Sirve en todo el tanque?", "Solo con el proceso que pasó. Otros espesores y la costura circular."], [3, "¿Sale igual siempre?", "Tres placas más: otro día, otra persona y otro lote."]];
  // Tiras de cada placa, de un extremo al otro. Ambiente y frío se alternan para que la posición no favorezca a ninguno.
  function tiras(p) {
    const l = []; for (let i = 1; i <= 10; i++) l.push({ id: `${p.id}-T${String(i).padStart(2, "0")}`, tipo: "traccion", temp: i % 2 ? 20 : -196 });
    if (p.soldada) { l.splice(5, 0, { id: `${p.id}-M1`, tipo: "macro" }); l.unshift({ id: `${p.id}-D1`, tipo: "cara" }, { id: `${p.id}-D2`, tipo: "raiz" }); l.push({ id: `${p.id}-D3`, tipo: "cara" }, { id: `${p.id}-D4`, tipo: "raiz" }); }
    l.push({ id: `${p.id}-R1`, tipo: "repuesto" }, { id: `${p.id}-R2`, tipo: "repuesto" }); return l.map((x, i) => ({ ...x, x: sobra + i * paso + corte / 2 }));
  }
  const ancho = (p) => 2 * sobra + tiras(p).length * paso, masa = (p) => (ancho(p) * pro.L * p.t * 1e-9) * E.mat.rho;
  // Contorno de la probeta, centrado en la soldadura, con la fuerza a lo largo de y.
  function contorno() {
    const { L, W, C, A, R } = pro, h = (C - W) / 2, q = Math.acos(1 - h / R), der = [[C / 2, -L / 2]], arco = (y0, s) => { const r = []; for (let i = 0; i <= 8; i++) { const a = (q * i) / 8; r.push([W / 2 + R * (1 - Math.cos(a)), y0 + s * R * Math.sin(a)]); } return r; };
    der.push(...arco(-A / 2, -1).reverse(), ...arco(A / 2, 1), [C / 2, L / 2]); return [...der, ...der.slice().reverse().map(([x, y]) => [-x, y])];
  }
  const agarre = () => pro.L / 2 - pro.A / 2 - Math.sqrt(pro.R ** 2 - (pro.R - (pro.C - pro.W) / 2) ** 2);
  const forma = (x) => (x.tipo === "traccion" || x.tipo === "repuesto" ? contorno() : [[-pro.C / 2, -pro.L / 2], [pro.C / 2, -pro.L / 2], [pro.C / 2, pro.L / 2], [-pro.C / 2, pro.L / 2]]);
  // DXF R12 en mm: cada placa con su borde, la línea de soldadura y las tiras.
  function dxf(fase) {
    const o = [], g = (...x) => { for (let i = 0; i < x.length; i += 2) o.push(x[i], x[i + 1]); }, f = (v) => v.toFixed(3), pol = (p, c) => { g(0, "POLYLINE", 8, c, 66, 1, 70, 1, 10, 0, 20, 0, 30, 0); for (const [x, y] of p) g(0, "VERTEX", 8, c, 10, f(x), 20, f(y), 30, 0); g(0, "SEQEND", 8, c); }, txt = (x, y, h, s) => g(0, "TEXT", 8, "ROTULOS", 10, f(x), 20, f(y), 30, 0, 40, h, 1, s);
    g(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 4, 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES"); let y0 = 0;
    for (const p of placas.filter((q) => q.fase === fase)) { const w = ancho(p), m = y0 + pro.L / 2; pol([[0, y0], [w, y0], [w, y0 + pro.L], [0, y0 + pro.L]], "PLACA"); if (p.soldada) g(0, "LINE", 8, "SOLDADURA", 10, 0, 20, f(m), 30, 0, 11, f(w), 21, f(m), 31, 0); for (const x of tiras(p)) { pol(forma(x).map(([a, b]) => [x.x + pro.C / 2 + a, m + b]), "CORTE"); txt(x.x + 3, y0 + 8, 3, x.id.slice(4)); } txt(0, y0 + pro.L + 6, 8, `${p.id} ${p.t} mm ${p.union.normalize("NFD").replace(/[\u0300-\u036f]/g, "")} - fuerza ${p.sentido === "laminado" ? "a lo largo del" : "cruzada al"} laminado`); y0 += pro.L + 40; }
    g(0, "ENDSEC", 0, "EOF"); return o.join("\r\n") + "\r\n";
  }
  // Lo que el diseño pide a la costura vertical: tensión de aro en cada anillo, por el factor de rotura.
  function exige(est) { const l = est.cil.flatMap((c) => c.anillos.map((a) => ({ id: `${c.nombre}, etapa ${c.etapa}, anillo ${a.n}`, t: a.t, aro: (a.p * est.r) / a.t }))), m = l.reduce((a, b) => (b.aro > a.aro ? b : a)); return { rotura: E.hip.FU * m.aro, fluencia: E.hip.FY * m.aro, peor: m, tmin: Math.min(...l.map((q) => q.t), ...est.cupulas.map((q) => q.t)), tmax: Math.max(...l.map((q) => q.t)), base: E.aceros[E.mat.acero] }; }
  // Factor de tolerancia de un lado: 90 % de las piezas con 95 % de confianza, distribución normal, n de 3 a 30.
  const K = [6.155, 4.162, 3.407, 3.006, 2.755, 2.582, 2.454, 2.355, 2.275, 2.21, 2.155, 2.109, 2.068, 2.033, 2.002, 1.974, 1.949, 1.926, 1.905, 1.886, 1.869, 1.853, 1.838, 1.824, 1.811, 1.799, 1.788, 1.777];
  function grupo(v) { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, s = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : 0; return { n, media: n ? m : null, s, minimo: n ? Math.min(...v) : null, seguro: n >= 3 ? m - K[Math.min(n, 30) - 3] * s : null }; }
  const RANGO = { ancho: [5, 20], espesor: [0.5, 5], fuerza: [0.5, 300], fluencia: [0.5, 300], alarga: [0, 100] }, claves = ["ancho", "espesor", "fuerza", "fluencia", "alarga"];
  function valida(r) { const m = []; for (const k of claves) if (r[k] !== undefined && !(typeof r[k] === "number" && r[k] >= RANGO[k][0] && r[k] <= RANGO[k][1])) m.push(`${k}: entre ${RANGO[k][0]} y ${RANGO[k][1]}`); if (r.fluencia > r.fuerza) m.push("la fuerza de fluencia supera la máxima"); return m; }
  const hecha = (r) => r && ["ancho", "espesor", "fuerza"].every((k) => r[k] > 0) && !valida(r).length;
  // Resultado de una placa a una temperatura. Las fuerzas entran en kN y las medidas en mm. Las roturas en la mordaza no cuentan.
  function mide(p, temp, D) { const l = tiras(p).filter((x) => x.tipo === "traccion" && x.temp === temp).map((x) => D[x.id]).filter((r) => hecha(r) && r.donde !== "mordaza"), S = (k) => l.filter((r) => r[k] > 0).map((r) => (r[k] * 1e9) / (r.ancho * r.espesor)); return { rotura: grupo(S("fuerza")), fluencia: grupo(S("fluencia")) }; }
  function evalua(D, X) {
    return placas.map((p) => { const b = p.soldada ? placas.find((q) => !q.soldada && q.t === p.t && q.sentido === p.sentido) : null, c = {}; for (const T of [20, -196]) { const m = mide(p, T, D), q = b && mide(b, T, D); c[T] = { ...m, eficiencia: q?.rotura.n && m.rotura.n ? m.rotura.media / q.rotura.media : null }; }
      const pide = p.soldada ? X : { rotura: X.base.u, fluencia: X.base.y }, dob = tiras(p).filter((x) => ["cara", "raiz"].includes(x.tipo)).map((x) => D[x.id]?.doblado), a = c[20], lleno = [20, -196].every((T) => c[T].rotura.n >= 5 && c[T].fluencia.n >= 5) && dob.every((q) => q === "pasa" || q === "falla"), mal = [20, -196].some((T) => (c[T].rotura.n >= 5 && c[T].rotura.seguro < pide.rotura) || (c[T].fluencia.n >= 5 && c[T].fluencia.seguro < pide.fluencia)) || dob.includes("falla");
      return { p, c, dob, estado: mal ? "falla" : lleno ? "pasa" : a.rotura.n || c[-196].rotura.n || dob.some(Boolean) ? "parcial" : "vacio", borde: p.soldada && a.rotura.seguro > 0 ? Math.max(1, X.rotura / a.rotura.seguro) : null }; });
  }
  // Cohete completo con otra resistencia de soldadura.
  function cohete(P, ef) { const h = E.hip.soldadura; E.hip.soldadura = ef; try { const c = E.cierra(P); return c ? { S1: c.E.S1, S2: c.E.S2, carga: c.carga } : null; } finally { E.hip.soldadura = h; } }
  const cab = ["probeta", "placa", "fase", "espesor_nominal_mm", "union", "sentido", "ensayo", "temperatura_C", "ancho_mm", "espesor_mm", "fuerza_maxima_kN", "fuerza_fluencia_kN", "alargamiento_pct", "donde_rompio", "doblado"], ens = { traccion: "tracción", cara: "doblado de cara", raiz: "doblado de raíz", macro: "corte pulido y dureza", repuesto: "repuesto" };
  const csv = (D) => [cab.join(";"), ...placas.flatMap((p) => tiras(p).map((x) => { const r = D[x.id] ?? {}, d = (v) => (v === undefined ? "" : String(v).replace(".", ",")); return [x.id, p.id, p.fase, d(p.t), p.union, p.sentido, ens[x.tipo], x.temp ?? "", d(r.ancho), d(r.espesor), d(r.fuerza), d(r.fluencia), d(r.alarga), r.donde ?? "", r.doblado ?? ""].join(";"); }))].join("\r\n");
  const donde = ["", "soldadura", "junto a la soldadura", "lámina", "mordaza"];
  function leeCsv(s) {
    const f = s.replace(/^\ufeff/, "").split(/\r?\n/).filter((q) => q.trim()), sep = f[0]?.includes(";") ? ";" : ",", parte = (q) => q.split(sep).map((c) => c.trim().replace(/^"|"$/g, "")), h = parte(f[0] ?? ""), D = {}, tipos = Object.fromEntries(placas.flatMap(tiras).map((x) => [x.id, x.tipo])); for (const c of cab) if (!h.includes(c)) throw new Error(`Falta la columna ${c}`); if (sep === "," && f.some((q) => parte(q).length !== h.length)) throw new Error("Guarda el archivo separado por punto y coma");
    for (const q of f.slice(1)) { const v = Object.fromEntries(parte(q).map((c, i) => [h[i], c])), id = v.probeta; if (!Object.hasOwn(tipos, id)) throw new Error(`No existe la probeta ${id}`); const r = {}; for (const [k, c] of [["ancho", "ancho_mm"], ["espesor", "espesor_mm"], ["fuerza", "fuerza_maxima_kN"], ["fluencia", "fuerza_fluencia_kN"], ["alarga", "alargamiento_pct"]]) if (v[c]) { r[k] = Number(v[c].replace(",", ".")); } if (v.donde_rompio) { if (!donde.includes(v.donde_rompio)) throw new Error(`${id}: lugar de rotura desconocido`); r.donde = v.donde_rompio; } if (v.doblado) { if (!["pasa", "falla"].includes(v.doblado)) throw new Error(`${id}: en doblado escribe pasa o falla`); r.doblado = v.doblado; } const m = valida(r); if (m.length) throw new Error(`${id}: ${m[0]}`); if (Object.keys(r).length) D[id] = r; } return D;
  }
  const api = { revision: "A", fuentes, publicado, pro, placas, fases, tiras, ancho, masa, contorno, agarre, forma, dxf, exige, K, grupo, valida, mide, evalua, cohete, csv, leeCsv, donde, ens, RANGO }; if (nodo) module.exports = api; else root.SoldaduraJaguar = api;
})(typeof window === "object" ? window : globalThis);
