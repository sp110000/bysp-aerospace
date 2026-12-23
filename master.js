// Every route resolves a family through this registry. Only the approved artwork
// dialog can bypass it, and that dialog has no manufacturing or export actions.
(function (root, B, M, A) {
  const types = Object.fromEntries(
    Object.entries(B.families).map(([n, [, id]]) => [id, +n]),
  );
  const settings = new Map(),
    assets = new Map(),
    pending = new Map(),
    variants = new Map();
  const storage = "bysp.master19.";
  function get(key) {
    try {
      return JSON.parse(localStorage.getItem(storage + key));
    } catch {
      return null;
    }
  }
  function put(key, val) {
    try {
      localStorage.setItem(storage + key, JSON.stringify(val));
    } catch {}
  }
  function remember(project, index) {
    const id = B.families[project.n][1];
    variants.set(id, index);
    put(id, index);
  }
  function find(id, db) {
    const n = types[id],
      i = variants.get(id) ?? get(id);
    if (db.projects[db.i]?.n === n) return db.i;
    if (Number.isInteger(i) && db.projects[i]?.n === n) return i;
    return db.projects.findIndex((x) => x.n === n);
  }
  function template(id) {
    const n = types[id],
      [span, prop] = B.presets[n];
    return { ...B.defaults, n, span, prop, name: id + " · banco" };
  }
  function config(id) {
    const v = settings.get(id) || get("scale." + id);
    return Array.isArray(v) &&
      v.length === 3 &&
      v.every(
        (x, i) =>
          Number.isInteger(x) &&
          x >= [50, 60, 20][i] &&
          x <= [200, 600, 600][i],
      )
      ? v
      : [100, 220, 220];
  }
  function configure(id, values) {
    settings.set(id, values);
    put("scale." + id, values);
  }
  async function load(id) {
    if (types[id] || assets.has(id)) return;
    if (!pending.has(id))
      pending.set(
        id,
        fetch("./modules17/" + id + ".bin")
          .then((r) => {
            if (!r.ok) throw Error("Sin geometría para " + id);
            return r.arrayBuffer();
          })
          .then((b) => assets.set(id, b))
          .finally(() => pending.delete(id)),
      );
    await pending.get(id);
  }
  function check(d, beds) {
    const expected = new Map(d.parts.map((t) => [t.id, t.qty]));
    function match(items) {
      const remain = new Map(expected);
      for (const t of items) {
        if (!remain.get(t.id)) throw Error("Pieza imprevista " + t.id);
        remain.set(t.id, remain.get(t.id) - 1);
      }
      if ([...remain.values()].some((x) => x !== 0))
        throw Error("Faltan piezas de " + d.code);
    }
    match(d.items.filter((t) => t.id !== "buy"));
    if (beds) match(beds.flatMap((b) => b.list));
    return d;
  }
  // Open-bottom double skin. The longitudinal law matches Aero.fairing.
  function cowl(L, W, H, wall) {
    const faces = [];
    function tri(a, b, c, reverse) {
      if (a !== b && a !== c && b !== c)
        faces.push(reverse ? [a, c, b] : [a, b, c]);
    }
    function quad(a, b, c, d, reverse) {
      tri(a, b, c, reverse);
      tri(a, c, d, reverse);
    }
    function skin(offset) {
      const rows = [];
      for (let i = 0; i <= 48; i++) {
        const t = -Math.cos((Math.PI * i) / 48);
        const radius =
          t < -0.57
            ? Math.sqrt(Math.max(0, 1 - ((t + 0.57) / 0.43) ** 2))
            : t > 0.42
              ? Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.58) ** 2))
              : 1;
        const y = t * (L - offset);
        if (i === 0 || i === 48) rows.push(Array(33).fill([0, y, 0]));
        else
          rows.push(
            Array.from({ length: 33 }, (_, j) => [
              (W - offset) * radius * Math.cos((j * Math.PI) / 32),
              y,
              j === 0 || j === 32
                ? 0
                : (H - offset) * radius * Math.sin((j * Math.PI) / 32),
            ]),
          );
        if (i)
          for (let j = 0; j < 32; j++)
            quad(
              rows[i - 1][j],
              rows[i][j],
              rows[i][j + 1],
              rows[i - 1][j + 1],
              offset > 0,
            );
      }
      return rows
        .map((r) => r[0])
        .concat(
          rows
            .slice(1, -1)
            .reverse()
            .map((r) => r[32]),
        );
    }
    const a = skin(0),
      b = skin(wall);
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j], false);
    }
    return faces;
  }
  function bench(project) {
    const d = B.design(project),
      heli = project.n === 1,
      wing = B.isWing(project.n);
    const t = project.plate,
      angle = heli ? Math.atan2(11, 35) : 0;
    const center = heli ? -41 : 0;
    const z = heli
      ? 22 + (17 * 11) / 35
      : wing
        ? 2 * t
        : project.thick + t + 27.5;
    const dims = heli
      ? [16, 15 + t, 13, 1.8]
      : wing
        ? [40, 24, 29, 2]
        : [46, 23, 14.375, 2];
    const f = cowl(...dims),
      volume = B.vol(f);
    const grams =
      (volume * { PLA: 1.24, PETG: 1.27, ASA: 1.07 }[project.material]) / 1000;
    const part = {
      id: "C1",
      label: "Carenado dorsal · ajuste de banco",
      color: "#edf3fc",
      f,
      ...B.bounds(f),
      volume,
      grams,
      qty: 1,
    };
    d.parts.push(part);
    d.items.push({
      id: part.id,
      color: part.color,
      explode: 4,
      f: f.map((tri) =>
        tri.map(([x, y, h]) => [
          x,
          center + y * Math.cos(angle) - h * Math.sin(angle),
          z + y * Math.sin(angle) + h * Math.cos(angle),
        ]),
      ),
    });
    d.grams += grams;
    const [a, b, h] = part.size;
    if (
      h > project.height ||
      ![
        [a, b],
        [b, a],
      ].some(([x, y]) => x <= project.bed - 10 && y <= project.depth - 10)
    )
      d.errors.push("El carenado C1 excede la cama.");
    d.fit =
      "C1 · Prueba de encaje estática. Borde plano hacia la cama. Presentar sin carga sobre " +
      (heli
        ? "los bordes inclinados delanteros de los dos costados 01"
        : wing
          ? "las raíces de las semialas 02 y 03"
          : "los bordes laterales de la cubierta 05") +
      ". La fijación superficial está pendiente de ensayo. Retirar antes de energizar. No usar en vuelo.";
    return check(d);
  }
  function shape(id, values) {
    const valid = (v) =>
      Array.isArray(v) &&
      v.length === 4 &&
      v.every(
        (x, i) =>
          Number.isFinite(x) &&
          x >= [80, 80, 80, 0.1][i] &&
          x <= [120, 120, 120, 0.35][i],
      );
    if (values) {
      if (!valid(values)) throw Error("Parámetros fuera de rango");
      settings.set("form." + id, values);
      put("form." + id, values);
    }
    const v = settings.get("form." + id) || get("form." + id);
    return valid(v) ? v : [100, 100, 100, 0.2];
  }
  function parametric(id, bytes = assets.get(id), scale = config(id)[0]) {
    if (types[id] || !bytes)
      throw Error("Fuente geométrica incorrecta para " + id);
    const [x, y, z, gap] = shape(id),
      k = scale * 0.006;
    const d = M.read(id, bytes, k);
    d.parts = d.parts.filter((t) => !t.sample);
    const sy = id === "CX" ? -36 : -3;
    // End stops carry the lid. All replica inserts retain the original seat plane.
    const half = (7.3 * k * x) / 100 - gap;
    for (const t of d.parts) {
      if (t.group === "Interior") {
        const u = 22.8,
          v = 24.5;
        const profile = [
          [-v, -5.4],
          [v, -5.4],
          [v, 5.13],
          [u, 5.13],
          [u, -3.4],
          [-u, -3.4],
          [-u, 5.13],
          [-v, 5.13],
        ];
        t.mesh = B.extrude(profile, half * 2).map((tri) =>
          tri.map(([a, b, c]) => [
            c - half,
            ((sy + a) * k * y) / 100,
            (b * k * z) / 100,
          ]),
        );
        t.label = "Bandeja con apoyos de tapa";
      } else
        t.mesh = t.mesh.map((tri) =>
          tri.map(([a, b, c]) => [(a * x) / 100, (b * y) / 100, (c * z) / 100]),
        );
      t.f = M.orient(t.mesh);
      t.size = B.bounds(t.f).size;
    }
    d.parameters = { scale, width: x, length: y, height: z, clearance_mm: gap };
    d.items = d.parts.map((t) => ({ ...t, f: t.mesh, explode: 0 }));
    return check(d);
  }
  function resolve(id, db, current) {
    if (!types[id]) return parametric(id);
    const i = find(id, db);
    if (i === db.i && current?.code === id) return current;
    return bench(db.projects[i] ?? template(id));
  }
  function paint(t, finish) {
    if (t.id === "buy" || ["Electrónica", "Interior"].includes(t.group))
      return t;
    if (finish[4]) return A.pieza(t);
    const [, base, trim] = finish;
    const accent =
      t.group === "Cubierta" ||
      t.group === "Propulsión" ||
      ["04", "05"].includes(t.id);
    return { ...t, color: accent ? trim : base };
  }
  // Conjunto montado con su acabado, listo para el visor.
  function dress(d, finish) {
    return finish[4] ? A.vestir(d) : d.items.map((t) => paint(t, finish));
  }
  function count(d) {
    return d.parts.reduce((s, t) => s + t.qty, 0);
  }
  root.Master = {
    types,
    config,
    configure,
    load,
    remember,
    find,
    template,
    check,
    bench,
    parametric,
    shape,
    resolve,
    paint,
    dress,
    count,
  };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : BSP,
  typeof module === "object" ? require("./modules.js").Modules : Modules,
  typeof module === "object" ? require("./core/acabado.js") : Acabado,
);
