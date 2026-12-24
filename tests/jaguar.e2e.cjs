// Jaguar R1 en un navegador real: pestañas, visor, misiones, edición, guardado y descargas.
const a = require("node:assert"), http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { chromium, devices } = require("playwright");
const raiz = path.join(__dirname, ".."), tipo = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml" };
const s = http.createServer((q, r) => { const f = path.join(raiz, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.statusCode = e ? 404 : 200; r.setHeader("content-type", tipo[f.split(".").pop()] ?? "application/octet-stream"); r.end(b); }); });
s.listen(0, async () => {
  const url = `http://localhost:${s.address().port}/jaguar.html`, b = await chromium.launch(); let cod = 0;
  try {
    const x = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }), p = await x.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message)); p.on("dialog", (d) => d.accept());
    await p.goto(url); a.equal(await p.locator('[role="tab"]').count(), 9); const st = () => p.evaluate(() => { const e = Jaguar.estado(); return { P: e.P, max: e.X.max, total: e.X.total, alto: e.X.L.total, piezas: e.piezas, camara: e.camara }; });
    const foto = async () => (await p.locator("#lienzo").screenshot()).toString("base64"), vistas = new Set(); for (const v of await p.locator("[data-v]").evaluateAll((l) => l.map((q) => q.dataset.v))) { await p.click(`[data-v="${v}"]`); await p.waitForTimeout(120); vistas.add(await foto()); } a.equal(vistas.size, 6, "cada vista cambia la imagen");
    await p.click('[data-v="horizontal"]'); const c = await p.locator("#lienzo").boundingBox(); await p.mouse.click(c.x + c.width * 0.5, c.y + c.height * 0.5); a.match(await p.textContent("#pieza"), /Geometría conceptual/);
    const f0 = await foto(); await p.click("#acercar"); await p.waitForTimeout(100); const f1 = await foto(); a.notEqual(f1, f0); await p.click("#alejar"); await p.waitForTimeout(100); a.notEqual(await foto(), f1); await p.locator("#despiece").fill("0.6"); await p.waitForTimeout(100); a.notEqual(await foto(), f0);
    for (const m of ["espacio", "estratosfera", "orbita"]) { await p.click(`[data-m="${m}"]`); for (const k of await p.locator('[role="tab"]').evaluateAll((l) => l.map((q) => q.dataset.t))) { await p.click(`[data-t="${k}"]`); const t = await p.textContent("#panel"); a.ok(t.length > 120, k); a.doesNotMatch(t, /undefined|NaN|Infinity|sin dato/, m + " " + k); } }
    await p.click('[data-t="eficiencia"]'); await p.waitForFunction(() => !document.querySelector("#panel").textContent.includes("Calculando")); a.match(await p.textContent("#panel"), /menos eficiente que el Falcon 9/); a.match(await p.textContent("#reparto"), /arriba/);
    await p.click('[data-t="publico"]'); a.match(await p.textContent("#panel"), /no ha liberado sus cohetes/);
    await p.click('[data-t="otros"]'); await p.waitForFunction(() => document.querySelectorAll("#ideas tbody tr").length === 3); const ot = await p.textContent("#panel"); for (const q of ["New Glenn", "Neutron", "Nova", "Long March 12A", "Ariane 64"]) a.ok(ot.includes(q), q);
    await p.click('[data-t="vuelo"]'); await p.locator("svg.linea").first().hover(); a.match(await p.locator("svg.linea .cur text").first().textContent(), /s · .*km/);
    // Editar, rechazar, conservar y volver.
    await p.click('[data-t="datos"]'); const e0 = await st(); await p.fill('[data-p="prop1"]', "300"); await p.keyboard.press("Tab"); const e1 = await st(); a.ok(e1.max < e0.max && e1.alto < e0.alto); await p.fill('[data-p="n1"]', "99"); await p.keyboard.press("Tab"); a.match(await p.textContent("#error"), /No se cambió/); a.equal((await st()).P.n1, 9);
    await p.selectOption('[data-o="motor"]', "completo"); a.equal((await st()).P.isp2, 445); await p.selectOption('[data-o="comb2"]', "metano"); a.equal((await st()).P.isp2, 337); await p.selectOption('[data-o="motor"]', "completo"); a.equal((await st()).P.isp2, 367); await p.selectOption('[data-o="cabeza"]', "cofia"); await p.reload(); a.equal((await st()).P.cabeza, "cofia"); a.equal((await st()).P.prop1, 300);
    const baja = async (q) => { const [d] = await Promise.all([p.waitForEvent("download"), p.click(q)]); return fs.readFileSync(await d.path()); }, j = await baja("#json"); a.equal(JSON.parse(j).tipo, "toysco-jaguar");
    a.ok((await baja("#csv")).toString().split("\n").length > 100); const m = await baja("#stl"); a.equal(m.length, 84 + 50 * m.readUInt32LE(80)); a.equal((await baja("#foto")).subarray(1, 4).toString(), "PNG");
    await p.click("#volver"); a.equal((await st()).P.prop1, 400); await p.setInputFiles("#archivo", { name: "a.json", mimeType: "application/json", buffer: j }); await p.waitForFunction(() => Jaguar.estado().P.prop1 === 300);
    // Una configuración anterior al hidrógeno sigue siendo de metano.
    await p.setInputFiles("#archivo", { name: "v.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ tipo: "toysco-jaguar", P: { isp2: 337, empuje2: 944, eps2: 5, prop2: 90 } })) }); await p.waitForFunction(() => Jaguar.estado().P.comb2 === "metano" && Jaguar.estado().P.prop2 === 90);
    await p.setInputFiles("#archivo", { name: "b.json", mimeType: "application/json", buffer: Buffer.from('{"tipo":"otro"}') }); await p.waitForFunction(() => /No se cambió/.test(document.querySelector("#error").textContent)); a.deepEqual(err, []);
    const t = await (await b.newContext({ ...devices["Pixel 7"] })).newPage(); t.on("pageerror", (e) => err.push(e.message)); await t.goto(url); for (const k of await t.locator('[role="tab"]').evaluateAll((l) => l.map((q) => q.dataset.t))) { await t.click(`[data-t="${k}"]`); a.ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "ancho " + k); } a.deepEqual(err, []);
    const h = await x.newPage(); await h.goto(url.replace("jaguar.html", "")); await h.click("#lanzador"); await h.waitForURL(/jaguar\.html/); console.log("Jaguar en navegador: correcto");
  } catch (e) { console.error(e); cod = 1; }
  await b.close(); s.close(); process.exit(cod);
});
