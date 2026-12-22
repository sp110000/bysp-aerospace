"use strict";
const $ = (s) => document.querySelector(s),
  view = viewer($(".viewport canvas")),
  money = (x) => "$" + Math.round(x).toLocaleString("es-CO") + " COP";
const schema = {
  geometry: [
    ["span", "Diámetro entre motores · mm", 230, 620, 1],
    ["prop", "Hélice · pulgadas", 3, 12, 0.1],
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
function fieldsFor(n) {
  const special = n === 1 || BSP.isWing(n);
  let geometry = schema.geometry;
  if (n === 3)
    geometry = [
      ["span", "Diámetro del círculo de ejes · mm", 230, 620, 1],
      ...geometry.slice(1),
    ];
  if (special) {
    geometry =
      n === 1
        ? [
            ["span", "Rotor principal · mm", 190, 310, 2],
            ["prop", "Rotor de cola · pulgadas", 1.5, 3.5, 0.5],
          ]
        : [
            ["span", "Envergadura · mm", 300, 600, 2],
            [
              "prop",
              n === 5 ? "Hélices · pulgadas" : "Hélice delantera · pulgadas",
              2,
              6,
              0.5,
            ],
          ];
    if (n === 5)
      geometry.push(["reach", "Centro del brazo al rotor · mm", 70, 100, 1]);
    geometry.push(["plate", "Espesor de piezas · mm", 2.5, 6, 0.5]);
  }
  return {
    geometry,
    fix: special ? schema.fix.filter((f) => f[0] !== "fc") : schema.fix,
    printer: schema.printer,
  };
}
const fresh = (i = 1) => ({
  ...BSP.defaults,
  kit: false,
  power: {},
  trials: [],
  ops: { items: [] },
  records: [],
  name: "Proyecto " + i,
});
function valid(p) {
  return (
    p &&
    Ops.valid(p.ops) &&
    Power.valid(p.power) &&
    Trials.valid(p.trials) &&
    (p.kit === undefined || typeof p.kit === "boolean") &&
    Number.isInteger(p.n) &&
    Object.hasOwn(BSP.families, p.n) &&
    typeof p.name === "string" &&
    p.name.length <= 64 &&
    (p.records === undefined ||
      (Array.isArray(p.records) &&
        p.records.length <= 100 &&
        p.records.every((x) => typeof x === "string" && x.length <= 220))) &&
    [
      ...Object.values(fieldsFor(p.n)).flat(),
      ...schema.geometry.slice(2),
      ...schema.fix,
      ["reach", "", 70, 100, 1],
    ]
      .filter(([k]) => p[k] !== undefined || k !== "reach" || p.n === 5)
      .every(([k, , min, max, step]) =>
        Array.isArray(min)
          ? min.includes(p[k])
          : Number.isFinite(p[k]) &&
            p[k] >= min &&
            p[k] <= max &&
            Math.abs((p[k] - min) / step - Math.round((p[k] - min) / step)) <
              1e-8,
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
  if (Array.isArray(tmp?.projects)) {
    const selected = tmp.projects[tmp.i];
    const projects = tmp.projects.filter(valid);
    const archived = tmp.projects.filter((x) => !valid(x));
    if (projects.length)
      db = { projects, i: Math.max(0, projects.indexOf(selected)) };
    const retained = [
      ...(Array.isArray(tmp.archived) ? tmp.archived : []),
      ...archived,
    ].filter((item) => item?.n !== 0 && item?.n !== 9);
    if (retained.length) db.archived = retained;
    for (const project of db.projects) {
      for (const key of ["finish", "accent", "badge", "pedestal", "plinth"])
        delete project[key];
    }
  }
} catch {}
function save() {
  $("#projects").options[db.i].textContent = p.name || "Sin título";
  try {
    localStorage.setItem("bsp.drones.2", JSON.stringify(db));
    $("#saved").textContent = "✓ Guardado local";
    return true;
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
  for (const [group, fields] of Object.entries(fieldsFor(p.n))) {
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
        p[k] = sel && typeof min[0] === "string" ? e.value : +e.value;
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
const glyph = {
  1: '<path d="M-14 7h20l13-9 5-1v6L7 10h-22q-13-1-5-9l6-5H0l6 11M-7-4v-9m-17 0h34M-14 10l-2 5m14-5 2 5m-20 0H4"/><circle cx="21" cy="0" r="5"/>',
  2: '<path d="M-3-13q3-12 6 0l1 7 20 6v5L4 3l-2 11 7 3v3H-9v-3l7-3-2-11-20 2V0l20-6Z"/>',
};
glyph[5] =
  glyph[2] +
  '<path d="M-15-11v22m30-22v22"/>' +
  [-15, 15]
    .flatMap((x) =>
      [-11, 11].map((y) => '<circle cx="' + x + '" cy="' + y + '" r="4"/>'),
    )
    .join("");
for (let n of [1, 3, 4, 6, 8, 2, 5]) {
  let b = btn("X" + n, () => {
    if (p.n === n) return;
    location.hash =
      (document.body.dataset.screen || "estudio") + "/" + BSP.families[n][1];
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
  if (glyph[n]) svg = svg.slice(0, svg.indexOf(">") + 1) + glyph[n];
  else svg += '<circle r="6" fill="currentColor"/>';
  b.innerHTML =
    svg +
    "</svg>" +
    ({
      1: "Rotor único",
      2: "Ala fija",
      3: "Tricóptero",
      5: "VTOL",
    }[n] || "X" + n);
  b.title = BSP.families[n][0];
  b.setAttribute("aria-label", b.title);
  $("#types").append(b);
}
const finish = $("#finish");
try {
  const choice = localStorage.getItem("bsp.visual.v8");
  if (["0", "1", "2", "3"].includes(choice)) finish.value = choice;
} catch {}
finish.onchange = () => {
  try {
    localStorage.setItem("bsp.visual.v8", finish.value);
  } catch {}
  scene();
};
function scene() {
  $("#identity").hidden = true;
  $("#artNote").hidden = false;
  $("#hint").textContent = "Arrastra para girar · Pellizca para ampliar";
  let label = d.code + " / " + p.span + " mm";
  if (mode === "bed" && beds[idx]) {
    const list = beds[idx].list.map((t) => ({
      ...Master.paint(
        d.parts.find((o) => o.id === t.id),
        Aero.finishes[+finish.value],
      ),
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
    view.set([
      { ...Master.paint(t, Aero.finishes[+finish.value]), explode: 0 },
    ]);
    label = t.id + " / " + t.label;
  } else {
    view.set(
      d.items
        .map((t) => Master.paint(t, Aero.finishes[+finish.value]))
        .filter((x) => (mode !== "frame" && mode !== "bed") || x.id !== "buy"),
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
  view.home(m === "bed", m === "single" ? 0 : p.n);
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
  return JSON.stringify({ version: 7, drone: p }, null, 2);
}
function update() {
  d = Master.bench(p);
  $("#screenFamily").textContent = d.code + " · " + d.title;
  if (!document.body.classList.contains("collection")) Family.remember(d.code);
  beds = Output.pack(p, d);
  if (!d.errors.length) Master.check(d, beds);
  $("#counts19").textContent =
    Master.count(d) +
    " piezas · " +
    d.parts.length +
    " tipos · " +
    beds.length +
    " camas";
  $("#family19").value = d.code;
  if (!document.body.classList.contains("collection")) {
    Master.remember(p, db.i);
    const page = document.body.dataset.screen;
    if (["estudio", "taller", "banco", "inventario"].includes(page)) {
      history.replaceState(null, "", "#" + page + "/" + d.code);
      syncHardware19();
    }
  }
  if (mode === "bed" && !beds[idx]) idx = 0;
  document
    .querySelectorAll("[data-n]")
    .forEach((b) => b.classList.toggle("active", +b.dataset.n === p.n));
  $("#spanStat").textContent = p.span + " mm";
  $("#mass").textContent = d.grams.toFixed(1) + " g";
  $("#cost").textContent = money((d.grams * p.price) / 1000);
  $("#count").textContent = d.parts.reduce((s, t) => s + t.qty, 0);
  $("#dimension").textContent = d.dimension;
  $("#family").textContent = d.title;
  renderBench();
  renderDrive();

  $("#notice").textContent = d.notice || "";
  $("#notice").hidden = !d.notice;
  $("#guide").textContent = [...(d.steps || []), d.fit].join(" ");
  $("#guide").hidden = false;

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
    (d.metric
      ? " · " + d.metric
      : " · Separación entre hélices " +
        d.gap.toFixed(1) +
        " mm · Al cuerpo " +
        d.body.toFixed(1) +
        " mm");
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
        Master.paint(t, Aero.finishes[+finish.value]).color +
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
          d.code + "-" + t.id + "-" + t.qty + "x.stl",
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
  refreshOps();
  lab.refresh(p, d, beds, db.i);
  save();
}
function syncHardware19() {
  const slot = $("#projectSupply"),
    panel = $("#supply18");
  const key = db.i + "-" + d.code;
  if (panel.parentElement !== slot || panel.dataset.project !== key) {
    slot.append(panel);
    panel.dataset.project = key;
    sourcing18(d.code, p);
  }
  if ($("#diam18")) {
    $("#diam18").value = p.span;
    $("#prop18").value = p.prop;
    $("#diam18").oninput();
  }
}
function select(i) {
  $("#roleRun").selectedIndex = 0;
  db.i = i;
  p = db.projects[i];
  p.reach ??= 84;
  $("#projects").replaceChildren(
    ...db.projects.map((v, i) => new Option(v.name || "Sin título", i)),
  );
  $("#projects").value = i;
  mode = "full";
  view.home(false, p.n);
  tab("design");
  controls();
  update();
}
function add(x) {
  db.projects.push(x);
  select(db.projects.length - 1);
}
$("#new").onclick = () => {
  add({ ...fresh(db.projects.length + 1), n: p.n, span: p.span, prop: p.prop });
  $("#title").select();
};
$("#copy").onclick = () =>
  add({
    ...structuredClone(p),
    ops: { items: [] },
    name: p.name.slice(0, 56) + " · copia",
  });
$("#projects").onchange = (e) => select(+e.target.value);
$("#title").oninput = (e) => {
  p.name = e.target.value;
  save();
};
$("#json").onclick = () =>
  download(
    "BySP-" + d.code + ".json",
    new Blob([project()], { type: "application/json" }),
  );
$("#csv").onclick = () =>
  download(
    "BySP-" + d.code + ".csv",
    new Blob([Output.csv(p, d)], { type: "text/csv" }),
  );
$("#zip").onclick = () => {
  if (!d.errors.length)
    download(
      "BySP-" + d.code + "-" + p.span + "mm.zip",
      Output.bundle(p, d, beds, project(), {
        ...Power.files(p),
        ...Trials.files(p),
        ...Ops.files(p, d),
      }),
    );
};
$("#import").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 8000000) throw Error();
    let o = JSON.parse(await f.text());
    if (![2, 3, 4, 5, 6, 7].includes(o.version) || !valid(o.drone))
      throw Error();
    add(
      Object.fromEntries(
        Object.keys(fresh()).map((k) => [k, o.drone[k] ?? fresh()[k]]),
      ),
    );
  } catch {
    alert(
      "Se requiere un proyecto JSON de drones V2, V3, V4, V5, V6 o V7. Para piezas V1 abre el taller anterior.",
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
$("#home").onclick = () => view.home(false, p.n);
$("#top").onclick = () => view.home(true);
let activeBench;
function totalBench() {
  const measured = $("#weighed").value;
  const total =
    (measured === "" ? d.grams : Number(measured)) +
    Number($("#electronics").value) +
    Number($("#weight").value);
  return ($("#totalBench").textContent =
    total.toFixed(2) +
    " g en banco · estructura " +
    (measured === "" ? "estimada" : "medida"));
}
function renderBench() {
  const key = db.i + "-" + p.n;
  if (activeBench !== key) {
    $("#weigh").reset();
    activeBench = key;
  }
  $("#records").replaceChildren();
  const densities = { PLA: 1.24, PETG: 1.27, ASA: 1.07 };
  $("#comparison").textContent =
    "Sólido estimado · " +
    Object.entries(densities)
      .map(
        ([m, v]) =>
          m + " " + ((d.grams * v) / densities[p.material]).toFixed(1) + " g",
      )
      .join(" / ");
  totalBench();
  for (const entry of p.records || []) {
    const li = document.createElement("li");
    li.textContent = entry;
    $("#records").append(li);
  }
}
$("#weigh").oninput = totalBench;
$("#weigh").onsubmit = (e) => {
  e.preventDefault();
  p.records ??= [];
  if (p.records.length >= 100)
    return alert("100 registros. Exporta el proyecto y abre uno nuevo.");
  p.records.unshift(
    [
      new Date().toLocaleDateString("es-CO"),
      d.code,
      p.span + " mm",
      p.material,
      totalBench(),
      "electrónica " + $("#electronics").valueAsNumber + " g",
      "prueba " + $("#weight").valueAsNumber + " g",
      $("#deflection").value === ""
        ? "Sin medida"
        : $("#deflection").valueAsNumber + " mm",
      $("#outcome").value,
    ].join(" · "),
  );
  renderBench();
  save();
};
function normalizeTerm(v) {
  return v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}
function cleanRecords(apply) {
  const term = normalizeTerm($("#term").value);
  let count = 0;
  $("#clean").disabled = true;
  $("#result").textContent = "";
  if (!term) return;
  const matches = (v) => normalizeTerm(v).includes(term);
  try {
    const old = JSON.parse(localStorage.getItem("bsp.v1") || "null");
    const copy = structuredClone(db);
    for (const [prefix, list] of [
      ["Proyecto", copy.projects],
      ["Taller", old?.items || []],
    ]) {
      list.forEach((x, i) => {
        if (matches(x.name)) {
          count++;
          x.name = prefix + " " + (i + 1);
        }
        if (Array.isArray(x.records))
          x.records = x.records.filter((v) => {
            if (!matches(v)) return true;
            count++;
            return false;
          });
      });
    }
    if (apply && count) {
      if (old) localStorage.setItem("bsp.v1", JSON.stringify(old));
      localStorage.setItem("bsp.drones.2", JSON.stringify(copy));
      db = copy;
      select(db.i);
      $("#term").value = "";
    } else $("#clean").disabled = !count;
    $("#result").textContent =
      (apply ? "Registros actualizados · " : "Coincidencias · ") + count;
  } catch {
    $("#result").textContent =
      "No se pudo completar la revisión del almacenamiento local.";
  }
}
$("#term").oninput = () => cleanRecords(false);
$("#clean").onclick = () => {
  if (
    confirm(
      "¿Aplicar la limpieza local? Este cambio es permanente. Cierra otras pestañas de la aplicación antes de continuar.",
    )
  )
    cleanRecords(true);
};

$("#resetDrive").onclick = () =>
  add({
    ...structuredClone(p),
    ops: { items: [] },
    power: {},
    name: p.name.slice(0, 45) + " · nuevo ensayo",
  });
$("#kit").onclick = () => {
  add({
    ...fresh(),
    name: "X4 · Integración 6S",
    kit: true,
    prop: 5.1,
    leg: 65,
  });
  setMode("full");
};
for (const [title, rows] of Object.entries(Power.groups)) {
  const block = document.createElement("div");
  const heading = document.createElement("h3");
  heading.textContent = title;
  block.append(heading);
  for (const field of rows) {
    const [k, label, integer] = field;
    const line = document.createElement("label"),
      input = document.createElement("input");
    input.id = "drive-" + k;
    if (Power.ok(field, "")) {
      input.maxLength = 160;
      input.style.width = "46%";
      input.placeholder = "Referencia";
    } else {
      input.type = "number";
      input.step = integer ? "1" : "any";
    }
    input.oninput = () => {
      const v =
        input.type === "number" ? input.valueAsNumber : input.value.trim();
      p.power ??= {};
      p.power.geometry = Power.signature(p);
      const accept = input.value !== "" && Power.ok(field, v);
      if (accept) p.power[k] = v;
      else delete p.power[k];
      input.setCustomValidity(
        !accept && input.value ? "Dato fuera de rango" : "",
      );
      input.style.outline = accept || !input.value ? "" : "2px solid orange";
      $("#driveReport").textContent = Power.report(p);
      save();
    };
    line.append(label, input);
    block.append(line);
  }
  $("#driveFields").append(block);
}
for (const role of Trials.roles) $("#roleRun").add(new Option(role, role));
function compareRuns() {
  const rows = p.trials || [];
  const pick = (id) => ($(id).value === "" ? null : rows[Number($(id).value)]);
  $("#deltaRun").textContent = Trials.compare(
    pick("#refRun"),
    pick("#testRun"),
  );
}
$("#refRun").onchange = $("#testRun").onchange = compareRuns;
function historyRuns() {
  const rows = p.trials || [];
  $("#runStatus").textContent = "";
  $("#detailRun").textContent = "";
  $("#runCount").textContent = rows.length + " / " + Trials.limit;
  $("#exportRuns").disabled = !rows.length;
  $("#recordRun").disabled = Power.stale(p);
  $("#runData").hidden = !rows.length;
  const body = $("#rowsRun");
  body.replaceChildren();
  $("#refRun").replaceChildren();
  $("#testRun").replaceChildren();
  const signature = Power.signature(p);
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i],
      x = r.data,
      m = Trials.metrics(r),
      current = x.geometry === signature;
    const tr = body.insertRow();
    const detail = btn("#" + (i + 1), () => {
      $("#detailRun").textContent = [
        "#" + (i + 1) + " · " + r.role,
        "Diseño · " + x.geometry,
        ...Power.fields
          .filter(([k]) => x[k] != null)
          .map(([k, label]) => label + " — " + x[k]),
      ].join("\n");
    });
    tr.insertCell().append(detail);
    for (const v of [
      r.role,
      x.protocol,
      x.thrust,
      x.volts,
      x.amps,
      +m.watts.toPrecision(6),
      +m.yield.toPrecision(5),
      current ? "Actual" : "Anterior",
      r.at,
    ])
      tr.insertCell().textContent = v;
    if (current)
      $(r.role === Trials.roles[0] ? "#refRun" : "#testRun").add(
        new Option("#" + (i + 1) + " · " + x.protocol, String(i)),
      );
  }
  compareRuns();
}
$("#recordRun").onclick = () => {
  try {
    if (document.querySelector("#driveFields input:invalid"))
      throw Error("Corrige los campos marcados antes de guardar.");
    const row = Trials.capture(p, $("#roleRun").value);
    (p.trials ??= []).push(row);
    const stored = save();
    historyRuns();
    $("#runStatus").textContent = stored
      ? "Punto guardado. Pulsa su número para ver la ficha."
      : "Punto en memoria. Exporta JSON antes de cerrar.";
  } catch (e) {
    $("#runStatus").textContent = e.message;
  }
};
$("#exportRuns").onclick = () =>
  download(
    "BySP-" + d.code + "-ensayos.csv",
    new Blob([Trials.csv(p)], { type: "text/csv;charset=utf-8" }),
  );

function renderDrive() {
  $("#noDrive").hidden = Power.supported(p);
  $("#driveBody").hidden = !Power.supported(p);
  if (!Power.supported(p)) return;
  historyRuns();
  for (const [k] of Power.fields) {
    const el = $("#drive-" + k);
    el.setCustomValidity("");
    el.disabled = Power.stale(p);
    el.value = p.power?.[k] ?? "";
    el.style.outline = "";
  }
  $("#driveNote").textContent = BSP.reference(p)
    ? "Candidato X4 · XING2 2207 1855KV / Nazgul F5 / Kakute H7 V2 / Tekko32 F4 50A / Fullsend 6S 1550. M3×8 sobresale " +
      (8 - p.thick).toFixed(1) +
      " mm sin arandela. Verificar rosca y distancia al cobre. Faltan curvas del conjunto."
    : "Configuración genérica · registrar el mismo punto de ensayo por rotor. Revisar la capacidad simultánea de todos los canales.";
  $("#driveReport").textContent = Power.report(p);
  $("#driveMap").textContent =
    Power.wiring(p).replaceAll(";", "  →  ") +
    "\n\n" +
    Power.tooling(p)
      .map((t) => t.id + "  " + t.label + " × " + t.qty)
      .join("\n");
}
const refreshOps = operationsUI(
  () => p,
  () => d,
  save,
  download,
);
const lab = workbench(view, download, (snapshot) => {
  const q = { ...p, ...snapshot };
  if (!valid(q)) return false;
  Object.assign(p, snapshot);
  select(db.i);
  return true;
});
select(db.i);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => ($("#saved").textContent = "Sin caché offline"));
function showCleanup() {
  if (location.hash !== "#limpiar") return;
  $("#limpiar").parentElement.open = true;
  $("#term").focus();
  $("#limpiar").scrollIntoView({ block: "center" });
}
showCleanup();
window.addEventListener("hashchange", showCleanup);

$("#poster").onclick = () =>
  requestAnimationFrame(() =>
    Colombia.poster($(".viewport canvas"), d.code, d.title),
  );
