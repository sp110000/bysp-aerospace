// Recorrido de sistemas.html en Chromium, escritorio y móvil. Requiere playwright.
const assert = require("node:assert/strict"),
  http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
let pw;
try {
  pw = require("playwright");
} catch {
  pw = require(path.join(require("node:child_process").execSync("npm root -g").toString().trim(), "playwright"));
}
const E = require("../projects/flota/equipos"),
  M = require("../projects/flota/montaje"),
  R = require("../projects/componentes/registro"),
  raiz = path.join(__dirname, ".."),
  mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const servidor = http.createServer((q, r) => {
  let f = path.normalize(path.join(raiz, decodeURIComponent(new URL(q.url, "http://x").pathname)));
  if (!f.startsWith(raiz)) return r.writeHead(403).end();
  if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, b) =>
    e ? r.writeHead(404).end() : r.writeHead(200, { "content-type": mime[path.extname(f)] ?? "application/octet-stream" }).end(b),
  );
});
const huella = async (p) => {
  await p.waitForTimeout(150);
  return p.evaluate(() => {
    const c = document.querySelector("canvas"),
      d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] + 3 * d[i + 1] + 7 * d[i + 2]) | 0;
    return h;
  });
};
const listo = (p, id) =>
  p.waitForFunction((x) => document.querySelector("#rev").textContent.startsWith(x + " /") && document.querySelector("#label").textContent === "Interior", id, { timeout: 15000 });
servidor.listen(0, async () => {
  const url = `http://127.0.0.1:${servidor.address().port}/`,
    b = await pw.chromium.launch(),
    errores = [];
  try {
    const nueva = async (o) => {
      const p = await (await b.newContext({ serviceWorkers: "block", acceptDownloads: true, ...o })).newPage();
      p.on("pageerror", (e) => errores.push(e.message));
      p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
      return p;
    };
    const p = await nueva({ viewport: { width: 1280, height: 860 } });
    await p.goto(url + "sistemas.html");
    await listo(p, "O1");
    // Los 19 modelos abren y muestran la lista completa.
    for (const id of E.ids) {
      await p.selectOption("#model", id);
      await listo(p, id);
      const r = E.calcular(id);
      assert.match(await p.textContent("#count"), new RegExp("^" + r.lista.length + " equipos"));
      assert.equal(await p.locator("#outputs tr").count(), r.salidas.length + 1);
      assert.equal(await p.locator("#results tr").count(), r.resultados.length + 1);
      assert.equal(await p.locator("#findings li").count(), r.hallazgos.length);
      assert.equal(await p.locator("#links tr").count(), M.conexiones(id).length + 1);
      assert.equal(await p.locator("#diagram svg").count(), 1);
      assert.equal(await p.locator("#steps li").count(), M.pasos(id).length);
    }
    await p.click("#next");
    await listo(p, E.ids[0]);
    await p.click("#prev");
    await listo(p, E.ids.at(-1));
    await p.goBack();
    await listo(p, E.ids[0]);
    // Cada modo, el zoom y el corte cambian la imagen.
    const vistas = new Set();
    for (const m of ["montado", "interior", "equipos", "despiece"]) {
      await p.click(`[data-modo=${m}]`);
      assert.equal(await p.getAttribute(`[data-modo=${m}]`, "aria-pressed"), "true");
      vistas.add(await huella(p));
    }
    assert.equal(vistas.size, 4);
    const antes = await huella(p);
    await p.click("#in");
    assert.notEqual(await huella(p), antes);
    await p.click("#out");
    await p.fill("#cut", "50");
    assert.notEqual(await huella(p), antes);
    await p.fill("#cut", "100");
    await p.click("#home");
    // Todos los equipos se pueden aislar y tienen ficha.
    const n = await p.locator("#parts button").count();
    for (let i = 0; i < n; i++) {
      const boton = p.locator("#parts button").nth(i);
      await boton.click();
      assert.equal(await boton.getAttribute("aria-pressed"), "true");
      assert.match(await p.textContent("#detail"), / mm · /);
    }
    await p.locator("#parts button").last().click();
    assert.match(await p.textContent("#detail"), /^Selecciona/);
    // Armado y desarmado paso a paso.
    for (const [s, pasos] of [["armar", M.pasos(E.ids[0])], ["desarmar", M.desarme(E.ids[0])]]) {
      await p.click(`[data-sentido=${s}]`);
      const imagenes = new Set();
      for (let i = 0; i < pasos.length; i++) {
        assert.equal(await p.textContent("#stepTitle"), `${i + 1}. ${pasos[i].titulo}`);
        assert.equal(await p.textContent("#label"), `Paso ${i + 1} de ${pasos.length}`);
        imagenes.add(await huella(p));
        if (i < pasos.length - 1) await p.click("#stepNext");
      }
      assert(await p.locator("#stepNext").isDisabled());
      assert(imagenes.size > 5, s + " no cambia la vista");
    }
    await p.click("[data-modo=interior]");
    // Descargas.
    const baja = async (id) => {
      const [d] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
      return [d.suggestedFilename(), fs.readFileSync(await d.path())];
    };
    const [csv, texto] = await baja("#csv");
    assert.equal(csv, `Toysco-${E.ids[0]}-equipos.csv`);
    assert.match(texto.toString(), /Por cotizar/);
    const [red, hilos] = await baja("#wires");
    assert.equal(red, `Toysco-${E.ids[0]}-conexiones.csv`);
    assert.equal(hilos.toString().split("\r\n").length, M.conexiones(E.ids[0]).length + 1);
    const [glb, g] = await baja("#glb");
    assert.equal(glb, `Toysco-${E.ids[0]}-sistemas.glb`);
    assert.equal(g.toString("latin1", 0, 4), "glTF");
    assert.equal(g.readUInt32LE(8), g.length);
    JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)));
    // Catálogo de equipos por separado.
    await p.goto(url + "componentes.html");
    for (const ref of R.refs) {
      await p.click(`[data-ref=${ref}]`);
      await p.waitForFunction((t) => document.querySelector("#title").textContent === t, E.catalogo[ref].nombre);
      assert(await p.locator("#mount li").count());
      assert(await p.locator("#unmount li").count());
    }
    await p.click("[data-ref=AT2321]");
    const unido = await huella(p);
    await p.click("[data-modo=despiece]");
    assert.notEqual(await huella(p), unido);
    assert(await p.locator("#tests tr").count() > 10);
    assert.equal((await baja("#stl"))[0], "Toysco-AT2321-volumen.stl");
    assert.equal((await baja("#glb"))[1].toString("latin1", 0, 4), "glTF");
    // Sensores: calibración con el archivo de ejemplo, errores y descargas.
    await p.goto(url + "sensores.html");
    const [, ejemplo] = await baja("#template");
    await p.setInputFiles("#file", { name: "banco.csv", mimeType: "text/csv", buffer: ejemplo });
    await p.waitForSelector("#output:not([hidden])");
    assert.match(await p.textContent("#status"), /^banco\.csv · 3600 muestras/);
    const [, cal] = await baja("#saveCal");
    assert.equal(JSON.parse(cal).formato, "toysco-imu-cal-1");
    await p.setInputFiles("#file", { name: "mal.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2") });
    await p.waitForFunction(() => /No se pudo calibrar/.test(document.querySelector("#status").textContent));
    assert(await p.locator("#output").isHidden());
    await p.click("#demo");
    assert.match(await p.textContent("#status"), /sintéticos/);
    const cubo = (await baja("#cube"))[1];
    assert.equal(cubo.length, 84 + 50 * cubo.readUInt32LE(80));
    for (const b of ["#netCsv", "#hwFile"]) assert((await baja(b))[1].length > 100);
    for (const a of await p.locator("#board a[href]").all()) assert.equal((await p.request.get(url + (await a.getAttribute("href")))).status(), 200);
    await p.locator("#board img").first().scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll("#board img")].every((i) => i.complete && i.naturalWidth));
    const kHz = await p.textContent("#accelOut");
    await p.fill("#accel-viga", "3");
    assert.notEqual(await p.textContent("#accelOut"), kHz);
    assert.equal(JSON.parse((await baja("#saveDesign"))[1]).estado, "ESTIMACIÓN");
    await p.fill("#accel-viga", "0");
    assert(await p.locator("#saveDesign").isDisabled());
    // Móvil, sin desbordes. Un código desconocido abre el primero.
    const m = await nueva({ ...pw.devices["Pixel 7"] });
    await m.goto(url + "sistemas.html#ZZ");
    await listo(m, "O1");
    assert(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "desborde");
    for (const h of ["componentes.html", "sensores.html"]) {
      await m.goto(url + h);
      await m.waitForTimeout(300);
      assert(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "desborde en " + h);
    }
    // Enlaces desde la portada.
    await m.goto(url);
    for (const h of ["sistemas", "componentes", "sensores"]) assert.equal(await m.locator(`a[href="./${h}.html"]`).count(), 1);
    assert.deepEqual(errores, []);
    console.log("Página de sistemas: 19 modelos, modos, fichas y descargas");
  } catch (e) {
    console.error(e, errores);
    process.exitCode = 1;
  } finally {
    await b.close();
    servidor.close();
  }
});
