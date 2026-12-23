// Cóndor S1 en un navegador real: pestañas, visor, edición, guardado y descargas.
const a = require("node:assert"), http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { chromium, devices } = require("playwright");
const raiz = path.join(__dirname, ".."), tipo = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml" };
const s = http.createServer((q, r) => fs.readFile(path.join(raiz, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")), (e, b) => { r.statusCode = e ? 404 : 200; r.setHeader("content-type", (tipo[q.url.split("?")[0].split(".").pop()] ?? "application/octet-stream") + ";charset=utf-8"); r.end(b ?? ""); }));
s.listen(0, async () => {
  const url = `http://localhost:${s.address().port}/condor.html`, b = await chromium.launch(); let cod = 0;
  try {
    const x = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }), p = await x.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message)); p.on("dialog", (d) => d.accept());
    await p.goto(url); a.equal(await p.locator('[role="tab"]').count(), 15); const st = () => p.evaluate(() => { const e = Condor.estado(); return { P: e.S.P, precios: e.S.precios, masa: e.X.B.total, km: e.X.m.distancia, piezas: e.piezas, oculto: e.oculto, camara: e.camara }; });
    const cuenta = () => p.evaluate(async () => { const f = await createImageBitmap(await Condor.vista.captura()), c = new OffscreenCanvas(f.width, f.height).getContext("2d"); c.drawImage(f, 0, 0); const d = c.getImageData(0, 0, f.width, f.height).data; let n = 0, h = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; } return [n, h]; });
    const uno = await cuenta(); a.ok(uno[0] > 3000, "el modelo se ve");
    const vistas = new Set(); for (const v of await p.locator("[data-v]").evaluateAll((l) => l.map((q) => q.dataset.v))) { await p.click(`[data-v="${v}"]`); const c = await cuenta(); a.ok(c[0] > 800, v); vistas.add(c[1]); } a.equal(vistas.size, 10, "diez vistas distintas");
    // Cada capa pedida se puede ocultar por separado y cambia la imagen.
    await p.click('[data-t="arquitectura"]'); await p.click('[data-v="rayos"]');
    for (const k of ["piel", "cupula", "piloto", "motor", "baterias", "solares", "cableado", "instrumentos", "nucleo", "interior", "larguero", "costillas", "cuadernas", "tubo", "mandos"]) { const antes = await cuenta(); await p.click(`[data-k="${k}"]`); a.ok((await st()).oculto.includes(k)); a.notEqual((await cuenta())[1], antes[1], "ocultar " + k); await p.click(`[data-k="${k}"]`); }
    // Tocar una pieza.
    await p.click('[data-v="cabina"]'); const q = await p.locator("#lienzo").boundingBox(); await p.mouse.click(q.x + q.width * 0.5, q.y + q.height * 0.55); a.match(await p.textContent("#pieza"), /onceptual|comercial/);
    await p.keyboard.press("Tab"); const y0 = await p.evaluate(() => Condor.vista.est.yaw); await p.focus("#lienzo"); await p.keyboard.press("ArrowRight"); a.notEqual(await p.evaluate(() => Condor.vista.est.yaw), y0);
    // Todas las pestañas: contenido, sin «undefined» ni NaN.
    for (const k of await p.locator('[role="tab"]').evaluateAll((l) => l.map((q) => q.dataset.t))) { await p.click(`[data-t="${k}"]`); const t = await p.textContent("#panel"); a.ok(t.length > 150, k); a.doesNotMatch(t, /undefined|NaN|\[object|null/, k); a.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, k + " desborda"); }
    // Flameo en segundo plano, sin bloquear la página.
    await p.click('[data-t="estructuras"]'); await p.waitForSelector('#flameoFin[data-fin="true"]', { timeout: 90000 }); const fl = await p.textContent("#panel"); a.match(fl, /Por debajo de 1,2 VD/); a.match(fl, /contrapeso del 50 %.*Supera el margen, también/s); await p.fill('[data-p="contrapeso"]', "0"); await p.keyboard.press("Tab"); await p.waitForSelector('#flameoFin[data-fin="true"]', { timeout: 90000 }); a.match(await p.textContent("#panel"), /No basta: súbelo/); await p.fill('[data-p="contrapeso"]', "50"); await p.keyboard.press("Tab"); a.doesNotMatch(fl, /undefined|NaN|null|Infinity/);
    // Editar, recalcular y conservar tras recargar.
    const e0 = await st(); await p.click('[data-t="general"]'); await p.fill('[data-p="bateria"]', "15"); await p.keyboard.press("Tab"); const e1 = await st(); a.ok(e1.masa > e0.masa && e1.km > e0.km); await p.fill('[data-p="b"]', "999"); await p.keyboard.press("Tab"); a.equal((await st()).P.b, 26, "se limita al rango");
    await p.click('[data-t="presupuesto"]'); await p.fill('[data-precio="helice"]', "9000000"); await p.keyboard.press("Tab"); a.equal((await st()).precios.helice, 9e6); await p.reload(); a.equal((await st()).P.bateria, 15); a.equal((await st()).precios.helice, 9e6);
    await p.click('[data-t="materiales"]'); const m0 = (await st()).masa; await p.fill('[data-m="densidad"]', "120"); await p.keyboard.press("Tab"); a.ok((await st()).masa > m0, "el núcleo más denso pesa"); await p.click('[data-a="matbase"]'); a.equal((await st()).masa, m0);
    const pr = (await st()).piezas; await p.click('[data-arq="tubular"]'); a.match(await p.textContent("#nombre"), /S1-T/); a.notEqual((await st()).piezas, pr);
    await p.click('[data-t="energia"]'); const f0 = await p.textContent("#flujo"); await p.fill("#horaFlujo", "7"); a.notEqual(await p.textContent("#flujo"), f0); const gr = p.locator(".graf svg").first(); await gr.hover(); a.ok(await p.locator(".globo:visible").count(), "cursor de la gráfica");
    // Descargas: se abren y su contenido es válido.
    const baja = async (t, k) => { await p.click(`[data-t="${t}"]`); const [d] = await Promise.all([p.waitForEvent("download"), p.click(`[data-a="${k}"]`)]); return fs.readFileSync(await d.path()); };
    const glb = await baja("modelo", "glb"); a.equal(glb.toString("latin1", 0, 4), "glTF"); a.equal(glb.readUInt32LE(8), glb.length);
    const zip = await baja("taller", "stl"); a.equal(zip.toString("latin1", 0, 2), "PK"); a.ok(zip.includes("LEEME.txt") && zip.includes("Gondola.stl")); const mf = await baja("taller", "3mf"); a.ok(mf.includes("3D/3dmodel.model") && mf.includes('unit="millimeter"') && !mf.includes("NaN")); const stl = await baja("taller", "util"); a.equal(stl.length, 84 + 50 * stl.readUInt32LE(80));
    const csv = (await baja("presupuesto", "csv")).toString(); a.match(csv, /Hélice plegable/); a.match(csv, /Total conocido/); a.ok((await baja("materiales", "matcsv")).toString().split("\n").length > 18); a.match((await baja("documentos", "informe")).toString(), /No apto para volar/);
    const cfg = await baja("general", "exporta"), antes = await st(); await p.click('[data-a="reinicia"]'); a.equal((await st()).P.bateria, 11); await p.setInputFiles("#archivo", { name: "c.json", mimeType: "application/json", buffer: cfg }); await p.waitForFunction(() => Condor.estado().S.P.bateria === 15); a.deepEqual((await st()).P, antes.P);
    await p.setInputFiles("#archivo", { name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"tipo":"bysp-condor","P":{"b":"<img>","S":-4},"mat":{"acero4130":{"nombre":1}}}') }); await p.waitForFunction(() => Condor.estado().S.P.bateria === 11); a.equal((await st()).P.S, 18);
    a.deepEqual(err, []);
    // Móvil.
    const mv = await (await b.newContext({ ...devices["iPhone 13"] })).newPage(), er2 = []; mv.on("pageerror", (e) => er2.push(e.message)); await mv.goto(url + "#simulacion"); a.equal(await mv.getAttribute("#t-simulacion", "aria-selected"), "true"); for (const k of ["general", "energia", "presupuesto", "arquitectura"]) { await mv.tap(`[data-t="${k}"]`); a.equal(await mv.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "móvil " + k); } a.deepEqual(er2, []);
    // Sin WebGL2 la página sigue viva.
    const sin = await b.newPage(); await sin.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return t === "webgl2" ? null : o.call(this, t, ...r); }; }); await sin.goto(url); a.ok(await sin.isVisible("#sin3d")); a.match(await sin.textContent("#panel"), /Alcance/);
    console.log("Cóndor en navegador: correcto");
  } catch (e) { console.error(e); cod = 1; }
  await b.close(); s.close(); process.exit(cod);
});
