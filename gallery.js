"use strict";
const $ = (q) => document.querySelector(q),
  view = viewer($("canvas")),
  codes = Object.keys(Mini.catalog);
let code,
  mode = "full",
  p,
  d,
  beds;
function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function bundle() {
  if (!$("#controls").checkValidity() || !beds.length) return;
  const files = {
    "inventario.csv": Output.csv(p, d),
    "maqueta.json": JSON.stringify(p, null, 2),
  };
  const lines = [
    d.title,
    d.notice,
    "Escultura estática de exposición. Las piezas son decorativas y no tienen partes móviles.",
    "Escala " +
      p.scale +
      " %. Tamaño final en mm " +
      d.size.map((n) => n.toFixed(1)).join(" × "),
    "En el laminador importa las camas 3MF o las camas STL o las piezas individuales. Usa milímetros al 100 %. No dupliques las piezas.",
    "Confirma la primera capa, las zonas excluidas y los soportes en la vista previa del laminador. Elige el color de cada pieza por separado.",
    "Monta en orden sobre la peana. Usa adhesivo compatible solo para una exposición permanente. El origen es el centro inferior de la peana. X hacia la derecha, Y hacia atrás y Z hacia arriba. Posición de cada pieza según el visor, en mm.",
    "Pieza · nombre · color · X · Y · Z de la base",
    ...d.steps,
  ];
  for (const t of d.parts)
    files["piezas/" + t.id + ".stl"] = Output.stl(Output.origin(t.f));
  beds.forEach((bed, i) => {
    const name = "camas/" + (i + 1);
    files[name + ".3mf"] = Output.threeMF(bed, d);
    files[name + ".stl"] = Output.stl(bed.list.flatMap((t) => t.f));
    lines.push(
      "Cama " + (i + 1) + " · " + bed.list.map((t) => t.id).join(", "),
    );
  });
  files["LEEME.txt"] = lines.join("\r\n");
  download("BySP-" + code + "-" + p.scale + ".zip", Output.zip(files));
}
function scene(reset = false) {
  if (!beds.length && mode === "bed") mode = "full";
  const bed = mode === "bed";
  $("#bedSelect").hidden = !bed;
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  $("#scene").textContent = "BySP / " + code;
  const list = bed
    ? beds[+$("#bedSelect").value].list.map((t) => ({
        ...t,
        color: d.parts.find((x) => x.id === t.id).color,
        explode: 0,
      }))
    : d.items;
  const concept = mode === "concept" && code !== "LAB";
  $("#identity").hidden = !concept;
  $('[data-mode="concept"]').hidden = code === "LAB";
  $('[data-mode="design"]').hidden = code === "LAB";
  if (mode === "design" && code !== "LAB") view.concept(code, Family.color());
  else
    view.set(
      concept ? Colombia.decorate(d, p) : list,
      mode === "split" ? 7 : 0,
    );
  if (reset) view.home(bed, ["O1", "TS", "CX"].includes(code) ? "portrait" : 0);
}
function update() {
  const valid = $("#controls").checkValidity();
  $("#topZip").disabled = $("#download").disabled = true;
  $("#list").replaceChildren();
  if (!valid) {
    $("#status").textContent = "Revisa las medidas indicadas en los campos.";
    $("#status").classList.add("bad");
    return;
  }
  p = { code, qty: 1, price: 0 };
  for (const input of $("#controls").querySelectorAll("input,select"))
    p[input.id] =
      input.tagName === "SELECT" ? input.value : input.valueAsNumber;
  p.depth = p.bed;
  d = Mini.sculpture(p);
  beds = Output.pack(p, d);
  $("#ratio").textContent = p.scale + " %";
  $("#miniTitle").textContent = d.title;
  $("#workshopGuide").hidden = code !== "LAB";
  $("#desc").textContent =
    d.notice + " Arrastra para girar y usa dos dedos para ampliar.";
  $("#count").textContent = d.parts.length;
  ["w", "y", "z"].forEach(
    (id, i) => ($("#" + id).textContent = d.size[i].toFixed(1) + " mm"),
  );
  $("#bedSelect").replaceChildren(
    ...beds.map((b, i) => new Option("Cama " + (i + 1), i)),
  );
  $("#topZip").disabled =
    $("#download").disabled =
    $('[data-mode="bed"]').disabled =
      !beds.length;
  $("#status").classList.toggle("bad", !beds.length);
  $("#status").textContent = beds.length
    ? beds.length +
      (beds.length === 1 ? " cama · " : " camas · ") +
      d.parts.reduce((a, t) => a + t.grams, 0).toFixed(1) +
      " g de sólido estimado · " +
      p.material
    : "Fuera del volumen útil · " +
      [...new Set(d.errors)].join(", ") +
      ". Reduce la escala.";
  for (const t of d.parts) {
    const b = document.createElement("button"),
      dot = document.createElement("i");
    dot.style.background = t.color;
    b.append(dot, t.id + " · " + t.label + " ↓");
    b.disabled = !beds.length;
    b.onclick = () =>
      download(
        code + "-" + t.id + ".stl",
        new Blob([Output.stl(Output.origin(t.f))]),
      );
    $("#list").append(b);
  }
  scene();
  lab.refresh(p, d, beds, "gallery");
  try {
    localStorage.setItem("bysp.mini." + code, JSON.stringify(p));
    $("#saved").textContent = "✓ Guardado local";
  } catch {
    $("#saved").textContent = "Sin guardar";
  }
}
function select(key) {
  const last = Family.active()[0];
  code = codes.includes(key) ? key : codes.includes(last) ? last : "O1";
  if (key) Family.remember(code);
  $("#choose").value = code;
  document
    .querySelectorAll("[data-code]")
    .forEach((b) => b.classList.toggle("active", b.dataset.code === code));
  $("#controls").reset();
  try {
    const saved = JSON.parse(localStorage.getItem("bysp.mini." + code));
    for (const el of $("#controls").querySelectorAll("input,select"))
      if (saved?.[el.id] !== undefined) el.value = saved[el.id];
    if (
      !$("#controls").checkValidity() ||
      !$("#accent").value ||
      !$("#material").value
    )
      $("#controls").reset();
  } catch {}
  mode = code === "LAB" ? "full" : "design";
  update();
  scene(true);
}
for (const key of codes) {
  const name = Mini.catalog[key][0];
  $("#choose").add(new Option(name, key));
  const b = document.createElement("button");
  b.dataset.code = key;
  const id = document.createElement("b");
  id.textContent = key;
  b.append(id, key === "O1" ? "Orbital O1 Concept" : name);
  b.onclick = () => {
    location.hash = key;
    if (innerWidth <= 760) $("main").scrollIntoView();
  };
  $("#collection").append(b);
}
$("#choose").onchange = (e) => (location.hash = e.target.value);
window.onhashchange = () => select(location.hash.slice(1));
$("#controls").oninput = (e) => {
  if (e.target.id === "accent") mode = "full";
  update();
};
$("#controls").onsubmit = (e) => e.preventDefault();
$("#download").onclick = $("#topZip").onclick = bundle;
document.querySelectorAll("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      mode = b.dataset.mode;
      scene(true);
    }),
);
$("#bedSelect").onchange = () => scene(true);
$("#plan").onclick = () => view.home(true);
$("#reset").onclick = () => scene(true);
$("#plus").onclick = () => view.zoom(1.2);
$("#minus").onclick = () => view.zoom(0.8);
const lab = workbench(view, download, (snapshot) => {
  const form = $("#controls"),
    old = { ...p };
  function fill(o) {
    for (const e of form.querySelectorAll("input,select")) e.value = o[e.id];
  }
  fill(snapshot);
  if (!form.checkValidity() || !$("#material").value || !$("#accent").value) {
    fill(old);
    return false;
  }
  update();
  return true;
});
select(location.hash.slice(1));
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });

$("#poster").onclick = () =>
  requestAnimationFrame(() => Colombia.poster($("canvas"), d.code, d.title));
