"use strict";
const q = (id) => document.getElementById(id),
  E = EquiposFlota,
  R = RegistroComponentes,
  view = viewer(document.querySelector("canvas")),
  num = (x) => x.toLocaleString("es-CO", { maximumFractionDigits: 2 }),
  origen = { fabricante: "Ficha del fabricante", vendedor: "Ficha de vendedor", estimacion: "Estimación" };
let ref = null,
  modo = "armado",
  piezas = [];
const el = (tag, texto, clase) => {
  const e = document.createElement(tag);
  if (texto !== undefined) e.append(texto);
  if (clase) e.className = clase;
  return e;
};
const lista = (id, filas) => q(id).replaceChildren(...filas.map((s) => el("li", s)));
const tabla = (id, cabeza, filas) =>
  q(id).replaceChildren(
    ...[cabeza, ...filas].map((f, i) => {
      const tr = document.createElement("tr");
      tr.append(...f.map((c) => el(i ? "td" : "th", String(c))));
      return tr;
    }),
  );
function escena() {
  view.set(
    piezas.flatMap((p) => p.solidos.map((s) => ({ ...s, f: modo === "despiece" ? BSP.move(s.f, ...p.d) : s.f, explode: 0 }))),
    0,
  );
  q("label").textContent = modo === "despiece" ? piezas.length + " grupos de piezas" : "Armado";
  for (const b of q("modes").children) b.setAttribute("aria-pressed", String(b.dataset.modo === modo));
}
function abrir(r) {
  ref = r;
  const e = E.catalogo[r],
    f = R.formas[e.forma];
  piezas = R.piezas(r);
  q("group").textContent = e.grupo.toUpperCase();
  q("title").textContent = q("sheet").textContent = e.nombre;
  document.title = e.nombre + " · Toysco Aerospace";
  q("data").replaceChildren(
    `${e.medidas.map(num).join(" × ")} mm · ${e.gramos ? num(e.gramos) + " g" : "masa incluida en otra pieza"} · `,
    el("span", origen[e.origen], "tag " + e.origen),
  );
  for (const [t, u] of [["Ficha ↗", e.fuente], ["Manual ↗", f.ficha !== e.fuente && f.ficha], ["Programa de sensores →", f.enlace]])
    if (u) {
      const a = el("a", t);
      a.href = u;
      if (u.startsWith("http")) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      q("data").append(" ", a);
    }
  q("note").textContent = e.nota ?? "";
  const usos = R.usos(r);
  q("uses").replaceChildren(
    usos.length ? "Lo usan: " : "Ninguna aeronave lo usa por ahora.",
    ...usos.flatMap((id) => {
      const a = el("a", id);
      a.href = "sistemas.html#" + id;
      return [a, " "];
    }),
  );
  lista("pieces", piezas.map((p) => p.nombre + (p.cantidad > 1 && /Bobinas|Imanes|palas/.test(p.nombre) ? ` · ${p.cantidad}` : "")));
  lista("mount", f.armar);
  lista("unmount", f.desarmar);
  tabla("pins", ["Punto", "Va a", "Nota"], f.conectar.length ? f.conectar : [["Sin conexión eléctrica", "", ""]]);
  const motor = e.nombre.match(/AT\d{4}/)?.[0],
    t = Object.entries(E.ensayo).filter(([k]) => motor && k.startsWith(motor));
  q("bench").hidden = !t.length;
  tabla("tests", ["Hélice", "Acelerador", "Empuje", "Corriente", "Potencia", "Vueltas"], t.flatMap(([k, f]) => f.map((x) => [k.slice(7), x[0] + " %", num(x[1]) + " gf", num(x[3]) + " A", num(x[5]) + " W", num(x[4]) + " rpm"])));
  for (const b of q("parts").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.ref === r));
  view.home();
  escena();
}
const grupos = [...new Set(R.refs.map((r) => E.catalogo[r].grupo))];
q("count").textContent = R.refs.length + " equipos";
q("parts").append(
  ...grupos.flatMap((g) => [
    el("h3", g, "grupo"),
    ...R.refs
      .filter((r) => E.catalogo[r].grupo === g)
      .map((r) => {
        const b = el("button", E.catalogo[r].nombre);
        b.dataset.ref = r;
        if (E.catalogo[r].origen === "estimacion") b.classList.add("estimado");
        b.onclick = () => (location.hash = r);
        return b;
      }),
  ]),
);
q("modes").append(
  ...[["armado", "Armado"], ["despiece", "Despiece"]].map(([m, t]) => {
    const b = el("button", t);
    b.dataset.modo = m;
    b.onclick = () => {
      modo = m;
      view.home();
      escena();
    };
    return b;
  }),
);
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
q("glb").onclick = () => guardar(`Toysco-${ref}.glb`, FlightView.glb(FlightView.mesh(piezas.flatMap((p) => p.solidos.map((s) => ({ ...s, explode: 0 }))))));
q("stl").onclick = () => guardar(`Toysco-${ref}-volumen.stl`, new Blob([Output.stl(piezas.flatMap((p) => p.solidos.flatMap((s) => s.f)))], { type: "model/stl" }));
const inicial = () => {
  const r = location.hash.slice(1);
  abrir(R.refs.includes(r) ? r : R.refs[0]);
};
window.addEventListener("hashchange", inicial);
inicial();
