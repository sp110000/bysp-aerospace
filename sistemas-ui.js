"use strict";
const q = (id) => document.getElementById(id),
  E = EquiposFlota,
  J = ConjuntoFlota,
  view = viewer(document.querySelector("canvas")),
  titulo = Object.fromEntries(Aero.catalog.map(([c, t]) => [c, t])),
  num = (x) => x.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const modos = [
  ["montado", "Montado"],
  ["interior", "Interior"],
  ["equipos", "Equipos"],
  ["despiece", "Despiece"],
];
let actual = null,
  modo = "interior",
  elegido = null,
  turno = 0;
const el = (tag, texto, clase) => {
  const e = document.createElement(tag);
  if (texto !== undefined) e.append(texto);
  if (clase) e.className = clase;
  return e;
};
const lista = (id, filas) =>
  q(id).replaceChildren(...filas.map((s) => el("li", s)));
const tabla = (id, cabeza, filas) =>
  q(id).replaceChildren(
    ...[cabeza, ...filas].map((f, i) => {
      const tr = document.createElement("tr");
      tr.append(...f.map((c) => el(i ? "td" : "th", c)));
      return tr;
    }),
  );
function escena() {
  if (!actual) return;
  const { r, exterior, equipos } = actual,
    alto = 0.5 * r.cabina.h * r.k;
  let objetos, etiqueta;
  if (elegido) {
    // Se centra el equipo para verlo a su tamaño.
    const e = equipos[elegido.indices[0]],
      { min, size } = BSP.bounds(e.solidos.flatMap((s) => s.f)),
      c = min.map((x, i) => x + size[i] / 2);
    objetos = e.solidos.map((s) => ({
      ...s,
      f: s.f.map((t) => t.map((p) => p.map((x, i) => x - c[i]))),
    }));
    etiqueta = elegido.nombre;
  } else {
    const piezas = equipos.flatMap((e) => {
      const nivel =
        e.forma === "bateria" ? 1 : e.forma === "bandeja" ? 2 : e.dentro ? 3 : 0;
      return e.solidos.map((s) => ({ ...s, explode: nivel * alto }));
    });
    const cuerpo = exterior
      .filter((g) => modo !== "interior" || g.tipo !== "tapa")
      .map((g) => ({ ...g, explode: g.tipo === "tapa" ? (r.id === "AE" ? -3 : 6) * alto : 0 }));
    objetos = modo === "equipos" ? piezas : [...cuerpo, ...piezas];
    etiqueta = modos.find((m) => m[0] === modo)[1];
  }
  view.set(objetos, modo === "despiece" && !elegido ? 1 : 0);
  q("label").textContent = etiqueta;
  for (const b of q("modes").children)
    b.setAttribute("aria-pressed", String(!elegido && b.dataset.modo === modo));
  for (const b of q("parts").querySelectorAll("button"))
    b.setAttribute("aria-pressed", String(b.dataset.ref === elegido?.clave));
}
function ficha(e) {
  const p = q("detail");
  if (!e) {
    p.replaceChildren("Selecciona un equipo para verlo aislado.");
    return;
  }
  const t = el("span", J.origen[e.origen], "tag " + e.origen);
  p.replaceChildren(
    el("strong", e.nombre),
    el("br"),
    `${e.medidas.map(num).join(" × ")} mm · ${e.gramos ? num(e.gramos) + " g" : "masa incluida en otra pieza"} · `,
    t,
  );
  if (e.fuente) {
    const a = el("a", "Ficha ↗");
    a.href = e.fuente;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    p.append(" ", a);
  }
  const nota = [[...e.usos].join(", "), e.nota].filter(Boolean).join(". ");
  if (nota) p.append(el("p", nota));
}
function elegir(e) {
  elegido = elegido?.clave === e.clave ? null : e;
  ficha(elegido);
  view.home();
  escena();
}
function pinta(id) {
  const { r } = actual;
  q("title").textContent = titulo[id];
  q("rev").textContent = `${id} / SISTEMAS · ESCALA PROPUESTA`;
  document.title = `${titulo[id]} · Sistemas · BySP Aerospace`;
  const grupos = new Map();
  for (const e of J.resumen(r)) {
    e.clave = e.ref + e.nombre;
    if (!grupos.has(e.grupo)) grupos.set(e.grupo, []);
    grupos.get(e.grupo).push(e);
  }
  q("count").textContent =
    `${r.lista.length} equipos · ${num(r.masa / 1000)} kg estimados`;
  q("size").textContent =
    `Casco de ${r.dimensiones.map(num).join(" × ")} mm. Tamaño fijado por ${r.motivo}.`;
  q("parts").replaceChildren(
    ...["Propulsión", "Energía", "Electrónica", "Sensores", "Controles", "Estructura"]
      .filter((g) => grupos.has(g))
      .flatMap((g) => [
        el("h3", g, "grupo"),
        ...grupos.get(g).map((e) => {
          const b = el("button"),
            f = el("span", undefined, "fila");
          f.append(el("span", e.nombre), el("span", "× " + e.cantidad));
          b.append(f);
          b.dataset.ref = e.clave;
          if (e.origen === "estimacion") b.classList.add("estimado");
          b.onclick = () => elegir(e);
          return b;
        }),
      ]),
  );
  tabla("results", ["Magnitud", "Valor", "Base"], r.resultados);
  lista("findings", r.hallazgos);
  tabla(
    "outputs",
    ["Salida", "Destino", "Función"],
    r.salidas.map(([n, d, f]) => [
      String(n),
      d,
      f === null ? "Mezcla por definir" : "SERVO" + n + "_FUNCTION = " + f,
    ]),
  );
}
async function abrir(id) {
  const t = ++turno;
  q("model").value = id;
  q("label").textContent = "Cargando";
  try {
    const res = await fetch(`projects/flota/cascos/${id}.bin?v=2400`);
    if (!res.ok) throw Error("No se pudo descargar el casco");
    const b = await res.arrayBuffer();
    if (t !== turno) return;
    actual = J.montar(id, b);
    elegido = null;
    ficha(null);
    pinta(id);
    view.home();
    escena();
  } catch (e) {
    if (t === turno) q("label").textContent = e.message + ". Revisa la conexión.";
  }
}
q("model").append(
  ...E.ids.map((id) => {
    const o = el("option", `${id} · ${titulo[id]}`);
    o.value = id;
    return o;
  }),
);
q("modes").append(
  ...modos.map(([m, n]) => {
    const b = el("button", n);
    b.dataset.modo = m;
    b.onclick = () => {
      modo = m;
      if (elegido) {
        elegido = null;
        ficha(null);
        view.home();
      }
      escena();
    };
    return b;
  }),
);
lista("assumptions", E.hipotesis.texto);
const ir = (id) => {
  if (location.hash.slice(1) === id) abrir(id);
  else location.hash = id;
};
const paso = (d) => {
  const i = E.ids.indexOf(q("model").value);
  ir(E.ids[(i + d + E.ids.length) % E.ids.length]);
};
q("model").onchange = (e) => ir(e.target.value);
q("prev").onclick = () => paso(-1);
q("next").onclick = () => paso(1);
q("home").onclick = () => view.home();
q("in").onclick = () => view.zoom(1.2);
q("out").onclick = () => view.zoom(0.83);
q("cut").oninput = (e) => view.surface(+e.target.value, 0.45);
function guardar(nombre, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
q("csv").onclick = () =>
  actual &&
  guardar(
    `BySP-${actual.r.id}-equipos.csv`,
    new Blob([J.csv(actual.r.id)], { type: "text/csv;charset=utf-8" }),
  );
q("glb").onclick = () => {
  if (!actual) return;
  const datos = FlightView.glb(
    FlightView.mesh([...actual.exterior, ...actual.equipos.flatMap((e) => e.solidos)]),
  );
  guardar(
    `BySP-${actual.r.id}-sistemas.glb`,
    datos instanceof Blob ? datos : new Blob([datos], { type: "model/gltf-binary" }),
  );
};
const inicial = () => {
  const id = location.hash.slice(1);
  abrir(E.ids.includes(id) ? id : "O1");
};
window.addEventListener("hashchange", inicial);
inicial();
