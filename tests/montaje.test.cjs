// Conexiones, armado y desarmado de la flota, y despiece de cada equipo.
const assert = require("node:assert/strict");
const E = require("../projects/flota/equipos"),
  M = require("../projects/flota/montaje"),
  R = require("../projects/componentes/registro");
for (const ref of R.refs) {
  const p = R.piezas(ref),
    f = R.formas[E.catalogo[ref].forma];
  assert(p.length && f.armar.length && f.desarmar.length, ref);
}
for (const id of E.ids) {
  const r = E.calcular(id),
    c = M.conexiones(id),
    p = M.pasos(id),
    d = M.desarme(id);
  // Cada equipo se monta una vez.
  const n = p.flatMap((x) => x.equipos).sort((a, b) => a - b);
  assert.deepEqual(n, r.lista.map((_, i) => i), id + " montaje");
  assert.deepEqual(new Set(p.flatMap((x) => x.capas)), new Set(["casco", "movil", "tapa"]));
  // La energía llega después del cableado y las hélices van al final.
  const pos = (t) => p.findIndex((x) => x.titulo.startsWith(t));
  assert(pos("Primera energía") > pos("Bandeja en la aeronave"), id);
  assert(pos("Batería") > pos("Primera energía"), id);
  const h = p.findIndex((x) => /^(Hélices|Rotores)/.test(x.titulo));
  if (h >= 0) assert.equal(h, p.length - 1, id);
  // El desarmado recorre los mismos pasos y corta la energía antes que nada.
  assert.deepEqual(d.map((x) => x.i).sort((a, b) => a - b), p.map((_, i) => i));
  assert(d.every((x) => x.titulo), id);
  assert.match(d[1].titulo, /batería/);
  if (h >= 0) assert.equal(d[2].i, h);
  // Cada salida tiene su cable y ningún puerto S se repite.
  const s = c.filter((x) => /^Controladora S\d/.test(x.de)).map((x) => +x.de.slice(14));
  assert.equal(new Set(s).size, s.length, id + " salida repetida");
  for (const [k] of r.salidas) assert(s.includes(k), `${id} S${k} sin cable`);
  // Todos los equipos eléctricos aparecen conectados.
  const t = c.map((x) => x.a + " " + x.de).join();
  for (const [ref, re] of [["ASPD", /Velocidad del aire/], ["RX", /Receptor/], ["GNSS", /GNSS/], ["IMU1", /IMU Toysco/], ["RPM", /Captador/]])
    assert.equal(r.lista.some((e) => e.ref === ref), re.test(t), id + " " + ref);
  assert.equal(r.porPlaca, r.amperios <= 90 && r.esc[1] <= 2);
  assert.equal(c.some((x) => x.de === "Placa de distribución"), !r.porPlaca);
  // La placa elegida admite la corriente con un 10 % de margen, en total y por toma.
  assert.equal(r.lista.filter((e) => e.forma === "distribucion").length, r.porPlaca ? 0 : 1, id);
  if (r.reparto) {
    const placa = E.catalogo[r.reparto.ref],
      { porEsc, escs, usadas } = r.reparto,
      n = r.esc[1];
    assert(1.1 * r.amperios <= placa.total, id + " total");
    assert((1.1 * (r.amperios / n) * escs) / porEsc <= placa.toma, id + " toma");
    assert(usadas <= placa.tomas && usadas * escs >= n * porEsc, id + " tomas");
    assert(c.some((x) => x.a === "Controladora CU2" && x.como.endsWith("= " + placa.escala)), id);
  }
}
assert.equal(E.reparte(90, 2), null);
assert.equal(E.reparte(100, 1).ref, "PDBHEX");
assert.equal(E.reparte(130, 4).ref, "FCHUB");
assert.throws(() => E.reparte(300, 8), /Ninguna placa/);
assert.equal(M.calibre(30), "12 AWG");
console.log("Montaje: 19 aeronaves y " + R.refs.length + " equipos");
