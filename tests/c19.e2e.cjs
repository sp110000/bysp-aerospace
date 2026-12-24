// Recorrido completo del C19 en Chromium, escritorio y móvil. Requiere playwright.
const assert = require("node:assert/strict"),
  http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
let pw;
try {
  pw = require("playwright");
} catch {
  pw = require(
    path.join(
      require("node:child_process").execSync("npm root -g").toString().trim(),
      "playwright",
    ),
  );
}
const { verificar } = require("../core/paquete"),
  R = require("../projects/c19/registro");
const raiz = path.join(__dirname, "..");
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const servidor = http.createServer((q, r) => {
  let f = path.normalize(
    path.join(raiz, decodeURIComponent(new URL(q.url, "http://x").pathname)),
  );
  if (!f.startsWith(raiz)) return r.writeHead(403).end();
  if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, b) =>
    e
      ? r.writeHead(404).end()
      : r
          .writeHead(200, {
            "content-type": mime[path.extname(f)] ?? "application/octet-stream",
          })
          .end(b),
  );
});
const capturas = process.env.BYSP_CAPTURAS;
const huella = (p) =>
  p.evaluate(
    () =>
      new Promise((ok) =>
        setTimeout(() => {
          const c = document.querySelector("canvas"),
            d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
          let h = 0,
            n = 0;
          for (let i = 0; i < d.length; i += 4)
            if (d[i + 3]) {
              n++;
              h =
                (Math.imul(h, 31) + d[i] + 3 * d[i + 1] + 7 * d[i + 2] + i) | 0;
            }
          ok({ h, n });
        }, 650),
      ),
  );
async function recorrer(navegador, nombre, opciones, base) {
  const ctx = await navegador.newContext({
      ...opciones,
      acceptDownloads: true,
    }),
    p = await ctx.newPage(),
    errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  p.on(
    "response",
    (r) => r.status() >= 400 && errores.push(r.status() + " " + r.url()),
  );
  await p.goto(base + "/c19.html");
  assert.match(await p.textContent("#rev"), new RegExp("REV. " + R.revision));
  assert.equal(await p.textContent("#count"), "16 piezas · 9 referencias");
  assert.equal(await p.textContent("#level"), "M1 · Modelo digital");
  // Cada vista y cada pieza dibuja algo distinto a la anterior.
  let previa = null;
  for (const grupo of ["#modes", "#parts"]) {
    const botones = p.locator(grupo + " button"),
      n = await botones.count();
    assert.equal(n, grupo === "#modes" ? 6 : 9);
    for (let i = 0; i < n; i++) {
      const b = botones.nth(i);
      await b.click();
      assert.equal(await b.getAttribute("aria-pressed"), "true");
      assert.equal(await p.locator('button[aria-pressed="true"]').count(), 1);
      const x = await huella(p);
      assert(x.n > 500, "lienzo vacío");
      assert.notEqual(x.h, previa, "vista repetida " + (await b.textContent()));
      previa = x.h;
      if (capturas && grupo === "#modes")
        await p.screenshot({
          path: path.join(capturas, `${nombre}-${i + 1}.png`),
        });
      if (grupo === "#parts")
        assert.match(
          await p.textContent("#detail"),
          new RegExp("^0" + (i + 1)),
        );
    }
  }
  // Cámara y corte.
  await p.locator("#modes button").first().click();
  previa = (await huella(p)).h;
  for (const id of ["#in", "#out", "#home"]) {
    await p.click(id);
    const x = (await huella(p)).h;
    if (id !== "#home") assert.notEqual(x, previa, id);
    previa = x;
  }
  const caja = await p.locator("canvas").boundingBox();
  await p.mouse.move(caja.x + 80, caja.y + 80);
  await p.mouse.down();
  await p.mouse.move(caja.x + 160, caja.y + 110);
  await p.mouse.up();
  assert.notEqual((await huella(p)).h, previa, "arrastre");
  await p.locator("#cut").fill("55");
  const corte = await huella(p);
  assert.notEqual(corte.h, previa, "corte");
  if (capturas)
    await p.screenshot({ path: path.join(capturas, nombre + "-corte.png") });
  await p.locator("#cut").fill("100");
  // Desplegables e inventario.
  for (const s of await p.locator("summary").all()) await s.click();
  assert.equal(
    await p.locator("#buy li").count(),
    R.compras.length + R.pendientes.length,
  );
  assert.equal(
    await p.locator("#origins tr").count(),
    1 + Object.keys(R.volumenes).length,
  );
  assert.equal(await p.locator("#history li").count(), R.historial.length);
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "desborde horizontal",
  );
  // Descarga real, reabierta fuera del navegador.
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#zip")]);
  assert.equal(d.suggestedFilename(), `Toysco-C19-${R.revision}.zip`);
  const r = verificar(new Uint8Array(fs.readFileSync(await d.path())), {
    piezas: {
      "01": 1,
      "02": 4,
      "03": 1,
      "04": 4,
      "05": 1,
      "06": 1,
      "07": 1,
      "08": 1,
      "09": 2,
    },
    cama: [220, 220, 250],
    camas: 2,
    ensamble: true,
    compras: true,
  });
  assert.deepEqual(r.errores, []);
  await p.waitForFunction(() =>
    /comprobado/.test(document.querySelector("#check").textContent),
  );
  // STEP del ensamble y de una pieza.
  await p.locator("#parts button").nth(4).click();
  for (const [sel, archivo] of [
    ["#step", "C19-ensamble.step"],
    ["#detail a", "C19-05.step"],
  ]) {
    const [s] = await Promise.all([p.waitForEvent("download"), p.click(sel)]);
    assert.equal(s.suggestedFilename(), archivo);
    assert.match(
      fs.readFileSync(await s.path(), "utf8"),
      /^ISO-10303-21;[\s\S]*END-ISO-10303-21;\s*$/,
    );
  }
  // Un paquete defectuoso no se descarga.
  await p.evaluate(() => (esperado.piezas["07"] = 2));
  let bajo = false;
  p.on("download", () => (bajo = true));
  await p.click("#zip");
  await p.waitForSelector("#check.bad");
  assert(!bajo);
  if (capturas)
    await p.screenshot({
      path: path.join(capturas, nombre + "-pagina.png"),
      fullPage: true,
    });
  assert.equal(await p.locator("#flight tr").count(), 4);
  assert((await p.locator("#findings li").count()) >= 5);
  // Los desplegables se abrieron al principio del recorrido.
  assert.equal(await p.locator("#systems details[open]").count(), 5);
  for (const id of ["blocks-sys", "sources", "wiring", "masses", "params"])
    assert((await p.locator(`#${id} :is(li, tr)`).count()) > 4, id);
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "desborde horizontal",
  );
  assert.deepEqual(errores, []);
  await ctx.close();
}
// Las páginas que comparten export.js y la caché siguen cargando sin errores.
async function humo(navegador, base) {
  await Promise.all(
    [
      "/",
      "/#estudio/X4",
      "/#estudio/TS",
      "/#taller/X4",
      "/campo.html",
      "/taller.html",
    ].map(async (u) => {
      const ctx = await navegador.newContext(),
        p = await ctx.newPage(),
        e = [];
      p.on("pageerror", (x) => e.push(x.message));
      p.on(
        "response",
        (r) => r.status() >= 400 && e.push(r.status() + " " + r.url()),
      );
      await p.goto(base + u);
      await p.waitForTimeout(1500);
      if (u === "/#estudio/X4")
        assert.equal(await p.locator("#systems18 p").count(), 7);
      if (u === "/#estudio/X4")
        assert.equal(
          await p.getAttribute("#systems18 a", "href"),
          "./sistemas.html#X4",
        );
      assert.deepEqual(e, [], u);
      await ctx.close();
    }),
  );
}
(async () => {
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + servidor.address().port,
    nav = await pw.chromium.launch();
  try {
    await Promise.all([
      recorrer(
        nav,
        "escritorio",
        {
          viewport: { width: 1360, height: 860 },
          deviceScaleFactor: capturas ? 2 : 1,
        },
        base,
      ),
      recorrer(nav, "movil", pw.devices["Pixel 7"], base),
      humo(nav, base),
    ]);
    console.log(
      "C19 en escritorio y móvil: vistas, piezas, cámara, corte y descarga verificados",
    );
  } finally {
    await nav.close();
    servidor.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
