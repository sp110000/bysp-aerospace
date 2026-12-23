function sourcing18(id, project) {
  const root = document.getElementById("supply18"),
    q = (s) => root.querySelector(s);
  const limited = Aero.isStudy(id);
  const n = { Y3: 3, X4: 4, X6: 6, X8: 8 }[id];
  const items = Supply18.rows(id);
  root.innerHTML = `<div class="h18bar"><strong>Fabricación y compras</strong><span>Sin validar en banco</span><button id="bom18">↓ Matriz · 19 modelos</button></div>
 <div class="h18grid">${items
   .slice(0, 4)
   .map(([a, b]) => "<div><b>" + a + "</b>" + b + "</div>")
   .join("")}</div>
 ${
   limited
     ? ""
     : `<details id="systems18"><summary>Motores, energía, electrónica y mandos</summary><p><a href="./sistemas.html#${id}"><strong>Ver los equipos en 3D y su cálculo ↗</strong></a></p>${SistemasFlota.filas(
         id,
       )
         .map(([a, b]) => "<p><strong>" + a + "</strong> · " + b + "</p>")
         .join("")}</details>
 <details><summary>Electrónica, energía y fabricación local</summary>${items
   .slice(4, -1)
   .map(([a, b]) => "<p><strong>" + a + "</strong> · " + b + "</p>")
   .join(
     "",
   )}<a href="${items.at(-1)[1]}" target="_blank" rel="noopener">Consultar familias de autopiloto ↗</a> · <a href="https://help.prusa3d.com/es/article/petg_2059" target="_blank" rel="noopener">PETG para soportes de prueba ↗</a></details>
 ${
   id === "X4"
     ? `<details><summary>Referencia comercial · Holybro X500 V2 · 500 mm</summary>
 <p>Banco de comparación independiente. Pixhawk 6C con PM02 V3, GNSS M10, cuatro motores Holybro 2216 KV920, cuatro ESC BLHeli S de 20 A y hélices 1045. La guía de PX4 usa una batería 4S de 5200 mAh. Verifica la variante del kit, batería, cargador y radio por separado.</p>
 <p>La hélice de 10 pulgadas se cruza con la contigua en la plantilla de 310 mm. No trasladar el kit al X4.</p>
 <a href="https://holybro.com/collections/multicopter-kit/products/px4-development-kit-x500-v2">Fabricante ↗</a> · <a href="https://docs.px4.io/v1.17/en/frames_multicopter/holybro_x500v2_pixhawk6c">Guía PX4 ↗</a></details>`
     : ""
 }
 ${n ? `<details><summary>Comprobar interferencia de hélices</summary><div class="h18bar"><label>Diámetro del círculo de motores (mm) <input id="diam18" type="number" min="1" max="2000" step="any" value="${project.span}"></label><label>Hélice (pulgadas) <input id="prop18" type="number" min="0.1" max="50" step="any" value="${project.prop}"></label></div><p id="gap18" role="status"></p><p>Proyecto activo con ${n} centros equidistantes en un plano. Los cambios aquí son solo de comparación. No contempla flexión, tolerancias o interferencia con el cuerpo.</p></details>` : ""}
 <details><summary>Analizar registro de banco · MAVLink</summary>
 <p>Archivo local .tlog o flujo binario MAVLink 1/2 de hasta 32 MiB. Solo lectura. El registro no acredita identidad del equipo ni aptitud de vuelo.</p>
 <input aria-label="Registro MAVLink" id="log18" type="file" accept=".tlog,.mavlink,.bin"><div role="status" id="report18"></div>
 <a href="https://mavlink.io/en/messages/common.html">Mensajes compatibles ↗</a></details>`
 }
 `;
  q("#bom18").onclick = () => {
    const csv = [
      ["Código", "Modelo", "Decisión", "Detalle"],
      ...Aero.catalog.flatMap(([code, title]) =>
        [
          ...Supply18.rows(code),
          ...SistemasFlota.filas(code).map(([a, b]) => ["Sistemas · " + a, b]),
        ].map((row) => [code, title, ...row]),
      ),
    ];
    download(
      "BySP-decisiones-19.csv",
      new Blob(
        [
          "\ufeff" +
            csv
              .map((r) =>
                r.map((v) => '"' + v.replaceAll('"', '""') + '"').join(";"),
              )
              .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
  };
  if (limited) return;
  const form = document.createElement("details");
  const ranges = [
    ["pack", "Batería en carga de trabajo y a plena carga"],
    ["esc", "Entrada común de los ESC"],
    ["power", "Entrada del módulo de potencia"],
    ["rail", "Salida del regulador con tolerancia"],
    ["fc", "Entrada común de controladora y periféricos"],
  ];
  const currents = [
    ["demand", "Demanda total del bus"],
    ["supply", "Menor límite del pack, arnés y distribución"],
    ["load", "Demanda regulada total"],
    ["capacity", "Capacidad del regulador"],
  ];
  const field = (id, label) =>
    "<label>" +
    label +
    '<input type="number" min="0" step="any" name="' +
    id +
    '" aria-label="' +
    label +
    '" /></label>';
  form.innerHTML =
    '<summary>Revisar compatibilidad eléctrica</summary><p>Transcribe los intervalos de las fichas técnicas para un bus de batería y una salida regulada. Usa la intersección de los límites de los equipos conectados a cada salida. Si existen más líneas, se requiere una revisión independiente.</p><label>Referencias y revisión de fichas <input type="text" maxlength="240" name="ref"></label>' +
    ranges
      .map(
        ([k, label]) =>
          '<div class="h18bar"><strong>' +
          label +
          "</strong>" +
          field(k + "Min", "Mín. V") +
          field(k + "Max", "Máx. V") +
          "</div>",
      )
      .join("") +
    '<p>Corrientes continuas en amperios</p><div class="h18grid">' +
    currents.map(([k, label]) => field(k, label + " (A)")).join("") +
    '</div><p role="status" id="electrical18"></p><button id="save18">↓ Revisión JSON</button><p>Descarga la revisión antes de cambiar de modelo. No cubre picos, temperatura, señal, sentido de giro, conectores ni empuje.</p>';
  q("#log18").closest("details").before(form);
  function evaluate() {
    const numbers = Object.fromEntries(
      [...form.querySelectorAll("input[type=number]")].map((x) => [
        x.name,
        x.valueAsNumber,
      ]),
    );
    const result = Supply18.review(numbers),
      ref = form.querySelector("input[name=ref]").value.trim();
    const notes = [...result.issues];
    if (!ref) notes.push("Faltan referencias de los componentes.");
    if (result.missing.length)
      notes.push(result.missing.length + " valores pendientes o inválidos.");
    q("#electrical18").textContent =
      notes.join(" · ") ||
      "Sin incompatibilidades detectadas en los intervalos ingresados. Pendiente de ensayo.";
    return { id, ref, numbers, result, estado: q("#electrical18").textContent };
  }
  form.oninput = evaluate;
  evaluate();
  q("#save18").onclick = () =>
    download(
      "BySP-" + id + "-revision.json",
      new Blob([JSON.stringify(evaluate(), null, 2)], {
        type: "application/json",
      }),
    );

  if (n) {
    const update = () => {
      const a = q("#diam18"),
        b = q("#prop18");
      if (!a.value || !b.value || !a.validity.valid || !b.validity.valid) {
        q("#gap18").textContent = "Revisa ambas medidas.";
        return;
      }
      const mm = Supply18.gap(n, +a.value, +b.value);
      q("#gap18").textContent =
        (mm <= 0 ? "Interferencia o contacto" : "Separación geométrica") +
        " · " +
        Math.abs(mm).toFixed(2) +
        " mm";
    };
    q("#diam18").oninput = q("#prop18").oninput = update;
    update();
  }
  const report = q("#report18");
  let seq = 0;
  q("#log18").onchange = async (e) => {
    const file = e.target.files[0],
      ticket = ++seq;
    report.replaceChildren();
    if (!file) return;
    try {
      if (file.size > 32 * 1024 * 1024) throw Error("Máximo 32 MiB.");
      const data = await file.arrayBuffer();
      if (ticket !== seq || !root.contains(report)) return;
      const result = readBenchLog(data);
      report.innerHTML =
        "<p>" +
        result.valid +
        " mensajes compatibles · " +
        result.rejected +
        " candidatos con CRC incorrecto · " +
        (Object.entries(result.systems)
          .map((x) => x.join(" "))
          .join(", ") || "Sin identificación de autopiloto") +
        "</p>";
      const table = document.createElement("table");
      table.innerHTML =
        "<tr><th>Canal</th><th>Muestras</th><th>Mín.</th><th>Máx.</th></tr>";
      for (const [key, row] of Object.entries(result.channels)) {
        const tr = table.insertRow();
        for (const v of [key, row.count, row.min, row.max])
          tr.insertCell().textContent = v;
      }
      if (table.rows.length > 1) report.append(table);
      else report.append("Sin muestras de batería ni RPM.");
      const b = document.createElement("button");
      b.textContent = "↓ Informe JSON";
      b.onclick = () =>
        download(
          "BySP-" + id + "-lecturas.json",
          new Blob(
            [
              JSON.stringify(
                { seleccion: id, archivo: file.name, ...result },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          ),
        );
      report.append(b);
    } catch (err) {
      report.textContent = err.message;
    }
  };
}
