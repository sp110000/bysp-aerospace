function partsWorkspace() {
  const el = (x) => document.getElementById("part" + x),
    camera = viewer(el("Canvas"));
  let key = 0,
    source,
    model,
    beds,
    code,
    mode;
  const modes = ["Despiece", "Armado", "Interior", "Propulsión", "Camas"];
  for (const [id, name] of Aero.catalog)
    el("Model").add(new Option(id + " · " + name, id));
  el("Model").onchange = () => (location.hash = "estudio/" + el("Model").value);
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
      const demo = choice === "Propulsión",
        inside = choice === "Interior",
        split = choice === "Despiece";
      list = model.parts
        .filter((p) =>
          demo
            ? p.sample
            : inside
              ? ["Interior", "Electrónica"].includes(p.group)
              : !p.sample,
        )
        .map((p) => {
          const offset = p.vec.map(
            (x) => x * model.scale * (split ? 38 : inside ? 12 : demo ? 10 : 0),
          );
          return {
            ...p,
            f: BSP.move(p.mesh, ...offset),
            stripe: p.group === "Estructura" ? "#cc1235" : null,
            wing: p.label.startsWith("Ala"),
          };
        });
      caption = choice + " · " + list.length + " piezas";
      info = demo
        ? "Motor y ventilador en relieve. Muestras comunes fuera del conjunto, sin giro ni empuje. Los rotores fijos integrados se identifican en la lista."
        : inside
          ? "Bandeja, batería, controladora y regulador. Los sólidos ilustran su posición relativa. No reproducen medidas comerciales."
          : "Las bandas de color ayudan a identificar la geometría y se omiten en el STL. " +
            Modules.note;
    }
    el("Label").textContent = caption;
    el("Info").textContent = info;
    camera.set(list.map((p) => ({ ...p, explode: 0 })));
    camera.home(choice === "Camas", "display");
  }
  function refresh() {
    const controls = ["Scale", "Width", "Height"].map(el);
    const valid = controls.every((t) => t.value && t.validity.valid);
    el("Zip").disabled = true;
    if (!valid) {
      el("Check").textContent =
        "Revisa escala (50–200 %), cama (60–600 mm) y altura (20–600 mm).";
      return;
    }
    const [scale, width, height] = controls.map((t) => +t.value);
    model = Modules.read(code, source, scale * 0.006);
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
      "BySP-" + code + "-Estudio.zip",
      Output.zip(Modules.files(model, beds)),
    );
  for (const name of ["Scale", "Width", "Height"])
    el(name).oninput = () => {
      if (source) refresh();
    };
  return async (id, type) => {
    const current = ++key;
    code = id;
    mode = "Despiece";
    source = null;
    el("Grid").hidden = true;
    el("Bench").hidden = !type;
    el("Scope").textContent = type
      ? "Proyecto independiente con componentes comerciales y dimensiones propias. El ZIP base usa los valores predeterminados del banco. Para personalizarlo, abre Chasis de banco."
      : "Este modelo aún no tiene un chasis de banco dimensionado. El despiece sirve para estudiar la forma y la distribución interna.";
    el("Template").hidden = !type;
    el("Template").onclick = () =>
      download("BySP-" + id + "-Banco.zip", Modules.bench(type));
    el("Model").value = id;
    el("Title").textContent = Aero.catalog.find((r) => r[0] === id)[1];
    sourcing18(id);
    el("Status").textContent = "Cargando archivo visual…";
    try {
      const response = await fetch("./modules17/" + id + ".bin");
      if (!response.ok) throw Error("Descarga fallida");
      const data = await response.arrayBuffer();
      if (current !== key) return;
      source = data;
      for (const name of ["Scale", "Width", "Height"])
        if (!el(name).value || !el(name).validity.valid)
          el(name).value = el(name).defaultValue;
      el("Grid").hidden = !document.getElementById("archive18").open;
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
