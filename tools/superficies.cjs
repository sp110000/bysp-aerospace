// Entrega a build_modules.py las superficies cerradas de aero.js en JSON.
// Las abiertas son calcomanías: bandera, emblema y rótulos.
const Aero = require("../aero");
const igual = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-4);
const salida = {};
for (const [codigo] of Aero.catalog) {
  salida[codigo] = [];
  Aero.geometry(codigo, 3, false, (filas, tapa) => {
    const polo = (r) => r.every((p) => igual(p, r[0]));
    const toro = filas[0].every((p, i) => igual(p, filas.at(-1)[i]));
    const cerrada =
      filas.every((r) => igual(r[0], r.at(-1))) &&
      (toro || tapa || (polo(filas[0]) && polo(filas.at(-1))));
    if (cerrada) salida[codigo].push({ filas, toro });
  });
}
process.stdout.write(JSON.stringify(salida));
