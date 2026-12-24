// Ejecuta todas las pruebas de Node en paralelo. node pruebas.cjs [--e2e]
const { spawn } = require("node:child_process"),
  { readdirSync } = require("node:fs"),
  { join } = require("node:path"),
  { availableParallelism } = require("node:os");
const lista = [
  ...readdirSync(__dirname).filter((f) =>
    /(^|\.)test\.cjs$|^verify\.cjs$/.test(f),
  ),
  ...readdirSync(join(__dirname, "tests"))
    .filter((f) => f.endsWith(".test.cjs"))
    .map((f) => "tests/" + f),
  ...(process.argv.includes("--e2e") ? ["tests/c19.e2e.cjs", "tests/sistemas.e2e.cjs", "tests/condor.e2e.cjs", "tests/jaguar.e2e.cjs", "tests/hidrogeno.e2e.cjs", "tests/soldadura.e2e.cjs"] : []),
];
// Las más largas primero para repartir mejor los hilos.
const largas = [
  "verify.cjs",
  "tests/paquete.test.cjs",
  "tests/paquete-banco.test.cjs",
  "tests/c19.e2e.cjs",
  "tests/sistemas.e2e.cjs",
  "tests/condor.e2e.cjs",
  "tests/jaguar.e2e.cjs",
  "tests/condor-flameo.test.cjs",
  "solid.test.cjs",
];
const cola = lista
    .slice()
    .sort((a, b) => largas.includes(b) - largas.includes(a)),
  fallidas = [];
async function hilo() {
  for (let f; (f = cola.shift()); ) {
    const t = Date.now();
    const [codigo, salida] = await new Promise((ok) => {
      const p = spawn(process.execPath, [f], { cwd: __dirname });
      let s = "";
      p.stdout.on("data", (x) => (s += x));
      p.stderr.on("data", (x) => (s += x));
      p.on("close", (c) => ok([c, s]));
    });
    console.log(
      `${codigo === 0 ? "✓" : "✗"} ${f} · ${((Date.now() - t) / 1000).toFixed(1)} s`,
    );
    if (codigo !== 0) {
      fallidas.push(f);
      console.log(salida);
    }
  }
}
Promise.all(
  Array.from({ length: Math.min(4, availableParallelism()) }, hilo),
).then(() => {
  console.log(`${lista.length - fallidas.length} de ${lista.length} correctas`);
  process.exit(fallidas.length ? 1 : 0);
});
