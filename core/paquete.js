// Lector independiente del paquete exportado. No reutiliza export.js: abre el ZIP
// terminado y contrasta cada archivo con el inventario. Navegador y Node.
(function (root) {
  const texto = (b) => new TextDecoder("utf-8", { fatal: true }).decode(b);
  const tabla = Array.from({ length: 256 }, (_, x) => {
    for (let b = 0; b < 8; b++) x = (x >>> 1) ^ (x & 1 ? 0xedb88320 : 0);
    return x >>> 0;
  });
  function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = (c >>> 8) ^ tabla[(c ^ b[i]) & 255];
    return ~c >>> 0;
  }
  // ZIP sin compresión, que es lo que produce la plataforma.
  function leerZip(bytes) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let fin = bytes.length - 22;
    while (fin >= 0 && d.getUint32(fin, true) !== 0x06054b50) fin--;
    if (fin < 0) throw Error("ZIP sin directorio");
    const n = d.getUint16(fin + 10, true),
      archivos = new Map();
    let p = d.getUint32(fin + 16, true);
    for (let i = 0; i < n; i++) {
      if (d.getUint32(p, true) !== 0x02014b50)
        throw Error("Directorio ZIP dañado");
      const metodo = d.getUint16(p + 10, true),
        crc = d.getUint32(p + 16, true),
        guardado = d.getUint32(p + 20, true),
        real = d.getUint32(p + 24, true),
        largo = d.getUint16(p + 28, true),
        local = d.getUint32(p + 42, true);
      const nombre = texto(bytes.subarray(p + 46, p + 46 + largo));
      if (metodo !== 0 || guardado !== real)
        throw Error(nombre + ": compresión no admitida");
      if (/^\/|\\|(^|\/)\.\.(\/|$)/.test(nombre))
        throw Error("Ruta no permitida " + nombre);
      if (archivos.has(nombre)) throw Error("Archivo duplicado " + nombre);
      if (d.getUint32(local, true) !== 0x04034b50)
        throw Error(nombre + ": cabecera local dañada");
      const inicio =
        local +
        30 +
        d.getUint16(local + 26, true) +
        d.getUint16(local + 28, true);
      if (inicio + real > bytes.length) throw Error(nombre + ": truncado");
      const dato = bytes.subarray(inicio, inicio + real);
      if (crc32(dato) !== crc) throw Error(nombre + ": CRC incorrecto");
      archivos.set(nombre, dato);
      p += 46 + largo + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    }
    return archivos;
  }
  // Mide una malla y comprueba que cada arista tiene exactamente su opuesta.
  function medir(tri) {
    const ids = new Map(),
      aristas = new Map(),
      padre = [];
    const min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    let volumen = 0,
      degenerados = 0;
    const raiz = (i) => {
      while (padre[i] !== i) i = padre[i] = padre[padre[i]];
      return i;
    };
    for (const t of tri) {
      const k = t.map((p) => {
        for (let j = 0; j < 3; j++) {
          if (!Number.isFinite(p[j])) throw Error("coordenada no finita");
          if (p[j] < min[j]) min[j] = p[j];
          if (p[j] > max[j]) max[j] = p[j];
        }
        // + 0 unifica −0 y 0.
        const s = p[0] + 0 + "," + (p[1] + 0) + "," + (p[2] + 0);
        if (!ids.has(s)) {
          ids.set(s, padre.length);
          padre.push(padre.length);
        }
        return ids.get(s);
      });
      if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) degenerados++;
      const [a, b, c] = t;
      volumen +=
        (a[0] * (b[1] * c[2] - b[2] * c[1]) +
          a[1] * (b[2] * c[0] - b[0] * c[2]) +
          a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6;
      for (let j = 0; j < 3; j++) {
        const u = k[j],
          v = k[(j + 1) % 3];
        aristas.set(u + ">" + v, (aristas.get(u + ">" + v) || 0) + 1);
        padre[raiz(u)] = raiz(v);
      }
    }
    let abiertas = 0;
    for (const [s, n] of aristas) {
      const [u, v] = s.split(">");
      if (n !== 1 || aristas.get(v + ">" + u) !== 1) abiertas++;
    }
    return {
      triangulos: tri.length,
      min,
      size: max.map((x, i) => x - min[i]),
      volumen,
      abiertas,
      degenerados,
      cuerpos: new Set(padre.map((_, i) => raiz(i))).size,
    };
  }
  function leerSTL(b) {
    if (b.length < 84) throw Error("STL truncado");
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength),
      n = d.getUint32(80, true);
    if (!n || b.length !== 84 + 50 * n)
      throw Error("tamaño STL distinto de " + n + " triángulos");
    return Array.from({ length: n }, (_, i) =>
      [0, 1, 2].map((v) =>
        [0, 1, 2].map((c) =>
          d.getFloat32(84 + 50 * i + 12 + 12 * v + 4 * c, true),
        ),
      ),
    );
  }
  function leer3MF(b) {
    const xml = texto(leerZip(b).get("3D/3dmodel.model") ?? new Uint8Array());
    if (!/<model\b[^>]*\bunit="millimeter"/.test(xml))
      throw Error("3MF sin modelo en milímetros");
    const attr = (s, k) => s.match(new RegExp("\\b" + k + '="([^"]*)"'))?.[1];
    const objetos = new Map();
    for (const [, cab, cuerpo] of xml.matchAll(
      /<object\b([^>]*)>([\s\S]*?)<\/object>/g,
    )) {
      const v = [...cuerpo.matchAll(/<vertex\b([^>]*)\/>/g)].map(([, s]) =>
        ["x", "y", "z"].map((k) => Number(attr(s, k) ?? NaN)),
      );
      const tri = [...cuerpo.matchAll(/<triangle\b([^>]*)\/>/g)].map(([, s]) =>
        ["v1", "v2", "v3"].map((k) => {
          const p = v[attr(s, k)];
          if (!p) throw Error("3MF con índice fuera de rango");
          return p;
        }),
      );
      if (objetos.has(attr(cab, "id"))) throw Error("3MF con objeto repetido");
      objetos.set(attr(cab, "id"), { nombre: attr(cab, "name") ?? "", tri });
    }
    return [...xml.matchAll(/<item\b([^>]*)\/>/g)].map(([, s]) => {
      if (attr(s, "transform"))
        throw Error("3MF con transformación no admitida");
      const o = objetos.get(attr(s, "objectid"));
      if (!o) throw Error("3MF coloca un objeto inexistente");
      return o;
    });
  }
  function leerCSV(b) {
    const s = texto(b).replace(/^\ufeff/, "");
    return s
      .split(/\r\n/)
      .map((l) =>
        [...l.matchAll(/"((?:[^"]|"")*)"(?:;|$)/g)].map((m) =>
          m[1].replaceAll('""', '"'),
        ),
      );
  }
  const cerca = (a, b, tol) => Math.abs(a - b) <= tol;
  // esperado: { piezas: Map|objeto id→cantidad, cama:[x,y,z], camas }. Procede de la
  // definición maestra y detecta también un paquete incompleto pero coherente.
  function verificar(bytes, esperado = {}) {
    const errores = [],
      filas = [];
    const fallo = (m) => errores.push(m);
    const intento = (donde, f) => {
      try {
        return f();
      } catch (e) {
        fallo(donde + ": " + e.message);
      }
    };
    const fin = () => ({ ok: !errores.length, errores, piezas: filas, camas });
    let camas = 0;
    const z = intento("Paquete", () => leerZip(bytes));
    if (!z) return fin();
    for (const n of ["LEEME.txt", "componentes.csv", "proyecto.json"])
      if (!z.has(n)) fallo("Falta " + n);
    const csv =
      intento("componentes.csv", () => leerCSV(z.get("componentes.csv"))) ?? [];
    const lote = esperado.lote ?? 1;
    const inventario = new Map();
    for (const f of csv.filter((f) => f[0] === "Imprimir")) {
      const id = f[1].split(" ")[0];
      if (inventario.has(id)) fallo("Inventario repite " + id);
      inventario.set(id, Number(f[2]) / lote);
    }
    if (!inventario.size) fallo("Inventario sin piezas impresas");
    const cuadra = (nombre, conteo) => {
      for (const id of new Set([...inventario.keys(), ...conteo.keys()]))
        if ((conteo.get(id) || 0) !== (inventario.get(id) || 0))
          fallo(
            `${nombre}: ${id} aparece ${conteo.get(id) || 0} veces y el inventario pide ${inventario.get(id) || 0}`,
          );
    };
    if (esperado.piezas)
      cuadra("Definición maestra", new Map(Object.entries(esperado.piezas)));
    const proyecto = intento("proyecto.json", () =>
      JSON.parse(texto(z.get("proyecto.json"))),
    );
    const ficha = new Map((proyecto?.parts ?? []).map((t) => [t.id, t]));
    if (ficha.size)
      cuadra(
        "proyecto.json",
        new Map([...ficha].map(([id, t]) => [id, t.qty])),
      );
    const sano = (donde, m) => {
      if (m.abiertas)
        fallo(donde + ": malla abierta en " + m.abiertas + " aristas");
      if (m.degenerados)
        fallo(donde + ": " + m.degenerados + " triángulos degenerados");
      if (!(m.volumen > 0)) fallo(donde + ": volumen no positivo");
    };
    // Piezas individuales.
    const piezas = new Map(),
      conteoSTL = new Map();
    for (const [n, b] of z) {
      const m = n.match(/^piezas\/(.+)_(\d+)x\.stl$/);
      if (!m) {
        if (n.startsWith("piezas/")) fallo("Archivo no reconocido " + n);
        continue;
      }
      if (piezas.has(m[1])) fallo("Dos STL para " + m[1]);
      conteoSTL.set(m[1], Number(m[2]));
      const r = intento(n, () => medir(leerSTL(b)));
      if (!r) continue;
      sano(n, r);
      if (r.cuerpos !== 1) fallo(n + ": " + r.cuerpos + " cuerpos separados");
      if (r.min.some((x) => !cerca(x, 0, 1e-3)))
        fallo(n + ": no apoya en el origen");
      const t = ficha.get(m[1]);
      if (t?.size?.some((x, i) => !cerca(x, r.size[i], 0.01)))
        fallo(n + ": medidas distintas de proyecto.json");
      piezas.set(m[1], r);
      filas.push({ id: m[1], cantidad: Number(m[2]), archivo: n, ...r });
    }
    cuadra("STL individuales", conteoSTL);
    const objetos3MF = (n, b) =>
      (intento(n, () => leer3MF(b)) ?? []).flatMap((o) => {
        const id = o.nombre.split(" ")[0],
          m = intento(n + " " + id, () => medir(o.tri));
        if (!m) return [];
        sano(n + " " + id, m);
        const p = piezas.get(id);
        if (!p) fallo(n + ": objeto sin STL individual " + id);
        // Mismo sólido: número de caras, volumen y altura de impresión.
        else if (
          p.triangulos !== m.triangulos ||
          !cerca(p.volumen, m.volumen, Math.max(0.05, p.volumen * 1e-5))
        )
          fallo(n + ": " + id + " no coincide con su STL individual");
        return [{ id, m }];
      });
    const contar = (l) => {
      const c = new Map();
      for (const { id } of l) c.set(id, (c.get(id) || 0) + 1);
      return c;
    };
    // Camas. El STL de cada cama debe contener los mismos cuerpos que su 3MF.
    const enCamas = [];
    const nombres = new Set(
      [...z.keys()].flatMap(
        (n) => n.match(/^(camas\/cama_\d+)\.(stl|3mf)$/)?.[1] ?? [],
      ),
    );
    camas = nombres.size;
    if (esperado.camas && esperado.camas !== camas)
      fallo(`Hay ${camas} camas y se esperaban ${esperado.camas}`);
    for (const n of nombres) {
      if (!z.has(n + ".stl") || !z.has(n + ".3mf")) {
        fallo(n + ": falta uno de los formatos STL o 3MF");
        continue;
      }
      const lista = objetos3MF(n + ".3mf", z.get(n + ".3mf"));
      enCamas.push(...lista);
      const s = intento(n + ".stl", () => medir(leerSTL(z.get(n + ".stl"))));
      if (s) {
        sano(n + ".stl", s);
        const caras = lista.reduce((a, o) => a + o.m.triangulos, 0),
          vol = lista.reduce((a, o) => a + o.m.volumen, 0);
        if (
          s.cuerpos !== lista.length ||
          s.triangulos !== caras ||
          !cerca(s.volumen, vol, vol * 1e-5)
        )
          fallo(n + ": el STL y el 3MF no contienen las mismas piezas");
      }
      const caja = esperado.cama;
      lista.forEach(({ id, m }, i) => {
        if (!cerca(m.min[2], 0, 1e-3)) fallo(`${n}: ${id} no apoya en la cama`);
        if (
          caja &&
          m.size.some(
            (x, j) => m.min[j] < -1e-3 || m.min[j] + x > caja[j] + 1e-3,
          )
        )
          fallo(`${n}: ${id} sale del volumen de impresión`);
        for (const o of lista.slice(i + 1))
          if (
            [0, 1].every(
              (j) =>
                m.min[j] < o.m.min[j] + o.m.size[j] &&
                o.m.min[j] < m.min[j] + m.size[j],
            )
          )
            fallo(`${n}: ${id} y ${o.id} se solapan`);
      });
    }
    cuadra("Camas", contar(enCamas));
    if (z.has("Referencia/Ensamble.3mf"))
      cuadra(
        "Ensamble",
        contar(
          objetos3MF(
            "Referencia/Ensamble.3mf",
            z.get("Referencia/Ensamble.3mf"),
          ),
        ),
      );
    else if (esperado.ensamble) fallo("Falta Referencia/Ensamble.3mf");
    // Compras valoradas: cantidad × unitario y suma.
    if (z.has("Compras-COP.csv")) {
      const [cab, ...r] = intento("Compras-COP.csv", () =>
        leerCSV(z.get("Compras-COP.csv")),
      ) ?? [[]];
      const col = Object.fromEntries(cab.map((k, i) => [k, i]));
      const comprar = new Map(
        csv
          .filter((f) => f[0] === "Comprar")
          .map((f) => [f[1], Number(f[2]) / lote]),
      );
      let suma = 0,
        total,
        vistos = 0;
      for (const f of r) {
        const nombre = f[col["Artículo"]],
          sub = f[col["Subtotal COP"]];
        if (nombre === "Subtotal parcial") {
          total = Number(sub);
          continue;
        }
        vistos++;
        if (comprar.get(nombre) !== Number(f[col.Cantidad]))
          fallo(
            "Compras: cantidad de " + nombre + " distinta de componentes.csv",
          );
        if (sub !== "") {
          suma += Number(sub);
          if (
            Number(sub) !==
            Number(f[col.Cantidad]) * Number(f[col["Unitario COP"]])
          )
            fallo("Compras: subtotal incorrecto en " + nombre);
        }
      }
      if (vistos !== comprar.size)
        fallo("Compras: faltan artículos de componentes.csv");
      if (total !== suma) fallo("Compras: el subtotal parcial no suma");
    } else if (esperado.compras) fallo("Falta Compras-COP.csv");
    return fin();
  }
  const api = { leerZip, leerSTL, leer3MF, leerCSV, medir, verificar };
  if (typeof module === "object") module.exports = api;
  else root.Paquete = api;
})(typeof window === "undefined" ? globalThis : window);
