// Libro de operación. Todo es un registro numerado que no se borra: un error se anula con motivo y queda a la vista.
// El estado (tanques, calidad, pedidos, alertas) se calcula repitiendo el libro desde el principio.
(function (root) {
  const R = typeof module === "object" ? require("./registro") : root.RegistroHidrogeno;
  const T = (k, nombre, mas = {}) => ({ k, nombre, tipo: "texto", ...mas }), Nn = (k, nombre, unidad, mas = {}) => ({ k, nombre, unidad, tipo: "numero", min: 0, ...mas }), L = (k, nombre, de, mas = {}) => ({ k, nombre, tipo: "lista", de, ...mas });
  const tipos = {
    persona: { nombre: "Persona", libre: true, campos: [T("nombre", "Nombre"), T("cargo", "Cargo"), { k: "vence", nombre: "Su capacitación vence", tipo: "fecha" }] },
    capacitacion: { nombre: "Capacitación renovada", campos: [L("persona", "Persona", "personas"), { k: "vence", nombre: "Vence", tipo: "fecha" }] },
    tanque: { nombre: "Tanque", campos: [T("nombre", "Nombre"), Nn("cap", "Capacidad", "kg", { min: 1 })] },
    equipo: { nombre: "Equipo", campos: [T("nombre", "Nombre"), Nn("cada", "Mantenimiento cada", "horas", { min: 1 })] },
    cliente: { nombre: "Cliente", campos: [T("nombre", "Nombre")] },
    permiso: { nombre: "Permiso", campos: [T("nombre", "Permiso o póliza"), { k: "vence", nombre: "Vence", tipo: "fecha" }] },
    produccion: { nombre: "Producción", campos: [L("tanque", "Al tanque", "tanques"), Nn("kg", "Hidrógeno líquido", "kg", { min: 0.1 }), Nn("horas", "Horas en marcha", "h", { min: 0.1, max: 24 }), Nn("kwh", "Energía para licuar", "kWh", { min: 0.1 })] },
    medicion: { nombre: "Medición de tanque", campos: [L("tanque", "Tanque", "tanques"), Nn("kg", "Contenido medido", "kg")] },
    analisis: { nombre: "Análisis de calidad", campos: [L("tanque", "Tanque", "tanques"), T("informe", "Número del informe de laboratorio"), ...R.calidad.map(([k, n, u]) => Nn(k, n, u, u === "%" ? { max: 100 } : {}))] },
    pedido: { nombre: "Pedido", campos: [L("cliente", "Cliente", "clientes"), Nn("kg", "Cantidad", "kg", { min: 0.1 }), Nn("precio", "Precio", "COP/kg"), { k: "entrega", nombre: "Fecha de entrega", tipo: "fecha" }] },
    despacho: { nombre: "Despacho", campos: [L("pedido", "Pedido", "pedidos"), L("tanque", "Del tanque", "tanques"), Nn("kg", "Entregado", "kg", { min: 0.1 }), Nn("perdida", "Perdido al cargar", "kg"), { k: "lista", nombre: "Revisión antes de cargar", tipo: "revision", items: R.carga, todas: true }] },
    mantenimiento: { nombre: "Mantenimiento", campos: [L("equipo", "Equipo", "equipos"), T("trabajo", "Trabajo hecho")] },
    ronda: { nombre: "Ronda de seguridad", campos: [{ k: "lista", nombre: "Qué está bien", tipo: "revision", items: R.ronda }, T("nota", "Nota", { opcional: true })] },
    incidente: { nombre: "Incidente", campos: [L("gravedad", "Gravedad", "gravedad"), T("que", "Qué pasó")] },
    cierre: { nombre: "Cierre de incidente", campos: [L("incidente", "Incidente", "abiertos"), T("accion", "Qué se corrigió")] },
    gasto: { nombre: "Gasto", campos: [T("concepto", "Concepto"), Nn("cop", "Valor", "COP", { min: 1 })] },
    anulacion: { nombre: "Anulación", campos: [T("ref", "Registro"), T("motivo", "Motivo")] },
  };
  const DIA = 864e5, dia = (f) => String(f).slice(0, 10), dias = (a, b) => (Date.parse(b) - Date.parse(a)) / DIA, nuevo = () => ({ personas: {}, tanques: {}, equipos: {}, clientes: {}, permisos: {}, pedidos: {}, incidentes: {}, produccion: [], despachos: [], rondas: [], gastos: [], mediciones: [], gravedad: { leve: { nombre: "Leve" }, grave: { nombre: "Grave, detiene los despachos" } } });
  const abiertos = (E) => Object.fromEntries(Object.entries(E.incidentes).filter(([, x]) => !x.cierre)), pend = (p) => p.kg - p.entregado;
  const lista = (E, de) => (de === "abiertos" ? Object.fromEntries(Object.entries(abiertos(E)).map(([k, x]) => [k, { nombre: `${k} · ${x.que}` }])) : de === "pedidos" ? Object.fromEntries(Object.entries(E.pedidos).filter(([, p]) => pend(p) > 1e-6).map(([k, p]) => [k, { nombre: `${k} · ${E.clientes[p.cliente].nombre}, faltan ${pend(p).toLocaleString("es-CO")} kg` }])) : E[de]);
  const evalua = (a) => R.calidad.filter(([k, , , lim, min]) => (min ? a[k] < lim : a[k] > lim)).map((q) => q[1]);
  // Devuelve por qué no se puede aceptar un registro; vacío si se acepta.
  function revisa(e, E, P) {
    const d = tipos[e?.tipo], m = []; if (!d || e.tipo === "anulacion") return ["Tipo de registro desconocido"]; if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(e.fecha) || !Number.isFinite(Date.parse(e.fecha))) return ["Falta la fecha"];
    if (!d.libre && !Object.hasOwn(E.personas, e.quien)) m.push("Elige quién lo registra");
    for (const c of d.campos) { const v = e[c.k]; if (c.tipo === "numero") { if (typeof v !== "number" || !Number.isFinite(v)) m.push(`${c.nombre}: falta el número`); else if (v < c.min) m.push(`${c.nombre}: mínimo ${c.min}`); else if (c.max !== undefined && v > c.max) m.push(`${c.nombre}: máximo ${c.max}`); } else if (c.tipo === "texto") { if (typeof v !== "string" || (!c.opcional && !v.trim())) m.push(`${c.nombre}: falta`); else if (v.length > 300) m.push(`${c.nombre}: demasiado largo`); } else if (c.tipo === "fecha") { if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v))) m.push(`${c.nombre}: falta la fecha`); } else if (c.tipo === "lista") { if (typeof v !== "string" || !Object.hasOwn(lista(E, c.de), v)) m.push(`${c.nombre}: elige uno de la lista`); } else { if (!Array.isArray(v) || v.some((x) => !c.items.some((i) => i[0] === x))) m.push(`${c.nombre}: revisión inválida`); else if (c.todas) for (const [k, n] of c.items) if (!v.includes(k)) m.push(`Falta revisar: ${n}`); } }
    if (m.length) return m; const t = E.tanques[e.tanque];
    if (["persona", "tanque", "equipo", "cliente"].includes(e.tipo) && Object.values(E[e.tipo + "s"]).some((x) => x.nombre.toLowerCase() === e.nombre.trim().toLowerCase())) m.push("Ese nombre ya existe");
    if (t && e.fecha < t.fecha) m.push(`${t.nombre} ya tiene un registro posterior, del ${t.fecha.replace("T", " ")}`);
    if (["produccion", "despacho"].includes(e.tipo) && E.personas[e.quien].vence < dia(e.fecha)) m.push(`La capacitación de ${E.personas[e.quien].nombre} está vencida`);
    if (e.tipo === "produccion" && t.kg + e.kg > (t.cap * P.lleno) / 100 + 1e-6) m.push(`${t.nombre} pasaría del ${P.lleno} % de llenado`); if (e.tipo === "medicion" && e.kg > t.cap) m.push("La medición es mayor que el tanque"); if (e.tipo === "analisis" && t.kg <= 0) m.push("El tanque está vacío");
    if (e.tipo === "despacho") { if (e.kg + e.perdida > t.kg + 1e-6) m.push(`${t.nombre} solo tiene ${t.kg.toLocaleString("es-CO")} kg`); if (e.kg > pend(E.pedidos[e.pedido]) + 1e-6) m.push("Entregas más de lo pedido"); if (t.calidad !== "aprobado") m.push(`${t.nombre} no tiene un análisis aprobado vigente`); if (Object.values(abiertos(E)).some((x) => x.gravedad === "grave")) m.push("Hay un incidente grave sin cerrar"); }
    return m;
  }
  function aplica(E, e) {
    const t = E.tanques[e.tanque], x = { ...e }; if (t) t.fecha = e.fecha;
    if (e.tipo === "persona") E.personas[e.id] = x; else if (e.tipo === "tanque") E.tanques[e.id] = { ...x, kg: 0, calidad: "vacio", lotes: [], perdido: 0, medido: e.fecha }; else if (e.tipo === "equipo") E.equipos[e.id] = { ...x, horas: 0 }; else if (e.tipo === "cliente") E.clientes[e.id] = x; else if (e.tipo === "capacitacion") E.personas[e.persona].vence = e.vence; else if (e.tipo === "permiso") { for (const [k, q] of Object.entries(E.permisos)) if (q.nombre.toLowerCase() === e.nombre.toLowerCase()) delete E.permisos[k]; E.permisos[e.id] = x; }
    else if (e.tipo === "produccion") { t.kg += e.kg; t.calidad = "pendiente"; t.analisis = null; t.lotes.push(e.id); E.produccion.push(x); for (const q of Object.values(E.equipos)) q.horas += e.horas; }
    else if (e.tipo === "medicion") { const d = t.kg - e.kg, h = dias(t.medido, e.fecha); x.perdida = d; x.tasa = h >= 0.5 ? (d / t.cap / h) * 100 : null; t.kg = e.kg; t.perdido += d; t.medido = e.fecha; t.tasa = x.tasa; if (!e.kg) { t.lotes = []; t.calidad = "vacio"; } E.mediciones.push(x); }
    else if (e.tipo === "analisis") { x.falla = evalua(e); t.calidad = x.falla.length ? "rechazado" : "aprobado"; t.analisis = x; }
    else if (e.tipo === "pedido") E.pedidos[e.id] = { ...x, entregado: 0 };
    else if (e.tipo === "despacho") { x.lotes = [...t.lotes]; x.analisis = t.analisis.id; x.valor = e.kg * E.pedidos[e.pedido].precio; x.cliente = E.pedidos[e.pedido].cliente; t.kg = Math.max(0, t.kg - e.kg - e.perdida); if (t.kg < 1e-6) { t.kg = 0; t.lotes = []; t.calidad = "vacio"; } E.pedidos[e.pedido].entregado += e.kg; E.despachos.push(x); }
    else if (e.tipo === "mantenimiento") { const q = E.equipos[e.equipo]; q.horas = 0; q.ultimo = x; } else if (e.tipo === "ronda") { x.falta = R.ronda.filter(([k]) => !e.lista.includes(k)).map((q) => q[1]); E.rondas.push(x); } else if (e.tipo === "incidente") E.incidentes[e.id] = x; else if (e.tipo === "cierre") E.incidentes[e.incidente].cierre = x; else if (e.tipo === "gasto") E.gastos.push(x);
    return E;
  }
  // Repite el libro. Si un registro no cabe en la historia, dice cuál.
  function repite(libro) {
    // El límite de llenado solo se exige al registrar: cambiarlo después no invalida la historia.
    const P = { lleno: 100 };
    const nulos = new Set(); libro.forEach((e, i) => { if (e?.id !== "R" + (i + 1)) throw new Error(`El libro está incompleto en el registro ${i + 1}`); if (e.tipo === "anulacion") { const r = libro.findIndex((q) => q?.id === e.ref); if (r < 0 || r >= i || libro[r].tipo === "anulacion" || nulos.has(e.ref) || typeof e.motivo !== "string" || !e.motivo.trim()) throw new Error(`${e.id}: anulación inválida`); nulos.add(e.ref); } });
    const E = nuevo(); for (const e of libro) { if (e.tipo === "anulacion" || nulos.has(e.id)) continue; const m = revisa(e, E, P); if (m.length) throw new Error(`${e.id}, ${tipos[e.tipo]?.nombre ?? "registro"}: ${m[0]}`); aplica(E, e); } E.nulos = nulos; return E;
  }
  function agrega(libro, e, P, ahora) { const E = repite(libro), m = revisa(e, E, P); if (ahora && e.fecha > ahora) m.push("La fecha está en el futuro"); if (m.length) return { errores: m }; return { libro: [...libro, { ...e, id: "R" + (libro.length + 1) }], errores: [] }; }
  function anula(libro, ref, motivo, fecha) { const l = [...libro, { id: "R" + (libro.length + 1), tipo: "anulacion", fecha, ref, motivo }]; try { repite(l); return { libro: l, errores: [] }; } catch (x) { return { errores: [`No se puede anular ${ref}. ${x.message}`] }; } }
  // Lo que alguien debe atender hoy. Nivel 2 detiene trabajo; 1 pide atención.
  function alertas(E, P, ahora) {
    const a = [], h = dia(ahora), pon = (n, t, ir) => a.push({ n, t, ir }), en = (f) => dias(h, f), tot = Object.values(E.tanques).reduce((s, t) => s + t.kg, 0);
    for (const [k, x] of Object.entries(abiertos(E))) pon(x.gravedad === "grave" ? 2 : 1, `Incidente ${k} abierto: ${x.que}`, "seguridad");
    for (const t of Object.values(E.tanques)) { if (t.calidad === "rechazado") pon(2, `${t.nombre}: no pasó calidad (${t.analisis.falla.join(", ")})`, "tanques"); if (t.calidad === "pendiente") pon(1, `${t.nombre}: falta analizar`, "tanques"); if (t.kg >= t.cap * (P.lleno / 100) * 0.95) pon(1, `${t.nombre}: casi lleno`, "tanques"); if (t.tasa > P.ner * 2) pon(2, `${t.nombre}: pierde ${t.tasa.toLocaleString("es-CO", { maximumFractionDigits: 2 })} % al día, más del doble de lo previsto`, "tanques"); }
    for (const q of Object.values(E.equipos)) if (q.horas >= q.cada) pon(2, `${q.nombre}: mantenimiento vencido, ${Math.round(q.horas)} h`, "mantenimiento"); else if (q.horas >= q.cada * 0.9) pon(1, `${q.nombre}: mantenimiento cerca`, "mantenimiento");
    for (const [l, ir, s] of [[E.personas, "personas", (x) => `la capacitación de ${x.nombre}`], [E.permisos, "seguridad", (x) => x.nombre]]) for (const x of Object.values(l)) { const d = en(x.vence); if (d < 0) pon(2, `Venció ${s(x)}`, ir); else if (d <= 30) pon(1, `En ${Math.round(d)} días vence ${s(x)}`, ir); }
    for (const [k, p] of Object.entries(E.pedidos)) if (pend(p) > 1e-6) { const d = en(p.entrega); if (d < 0) pon(2, `Pedido ${k} atrasado`, "pedidos"); else if (d <= 3) pon(1, `Pedido ${k}: se entrega en ${Math.round(d)} días`, "pedidos"); }
    const u = E.rondas.at(-1); if (tot > 0 && (!u || dias(u.fecha, ahora) > 1)) pon(2, "Falta la ronda de seguridad de las últimas 24 horas", "seguridad"); if (u?.falta.length) pon(2, `Última ronda: falla ${u.falta[0].toLowerCase()}${u.falta.length > 1 ? ` y ${u.falta.length - 1} más` : ""}`, "seguridad"); if (tot >= R.fisica.umbral) pon(2, "Hay 50 t o más: aplica el Decreto 1347 de accidentes mayores", "seguridad");
    const p = E.produccion.at(-1); if (p && p.kwh / p.kg > P.sec * 1.2) pon(1, `La última producción gastó ${(p.kwh / p.kg).toLocaleString("es-CO", { maximumFractionDigits: 1 })} kWh/kg, más del 20 % sobre lo previsto`, "produccion"); return a.sort((x, y) => y.n - x.n);
  }
  function resumen(E, mes) { const f = (l) => l.filter((x) => !mes || x.fecha.startsWith(mes)), s = (l, k) => f(l).reduce((a, x) => a + (x[k] ?? 0), 0); const kg = s(E.produccion, "kg"), kwh = s(E.produccion, "kwh"), venta = s(E.despachos, "valor"), gasto = s(E.gastos, "cop"); return { kg, kwh, sec: kg ? kwh / kg : null, horas: s(E.produccion, "horas"), despachado: s(E.despachos, "kg"), perdido: s(E.mediciones, "perdida") + s(E.despachos, "perdida"), venta, gasto, saldo: venta - gasto }; }
  // Datos inventados para aprender a usar el sistema. La página los marca siempre como ejemplo.
  function ejemplo(ahora, P) {
    const f = (d, h) => { const x = new Date(Date.parse(ahora.slice(0, 10) + "T00:00Z") + d * DIA).toISOString().slice(0, 10); return h ? `${x}T${h}` : x; }, ok = { indice: 99.99, agua: 2, oxigeno: 1, nitrogeno: 50, helio: 20, co2: 0.5, co: 0.1, hc: 0.5, azufre: 0.001, amoniaco: 0.02, polvo: 0.2 }; let l = []; const p = (tipo, fecha, d, quien = "R1") => { const r = agrega(l, { tipo, fecha, quien, ...d }, { ...R.base, ...P, lleno: 90 }); if (r.errores.length) throw new Error(tipo + ": " + r.errores[0]); l = r.libro; };
    p("persona", f(-9, "07:00"), { nombre: "Operador de ejemplo", cargo: "Operación", vence: f(200) }); p("tanque", f(-9, "07:10"), { nombre: "Tanque A", cap: 10000 }); p("tanque", f(-9, "07:11"), { nombre: "Tanque B", cap: 10000 }); p("equipo", f(-9, "07:20"), { nombre: "Compresor de hidrógeno", cada: 100 }); p("equipo", f(-9, "07:21"), { nombre: "Turbina de frío", cada: 2000 }); p("cliente", f(-9, "07:30"), { nombre: "Cliente de ejemplo" });
    for (let d = -8; d <= -4; d++) p("produccion", f(d, "18:00"), { tanque: "R2", kg: 950 + 10 * d, horas: 23, kwh: 11600 }); p("medicion", f(-3, "08:00"), { tanque: "R2", kg: 4350 }); p("analisis", f(-3, "10:00"), { tanque: "R2", informe: "EJEMPLO-1", ...ok }); p("pedido", f(-3, "11:00"), { cliente: "R6", kg: 3000, precio: 1000, entrega: f(2) }); p("ronda", f(-2, "06:00"), { lista: R.ronda.map((q) => q[0]), nota: "" }); p("despacho", f(-2, "09:00"), { pedido: "R14", tanque: "R2", kg: 1500, perdida: 40, lista: R.carga.map((q) => q[0]) }); p("produccion", f(-1, "18:00"), { tanque: "R3", kg: 900, horas: 22, kwh: 11000 }); return l;
  }
  const api = { tipos, lista, revisa, repite, agrega, anula, alertas, resumen, evalua, abiertos, pend, ejemplo }; if (typeof module === "object") module.exports = api; else root.OperacionHidrogeno = api;
})(typeof window === "object" ? window : globalThis);
