// Cada recurso local citado por las páginas y por la caché debe existir, y la
// versión citada en HTML debe ser la misma que se guarda para uso sin conexión.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const raiz = path.join(__dirname, ".."),
  leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const cache = [...leer("sw.js").matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]);
assert.equal(new Set(cache).size, cache.length, "caché con duplicados");
const existe = (u) =>
  assert(
    fs.existsSync(path.join(raiz, u.split("?")[0] || "index.html")),
    "No existe " + u,
  );
cache.forEach(existe);
for (const h of ["index.html", "c19.html", "sistemas.html", "componentes.html", "sensores.html", "condor.html", "jaguar.html", "hidrogeno.html", "soldadura.html", "campo.html", "taller.html"])
  for (const [, u] of leer(h).matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:)/.test(u)) continue;
    existe(u.replace(/^\.\//, ""));
    if (/\.(js|css)(\?|$)/.test(u))
      assert(
        cache.includes(u.replace(/^\.\//, "")),
        `${h} usa ${u} y la caché no lo guarda`,
      );
  }
console.log(cache.length + " recursos sin conexión comprobados");
