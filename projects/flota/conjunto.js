// Une el casco de projects/flota/cascos con los equipos ya colocados.
(function (root) {
  const nodo = typeof module === "object",
    E = nodo ? require("./equipos") : root.EquiposFlota,
    C = nodo ? require("../../core/componentes") : root.Componentes,
    A = nodo ? require("../../core/acabado") : root.Acabado;
  // Lee el .bin: cabecera JSON, vértices float32 y caras uint16.
  function leer(buffer, k) {
    const v = new DataView(buffer),
      n = v.getUint32(0, true),
      meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
    let o = 4 + n;
    const partes = meta.map(([nombre, tipo, color, nv, nf]) => {
      const p = Array.from({ length: nv }, () =>
        [0, 1, 2].map(() => {
          o += 4;
          return k * v.getFloat32(o - 4, true);
        }),
      );
      const f = Array.from({ length: nf }, () =>
        [0, 1, 2].map(() => {
          o += 2;
          return p[v.getUint16(o - 2, true)];
        }),
      );
      return { nombre, tipo, color, f };
    });
    if (o !== buffer.byteLength) throw Error("Casco incompleto");
    return partes;
  }
  // Parte triángulos por el plano n·p = c. Conserva la identidad de los vértices.
  function parte(f, n, c) {
    const d = (p) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - c,
      nuevos = new Map(),
      num = new Map(),
      id = (p) => (num.has(p) || num.set(p, num.size), num.get(p)),
      dentro = [],
      fuera = [];
    const corte = (p, q) => {
      const [a, b] = id(p) < id(q) ? [p, q] : [q, p],
        k = id(a) + "/" + id(b);
      if (!nuevos.has(k)) {
        const t = d(a) / (d(a) - d(b));
        nuevos.set(k, a.map((x, i) => x + t * (b[i] - x)));
      }
      return nuevos.get(k);
    };
    for (const t of f) {
      const s = t.map(d);
      if (s.every((x) => x <= 0)) dentro.push(t);
      else if (s.every((x) => x >= 0)) fuera.push(t);
      else
        for (const [lado, signo] of [
          [dentro, -1],
          [fuera, 1],
        ]) {
          const o = [];
          t.forEach((p, i) => {
            const q = t[(i + 1) % 3];
            if (s[i] * signo >= 0) o.push(p);
            if (s[i] * s[(i + 1) % 3] < 0) o.push(corte(p, q));
          });
          for (let i = 2; i < o.length; i++) lado.push([o[0], o[i - 1], o[i]]);
        }
    }
    return [dentro, fuera];
  }
  // Separa la cara interior del fuselaje, que no lleva calcas.
  function piel(r, f) {
    const { l, w, h, y = 0, z = 0, elipsoide } = r.cabina;
    const interior = [],
      exterior = [];
    for (const t of f) {
      const [a, b, c] = [0, 1, 2].map((i) => (t[0][i] + t[1][i] + t[2][i]) / 3 / r.k),
        q = (b - y) / l,
        R = Math.abs(q) >= 1 ? 0 : elipsoide ? Math.sqrt(1 - q * q) * (1 - 0.29 * q) : E.radio(q);
      const e = R && Math.hypot(a / (w * R), (c - z) / (h * R));
      (R && e < 1 - 1 / (Math.min(w, h) * R * r.k) ? interior : exterior).push(t);
    }
    return [interior, exterior];
  }
  // Reparte el casco en zonas solo para pintarlo. La pieza sigue siendo una.
  function zonas(id, r, f) {
    const { l, w } = r.cabina,
      grupos = new Map();
    if (id === "AE") return grupos.set("Chasis central", f);
    if (/^(X\d|Y3)$/.test(id)) {
      const n = +id[1],
        fase = n === 3 ? Math.PI / 2 : Math.PI / n;
      let resto = f;
      for (let j = 0; j < n; j++) {
        const a = fase + (2 * Math.PI * j) / n,
          u = [Math.cos(a), Math.sin(a), 0],
          apoyo = Math.hypot(w * u[0], l * u[1]);
        const [cuerpo, brazo] = parte(resto, u, 1.02 * apoyo * r.k);
        grupos.set("Brazo " + (j + 1), brazo);
        resto = cuerpo;
      }
      return grupos.set("Chasis central", resto);
    }
    const c = 1.25 * w * r.k,
      nombre = id === "DF" ? "Aro " : "Ala ",
      [a, izq] = parte(f, [1, 0, 0], c),
      [centro, der] = parte(a, [-1, 0, 0], c);
    if (izq.length) grupos.set(nombre + "izq.", izq).set(nombre + "der.", der);
    return grupos.set("Chasis central", centro);
  }
  function montar(id, buffer) {
    const r = E.calcular(id),
      casco = leer(buffer, r.k),
      items = [];
    for (const p of casco) {
      if (p.tipo === "movil") continue;
      const [dentro, fuera] = piel(r, p.f),
        g = p.tipo === "tapa" ? new Map([["Cubierta superior", fuera]]) : zonas(id, r, fuera);
      if (dentro.length) items.push({ id: "i" + p.tipo, label: "Interior", tipo: p.tipo, group: "Interior", color: "#7f8da0", f: dentro, explode: 0 });
      for (const [label, f] of g) items.push({ id: p.tipo + label, label, tipo: p.tipo, group: "Estructura", f, explode: 0 });
    }
    const vestidos = A.vestir({ code: id, items, parts: [], semiancho: r.cabina.w * r.k * 1.25 });
    const exterior = [
      ...vestidos.map((g) => ({ ...g, metal: true })),
      ...casco.filter((p) => p.tipo === "movil").map((p) => ({ tipo: "movil", f: p.f, color: C.color.rojo, metal: true, explode: 0 })),
    ];
    const equipos = r.lista.map((e, i) => ({
      ...e,
      i,
      solidos: C.colocar(C.construir(e, e.opciones), e).map((s) => ({
        ...s,
        color: e.origen === "estimacion" && !["Estructura"].includes(e.grupo) && !["helice", "aleta"].includes(e.forma) ? ambar(s.color) : s.color,
        explode: 0,
      })),
    }));
    return { r, exterior, equipos };
  }
  // Tiñe de ámbar y conserva el contraste entre partes.
  function ambar(c) {
    const m = [1, 3, 5].reduce((s, i) => s + parseInt(c.slice(i, i + 2), 16), 0) / 765,
      t = 0.55 + 0.5 * m;
    return "#" + [232, 162, 58].map((x) => Math.min(255, Math.round(x * t)).toString(16).padStart(2, "0")).join("");
  }
  // Agrupa equipos iguales para la lista.
  function resumen(r) {
    const m = new Map();
    r.lista.forEach((e, i) => {
      const k = e.ref === "SERVO" ? "SERVO" : e.ref + "|" + e.nombre;
      if (!m.has(k)) m.set(k, { ...e, nombre: E.catalogo[e.ref].nombre === e.nombre || e.ref === "SERVO" ? E.catalogo[e.ref].nombre : e.nombre, cantidad: 0, indices: [], usos: new Set() });
      const x = m.get(k);
      x.cantidad++;
      x.indices.push(i);
      if (e.nombre !== x.nombre) x.usos.add(e.nombre);
      if (e.origen === "estimacion") x.origen = "estimacion";
    });
    return [...m.values()];
  }
  const origen = { fabricante: "Ficha del fabricante", vendedor: "Ficha de vendedor", estimacion: "Estimación" };
  function csv(id) {
    const r = E.calcular(id);
    return (
      "\ufeff" +
      [
        ["Modelo", "Grupo", "Equipo", "Cantidad", "Ancho mm", "Fondo mm", "Alto mm", "Masa unitaria g", "Origen del dato", "Fuente", "Precio COP", "Nota"],
        ...resumen(r).map((e) => [
          id,
          e.grupo,
          e.nombre,
          e.cantidad,
          ...e.medidas.map((x) => String(+x.toFixed(1)).replace(".", ",")),
          e.gramos ? String(e.gramos).replace(".", ",") : "",
          origen[e.origen],
          e.fuente ?? "",
          "Por cotizar",
          [[...e.usos].join(", "), e.nota].filter(Boolean).join(". "),
        ]),
      ]
        .map((f) => f.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"))
        .join("\r\n")
    );
  }
  const api = { leer, montar, resumen, csv, origen };
  if (nodo) module.exports = api;
  else root.ConjuntoFlota = api;
})(typeof window === "undefined" ? globalThis : window);
