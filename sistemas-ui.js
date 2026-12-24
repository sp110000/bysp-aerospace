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
  paso = null,
  sentido = "armar",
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
  if (paso !== null) {
    // Lo ya montado se ve en gris y lo del paso, en su color.
    const lista = MontajeFlota.pasos(r.id),
      actualPaso = pasosDe()[paso],
      hasta = actualPaso.i ?? paso,
      nuevos = new Set(actualPaso.equipos),
      montados = new Set(lista.slice(0, hasta + 1).flatMap((x) => x.equipos)),
      capas = new Set(lista.slice(0, hasta + 1).flatMap((x) => x.capas));
    objetos = [
      ...exterior.filter((g) => capas.has(g.tipo)).map((g) => ({ ...g, explode: 0 })),
      ...equipos.flatMap((e, i) =>
        montados.has(i) ? e.solidos.map((s) => ({ ...s, color: nuevos.has(i) || !nuevos.size ? s.color : "#9aa7b6", explode: 0 })) : [],
      ),
    ];
    etiqueta = `Paso ${paso + 1} de ${lista.length}`;
  } else if (elegido) {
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
    b.setAttribute("aria-pressed", String(!elegido && paso === null && b.dataset.modo === modo));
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
const pasosDe = () => (sentido === "armar" ? MontajeFlota.pasos(actual.r.id) : MontajeFlota.desarme(actual.r.id));
function verPaso(n, mover = true) {
  const l = pasosDe();
  paso = n;
  const p = l[n ?? 0];
  q("stepTitle").textContent = `${(n ?? 0) + 1}. ${p.titulo}`;
  q("stepDo").replaceChildren(...(sentido === "armar" ? p.hacer : p.deshacer).map((t) => el("li", t)));
  q("stepCheck").textContent = sentido === "armar" ? "Comprobar: " + p.comprobar : "";
  q("stepPrev").disabled = !n;
  q("stepNext").disabled = n === l.length - 1;
  q("steps").replaceChildren(
    ...l.map((x, i) => {
      const li = el("li"),
        b = el("button", `${i + 1}. ${x.titulo}`);
      b.setAttribute("aria-pressed", String(i === n));
      b.onclick = () => verPaso(i);
      li.append(b);
      return li;
    }),
  );
  for (const b of q("sense").children) b.setAttribute("aria-pressed", String(b.dataset.sentido === sentido));
  if (n !== null) {
    elegido = null;
    ficha(null);
    escena();
    if (mover) document.querySelector("canvas").scrollIntoView({ block: "center", behavior: "smooth" });
  }
}
function elegir(e) {
  paso = null;
  elegido = elegido?.clave === e.clave ? null : e;
  ficha(elegido);
  view.home();
  escena();
}
function pinta(id) {
  const { r } = actual;
  q("title").textContent = titulo[id];
  q("rev").textContent = `${id} / SISTEMAS · ESCALA PROPUESTA`;
  document.title = `${titulo[id]} · Sistemas · Toysco Aerospace`;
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
  esquema(r);
  verPaso(null);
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
// Esquema de bloques: potencia arriba, control en el centro y señales abajo.
function esquema(r) {
  const c = MontajeFlota.conexiones(r.id),
    svg = [],
    W = 1120,
    seguro = (t) => String(t).replace(/[&<>]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[x]);
  const caja = (x, y, w, h, t, sub, color = "#e8eff8", borde = "#7d97b8") =>
    svg.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${color}" stroke="${borde}"/>`,
      `<text x="${x + w / 2}" y="${y + (sub ? h / 2 - 3 : h / 2 + 5)}" text-anchor="middle" font-size="14" font-weight="600" fill="#162b46">${seguro(t)}</text>`,
      sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 15}" text-anchor="middle" font-size="11.5" fill="#425a75">${seguro(sub)}</text>` : "",
    );
  const linea = (p, color, ancho, raya = "") =>
    svg.push(`<polyline points="${p.map((x) => x.join()).join(" ")}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-dasharray="${raya}"/>`);
  const n = r.esc[1],
    rojo = "#d51938",
    azul = "#1f63b5",
    fases = c.find((x) => x.que === "Tres fases").a;
  // Potencia.
  linea([[170, 55], [950, 55]], rojo, 5);
  caja(20, 25, 160, 60, "Batería", EquiposFlota.catalogo[r.bateria].nombre.replace("Batería ", ""));
  if (r.porPlaca) caja(330, 25, 220, 60, "Placa de potencia", "integrada en la controladora");
  else caja(330, 25, 220, 60, "Placa de distribución", EquiposFlota.catalogo[r.reparto.ref].nombre.replace("Distribución ", ""));
  caja(640, 25, 180, 60, n > 1 ? `${n} variadores` : "1 variador", EquiposFlota.catalogo[r.esc[0]].nombre.replace("Variador ", ""));
  caja(920, 25, 180, 60, n > 1 ? `${n} ${fases.toLowerCase()}` : "1 motor", "tres fases cada uno");
  // Controladora.
  linea([[440, 85], [440, 150]], rojo, 3);
  linea([[550, 175], [730, 175], [730, 85]], azul, 2);
  svg.push(`<text x="742" y="130" font-size="12" fill="${azul}">Señal de motor</text>`);
  caja(330, 150, 220, 60, "Controladora", "Matek H743-WING V3", "#dcebfb", azul);
  // Periféricos.
  const s = c.filter((x) => x.de.startsWith("Controladora") && x.tipo !== "potencia" && !/^(Motor|Ventilador|Variador)/.test(x.a)),
    servos = s.filter((x) => /^Controladora S\d/.test(x.de) && !x.a.startsWith("Captador")),
    otros = s.filter((x) => !servos.includes(x) && x.a !== "Brújula del GNSS");
  const bl = [
    ...(servos.length ? [[servos.length > 1 ? servos.length + " servos" : "1 servo", servos.map((x) => x.de.split(" ")[1]).join(", "), 0]] : []),
    ...otros.map((x) => [x.a === "GNSS" ? "GNSS y brújula" : x.a, x.de.replace(/Controladora ?/, "") || "Por definir", x.tipo === "futuro" ? 1 : 0]),
  ];
  const w = Math.min(190, (W - 40 - 12 * (bl.length - 1)) / bl.length);
  bl.forEach(([t, sub, futuro], i) => {
    const x = 20 + i * (w + 12);
    linea([[440, 210], [440, 238], [x + w / 2, 238], [x + w / 2, 270]], futuro ? "#2f8a56" : azul, 2, futuro ? "6 5" : "");
    caja(x, 270, w, 60, t.length > 24 ? t.slice(0, 22) + "…" : t, sub, futuro ? "#e4f3ea" : "#f7fafd", futuro ? "#2f8a56" : "#7d97b8");
  });
  q("diagram").innerHTML = `<svg viewBox="0 0 ${W} 345" role="img" aria-label="Esquema de conexiones de ${r.id}">${svg.join("")}</svg>`;
  const tipos = { potencia: "Potencia", senal: "Señal", aire: "Aire", futuro: "Futuro" };
  tabla(
    "links",
    ["Tipo", "Desde", "Hasta", "Qué lleva", "Cómo", "Cant."],
    c.map((x) => [el("span", tipos[x.tipo], "tag " + x.tipo), x.de, x.a, x.que, x.como, String(x.n)]),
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
    paso = null;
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
      paso = null;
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
q("sense").append(
  ...[["armar", "Armar"], ["desarmar", "Desarmar"]].map(([s, t]) => {
    const b = el("button", t);
    b.dataset.sentido = s;
    b.onclick = () => {
      sentido = s;
      verPaso(0);
    };
    return b;
  }),
);
q("stepPrev").onclick = () => verPaso(paso - 1);
q("stepNext").onclick = () => verPaso(paso === null ? 0 : paso + 1);
q("wires").onclick = () =>
  actual &&
  guardar(
    `Toysco-${actual.r.id}-conexiones.csv`,
    new Blob(
      [
        "\ufeff" +
          [["Tipo", "Desde", "Hasta", "Qué lleva", "Cómo", "Cantidad"], ...MontajeFlota.conexiones(actual.r.id).map((x) => [x.tipo, x.de, x.a, x.que, x.como, x.n])]
            .map((f) => f.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(";"))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
  );
lista("assumptions", E.hipotesis.texto);
const ir = (id) => {
  if (location.hash.slice(1) === id) abrir(id);
  else location.hash = id;
};
const avanza = (d) => {
  const i = E.ids.indexOf(q("model").value);
  ir(E.ids[(i + d + E.ids.length) % E.ids.length]);
};
q("model").onchange = (e) => ir(e.target.value);
q("prev").onclick = () => avanza(-1);
q("next").onclick = () => avanza(1);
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
    `Toysco-${actual.r.id}-equipos.csv`,
    new Blob([J.csv(actual.r.id)], { type: "text/csv;charset=utf-8" }),
  );
q("glb").onclick = () => {
  if (!actual) return;
  const datos = FlightView.glb(
    FlightView.mesh([...actual.exterior, ...actual.equipos.flatMap((e) => e.solidos)]),
  );
  guardar(
    `Toysco-${actual.r.id}-sistemas.glb`,
    datos instanceof Blob ? datos : new Blob([datos], { type: "model/gltf-binary" }),
  );
};
const inicial = () => {
  const id = location.hash.slice(1);
  abrir(E.ids.includes(id) ? id : "O1");
};
window.addEventListener("hashchange", inicial);
inicial();
