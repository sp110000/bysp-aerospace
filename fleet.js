(() => {
  const $ = (id) => document.getElementById(id),
    canvas = $("aircraft"),
    render = FlightView.renderer(canvas);
  const { catalog, finishes } = Aero,
    byCode = new Map(catalog.map((row) => [row[0], row]));
  const group = $("group11"),
    shelf = $("shelf"),
    openEngineering = engineering();
  $("count12").textContent = catalog.length;
  const thumbs = document.createElement("canvas");
  thumbs.width = 300;
  thumbs.height = 162;
  const drawThumb = FlightView.renderer(thumbs);
  const types = Master.types;
  let request19 = 0,
    illustrate;
  function activeDesign(id) {
    return Master.resolve(id, db, d);
  }
  function mesh19(id) {
    return FlightView.mesh(
      activeDesign(id).items.map((t) => Master.paint(t, finishes[color])),
    );
  }
  document.body.append($("art19"));
  $("artBtn19").onclick = () => compare20(selected, color, model);
  $("compareBench").onclick = () =>
    compare20(d.code, +$("finish").value, FlightView.mesh(d.items));
  $("compareParts").onclick = async () => {
    const id = $("partModel").value;
    await Master.load(id);
    if (id === $("partModel").value && !$("partGrid").hidden)
      compare20(id, Family.color(), mesh19(id));
  };
  function compare20(selected, color, model) {
    const dialog = $("art19");
    $("artTitle19").textContent =
      byCode.get(selected)[1] + " · Referencia visual";
    if (!model) return;
    dialog.showModal();
    const ref = FlightView.mesh(Aero.geometry(selected, color));
    $("match20").replaceChildren();
    function mask(m, axis) {
      const c = document.createElement("canvas");
      c.width = c.height = 360;
      const ctx = c.getContext("2d"),
        b = m.bounds;
      const k = 340 / Math.max(...b.slice(0, 3).map((v, i) => b[i + 3] - v));
      const pt = (i, a) => 180 + (m.pos[i * 3 + a] - (b[a] + b[a + 3]) / 2) * k;
      for (let i = 0; i < m.idx.length; i += 3) {
        ctx.beginPath();
        for (let j = 0; j < 3; j++) {
          const h = m.idx[i + j];
          ctx.lineTo(pt(h, axis ? 1 : 0), 360 - pt(h, axis ? 2 : 1));
        }
        ctx.fill();
      }
      return ctx.getImageData(0, 0, 360, 360);
    }
    for (const axis of [0, 1]) {
      const a = mask(ref, axis),
        b = mask(model, axis);
      let common = 0,
        union = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        const x = a.data[i + 3] > 100,
          y = b.data[i + 3] > 100;
        if (x || y) union++;
        if (x && y) common++;
        a.data.set(
          x && y
            ? [25, 46, 71, 255]
            : x
              ? [210, 30, 59, 255]
              : y
                ? [0, 155, 147, 255]
                : [0, 0, 0, 0],
          i,
        );
      }
      const div = document.createElement("div"),
        c = document.createElement("canvas");
      c.width = c.height = 360;
      c.getContext("2d").putImageData(a, 0, 0);
      div.append(
        (axis ? "Perfil" : "Planta") +
          " · " +
          ((100 * common) / union).toFixed(1) +
          " %",
        c,
      );
      $("match20").append(div);
    }
    illustrate ??= FlightView.renderer(dialog.querySelector("canvas"));
    illustrate(
      FlightView.mesh(Aero.geometry(selected, color)),
      -0.88,
      0.52,
      0.97,
    );
  }
  const openAssembly = partsWorkspace();
  let mounting = false;
  let selected = "O1",
    color = +window.document.getElementById("finish").value,
    model,
    angle = "3d",
    yaw,
    pitch,
    zoom,
    raf,
    epoch = 0,
    shown = [],
    pending;
  const home = () => {
    yaw = -0.88;
    pitch = 0.52;
    zoom = 1;
  };
  home();
  function draw() {
    raf = 0;
    if (!canvas.clientWidth || !model) return;
    const dpr = Math.min(2, devicePixelRatio || 1, 1900 / canvas.clientWidth);
    const w = Math.round(canvas.clientWidth * dpr),
      h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    render(model, yaw, pitch, zoom);
  }
  function queue() {
    if (!raf) raf = requestAnimationFrame(draw);
  }
  new ResizeObserver(queue).observe(canvas);
  let baseArea,
    sweep = 0;
  function flow() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      if (angle !== "flow") return;
      $("angle").textContent = $("incidence").value + "°";
      flowMap(model, $("airflow"), +$("incidence").value);
      baseArea ??= frontal(model, 0);
      const delta =
        100 * (frontal(model, +$("incidence").value) / baseArea - 1);
      $("area11").textContent =
        "Área frontal frente a 0° · " +
        (delta > 0 ? "+" : "") +
        delta.toFixed(1) +
        " %";
    });
  }
  function cancelSweep() {
    sweep++;
    $("sweep11").disabled = false;
    $("sweep11").textContent = "Buscar mínimo";
  }
  $("incidence").oninput = () => {
    cancelSweep();
    flow();
  };
  $("sweep11").onclick = () => {
    const token = ++sweep;
    const trial = [0, -3, 3, -6, 6, -9, 9, -12, 12, -15, 15];
    let best = Infinity,
      alpha = 0;
    $("sweep11").disabled = true;
    function search() {
      if (token !== sweep) return;
      if (!trial.length) {
        $("incidence").value = alpha;
        flow();
        cancelSweep();
        $("sweep11").textContent = "Mín. en 11 ángulos";
        return;
      }
      const next = trial.shift(),
        value = frontal(model, next);
      if (value < best) {
        best = value;
        alpha = next;
      }
      $("sweep11").textContent = "Comparando " + (11 - trial.length) + "/11";
      requestAnimationFrame(search);
    }
    search();
  };
  function setAngle(next) {
    if (!model && next === "flow") return;
    cancelSweep();
    angle = next;
    const air = next === "flow";
    $("aircraft").hidden = air;
    $("tunnel").hidden = !air;
    $("tools3d").hidden = air;
    for (const b of document.querySelectorAll("#views button")) {
      b.classList.toggle("picked", b.dataset.angle === next);
      b.setAttribute("aria-pressed", b.dataset.angle === next);
    }
    if (air) {
      flow();
      return;
    }
    home();
    if (angle === "plan") {
      yaw = 0;
      pitch = Math.PI / 2;
    }
    if (angle === "side") {
      yaw = -Math.PI / 2;
      pitch = 0;
    }
    if (angle === "up") {
      yaw = Math.PI;
      pitch = 1.28;
    }
    queue();
  }
  function applyColor() {
    $("colorName").textContent = finishes[color][0];
    for (const el of $("swatches").children) {
      const active = +el.dataset.finish === color;
      el.classList.toggle("picked", active);
      el.setAttribute("aria-pressed", active);
    }
    const active = activeDesign(selected);
    model = mesh19(selected);
    $("modelText").textContent = types[selected]
      ? (db.projects[Master.find(selected, db)]?.name ||
          selected + " · banco") +
        " · " +
        Master.count(active) +
        " piezas impresas · " +
        active.parts.length +
        " tipos"
      : "Forma paramétrica · " +
        Master.count(active) +
        " piezas · " +
        Master.config(selected)[0] +
        " %";
    $("modelText").dataset.parts = Master.count(active);
    queue();
  }
  let sheetView, paintSheet;
  function studySheet() {
    if (!sheetView) {
      sheetView = document.createElement("canvas");
      sheetView.width = 552;
      sheetView.height = 362;
      paintSheet = FlightView.renderer(sheetView);
    }
    const out = $("sheet13"),
      g = out.getContext("2d");
    g.fillStyle = "#eff4fa";
    g.fillRect(0, 0, out.width, out.height);
    g.fillStyle = "#112440";
    g.font = "bold 37px Arial";
    g.fillText("BySP Aerospace", 42, 66);
    g.font = "25px Arial";
    g.fillText(
      "ESTUDIOS DE FORMA     /     " + finishes[color][0].toUpperCase(),
      1170,
      62,
    );
    const views = [
      [-0.88, 0.52, "Perspectiva"],
      [0, Math.PI / 2, "Planta"],
      [-Math.PI / 2, 0, "Perfil"],
    ];
    ["D18", "L19"].forEach((id, i) => {
      const m = id === selected ? model : mesh19(id);
      const y = 105 + 483 * i;
      g.fillStyle = "#174997";
      g.font = "bold 31px Arial";
      g.fillText(byCode.get(id)[1], 42, y + 32);
      views.forEach(([a, b, label], j) => {
        const x = 42 + j * 582;
        g.fillStyle = "#fff";
        g.fillRect(x, y + 50, 552, 401);
        paintSheet(m, a, b, 0.96);
        g.drawImage(sheetView, x, y + 50);
        g.fillStyle = "#34496b";
        g.font = "23px Arial";
        g.fillText(label, x + 22, y + 428);
      });
    });
    $("mesh13").textContent =
      byCode.get(selected)[1] +
      " · " +
      (model.pos.length / 3).toLocaleString("es-CO") +
      " vértices · " +
      (model.idx.length / 3).toLocaleString("es-CO") +
      " triángulos · " +
      finishes[color][0];
  }
  $("export13").onclick = () =>
    $("sheet13").toBlob((blob) =>
      download("BySP-D18-L19-" + finishes[color][0] + ".png", blob),
    );
  async function activate(code, scroll = true) {
    const ticket = ++request19;
    cancelSweep();
    setAngle("3d");
    model = null;
    canvas.style.visibility = "hidden";
    $("engineering").hidden = true;
    $("saveModel").disabled =
      $("saveShot").disabled =
      $("export13").disabled =
        true;
    selected = code;
    baseArea = undefined;
    if (document.body.classList.contains("collection"))
      history.replaceState(
        null,
        "",
        (mounting
          ? "#estudio/"
          : document.body.dataset.screen === "ingenieria"
            ? "#ingenieria/"
            : "#") + code,
      );
    const [, title, category, description] = byCode.get(code);
    $("modelName").textContent = title;
    $("modelText").textContent = "Cargando geometría…";
    $("modelCategory").textContent = code + "  /  " + category;
    const study = Aero.isStudy(code);
    $("physical12").hidden = study;
    $("study13").hidden = !study;
    document.querySelector('[data-angle="flow"]').hidden = study;
    $("metrics12").textContent = study
      ? "Comparar siluetas →"
      : "Ficha de ingeniería →";
    $("work11").textContent = "Ver piezas en Estudio →";
    for (const b of shelf.children) {
      const on = b.dataset.code === code;
      b.classList.toggle("picked", on);
      b.setAttribute("aria-pressed", on);
      if (on && scroll && !shelf.classList.contains("expanded"))
        shelf.scrollLeft =
          b.offsetLeft -
          shelf.offsetLeft -
          (shelf.clientWidth - b.clientWidth) / 2;
    }
    try {
      await Master.load(code);
      if (study && document.body.dataset.screen === "ingenieria")
        await Master.load(code === "D18" ? "L19" : "D18");
      if (ticket !== request19) return;
      applyColor();
    } catch (e) {
      if (ticket === request19)
        $("modelText").textContent =
          "No se pudo cargar el modelo. Selecciónalo para reintentar.";
      console.error(e);
      return;
    }
    canvas.style.visibility = "";
    $("engineering").hidden = false;
    $("saveModel").disabled =
      $("saveShot").disabled =
      $("export13").disabled =
        false;

    if (document.body.dataset.screen === "ingenieria")
      study
        ? studySheet()
        : openEngineering(
            code,
            model,
            types[code] ? Master.find(code, db) : "static",
          );
    setAngle("3d");
    try {
      localStorage.setItem("bsp.fleet11", code);
    } catch {}
  }
  function list() {
    const run = ++epoch;
    shown = catalog.filter((r) => !group.value || r[2] === group.value);
    shelf.replaceChildren();
    for (const [code, title] of shown) {
      const b = document.createElement("button"),
        pic = document.createElement("canvas"),
        name = document.createElement("b");
      pic.width = 300;
      pic.height = 162;
      name.textContent = title;
      b.dataset.code = code;
      b.append(pic, name);
      b.onclick = () => {
        activate(code);
        if ($("sky").getBoundingClientRect().top < 0)
          window.scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
      };
      shelf.append(b);
    }
    let i = 0;
    async function thumb() {
      if (run !== epoch || i >= shown.length) return;
      const code = shown[i][0];
      try {
        await Master.load(code);
      } catch {
        if (run === epoch) {
          i++;
          requestAnimationFrame(thumb);
        }
        return;
      }
      if (run !== epoch) return;
      drawThumb(mesh19(code), -0.78, 0.61, 0.99);
      shelf.children[i++].firstChild.getContext("2d").drawImage(thumbs, 0, 0);
      requestAnimationFrame(thumb);
    }
    requestAnimationFrame(thumb);
  }
  function rebuild() {
    list();
    activate(shown.some((r) => r[0] === selected) ? selected : shown[0][0]);
  }
  for (const category of new Set(catalog.map((r) => r[2])))
    group.add(new Option(category, category));
  const latest = Array.from(group.options).find(
    (el) => el.value === "Estudios de forma",
  );
  latest.textContent = "Nuevos · D18 y L19";
  group.insertBefore(latest, group.options[1]);
  group.onchange = () => {
    rebuild();
    window.scrollTo(0, 0);
  };
  for (const i of [3, 0, 1, 2]) {
    const [label, base, trim] = finishes[i],
      el = document.createElement("button");
    el.dataset.finish = i;
    el.style.background =
      "linear-gradient(135deg," +
      base +
      " 54%," +
      trim +
      " 55% 75%,#11243d 76%)";
    el.title = label;
    el.setAttribute("aria-label", label);
    el.onclick = () => {
      color = i;
      $("finish").value = i;
      $("finish").dispatchEvent(new Event("change"));
      rebuild();
    };
    $("swatches").append(el);
  }
  $("all11").onclick = () => {
    const open = shelf.classList.toggle("expanded");
    $("all11").textContent = open ? "En fila" : "Ver todos";
    if (open) {
      group.value = "";
      rebuild();
      $("library11").scrollIntoView({ block: "start" });
    } else activate(selected);
  };
  function step(n) {
    activate(
      shown[
        (shown.findIndex((r) => r[0] === selected) + n + shown.length) %
          shown.length
      ][0],
    );
  }
  $("next11").onclick = () => step(1);
  $("back11").onclick = () => step(-1);
  $("openKit").onclick = $("work11").onclick = () =>
    (location.hash = "estudio/" + selected);
  $("returnParts").onclick = () => (location.hash = d.code);
  $("go19").onclick = () =>
    $("projectSupply").scrollIntoView({ block: "start" });
  for (const [id, name] of catalog)
    $("family19").add(new Option(id + " · " + name, id));
  $("family19").onchange = () =>
    (location.hash = document.body.dataset.screen + "/" + $("family19").value);
  $("metrics12").onclick = () => (location.hash = "ingenieria/" + selected);
  for (const b of document.querySelectorAll("#views button"))
    b.onclick = () => setAngle(b.dataset.angle);
  const clamp = (x) => Math.max(0.5, Math.min(3, x));
  const scale = (f) => {
    zoom = clamp(zoom * f);
    queue();
  };
  $("nearer").onclick = () => scale(1.2);
  $("farther").onclick = () => scale(0.83);
  $("recenter").onclick = () => setAngle("3d");
  const pointers = new Map();
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    const [x, y] = pointers.get(e.pointerId);
    if (pointers.size === 1) {
      yaw += (e.clientX - x) * 0.01;
      pitch = Math.max(-1.57, Math.min(1.57, pitch + (e.clientY - y) * 0.01));
      if (angle !== "3d") {
        angle = "3d";
        for (const el of document.querySelectorAll("#views button")) {
          el.classList.toggle("picked", el.dataset.angle === "3d");
          el.setAttribute("aria-pressed", el.dataset.angle === "3d");
        }
      }
      queue();
    } else {
      const [a, b] = [...pointers].find(([id]) => id !== e.pointerId)[1];
      scale(
        Math.hypot(e.clientX - a, e.clientY - b) /
          Math.max(1, Math.hypot(x - a, y - b)),
      );
    }
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) =>
    pointers.delete(e.pointerId);
  canvas.onwheel = (e) => {
    e.preventDefault();
    scale(Math.exp(-e.deltaY * 0.001));
  };
  canvas.onkeydown = (e) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    if (e.key === "Home") home();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      yaw += e.key === "ArrowLeft" ? -0.15 : 0.15;
    else pitch += e.key === "ArrowUp" ? 0.12 : -0.12;
    queue();
  };
  $("saveModel").onclick = () =>
    download(
      "BySP-" + selected + "-" + finishes[color][0] + ".glb",
      FlightView.glb(model),
    );
  $("saveShot").onclick = () => {
    const out = document.createElement("canvas"),
      src = angle === "flow" ? $("airflow") : canvas;
    if (src === canvas) draw();
    out.width = src.width;
    out.height = src.height;
    const g = out.getContext("2d");
    g.fillStyle = "#ecf1f7";
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(src, 0, 0);
    g.fillStyle = src === canvas ? "#0e243d" : "white";
    g.font = "bold " + Math.max(11, Math.round(out.width / 55)) + "px Arial";
    g.fillText(
      "BySP Aerospace  /  " +
        byCode.get(selected)[1] +
        (src === canvas ? "" : "   ·   Flujo 2D   " + $("angle").textContent),
      out.width * 0.025,
      out.height * 0.96,
    );
    out.toBlob((blob) => download("BySP-" + selected + ".png", blob));
  };
  function route() {
    const [hash, id] = location.hash.slice(1).split("/");
    const page = ["chasis", "montaje", "kit15"].includes(hash)
      ? "estudio"
      : hash;
    const workspace = ["estudio", "taller", "banco", "inventario"].includes(
      page,
    );
    const target = byCode.has(id)
      ? id
      : byCode.has(hash)
        ? hash
        : hash === "chasis"
          ? d.code
          : Family.active()[0];
    mounting = workspace && !types[target];
    const editor = workspace && !mounting;
    request19++;
    epoch++;
    cancelSweep();
    document.body.classList.toggle("collection", !editor && hash !== "limpiar");
    Family.page(
      workspace || ["ingenieria", "limpiar"].includes(page)
        ? page
        : "coleccion",
    );
    $("metrics12").hidden = page === "ingenieria";
    for (const el of ["sky", "library11", "openKit", "artBtn19"])
      $(el).hidden = workspace;
    $("assembly").hidden = !mounting;
    $("engineering").hidden = workspace;
    window.scrollTo(0, 0);
    if (hash === "limpiar") {
      showCleanup();
      return;
    }
    selected = target;
    Family.remember(target);
    if (workspace) {
      history.replaceState(null, "", "#" + page + "/" + target);
      if (mounting) {
        openAssembly(target, page);
        return;
      }
      const i = Master.find(target, db);
      if (i < 0) add({ ...fresh(), ...Master.template(target) });
      else if (i !== db.i) select(i);
      Master.remember(p, db.i);
      $("family19").value = d.code;
      syncHardware19();
      $("ops").open = page === "inventario";
      $("drive").open = page === "banco";
      if (page === "taller") {
        setMode("bed");
        tab("print");
      }
      if (page === "estudio" && mode === "bed") setMode("full");
      return;
    }
    color = +$("finish").value;
    group.value = "";
    rebuild();
  }
  try {
    const last = localStorage.getItem("bsp.fleet11");
    if (byCode.has(last)) selected = last;
  } catch {}
  addEventListener("hashchange", route);
  route();
})();
