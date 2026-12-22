"use strict";
function workbench(view, download, restore) {
  const host = document.createElement("div");
  host.className = "workbench";
  document.querySelector(".viewport").after(host);
  host.innerHTML = `
 <div class="surfaces"><label>Sección <input id="clip7" type="range" min="5" max="100" value="100"></label>
 <label>Rugosidad <input id="rough7" type="range" min="25" max="95" value="46"></label>
 <button id="undoView">Restablecer</button></div>
 <details id="desk"><summary>V7 · Ingeniería y calidad <span id="signal"></span></summary>
 <div class="toolrow"><button data-page="mesh">Mallas</button><button data-page="history">Revisiones</button><button data-page="units7">Ejemplares</button><button data-page="costs">Costos</button><button data-page="stock7">Materiales</button></div>
 <section id="mesh"><p id="result7"></p><div id="diagnostic"></div>
 <p>Se revisan aristas, orientación, volumen y triángulos degenerados. No se comprueban todas las intersecciones ni la resistencia. La sección muestra las caras internas con rayado azul y no altera los archivos.</p>
 <button id="report7">↓ Informe JSON</button></section>
 <section id="history" hidden><p>Se conserva el historial de los últimos 30 cambios por modelo en este navegador. Restaurar conserva los registros de calidad.</p>
 <div id="versions"></div></section>
 <section id="units7" hidden><p>Ficha digital manual · registra un ejemplar con el mismo código en cada inspección. La medida corresponde al ancho X de la pieza en posición de impresión.</p>
 <form id="measure"><label>Ejemplar<input id="serial7" required maxlength="40" placeholder="Ej. Muestra 01" pattern=".*\\S.*"></label>
 <label>Pieza<select id="piece7"></select></label>
 <label>Ancho medido · mm<input id="width7" type="number" required min=".01" step=".01" max="5000"></label>
 <label>Tolerancia ± mm<input id="tol7" type="number" min="0" step=".01" required></label>
 <label>Estado<select id="stage7"><option>Impreso</option><option>Montado</option><option>En revisión</option><option>Descartado</option></select></label>
 <label>Defectos o notas<input id="note7" maxlength="150"></label><button>Guardar inspección</button></form>
 <div id="log7"></div></section>
 <section id="costs" hidden><p>Estimación por ejemplar en COP. Introduce los datos de tu factura y tu laminador. Los campos vacíos de gastos adicionales cuentan como cero.</p>
 <form id="budget"></form><p id="breakdown"></p><strong id="estimate"></strong></section>
 <section id="stock7" hidden><p>Ficha interna de referencia · densidades nominales del estudio y masa estimada con relleno macizo. Comprueba la ficha del fabricante de tu bobina.</p><div id="resins"></div>
 <form id="material7"><label>Marca y lote<input maxlength="70" id="brand7"></label><label>Ficha del proveedor · URL<input type="url" id="url7" maxlength="400"></label><label>Densidad real · g/cm³<input type="number" step=".001" min=".001" max="30" id="density7"></label><button>Guardar ficha</button></form>
 <p>La densidad personalizada se aplica al presupuesto de este panel. El estudio mantiene su referencia nominal.</p></section>
 <p id="labMsg" role="status"></p></details>`;
  const q = (id) => host.querySelector("#" + id);
  const costFields = {
    filament: "Filamento · COP/kg",
    mass: "Consumo del laminador · g",
    waste: "Merma adicional · %",
    energy: "Energía · kWh",
    rate: "Tarifa · COP/kWh",
    service: "Mantenimiento · COP",
    other: "Otros gastos · COP",
  };
  for (const [id, name] of Object.entries(costFields)) {
    const label = document.createElement("label"),
      input = document.createElement("input");
    Object.assign(input, {
      type: "number",
      id: "cost" + id,
      min: 0,
      max: id === "waste" ? 100 : 1e9,
      step: "any",
    });
    label.append(name, input);
    q("budget").append(label);
  }
  let key, state, model, params, packed, mesh, quote, current, material;
  const density = { PLA: 1.24, PETG: 1.27, ASA: 1.07 };
  const cash = (v) => Math.round(v).toLocaleString("es-CO") + " COP";
  const time = () => new Date().toLocaleString("es-CO");
  function row(parent, title, info) {
    const e = document.createElement("div"),
      label = document.createElement("span"),
      small = document.createElement("small");
    e.className = "qaRow";
    label.textContent = title;
    small.textContent = info;
    label.append(small);
    e.append(label);
    q(parent).append(e);
    return e;
  }
  function store() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      q("labMsg").textContent = "";
    } catch {
      q("labMsg").textContent =
        "No se pudo guardar. Descarga el informe antes de salir.";
    }
  }
  function inspect() {
    if (mesh) return;
    mesh = model.parts.map((t) => {
      const edges = new Map();
      let degenerate = 0;
      for (const tri of t.f) {
        const pts = tri.map((v) => v.map(Math.fround));
        if (!(Math.hypot(...BSP.normal(pts)) > 1e-6)) degenerate++;
        for (let j = 0; j < 3; j++) {
          const a = pts[j].join(","),
            b = pts[(j + 1) % 3].join(","),
            k = a < b ? a + "|" + b : b + "|" + a;
          const pair = edges.get(k) || [0, 0];
          pair[0]++;
          pair[1] += a < b ? 1 : -1;
          edges.set(k, pair);
        }
      }
      const defects = [...edges.values()].filter(
        ([count, balance]) => count !== 2 || balance,
      ).length;
      const volume = BSP.vol(t.f);
      return {
        id: model.code + "-" + t.id,
        label: t.label,
        quantity: t.qty,
        triangles: t.f.length,
        degenerate,
        defects,
        volume,
        ok: !defects && !degenerate && volume > 0,
      };
    });
    const ready = packed && mesh.every((t) => t.ok);
    q("signal").textContent = ready ? "✓ Revisado" : "Revisar";
    q("result7").textContent =
      mesh.filter((t) => t.ok).length +
      " / " +
      mesh.length +
      " mallas correctas · " +
      (packed ? "Camas disponibles" : "Sin cama válida");
    q("diagnostic").replaceChildren();
    for (const t of mesh)
      row(
        "diagnostic",
        t.id + " · " + t.label + " × " + t.quantity,
        t.triangles +
          " triángulos · " +
          (t.ok
            ? "Cerrada y orientada"
            : t.defects +
              " aristas con error · " +
              t.degenerate +
              " degenerados"),
      );
  }
  function history() {
    q("versions").replaceChildren();
    state.versions
      .slice()
      .reverse()
      .forEach((v, i, all) => {
        const prev = all[i + 1]?.data || {};
        const diff = Object.entries(v.data)
          .filter(([k, x]) => x !== prev[k])
          .map(([k, x]) => k + " " + x)
          .join(" · ");
        const el = row("versions", "R" + v.id + " · " + v.time, diff);
        if (i) {
          const b = document.createElement("button");
          b.textContent = "Restaurar";
          b.onclick = () => {
            if (!restore(v.data))
              q("labMsg").textContent = "Revisión incompatible";
          };
          el.append(b);
        }
      });
  }
  function records() {
    q("log7").replaceChildren();
    for (const r of state.log)
      row(
        "log7",
        r.serial + " · " + r.part + " · R" + r.revision + " · " + r.stage,
        r.time +
          " · " +
          r.width +
          " mm · Δ " +
          r.delta.toFixed(2) +
          " mm · " +
          (r.pass ? "Dentro" : "Fuera") +
          " de tolerancia ±" +
          r.tolerance +
          " mm · " +
          r.note,
      );
  }
  function costs() {
    const stock = state.materials[material] || {};
    const grams =
      (model.parts.reduce((a, t) => a + t.grams * t.qty, 0) /
        density[material]) *
      (stock.density || density[material]);
    q("costmass").placeholder = grams.toFixed(2);
    q("costfilament").placeholder = String(params.price || "Precio requerido");
    const values = {};
    for (const id in costFields) values[id] = Number(q("cost" + id).value);
    const price =
      q("costfilament").value === "" ? params.price : values.filament;
    const mass = q("costmass").value === "" ? grams : values.mass;
    const plastic = (price * mass) / 1000,
      loss = (plastic * values.waste) / 100,
      energy = values.rate * values.energy;
    const total = plastic + loss + energy + values.service + values.other;
    quote = null;
    if (!q("budget").checkValidity() || (!price && !q("costfilament").value)) {
      q("estimate").textContent =
        "Revisa los valores y el precio del filamento.";
      q("breakdown").textContent = "";
      return;
    }
    quote = { mass, price, plastic, loss, energy, total, currency: "COP" };
    q("breakdown").textContent =
      "Material " +
      cash(plastic) +
      " · Merma " +
      cash(loss) +
      " · Electricidad " +
      cash(energy) +
      " · Otros y mantenimiento " +
      cash(values.service + values.other);
    q("estimate").textContent = "Total estimado · " + cash(total);
  }
  function draw() {
    if (!q("desk").open) return;
    inspect();
    history();
    records();
    costs();
    q("resins").replaceChildren();
    for (const [m, rho] of Object.entries(density))
      row(
        "resins",
        m + (m === material ? " · seleccionado" : ""),
        rho +
          " g/cm³ · " +
          (
            (model.parts.reduce((sum, t) => sum + t.grams * t.qty, 0) * rho) /
            density[material]
          ).toFixed(1) +
          " g",
      );
  }
  q("desk").ontoggle = draw;
  host.querySelectorAll("[data-page]").forEach(
    (b) =>
      (b.onclick = () => {
        host.querySelectorAll("[data-page]").forEach((x) => {
          x.classList.toggle("active", x === b);
          q(x.dataset.page).hidden = x !== b;
        });
      }),
  );
  host.querySelector("[data-page]").click();
  function surfaces() {
    view.surface(+q("clip7").value, +q("rough7").value / 100);
  }
  q("clip7").oninput = q("rough7").oninput = surfaces;
  q("undoView").onclick = () => {
    q("clip7").value = 100;
    q("rough7").value = 46;
    surfaces();
  };
  q("budget").onsubmit = (e) => e.preventDefault();
  q("budget").oninput = () => {
    if (q("budget").checkValidity()) {
      state.costs[material] = Object.fromEntries(
        Object.keys(costFields).map((k) => [k, q("cost" + k).value]),
      );
      store();
    }
    costs();
  };
  q("material7").onsubmit = (e) => {
    e.preventDefault();
    state.materials[material] = {
      brand: q("brand7").value,
      url: q("url7").value,
      density: +q("density7").value || null,
    };
    store();
    costs();
  };
  q("measure").onsubmit = (e) => {
    e.preventDefault();
    const part = model.parts[q("piece7").selectedIndex],
      width = +q("width7").value,
      tolerance = +q("tol7").value,
      delta = width - part.size[0];
    state.log.unshift({
      time: time(),
      serial: q("serial7").value.trim(),
      part: model.code + "-" + part.id,
      stage: q("stage7").value,
      width,
      nominal: part.size[0],
      delta,
      tolerance,
      pass: Math.abs(delta) <= tolerance + 1e-7,
      note: q("note7").value,
      revision: state.versions.at(-1).id,
      settings: current,
    });
    store();
    records();
    q("note7").value = "";
    q("width7").value = "";
  };
  q("report7").onclick = () => {
    inspect();
    costs();
    download(
      model.code + "-V7.json",
      new Blob(
        [
          JSON.stringify(
            { date: time(), code: model.code, mesh, packed, quote, ...state },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
  };
  return {
    refresh(p, d, beds, id) {
      const next = "bysp.7." + id + "." + d.code;
      const changed = key !== next;
      if (changed) {
        key = next;
        state = { versions: [], log: [], materials: {}, costs: {} };
        try {
          Object.assign(state, JSON.parse(localStorage.getItem(key)));
        } catch {}
        q("measure").reset();
        q("undoView").click();
      }
      if (changed || material !== p.material) {
        material = p.material;
        const m = state.materials[material] || {};
        q("brand7").value = m.brand || "";
        q("url7").value = m.url || "";
        q("density7").value = m.density || "";
        for (const k in costFields)
          q("cost" + k).value = state.costs[material]?.[k] ?? "";
      }
      params = p;
      model = d;
      packed = beds.length > 0;
      mesh = null;
      current = Object.fromEntries(
        Object.entries(p).filter(
          ([k, v]) => k !== "name" && ["number", "string"].includes(typeof v),
        ),
      );
      const prev = state.versions.at(-1);
      if (JSON.stringify(prev?.data) !== JSON.stringify(current)) {
        state.versions.push({
          time: time(),
          id: (prev?.id || 0) + 1,
          data: current,
        });
        state.versions = state.versions.slice(-30);
        store();
      }
      const last = q("piece7").selectedIndex;
      q("piece7").replaceChildren(
        ...model.parts.map(
          (t) =>
            new Option(
              t.id + " · " + t.label + " · " + t.size[0].toFixed(2) + " mm",
              t.id,
            ),
        ),
      );
      if (!changed && last >= 0 && last < model.parts.length)
        q("piece7").selectedIndex = last;
      q("signal").textContent = packed ? "Inspeccionar" : "Revisar";
      draw();
    },
  };
}
