"use strict";
const q = (id) => document.getElementById(id),
  S = SensoresToysco,
  num = (x, d = 4) => (Math.abs(x) >= 1000 ? x.toLocaleString("es-CO", { maximumFractionDigits: 0 }) : String(+x.toPrecision(d)).replace(".", ",")),
  ejes = ["X", "Y", "Z"];
let calibracion = null;
const el = (tag, texto) => {
  const e = document.createElement(tag);
  if (texto !== undefined) e.append(texto);
  return e;
};
const tabla = (id, cabeza, filas) =>
  q(id).replaceChildren(
    ...[cabeza, ...filas].map((f, i) => {
      const tr = document.createElement("tr");
      tr.append(...f.map((c) => el(i ? "td" : "th", String(c))));
      return tr;
    }),
  );
function guardar(nombre, contenido, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
tabla("stages", ["Etapa", "Nombre", "Estado", "Listo", "Falta"], S.etapas.map((e) => [e.id, e.nombre, e.estado, e.hecho, e.falta]));
tabla("net", ["Pieza", "Patilla", "Nombre", "Red"], S.red);
tabla("bom", ["Pieza", "Descripción", "Cantidad"], S.materiales);
tabla("target", ["Magnitud", "Valor típico del ICM-42688-P"], S.referencia);
tabla("frame", ["Byte", "Tamaño", "Campo", "Contenido"], S.trama);
q("hwdef").textContent = S.hwdef;
q("boardSteps").replaceChildren(...S.montaje.map((t) => el("li", t)));
q("sources").append(
  "Fuentes: ",
  ...[["ICM-42688-P", S.fuentes.icm], ["Puertos de la MatekH743", S.fuentes.hwdef], ["PolyMUMPs en Canadá", S.fuentes.mumps], ["Europractice", S.fuentes.europractice]].flatMap(([t, u]) => {
    const a = el("a", t + " ↗");
    a.href = u;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return [a, " "];
  }),
);
const csv = (f) => "\ufeff" + f.map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(";")).join("\r\n");
q("netCsv").onclick = () => guardar("Toysco-IMU-1-conexiones.csv", csv([["Pieza", "Patilla", "Nombre", "Red"], ...S.red]), "text/csv;charset=utf-8");
q("hwFile").onclick = () => guardar("Toysco-IMU-1-hwdef.txt", S.hwdef + "\n", "text/plain;charset=utf-8");
q("template").onclick = () => guardar("Toysco-registro-sintetico.csv", IMU.ejemplo(), "text/csv;charset=utf-8");
q("cube").onclick = () => guardar("Toysco-cubo-calibracion-60mm.stl", Output.stl(S.cubo(BSP)), "model/stl");

// Curva log-log de los tres ejes de giro.
function curva(series) {
  const W = 1000,
    H = 330,
    m = { l: 74, r: 90, t: 16, b: 46 },
    pts = series.flat(),
    lx = pts.map((p) => Math.log10(p[0])),
    ly = pts.map((p) => Math.log10(p[1])),
    [x0, x1, y0, y1] = [Math.min(...lx), Math.max(...lx), Math.floor(Math.min(...ly)), Math.ceil(Math.max(...ly))],
    X = (v) => m.l + ((Math.log10(v) - x0) / (x1 - x0)) * (W - m.l - m.r),
    Y = (v) => H - m.b - ((Math.log10(v) - y0) / (y1 - y0)) * (H - m.t - m.b),
    o = [],
    colores = ["#c2254a", "#1f63b5", "#2f8a56"];
  for (let e = y0; e <= y1; e++)
    o.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(10 ** e)}" y2="${Y(10 ** e)}" stroke="#dbe4ef"/><text x="${m.l - 8}" y="${Y(10 ** e) + 4}" text-anchor="end" font-size="13" fill="#425a75">${String(10 ** e).replace(".", ",")}</text>`);
  for (let e = Math.ceil(x0); e <= x1; e++) o.push(`<text x="${X(10 ** e)}" y="${H - m.b + 20}" text-anchor="middle" font-size="13" fill="#425a75">${String(+(10 ** e).toPrecision(1)).replace(".", ",")}</text>`);
  // Etiquetas separadas para que no se monten.
  const fin = series.map((s, i) => ({ i, y: Y(s.at(-1)[1]) })).sort((a, b) => a.y - b.y);
  fin.forEach((f, j) => j && (f.y = Math.max(f.y, fin[j - 1].y + 16)));
  series.forEach((s, i) => o.push(`<polyline fill="none" stroke="${colores[i]}" stroke-width="2.5" points="${s.map((p) => X(p[0]) + "," + Y(p[1])).join(" ")}"/>`));
  fin.forEach((f) => o.push(`<text x="${W - m.r + 8}" y="${f.y + 4}" font-size="13" font-weight="600" fill="${colores[f.i]}">Giro ${ejes[f.i]}</text>`));
  o.push(`<text x="${(W - m.r + m.l) / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="#425a75">Tiempo de promedio, s</text><text x="14" y="${m.t + 100}" font-size="13" fill="#425a75" transform="rotate(-90 14 ${m.t + 120})" text-anchor="middle">°/s</text>`);
  q("plot").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Desviación de Allan del giroscopio en función del tiempo de promedio">${o.join("")}</svg>`;
}
function procesa(texto, nombre) {
  calibracion = null;
  q("output").hidden = true;
  try {
    const f = IMU.lee(texto),
      c = IMU.calibra(f);
    // Allan pide reposo continuo: se usa el tramo quieto más largo.
    const tramos = [];
    for (const r of f) {
      if (!tramos.length || tramos.at(-1)[0].etapa !== r.etapa) tramos.push([]);
      tramos.at(-1).push(r);
    }
    const t = tramos.filter((x) => IMU.caras[x[0].etapa]).sort((a, b) => b.length - a.length)[0],
      dt = IMU.periodo(t),
      canal = (k) => IMU.allan(t.map((r) => r[k]), dt),
      giro = ["gx", "gy", "gz"].map(canal),
      acel = ["ax", "ay", "az"].map(canal),
      rg = giro.map(IMU.ruido),
      ra = acel.map(IMU.ruido);
    calibracion = { ...c, registro: nombre, muestras: f.length, ruido: { giro: rg, acelerometro: ra } };
    tabla(
      "calTable",
      ["Eje", "Escala del acelerómetro", "Corrección, g", "Escala del giro", "Sesgo del giro, °/s"],
      ejes.map((e, i) => [e, num(c.acel.matriz[i][i], 5), num(c.acel.desplazamiento[i]), c.giro.matriz ? num(c.giro.matriz[i][i], 5) : "Sin giros conocidos", num(c.giro.sesgo[i])]),
    );
    curva(giro);
    tabla(
      "noise",
      ["Eje", "Ruido del giro, °/s/√Hz", "Inestabilidad, °/s", "Ruido del acelerómetro, µg/√Hz"],
      // Densidad de una cara: el paseo aleatorio por raíz de dos.
      ejes.map((e, i) => [e, num(rg[i].densidad * Math.SQRT2, 3), rg[i].suficiente ? num(rg[i].inestabilidad, 3) : "Registro corto", num(ra[i].densidad * Math.SQRT2 * 1e6, 3)]),
    );
    q("status").textContent = `${nombre} · ${f.length} muestras. Error del acelerómetro: ${num(c.acel.sinCorregir * 1000, 3)} mg antes y ${num(c.acel.residuo * 1000, 3)} mg después de calibrar.`;
    q("output").hidden = false;
  } catch (e) {
    q("status").textContent = "No se pudo calibrar. " + e.message + ".";
  }
}
q("demo").onclick = () => procesa(IMU.ejemplo(), "Datos sintéticos, no son una medición");
q("file").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (f.size > 64 * 2 ** 20) {
    q("status").textContent = "El archivo supera 64 MB.";
    return;
  }
  procesa(await f.text(), f.name);
};
q("saveCal").onclick = () => calibracion && guardar("Toysco-calibracion-IMU.json", JSON.stringify(calibracion, null, 2), "application/json");

// Calculadora del elemento móvil.
const comunes = [["masaX", "Masa, ancho µm", 300], ["masaY", "Masa, largo µm", 300], ["espesor", "Espesor µm", 2], ["viga", "Ancho de viga µm", 2], ["largo", "Largo de viga µm", 200]];
const entradas = {
  accel: [...comunes, ["dedos", "Dedos por lado", 40], ["solape", "Solape µm", 100], ["hueco", "Hueco µm", 2], ["q", "Factor de calidad", 1]],
  gyro: [...comunes, ["amplitud", "Amplitud µm", 5], ["separacion", "Separación de modos Hz", 400], ["q", "Factor de calidad", 1000]],
};
const lee = (k) => Object.fromEntries(entradas[k].map(([c]) => [c, q(k + "-" + c).valueAsNumber]));
let diseno = null;
function calcula() {
  try {
    const a = lee("accel"),
      g = lee("gyro"),
      ra = MEMS.acelerometro(a),
      rg = MEMS.giroscopo(g);
    diseno = { estado: "ESTIMACIÓN", acelerometro: { entradas: a, resultados: ra }, giroscopio: { entradas: g, resultados: rg } };
    tabla("accelOut", ["Resultado", "Valor"], [
      ["Frecuencia propia", num(ra.frecuencia / 1000) + " kHz"],
      ["Desplazamiento", num(ra.nmPorG) + " nm por g"],
      ["Capacidad por lado", num(ra.capacidad * 1e15) + " fF"],
      ["Señal", num(ra.aFporG) + " aF por g"],
      ["Ruido mecánico", num(ra.ruido, 3) + " µg/√Hz"],
      ["Rango mecánico", num(ra.rango, 3) + " g"],
    ]);
    tabla("gyroOut", ["Resultado", "Valor"], [
      ["Excitación", num(rg.excitacion / 1000) + " kHz"],
      ["Lectura", num(rg.lectura / 1000) + " kHz"],
      ["Desplazamiento", num(rg.pmPorGrado) + " pm por °/s"],
      ["Ancho de banda", num(rg.banda, 3) + " Hz"],
      ["Ruido mecánico", num(rg.ruido, 3) + " °/s/√Hz"],
    ]);
    q("calcError").textContent = "";
  } catch (e) {
    diseno = null;
    q("accelOut").replaceChildren();
    q("gyroOut").replaceChildren();
    q("calcError").textContent = "Todas las medidas deben ser mayores que cero.";
  }
  q("saveDesign").disabled = !diseno;
}
for (const k of ["accel", "gyro"])
  q(k + "In").append(
    ...entradas[k].map(([c, t, v]) => {
      const l = el("label", t),
        i = el("input");
      l.className = "campo";
      Object.assign(i, { id: k + "-" + c, type: "number", min: "0", step: "any", value: v, oninput: calcula });
      l.append(i);
      return l;
    }),
  );
q("saveDesign").onclick = () => guardar("Toysco-MEMS-estimacion.json", JSON.stringify(diseno, null, 2), "application/json");
calcula();
