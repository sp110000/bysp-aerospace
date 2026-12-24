// Calibración, ruido, trama y cálculo de los sensores propios.
const assert = require("node:assert/strict");
const I = require("../core/imu"),
  M = require("../core/mems"),
  S = require("../projects/sensores/registro"),
  { BSP } = require("../model");
const cerca = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, `${m}: ${a} y ${b}`);
// Recupera los errores puestos a propósito en el registro sintético.
const f = I.lee(I.ejemplo()),
  c = I.calibra(f);
cerca(c.giro.sesgo[0], 0.42, 0.01, "sesgo");
cerca(c.giro.matriz[0][0], 1 / 1.004, 1e-4, "escala del giro");
cerca(c.acel.matriz[0][0], 1 / 1.006, 1e-3, "escala X");
cerca(c.acel.matriz[2][2], 1 / 1.011, 1e-3, "escala Z");
assert(c.acel.residuo < 3e-4 && c.acel.sinCorregir > 0.02);
I.aplica(c.acel, [1.006 + 0.021, -0.014, 0.004 + 0.032]).forEach((x, i) => cerca(x, [1, 0, 0][i], 1e-3, "corrección"));
assert.throws(() => I.lee("t_us,gx\n1,2"), /Faltan columnas/);
assert.throws(() => I.lee(I.ejemplo().replace("\n5000,", "\n9999999,")), /tiempo no avanza/);
assert.throws(() => I.calibra(f.filter((r) => r.etapa !== "-Z")), /Faltan posiciones: -Z/);
assert.throws(() => I.periodo([{ t_us: 0 }, { t_us: 1 }, { t_us: 9 }]), /constante/);
// Allan: ruido blanco de densidad conocida y rampa con solución exacta τ/√2.
let s = 1;
const u = () => ((s = (s * 48271) % 2147483647) / 2147483647),
  blanco = Array.from({ length: 40000 }, () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()));
for (const [t, a] of I.allan(blanco, 0.01).slice(0, 12)) cerca(a, 0.1 / Math.sqrt(t), 0.05 * (0.1 / Math.sqrt(t)), "Allan blanco");
cerca(I.ruido(I.allan(blanco, 0.01)).densidad, 0.1, 0.006, "densidad");
for (const [t, a] of I.allan(Array.from({ length: 900 }, (_, i) => i * 0.1), 0.1)) cerca(a, t / Math.SQRT2, 1e-6 * t + 1e-9, "Allan rampa");
// Trama: ida, vuelta y detección de un bit cambiado.
const d = { sensor: 2, serie: 65535, t_us: 4294967295, giro: [-2000, 0.123456, 1999.999999], acel: [-16, 0.000001, 1], temp: -12.34, estado: 3 },
  b = I.codifica(d);
assert.equal(b.length, 40);
assert.deepEqual(I.decodifica(b), d);
for (let i = 0; i < 320; i++) {
  const x = b.slice();
  x[i >> 3] ^= 1 << (i & 7);
  assert.throws(() => I.decodifica(x));
}
assert.equal(S.trama.reduce((n, x) => n + +x[1], 0), 40);
S.trama.reduce((o, x) => (assert.equal(+x[0], o), o + +x[1]), 0);
// MEMS: cuentas independientes y tendencias físicas.
const a = { masaX: 300, masaY: 300, espesor: 2, viga: 2, largo: 200, dedos: 40, solape: 100, hueco: 2, q: 1 },
  r = M.acelerometro(a);
cerca(r.rigidez, 1.28, 1e-9, "rigidez");
cerca(r.nmPorG, 9.80665e9 / (2 * Math.PI * r.frecuencia) ** 2, 1e-6, "g / w²");
cerca(M.acelerometro({ ...a, viga: 4 }).frecuencia / r.frecuencia, Math.sqrt(8), 1e-9, "viga");
assert(M.acelerometro({ ...a, masaX: 600 }).ruido < r.ruido);
assert.throws(() => M.acelerometro({ ...a, hueco: 0 }), /hueco/);
const g = { masaX: 300, masaY: 300, espesor: 2, viga: 2, largo: 200, amplitud: 5, separacion: 400, q: 1000 };
cerca(M.giroscopo(g).excitacion, r.frecuencia, 1e-6, "modo");
cerca(M.giroscopo({ ...g, amplitud: 10 }).ruido * 2, M.giroscopo(g).ruido, 1e-12, "amplitud");
// Placa: 14 patillas, cada red con al menos dos puntos y el conector completo.
assert.deepEqual(S.red.filter((x) => x[0] === "U1").map((x) => +x[1]), Array.from({ length: 14 }, (_, i) => i + 1));
const redes = new Map();
for (const [, , , n] of S.red) redes.set(n, (redes.get(n) ?? 0) + 1);
for (const [n, k] of redes) assert(k >= 2, n + " suelta");
assert.equal(redes.size, 8);
// La placa publicada en KiCad lleva las mismas redes que el registro.
const fs = require("node:fs"),
  dir = __dirname + "/../projects/sensores/imu1/",
  pcb = fs.readFileSync(dir + "Toysco-IMU-1.kicad_pcb", "utf8"),
  puestas = pcb.split("(footprint ").slice(1).flatMap((t) => {
    const ref = /fp_text reference "([^"]+)"/.exec(t)[1];
    return [...t.matchAll(/\(pad "([^"]+)"[^\n]*\n(?:(?!\(pad)[^\n]*\n)*?[^\n]*\(net \d+ "([^"]+)"\)/g)].map((m) => [ref, m[1], m[2]].join());
  });
assert.deepEqual(new Set(puestas), new Set(S.red.map(([a, b, , n]) => [a, b, n].join())));
assert.match(S.hwdef, /ROTATION_ROLL_180/);
// Cubo cerrado de 60 mm.
const m = new Map(),
  cubo = S.cubo(BSP);
for (const t of cubo)
  for (let i = 0; i < 3; i++) {
    const p = t[i].join(),
      q = t[(i + 1) % 3].join(),
      [k, v] = p < q ? [p + "|" + q, 1] : [q + "|" + p, -1];
    m.set(k, (m.get(k) ?? 0) + v);
  }
assert([...m.values()].every((x) => x === 0), "cubo abierto");
assert.deepEqual(BSP.bounds(cubo).size, [60, 60, 60]);
console.log("Sensores: calibración, ruido, trama y cálculo verificados");
