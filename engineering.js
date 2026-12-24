function engineering() {
  const q = (id) => document.getElementById(id);
  let code,
    model,
    state,
    key,
    edit = -1,
    lastReport;
  const fmt = (x) => x.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  const axes = Balance.axes,
    fields = ["name", "g", ...axes];
  const msg = (t) => (q("engMsg").textContent = t);
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      msg("Guardado local · " + code);
    } catch {
      msg("Sin espacio local. Descarga la ficha antes de salir.");
    }
  }
  function diagram(result) {
    const canvas = q("engMap"),
      g = canvas.getContext("2d"),
      side = q("engPlane").value === "z";
    const k = side ? 2 : 1,
      b = model.bounds,
      p = model.pos,
      idx = model.idx;
    const scale = Math.min(600 / (b[3] - b[0]), 335 / (b[k + 3] - b[k]));
    const cx = (b[3] + b[0]) / 2,
      cy = (b[k + 3] + b[k]) / 2,
      dir = side ? -1 : 1;
    const unit = (scale * (b[3] - b[0])) / state.width;
    const coords = (j) => [
      350 + (p[j * 3] - cx) * scale,
      205 + dir * (p[j * 3 + k] - cy) * scale,
    ];
    g.clearRect(0, 0, 700, 410);
    g.fillStyle = "#bcd2ee";
    g.strokeStyle = "#bcd2ee";
    g.lineWidth = 1;
    for (let j = 0; j < idx.length; j += 3) {
      g.beginPath();
      g.moveTo(...coords(idx[j]));
      g.lineTo(...coords(idx[j + 1]));
      g.lineTo(...coords(idx[j + 2]));
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.setLineDash([6, 6]);
    g.strokeStyle = "#6a88ad";
    g.beginPath();
    g.moveTo(350, 0);
    g.lineTo(350, 410);
    g.moveTo(0, 205);
    g.lineTo(700, 205);
    g.stroke();
    g.setLineDash([]);
    function spot(x, y, text, c) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fill();
      g.font = "bold 20px sans-serif";
      g.fillText(text, x + 11, y - 5);
    }
    state.parts.forEach((r, j) => {
      if (!result.outside.includes(j))
        spot(
          350 + r.x * unit,
          205 + dir * r[axes[k]] * unit,
          String(j + 1),
          "#1459b9",
        );
    });
    if (result.center) {
      const a = result.center;
      if (Math.abs(a[0] * unit) < 316 && Math.abs(a[k] * unit) < 188)
        spot(350 + a[0] * unit, 205 + dir * a[k] * unit, "CG", "#ce1236");
    }
  }
  function render() {
    const r = Balance.solve(state, model.bounds);
    q("engDims").textContent = r.size.map(fmt).join(" × ") + " mm";
    q("engMass").textContent = fmt(r.total) + " g";
    q("engCenter").textContent = r.center
      ? r.center.map(fmt).join(" / ") + " mm"
      : "Sin mediciones";
    q("engIssues").textContent = r.outside.length
      ? "Fuera de la envolvente rectangular · " +
        r.outside.map((j) => j + 1).join(", ") +
        ". Cuentan para la masa y el CG."
      : "";
    const host = q("engRows");
    host.replaceChildren();
    state.parts.forEach((part, j) => {
      const line = document.createElement("div"),
        txt = document.createElement("span");
      txt.textContent =
        j +
        1 +
        ". " +
        part.name +
        " · " +
        fmt(part.g) +
        " g · (" +
        axes.map((k) => fmt(part[k])).join(" / ") +
        ") mm";
      line.append(txt);
      for (const [title, fn] of [
        [
          "Editar",
          () => {
            edit = j;
            fields.forEach((k) => (q("eng-" + k).value = part[k]));
            q("engAdd").textContent = "Actualizar";
            q("eng-name").focus();
          },
        ],
        [
          "Quitar",
          () => {
            if (confirm("¿Quitar esta pieza de la ficha?")) {
              state.parts.splice(j, 1);
              clear();
              persist();
              render();
            }
          },
        ],
      ]) {
        const b = document.createElement("button");
        b.textContent = title;
        b.onclick = fn;
        line.append(b);
      }
      host.append(line);
    });
    lastReport = {
      version: 1,
      code,
      units: "mm, g",
      origin: "Centro de la caja delimitadora. +X derecha, +Y cola, +Z arriba.",
      input: state,
      dimensions_mm: r.size,
      mass_g: r.total,
      center_mm: r.center,
      outside_rows: r.outside.map((i) => i + 1),
    };
    diagram(r);
  }
  function clear() {
    edit = -1;
    q("massForm").reset();
    q("engAdd").textContent = "Añadir pieza";
  }
  q("engClear").onclick = clear;
  q("engPlane").onchange = render;
  q("engWidth").onchange = (e) => {
    if (!e.target.checkValidity()) {
      e.target.value = state.width;
      msg("El ancho debe estar entre 10 y 50 000 mm.");
      return;
    }
    state.width = e.target.valueAsNumber;
    persist();
    render();
  };
  q("massForm").onsubmit = (e) => {
    e.preventDefault();
    const r = Object.fromEntries(
      fields.map((k) => [
        k,
        k === "name" ? q("eng-name").value.trim() : q("eng-" + k).valueAsNumber,
      ]),
    );
    const copy = state.parts.slice();
    copy[edit < 0 ? copy.length : edit] = r;
    if (!Balance.valid({ ...state, parts: copy })) {
      msg("Revisa la pieza. Máximo 200 registros.");
      return;
    }
    state.parts = copy;
    clear();
    persist();
    render();
  };
  q("engSave").onclick = () =>
    download(
      "Toysco-" + code + "-ingenieria.json",
      new Blob([JSON.stringify(lastReport, null, 2)], {
        type: "application/json",
      }),
    );
  q("engLoad").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const active = key;
    try {
      if (file.size > 300000) throw Error();
      const data = JSON.parse(await file.text());
      if (key !== active) return;
      if (
        data.version !== 1 ||
        data.code !== code ||
        !Balance.valid(data.input)
      )
        throw Error();
      if (
        state.parts.length &&
        !confirm("¿Reemplazar la ficha de este concepto?")
      )
        return;
      state = {
        width: model.bounds[3] - model.bounds[0],
        parts: data.input.parts.map((r) =>
          Object.fromEntries(fields.map((k) => [k, r[k]])),
        ),
      };
      clear();
      state.width = model.bounds[3] - model.bounds[0];
      q("engWidth").value = +state.width.toFixed(3);
      persist();
      render();
    } catch {
      msg("Se necesita una ficha de ingeniería válida para " + code + ".");
    }
  };
  q("engImport").onclick = () => q("engLoad").click();
  return (id, m, variant) => {
    code = id;
    model = m;
    key =
      "bysp.engineering." +
      code +
      (variant === "static" || variant <= 0 ? "" : "." + variant);
    let data;
    try {
      data = JSON.parse(localStorage.getItem(key));
    } catch {}
    state = Balance.valid(data) ? data : { width: 500, parts: [] };
    state.width = model.bounds[3] - model.bounds[0];
    q("engWidth").value = +state.width.toFixed(3);
    clear();
    msg(data ? "Ficha de " + code : "Dimensiones del proyecto activo.");
    try {
      const transfer = JSON.parse(sessionStorage.getItem("bysp.transfer"));
      if (transfer?.code === id && transfer.name && transfer.g > 0) {
        q("eng-name").value = transfer.name;
        q("eng-g").value = transfer.g;
        sessionStorage.removeItem("bysp.transfer");
        requestAnimationFrame(() =>
          q("massForm").scrollIntoView({ block: "center" }),
        );
        msg(
          "Pieza del Taller · introduce sus coordenadas y confirma la masa estimada.",
        );
      }
    } catch {}
    render();
  };
}
