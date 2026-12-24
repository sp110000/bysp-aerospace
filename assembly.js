function displayAssembly() {
  const $ = (id) => document.getElementById(id),
    view = viewer($("kitView"));
  let kit,
    split = true,
    checked = [],
    key,
    rows = [],
    attached = true;
  function draw() {
    const n = +$("kitSlide").value,
      items = kit.items.filter((t) => t.stage <= n);
    view.set(items, split ? 10 : 0);
    $("kitSlide").setAttribute("aria-valuetext", DisplayKit.stages[n - 1]);
    $("kitStep").textContent = n + " / 6 · " + DisplayKit.stages[n - 1];
    $("kitCount").textContent =
      items.length + " de " + kit.items.length + " piezas";
    $("kitFull").setAttribute("aria-pressed", String(!split));
    $("kitSplit").setAttribute("aria-pressed", String(split));
    for (const el of $("kitParts").children)
      el.classList.toggle("later", +el.dataset.stage > n);
  }
  $("kitSlide").oninput = draw;
  $("kitHome").onclick = () => view.home(false, 1);
  $("kitSplit").onclick = () => {
    split = true;
    draw();
  };
  $("kitFull").onclick = () => {
    split = false;
    $("kitSlide").value = 6;
    draw();
  };
  $("kitZip").onclick = () =>
    download("Toysco-" + kit.code + "-exposicion.zip", DisplayKit.bundle(kit));
  $("kitReturn").onclick = () => (location.hash = kit.code);
  $("openFrame").onclick = () => $("work11").click();
  function progress() {
    const n = kit.parts
      .filter((p) => checked.includes(p.id))
      .reduce((total, p) => total + p.places.length, 0);
    $("kitProgress").textContent =
      n +
      " de " +
      kit.items.length +
      " piezas marcadas como impresas · " +
      (attached ? "Registro local" : "Sin guardar");
  }
  $("kitRecord").onclick = () =>
    download(
      "Toysco-" + kit.code + "-banco.csv",
      new Blob(
        [
          "\ufeff" +
            [
              [
                "Referencia",
                "Cantidad",
                "Observación",
                "Proveedor",
                "Lote",
                "Estado",
              ],
              ...rows.map((r) => [...r, "", "", "Pendiente"]),
            ]
              .map((r) =>
                r
                  .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
                  .join(";"),
              )
              .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
  return function open(code, finish, number) {
    kit = DisplayKit.make(code, Aero.finishes[finish]);
    key = "bysp.kit.v15." + code;
    checked = [];
    attached = true;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved)) checked = saved;
    } catch {
      attached = false;
    }
    $("kitTitle").textContent = Aero.catalog.find((a) => a[0] === code)[1];
    $("kitTag").textContent =
      code + " / Kit simplificado V15 · " + Aero.finishes[finish][0];
    $("kitInfo").textContent =
      kit.caption +
      ". Esquema didáctico independiente de la maqueta del concepto. Sin conexiones, movimiento ni capacidad de vuelo. El ZIP incluye la guía de pegado y la lista de piezas.";
    $("kitSummary").textContent =
      "Marca cada fila al imprimir todas sus copias. Las medidas están en mm.";
    $("kitParts").replaceChildren();
    for (const part of kit.parts) {
      const line = document.createElement("div"),
        label = document.createElement("label"),
        input = document.createElement("input"),
        button = document.createElement("button"),
        swatch = document.createElement("i");
      line.dataset.stage = part.stage;
      input.type = "checkbox";
      input.checked = checked.includes(part.id);
      input.onchange = () => {
        checked = checked.filter((id) => id !== part.id);
        if (input.checked) checked.push(part.id);
        try {
          localStorage.setItem(key, JSON.stringify(checked));
          attached = true;
        } catch {
          attached = false;
        }
        progress();
      };
      swatch.style.background = part.color;
      button.textContent = "↓ STL";
      button.setAttribute("aria-label", "Descargar " + part.label);
      button.onclick = () =>
        download(
          kit.code + "-" + part.id + ".stl",
          new Blob([Output.stl(Output.origin(part.f))], { type: "model/stl" }),
        );
      const box = document.createElement("span"),
        dims = document.createElement("small");
      dims.textContent =
        part.size.map((v) => +v.toFixed(1)).join(" × ") +
        " · " +
        part.places.length +
        " ud.";
      box.append(part.id + "  " + part.label, dims);
      label.append(input, swatch, box);
      line.append(label, button);
      $("kitParts").append(line);
    }
    $("kitBench").open = false;
    $("kitBench").hidden = !number;
    if (number) {
      const current = p.n === number,
        params = current
          ? p
          : {
              ...fresh(),
              n: number,
              span: BSP.presets[number][0],
              prop: BSP.presets[number][1],
            };
      const frame = BSP.design(params);
      rows = frame.hardware;
      $("kitNote").textContent =
        (current ? "Proyecto abierto" : "Configuración inicial") +
        " · " +
        frame.parts.length +
        " referencias imprimibles del chasis. " +
        ([4, 6, 8].includes(number)
          ? "Hay ficha de ensayos en Banco. "
          : "Sin ficha de propulsión para esta familia. ") +
        "El chasis de banco es independiente de la maqueta y del carenado conceptual. Compatibilidad física sin validar.";
      $("kitHardware").replaceChildren();
      for (const [name, qty, info] of rows) {
        const line = document.createElement("p"),
          b = document.createElement("strong");
        b.textContent = qty + " × " + name;
        line.append(b, " · " + info);
        $("kitHardware").append(line);
      }
    }
    $("kitSlide").value = 6;
    split = true;
    view.home(false, 1);
    progress();
    draw();
  };
}
