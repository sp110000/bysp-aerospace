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
  const types = { H1: 1, AF: 2, Y3: 3, X4: 4, VTOL: 5, X6: 6, X8: 8 };
  const openAssembly = displayAssembly();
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
    model = FlightView.mesh(Aero.geometry(selected, color));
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
      const m =
        id === selected ? model : FlightView.mesh(Aero.geometry(id, color));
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
  function activate(code, scroll = true) {
    selected = code;
    baseArea = undefined;
    if (document.body.classList.contains("collection"))
      history.replaceState(
        null,
        "",
        (mounting
          ? "#kit15/"
          : document.body.dataset.screen === "ingenieria"
            ? "#ingenieria/"
            : "#") + code,
      );
    const [, title, category, description] = byCode.get(code);
    $("modelName").textContent = title;
    $("modelText").textContent = description;
    $("modelCategory").textContent = code + "  /  " + category;
    const study = Aero.isStudy(code);
    $("physical12").hidden = study;
    $("study13").hidden = !study;
    document.querySelector('[data-angle="flow"]').hidden = study;
    $("metrics12").textContent = study
      ? "Comparar siluetas →"
      : "Ficha de ingeniería →";
    $("work11").textContent = study
      ? code === "D18"
        ? "Ver Línea L19 →"
        : "Ver Delta D18 →"
      : types[code]
        ? "Abrir chasis de banco →"
        : "Abrir camas de exposición →";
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
    applyColor();
    if (mounting) openAssembly(code, color, types[code]);
    if (document.body.dataset.screen === "ingenieria")
      study ? studySheet() : openEngineering(code, model);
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
    function thumb() {
      if (run !== epoch || i >= shown.length) return;
      const code = shown[i][0];
      drawThumb(
        FlightView.mesh(Aero.geometry(code, color, true)),
        -0.78,
        0.61,
        0.99,
      );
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
  $("openKit").onclick = () => (location.href = "./maquetas.html#" + selected);
  $("legacy15").onclick = () => (location.hash = "kit15/" + selected);
  $("metrics12").onclick = () => {
    location.hash = "ingenieria/" + selected;
  };
  $("work11").onclick = () => {
    if (Aero.isStudy(selected)) {
      activate(selected === "D18" ? "L19" : "D18");
      window.scrollTo(0, 0);
      return;
    }
    if (types[selected]) {
      if (p.n !== types[selected]) {
        add({
          ...fresh(),
          name: byCode.get(selected)[1] + " · banco",
          n: types[selected],
          span: BSP.presets[types[selected]][0],
          prop: BSP.presets[types[selected]][1],
        });
      }
      setMode("full");
      location.hash = "estudio";
    } else location.href = "./maquetas.html#" + selected;
  };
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
    const isFleet = !["estudio", "inventario", "banco", "limpiar"].includes(
      hash,
    );
    document.body.classList.toggle("collection", isFleet);
    Family.page(isFleet && hash !== "ingenieria" ? "coleccion" : hash);
    $("metrics12").hidden = hash === "ingenieria";
    if (hash === "montaje" && byCode.has(id)) {
      location.replace("./maquetas.html#" + id);
      return;
    }
    mounting = hash === "kit15";
    $("legacy15").hidden = mounting;
    $("sky").hidden = mounting;
    $("assembly").hidden = !mounting;
    $("openKit").hidden = mounting;
    if (mounting) document.title = "Montaje · BySP Aerospace";
    if ((mounting || hash === "ingenieria") && byCode.has(id)) {
      selected = id;
      group.value = "";
    }
    if (isFleet) {
      color = +$("finish").value;
      if (!byCode.has(id) && !byCode.has(hash)) {
        selected = Family.active()[0];
        group.value = "";
      }
      if (byCode.has(hash)) {
        selected = hash;
        group.value = "";
      }
      rebuild();
    } else {
      cancelSweep();
      epoch++;
      Family.remember(d.code);
      $("screenFamily").textContent = d.code + " · " + d.title;
      $("ops").open = hash === "inventario";
      $("drive").open = hash === "banco";
      if (hash === "limpiar") {
        showCleanup();
        return;
      }
    }
    window.scrollTo(0, 0);
    if (hash === "ingenieria" && Aero.isStudy(selected))
      requestAnimationFrame(() =>
        $("study13").scrollIntoView({ block: "start" }),
      );
  }
  try {
    const last = localStorage.getItem("bsp.fleet11");
    if (byCode.has(last)) selected = last;
  } catch {}
  addEventListener("hashchange", route);
  route();
})();
