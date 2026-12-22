"use strict";
const $ = (s) => document.querySelector(s),
  view = viewer($("canvas")),
  money = (x) => "$" + Math.round(x).toLocaleString("es-CO") + " COP";
const schema = {
  geometry: [
    ["span", "Diámetro entre motores · mm", 230, 620, 1],
    ["prop", "Hélice · pulgadas", 3, 12, 0.5],
    ["width", "Ancho del brazo · mm", 16, 23, 1],
    ["thick", "Espesor de brazo · mm", 5, 12, 0.5],
    ["plate", "Espesor de placas · mm", 2.5, 6, 0.5],
    ["leg", "Altura de patas · mm", 41, 75, 1],
  ],
  fix: [
    ["motor", "Patrón de motor · mm", [12, 16, 19]],
    ["fc", "Torre de control · mm", [20, 30.5]],
    ["play", "Holgura diametral · mm", [0.2, 0.3, 0.4, 0.5, 0.6]],
  ],
  printer: [
    ["bed", "Cama X · mm", 100, 1000, 1],
    ["depth", "Cama Y · mm", 100, 1000, 1],
    ["height", "Altura Z · mm", 30, 1000, 1],
    ["material", "Filamento", ["PLA", "PETG", "ASA"]],
    ["price", "Precio por kg · COP", 1, 9999999, 1],
    ["qty", "Drones por lote", 1, 100, 1],
  ],
};
const fresh = (i = 1) => ({ ...BSP.defaults, name: "Proyecto " + i });
function valid(p) {
  return (
    p &&
    [4, 6, 8].includes(p.n) &&
    typeof p.name === "string" &&
    p.name.length <= 64 &&
    Object.values(schema)
      .flat()
      .every(([k, , min, max, step]) =>
        Array.isArray(min)
          ? min.includes(p[k])
          : Number.isFinite(p[k]) &&
            p[k] >= min &&
            p[k] <= max &&
            Number.isInteger((p[k] - min) / step),
      )
  );
}
let db = { projects: [fresh()], i: 0 },
  p,
  d,
  beds,
  mode = "full",
  idx = 0;
try {
  let tmp = JSON.parse(localStorage.getItem("bsp.drones.2"));
  if (
    tmp &&
    Array.isArray(tmp.projects) &&
    Number.isInteger(tmp.i) &&
    tmp.projects[tmp.i] &&
    tmp.projects.every(valid)
  )
    db = tmp;
} catch {}
function save() {
  $("#projects").options[db.i].textContent = p.name || "Sin título";
  try {
    localStorage.setItem("bsp.drones.2", JSON.stringify(db));
    $("#saved").textContent = "✓ Guardado local";
  } catch {
    $("#saved").textContent = "Sin guardar · exporta JSON";
  }
}
function btn(text, action) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = action;
  return b;
}
function controls() {
  $("#title").value = p.name;
  for (const [group, fields] of Object.entries(schema)) {
    let box = $("#" + group);
    box.replaceChildren();
    for (const [k, text, min, max, step] of fields) {
      const label = document.createElement("label"),
        sel = Array.isArray(min),
        e = document.createElement(sel ? "select" : "input");
      label.append(text, e);
      box.append(label);
      let slider;
      if (sel) min.forEach((x) => e.add(new Option(String(x), x)));
      else {
        Object.assign(e, { type: "number", min, max, step, required: true });
        if (group === "geometry") {
          slider = document.createElement("input");
          Object.assign(slider, { type: "range", min, max, step, value: p[k] });
          slider.setAttribute("aria-label", text);
          slider.oninput = () => {
            p[k] = +slider.value;
            e.value = p[k];
            update();
          };
          box.append(slider);
        }
      }
      e.id = "field-" + k;
      e.value = p[k];
      e.oninput = () => {
        if (!e.validity.valid || !e.value) {
          $("#zip").disabled = true;
          return;
        }
        p[k] = k === "material" ? e.value : +e.value;
        if (slider) slider.value = p[k];
        update();
      };
      e.onblur = () => {
        e.value = p[k];
        $("#zip").disabled = !!d.errors.length;
      };
    }
  }
}
for (let n of [4, 6, 8]) {
  let b = btn("X" + n, () => {
    if (p.n === n) return;
    p.n = n;
    [p.span, p.prop] = BSP.presets[n];
    controls();
    mode = "full";
    view.home();
    update();
  });
  b.dataset.n = n;
  let svg =
    '<svg width="54" height="46" viewBox="-27 -23 54 46" fill="none" stroke="currentColor" stroke-width="1.6">';
  for (let i = 0; i < n; i++) {
    let a = ((2 * i + 1) * Math.PI) / n,
      x = Math.cos(a) * 17,
      y = Math.sin(a) * 17;
    svg +=
      '<path d="M0 0L' +
      x +
      " " +
      y +
      '"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="5" fill="#132436"/>';
  }
  b.innerHTML = svg + '<circle r="6" fill="currentColor"/></svg>X' + n;
  $("#types").append(b);
}
function scene() {
  $("#hint").textContent = "Arrastra para girar · Pellizca para ampliar";
  let label = "X" + p.n + " / " + p.span + " mm";
  if (mode === "bed" && beds[idx]) {
    const list = beds[idx].list.map((t) => ({
      ...d.parts.find((o) => o.id === t.id),
      f: t.f,
      explode: 0,
    }));
    const x = p.bed,
      y = p.depth;
    list.unshift({
      id: "table",
      color: "#213854",
      explode: 0,
      f: [
        [
          [0, 0, -0.5],
          [x, 0, -0.5],
          [x, y, -0.5],
        ],
        [
          [0, 0, -0.5],
          [x, y, -0.5],
          [0, y, -0.5],
        ],
      ],
    });
    view.set(list);
    label = "Cama " + (idx + 1) + " / " + beds.length + " · " + x + "×" + y;
    $("#hint").textContent = "Selecciona una cama en Impresión";
  } else if (mode === "single") {
    const t = d.parts[idx];
    view.set([{ ...t, explode: 0 }]);
    label = t.id + " / " + t.label;
  } else {
    view.set(
      d.items.filter(
        (x) => (mode !== "frame" && mode !== "bed") || x.id !== "buy",
      ),
      mode === "split" ? 35 : 0,
    );
    if (mode === "bed") label = "Camas pendientes";
  }
  $("#scene").textContent = label;
  document
    .querySelectorAll("[data-view]")
    .forEach((e) => e.classList.toggle("active", mode === e.dataset.view));
  document
    .querySelectorAll("#beds button")
    .forEach((e, i) =>
      e.classList.toggle("active", mode === "bed" && i === idx),
    );
}
function setMode(m, i = 0) {
  mode = m;
  idx = i;
  view.home(m === "bed");
  scene();
}
function tab(k) {
  document.querySelectorAll("[data-tab]").forEach((b) => {
    let on = b.dataset.tab === k;
    b.classList.toggle("active", on);
    $("#" + b.dataset.tab).hidden = !on;
  });
  $("aside").scrollTop = 0;
}
function download(name, b) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(b);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function project() {
  return JSON.stringify({ version: 2, drone: p }, null, 2);
}
function update() {
  d = BSP.design(p);
  beds = Output.pack(p, d);
  if (mode === "bed" && !beds[idx]) idx = 0;
  document
    .querySelectorAll("[data-n]")
    .forEach((b) => b.classList.toggle("active", +b.dataset.n === p.n));
  $("#spanStat").textContent = p.span + " mm";
  $("#mass").textContent = d.grams.toFixed(1) + " g";
  $("#cost").textContent = money((d.grams * p.price) / 1000);
  $("#count").textContent = 3 + 2 * p.n;
  $("#total").textContent =
    "Lote × " +
    p.qty +
    " · " +
    (p.qty * d.grams).toFixed(1) +
    " g · " +
    money((d.grams * p.qty * p.price) / 1000);
  $("#zip").disabled = !!d.errors.length;
  $("#status").className = d.errors.length ? "bad" : "";
  $("#status").textContent =
    (d.errors.length
      ? d.errors.join(" ")
      : "✓ " +
        beds.length +
        (beds.length === 1 ? " cama" : " camas") +
        " por dron · " +
        p.material) +
    " · Separación entre hélices " +
    d.gap.toFixed(1) +
    " mm · Al cuerpo " +
    d.body.toFixed(1) +
    " mm";
  $("#beds").replaceChildren(
    ...beds.map((bed, i) =>
      btn("Ver cama " + (i + 1) + " · " + bed.list.length + " piezas", () => {
        setMode("bed", i);
        $(".viewport").scrollIntoView({ block: "nearest" });
      }),
    ),
  );
  $("#hardware").replaceChildren(
    ...d.hardware.map(([name, num, note]) => {
      let el = document.createElement("div");
      el.className = "purchase";
      let s = document.createElement("small");
      s.textContent = note;
      el.append(num * p.qty + " × " + name, s);
      return el;
    }),
  );
  $("#pieces").replaceChildren(
    ...d.parts.map((t, i) => {
      let el = document.createElement("div");
      el.className = "part";
      el.innerHTML =
        '<div><span class="chip" style="background:' +
        t.color +
        '"></span>' +
        t.label +
        "</div><b>×" +
        t.qty +
        "</b><small>" +
        t.size.map((x) => +x.toFixed(1)).join(" × ") +
        " mm</small><small>" +
        t.grams.toFixed(1) +
        " g / unidad</small>";
      let stl = btn("↓ STL", () =>
        download(
          "X" + p.n + "-" + t.id + "-" + t.qty + "x.stl",
          new Blob([Output.stl(Output.origin(t.f))], { type: "model/stl" }),
        ),
      );
      stl.disabled = !!d.errors.length;
      el.append(
        btn("Ver pieza", () => {
          setMode("single", i);
          $(".viewport").scrollIntoView({ block: "nearest" });
        }),
        stl,
      );
      return el;
    }),
  );
  scene();
  save();
}
function select(i) {
  db.i = i;
  p = db.projects[i];
  $("#projects").replaceChildren(
    ...db.projects.map((v, i) => new Option(v.name || "Sin título", i)),
  );
  $("#projects").value = i;
  mode = "full";
  view.home();
  tab("design");
  controls();
  update();
}
function add(x) {
  db.projects.push(x);
  select(db.projects.length - 1);
}
$("#new").onclick = () => {
  add(fresh(db.projects.length + 1));
  $("#title").select();
};
$("#copy").onclick = () =>
  add({ ...p, name: p.name.slice(0, 56) + " · copia" });
$("#projects").onchange = (e) => select(+e.target.value);
$("#title").oninput = (e) => {
  p.name = e.target.value;
  save();
};
$("#json").onclick = () =>
  download(
    "BySP-X" + p.n + ".json",
    new Blob([project()], { type: "application/json" }),
  );
$("#csv").onclick = () =>
  download(
    "BySP-X" + p.n + ".csv",
    new Blob([Output.csv(p, d)], { type: "text/csv" }),
  );
$("#zip").onclick = () => {
  if (!d.errors.length)
    download(
      "BySP-X" + p.n + "-" + p.span + "mm.zip",
      Output.bundle(p, d, beds, project()),
    );
};
$("#import").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 100000) throw Error();
    let o = JSON.parse(await f.text());
    if (o.version !== 2 || !valid(o.drone)) throw Error();
    add(Object.fromEntries(Object.keys(fresh()).map((k) => [k, o.drone[k]])));
  } catch {
    alert(
      "Se requiere un proyecto JSON de drones V2. Para piezas V1 abre el taller anterior.",
    );
  } finally {
    e.target.value = "";
  }
};
document
  .querySelectorAll("[data-tab]")
  .forEach((b) => (b.onclick = () => tab(b.dataset.tab)));
document.querySelectorAll("[data-view]").forEach(
  (b) =>
    (b.onclick = () => {
      setMode(b.dataset.view);
      if (mode === "bed") tab("print");
    }),
);
$("#minus").onclick = () => view.zoom(0.8);
$("#plus").onclick = () => view.zoom(1.25);
$("#home").onclick = () => view.home();
$("#top").onclick = () => view.home(true);
select(db.i);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => ($("#saved").textContent = "Sin caché offline"));
