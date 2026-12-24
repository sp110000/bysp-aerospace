function partsWorkspace() {
  const el = (x) => document.getElementById("part" + x),
    camera = viewer(el("Canvas"));
  let key = 0,
    source,
    model,
    beds,
    code,
    mode;
  const modes = ["Armado", "Despiece", "Interior", "Camas"];
  for (const [id, name] of Aero.catalog)
    el("Model").add(new Option(id + " · " + name, id));
  el("Model").onchange = () =>
    (location.hash = document.body.dataset.screen + "/" + el("Model").value);
  el("Back").onclick = () => (location.hash = code);
  el("Plus").onclick = () => camera.zoom(1.2);
  el("Minus").onclick = () => camera.zoom(1 / 1.2);
  el("Plan").onclick = () => camera.home(true);
  el("Reset").onclick = () => camera.home(false, "display");
  el("Bed").onchange = () => show("Camas");
  for (const m of modes) {
    const b = document.createElement("button");
    b.textContent = m;
    b.onclick = () => show(m);
    el("Tabs").append(b);
  }
  const dims = (p) => p.size.map((x) => x.toFixed(1)).join(" × ") + " mm";
  function show(choice) {
    mode = choice;
    const single = model.parts.find((p) => p.id === choice);
    for (const b of el("Tabs").children)
      b.setAttribute("aria-pressed", choice === b.textContent);
    for (const b of el("Rows").querySelectorAll("button"))
      b.setAttribute("aria-pressed", b.dataset.part === choice);
    el("Bed").hidden = choice !== "Camas";
    el("Save").hidden = !single;
    let list, caption, info;
    if (single) {
      list = [single];
      caption = single.id + " · " + single.label;
      info =
        dims(single) +
        " · " +
        single.group +
        " · " +
        (single.sample
          ? "Muestra externa, sin montaje."
          : "Orientación del STL individual.");
      el("Save").onclick = () =>
        download(
          single.file,
          new Blob([Output.stl(single.f)], { type: "model/stl" }),
        );
    } else if (choice === "Camas") {
      const bed = beds[+el("Bed").value];
      list = bed.list.map((t) => ({
        ...t,
        color: model.parts.find((p) => p.id === t.id).color,
      }));
      caption = bed.list.length + " piezas en esta cama";
      info =
        "Posiciones del 3MF y del STL de cama. Comprueba soportes y adhesión en el laminador.";
    } else {
      const inside = choice === "Interior",
        split = choice === "Despiece";
      list = Master.dress(model, Aero.finishes[Family.color()])
        .filter((p) => !inside || ["Interior", "Electrónica"].includes(p.group))
        .map((p) => {
          const delta = p.vec.map(
            (x) => x * model.scale * (split ? 38 : inside ? 12 : 0),
          );
          return {
            ...p,
            f: BSP.move(p.f, ...delta),
          };
        });
      // El acabado divide cada pieza por colores. Se cuentan las piezas.
      const total = model.items.filter(
        (p) => !inside || ["Interior", "Electrónica"].includes(p.group),
      ).length;
      caption = choice + " · " + total + " piezas";
      info = inside
        ? "Volúmenes de referencia sin conexiones ni medidas comerciales."
        : Modules.note;
    }
    el("Label").textContent = caption;
    el("Info").textContent = info;
    camera.set(list.map((p) => ({ ...p, explode: 0 })));
    camera.home(choice === "Camas", "display");
  }
  const shapeFields = ["AxisX", "AxisY", "AxisZ", "Gap"];
  el("Default").onclick = () => {
    shapeFields.forEach((v, i) => (el(v).value = i === 3 ? 0.2 : 100));
    refresh();
  };
  function refresh() {
    const controls = ["Scale", "Width", "Height", ...shapeFields].map(el);
    const valid = controls.every((t) => t.value && t.validity.valid);
    el("Zip").disabled = true;
    el("Save").disabled = !valid;
    if (!valid) {
      el("Check").textContent =
        "Revisa escala (50–200 %), cama (60–600 mm) altura (20–600 mm), ejes (80–120 %) y holgura (0,1–0,35 mm).";
      return;
    }
    const [scale, width, height] = controls.map((t) => +t.value);
    Master.configure(code, [scale, width, height]);
    Master.shape(
      code,
      controls.slice(3).map((t) => +t.value),
    );
    model = Master.parametric(code);
    el("Dims").textContent =
      "Conjunto · " +
      BSP.bounds(model.items.flatMap((t) => t.f))
        .size.map((x) => x.toFixed(2))
        .join(" × ") +
      " mm";

    for (const part of model.parts)
      Object.assign(part, Master.paint(part, Aero.finishes[Family.color()]));
    el("Tabs").children[2].disabled = !model.parts.some(
      (t) => t.group === "Interior",
    );
    el("Rows").replaceChildren();
    for (const group of [
      "Estructura",
      "Cubierta",
      "Interior",
      "Electrónica",
      "Propulsión",
      "Muestrario",
    ]) {
      const items = model.parts.filter((p) => p.group === group);
      if (!items.length) continue;
      const h = document.createElement("h3");
      h.textContent = group === "Muestrario" ? "Muestras externas" : group;
      el("Rows").append(h);
      for (const part of items) {
        const b = document.createElement("button");
        b.dataset.part = part.id;
        b.innerHTML =
          '<i style="background:' +
          part.color +
          '"></i><span>' +
          part.label +
          "<small>" +
          dims(part) +
          "</small></span><small>" +
          part.id +
          "</small>";
        b.onclick = () => {
          show(part.id);
          if (innerWidth < 800) el("Stage").scrollIntoView({ block: "start" });
        };
        el("Rows").append(b);
      }
    }
    el("Total").textContent = model.parts.length + " archivos STL";
    el("Bed").replaceChildren();
    try {
      beds = Modules.pack(model, width, height);
      Master.check(model, beds);
      beds.forEach((b, i) =>
        el("Bed").add(new Option("Cama " + (i + 1) + " / " + beds.length, i)),
      );
      el("Check").textContent =
        beds.length +
        " cama(s) · " +
        width +
        " × " +
        width +
        " mm · Altura útil de " +
        height +
        " mm. Estimación sin soportes.";
      el("Zip").disabled = false;
    } catch (e) {
      beds = [];
      el("Check").textContent =
        e.message + ". Ajusta escala o impresora para descargar el conjunto.";
    }
    el("Tabs").lastChild.disabled = !beds.length;
    show(mode === "Camas" && !beds.length ? "Despiece" : mode);
  }
  el("Zip").onclick = () =>
    download(
      "Toysco-" + code + "-Estudio.zip",
      Output.zip(Modules.files(model, beds)),
    );
  for (const name of ["Scale", "Width", "Height", ...shapeFields])
    el(name).oninput = () => {
      if (source) refresh();
    };
  return async (id, page) => {
    const current = ++key;
    code = id;
    mode = page === "taller" ? "Camas" : "Armado";
    source = null;
    el("Grid").hidden = true;
    el("Model").value = id;
    el("Title").textContent = Aero.catalog.find((r) => r[0] === id)[1];
    const supply = document.getElementById("supply18");
    document.getElementById("staticSupply").append(supply);
    delete supply.dataset.project;
    sourcing18(id);
    document.getElementById("staticNotice").textContent =
      "Ajuste paramétrico de forma y bandeja · Conjunto impreso a escala, sin validación física, para " +
      id +
      ".";
    el("Status").textContent = "Cargando piezas…";
    try {
      await Master.load(id);
      if (current !== key) return;
      source = true;
      Master.shape(id).forEach((v, i) => (el(shapeFields[i]).value = v));
      Master.config(id).forEach(
        (v, i) => (el(["Scale", "Width", "Height"][i]).value = v),
      );
      el("Grid").hidden = false;
      el("Status").textContent = "";
      refresh();
      el("Rows").scrollTop = 0;
    } catch (e) {
      if (current === key) {
        el("Grid").hidden = true;
        el("Status").textContent =
          "No se pudo abrir " + id + ". Recarga para reintentar.";
        console.error(e);
      }
    }
  };
}
