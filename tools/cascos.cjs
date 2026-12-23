// Datos de los 19 modelos motorizados para tools/cascos_flota.py.
// Superficies en unidades de aero.js y equipos ya colocados en milímetros.
const Aero = require("../aero"),
  E = require("../projects/flota/equipos"),
  C = require("../core/componentes");
const igual = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-4);
const salida = {};
for (const id of E.ids) {
  const r = E.calcular(id),
    superficies = [];
  Aero.geometry(
    id,
    3,
    false,
    (filas, tapa) => {
      const polo = (f) => f.every((p) => igual(p, f[0]));
      const toro = filas[0].every((p, i) => igual(p, filas.at(-1)[i]));
      if (
        filas.every((f) => igual(f[0], f.at(-1))) &&
        (toro || tapa || (polo(filas[0]) && polo(filas.at(-1))))
      )
        superficies.push({ filas, toro });
    },
    { limpio: true, minimo: 0.7 / r.k },
  );
  salida[id] = {
    k: r.k,
    cabina: r.cabina,
    capotas: r.capotas,
    superficies,
    moviles: r.movibles.map(({ nombre, def, s }) => ({
      nombre,
      pieza: E.movil(id, def, s, 0, 0.5 / r.k),
      hueco: E.movil(id, def, s, 1.2 / r.k, 0.5 / r.k),
    })),
    equipos: r.lista.map((e) => ({
      ref: e.ref,
      nombre: e.nombre,
      forma: e.forma,
      medidas: e.medidas,
      dentro: e.dentro,
      pos: [e.x, e.y, e.z],
      giro: e.giro,
      solidos: C.colocar(C.construir(e, e.opciones), e).map((s) => s.f),
    })),
  };
}
process.stdout.write(JSON.stringify(salida));
