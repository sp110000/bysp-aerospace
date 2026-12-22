// Every route resolves a family through this registry. Only the approved artwork
// dialog can bypass it, and that dialog has no manufacturing or export actions.
(function (root, B, M) {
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
  function bench(project) {
    return check(B.design(project));
  }
  function staticModel(id, bytes = assets.get(id), scale = config(id)[0]) {
    if (types[id] || !bytes)
      throw Error("Fuente geométrica incorrecta para " + id);
    const d = M.read(id, bytes, scale * 0.006);
    d.parts = d.parts.filter((t) => !t.sample);
    d.items = d.parts.map((t) => ({ ...t, f: t.mesh, explode: 0 }));
    return check(d);
  }
  function resolve(id, db, current) {
    if (!types[id]) return staticModel(id);
    const i = find(id, db);
    if (i === db.i && current?.code === id) return current;
    return bench(db.projects[i] ?? template(id));
  }
  function paint(t, finish) {
    if (t.id === "buy" || ["Electrónica", "Interior"].includes(t.group))
      return t;
    const [, base, trim] = finish;
    const accent =
      t.group === "Cubierta" ||
      t.group === "Propulsión" ||
      ["04", "05"].includes(t.id);
    return { ...t, color: accent ? trim : base };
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
    staticModel,
    resolve,
    paint,
    count,
  };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./model.js").BSP : BSP,
  typeof module === "object" ? require("./modules.js").Modules : Modules,
);
