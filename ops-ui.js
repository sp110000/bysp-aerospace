function operationsUI(getProject, getModel, save, download) {
  const q = (id) => document.getElementById(id);
  const message = (s) => (q("opsMessage").textContent = s);
  const options = (el, rows, keep = el.value) => {
    el.replaceChildren(...rows.map(([value, name]) => new Option(name, value)));
    if (rows.some(([v]) => String(v) === keep)) el.value = keep;
  };
  const tell = (msg) =>
    message(
      save() ? msg : "Sin espacio local. Guarda el JSON antes de cerrar.",
    );
  const code = (id) => q(id).value.trim().toUpperCase();
  const items = () => getProject().ops?.items || [];
  options(
    q("stockOrigin"),
    Ops.origins.map((o) => [o, o]),
  );
  function unit() {
    const show = q("nextState").value === "2";
    q("unitLine").style.display = show ? "" : "none";
    q("unit").required = show;
  }
  function detail() {
    const i = items().find((r) => r.serial === q("stockPick").value);
    q("stockMove").hidden = true;
    if (!i) {
      q("historyStock").textContent = "Sin coincidencias.";
      return;
    }
    const current = i.design === Ops.signature(getProject());
    q("historyStock").textContent = [
      i.serial + " · " + i.name,
      i.origin + " · " + i.lot,
      current ? "Diseño actual" : "Diseño anterior",
      ...i.events
        .slice()
        .reverse()
        .map(
          (e) =>
            e.at + " · " + Ops.states[e.state] + " " + e.unit + " · " + e.note,
        ),
    ].join("\n");
    const choices = Ops.moves[i.events.at(-1).state].filter(
      (s) => s !== 2 || current,
    );
    options(
      q("nextState"),
      choices.map((s) => [s, Ops.states[s]]),
      "",
    );
    q("stockMove").hidden = !choices.length;
    unit();
  }
  function filter(serial = q("stockPick").value) {
    const term = code("stockFilter");
    const list = items().filter((i) =>
      [i.serial, i.lot, ...i.events.map((e) => e.unit)].some((k) =>
        k.includes(term),
      ),
    );
    options(
      q("stockPick"),
      list.map((i) => [
        i.serial,
        i.serial + " · " + Ops.states[i.events.at(-1).state],
      ]),
      serial,
    );
    detail();
  }
  function inventory(serial) {
    const p = getProject(),
      d = getModel(),
      stock = Ops.stock(p, d);
    options(
      q("stockCode"),
      stock.map((c) => [c.code, c.code + " · " + c.name]),
    );
    const body = q("stockRows");
    body.replaceChildren();
    for (const c of stock) {
      const tr = body.insertRow();
      for (const v of [c.name, c.need, c.available, c.installed, c.missing])
        tr.insertCell().textContent = v;
    }
    q("stockSummary").textContent =
      p.qty +
      " unidad(es) · " +
      items().length +
      " series registradas · " +
      stock.reduce((n, c) => n + c.missing, 0) +
      " piezas pendientes. Solo cuentan las disponibles e instaladas del diseño actual.";
    filter(serial);
  }
  q("stockFilter").oninput = () => filter();
  q("stockPick").onchange = detail;
  q("nextState").onchange = unit;
  function commit(change) {
    const p = getProject();
    try {
      const next = Ops.change(p, getModel(), change);
      p.ops = { ...p.ops, items: next };
      q("stockFilter").value = "";
      inventory(change.serial);
      tell(change.serial + " · " + Ops.states[change.state ?? 0]);
      return true;
    } catch (e) {
      message(e.message);
      return false;
    }
  }
  q("partAdd").onsubmit = (e) => {
    e.preventDefault();
    if (
      commit({
        serial: code("serial"),
        lot: code("batch"),
        origin: q("stockOrigin").value,
        code: q("stockCode").value,
        note: q("intake").value.trim(),
      })
    )
      q("serial").value = "";
  };
  q("stockMove").onsubmit = (e) => {
    e.preventDefault();
    if (
      commit({
        serial: q("stockPick").value,
        state: +q("nextState").value,
        note: q("movement").value.trim(),
        unit: code("unit"),
      })
    ) {
      q("movement").value = "";
      q("unit").value = "";
    }
  };
  q("opsExport").onclick = () =>
    download(
      "Toysco-operaciones.zip",
      Output.zip(Ops.files(getProject(), getModel())),
    );
  let active,
    log,
    rows = [],
    timer,
    request = 0;
  const slider = q("sampleIndex");
  function stop() {
    clearTimeout(timer);
    timer = null;
    q("playLog").textContent = "Reproducir";
  }
  const x = (r) => 42 + (290 * (r.t - rows[0].t)) / (rows.at(-1).t - rows[0].t);
  function read() {
    const r = rows[+slider.value];
    q("cursorLine").setAttribute("d", "M" + x(r) + " 10V122");
    q("reading").textContent =
      r.t +
      " s · " +
      r.v +
      " V · " +
      r.a +
      " A · GPS " +
      r.gps +
      " · " +
      (r.armed ? "Armado" : "Desarmado");
  }
  function plot() {
    const k = q("series").value,
      values = rows.map((r) => r[k]);
    const low = Math.min(...values),
      high = Math.max(...values);
    q("plotHigh").textContent = +high.toPrecision(4);
    q("plotLow").textContent = +low.toPrecision(4);
    q("plotStart").textContent = rows[0].t + " s";
    q("plotEnd").textContent = rows.at(-1).t + " s";
    q("plotLine").setAttribute(
      "d",
      rows
        .map((r, i) => {
          const fresh = !i || r.t - rows[i - 1].t > 2;
          const y =
            high === low ? 68 : 118 - (100 * (r[k] - low)) / (high - low);
          return !fresh && ["gps", "armed"].includes(k)
            ? "H" + x(r) + "V" + y
            : (fresh ? "M" : "L") + x(r) + " " + y;
        })
        .join(""),
    );
    read();
  }
  function display(data) {
    stop();
    log = data;
    q("logPanel").hidden = !log;
    if (!log) {
      rows = [];
      return;
    }
    rows = Ops.parse(log.csv);
    const a = Ops.analyze(rows);
    q("logName").textContent = log.source;
    q("restoreLog").hidden = !active.ops?.log || active.ops.log === log;
    slider.max = rows.length - 1;
    slider.value = 0;
    q("summaryLog").textContent = [
      a.samples + " muestras · " + a.duration.toFixed(2) + " s",
      "Mín. " +
        a.minV +
        " V · Máx. " +
        a.maxA +
        " A / " +
        a.maxW.toFixed(2) +
        " W",
      a.wh === null
        ? "Energía indeterminada"
        : a.wh.toFixed(4) + " Wh · " + a.mah.toFixed(2) + " mAh",
      "Sin posición 3D · " + a.noFix + " muestras",
      "Armado · " + a.armed + " muestras",
      "Intervalos omitidos (>2 s) · " +
        a.gaps +
        " · cobertura " +
        a.covered.toFixed(2) +
        " s",
    ].join("\n");
    plot();
  }
  q("series").onchange = plot;
  slider.oninput = () => {
    stop();
    read();
  };
  q("playLog").onclick = () => {
    if (timer) {
      stop();
      return;
    }
    if (+slider.value === rows.length - 1) slider.value = 0;
    q("playLog").textContent = "Pausar";
    const step = () => {
      read();
      const i = +slider.value;
      if (i === rows.length - 1) {
        stop();
        return;
      }
      timer = setTimeout(
        () => {
          slider.value = i + 1;
          step();
        },
        Math.min(2000, 1000 * (rows[i + 1].t - rows[i].t)),
      );
    };
    step();
  };
  q("saveLog").onclick = () =>
    download("telemetria.csv", new Blob([log.csv], { type: "text/csv" }));
  q("restoreLog").onclick = () => {
    request++;
    display(active.ops.log);
  };
  async function example(name) {
    const id = ++request;
    try {
      const res = await fetch("./sitl/" + name + ".csv?v=1000");
      if (!res.ok) throw Error("No se encontró la captura.");
      const csv = await res.text();
      if (id !== request) return;
      Ops.parse(csv);
      display({ csv, source: "SITL · " + name + " · ArduCopter 4.7.3" });
      message("Ejemplo temporal. El ZIP incluye solo el CSV importado.");
    } catch (e) {
      if (id === request) message(e.message);
    }
  }
  q("simNormal").onclick = () => example("normal");
  q("simLoss").onclick = () => example("sin-gps");
  q("importLog").onclick = () => q("logFile").click();
  q("logFile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const id = ++request;
    e.target.value = "";
    try {
      if (f.size > 400000) throw Error("El máximo es 400 kB.");
      const csv = await f.text();
      if (id !== request) return;
      Ops.parse(csv);
      if (
        active.ops?.log &&
        !confirm("¿Reemplazar la captura guardada en este proyecto?")
      )
        return;
      active.ops = {
        items: items(),
        log: { source: "Importado · " + f.name.slice(0, 150), csv },
      };
      display(active.ops.log);
      tell("CSV importado.");
    } catch (err) {
      if (id === request) message(err.message);
    }
  };
  return () => {
    const p = getProject();
    if (active !== p) {
      active = p;
      request++;
      message("");
      q("partAdd").reset();
      q("stockMove").reset();
      q("stockFilter").value = "";
      display(p.ops?.log);
    }
    inventory();
  };
}
