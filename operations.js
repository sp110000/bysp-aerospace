(function (root, Power) {
  "use strict";
  const header = "time_s,voltage_v,current_a,gps_fix,armed";
  function parse(csv) {
    if (typeof csv !== "string" || csv.length > 400000)
      throw Error("CSV inválido o superior a 400 kB.");
    const [labels, ...lines] = csv.trim().split(/\r?\n/);
    if (labels !== header || lines.length < 2 || lines.length > 10000)
      throw Error("Usa la cabecera indicada y entre 2 y 10 000 muestras.");
    let last = -1;
    return lines.map((line, i) => {
      const cells = line.split(",");
      const [t, v, a, gps, armed] = cells.map(Number);
      if (
        cells.length !== 5 ||
        cells.some((c) => !/^\d+(\.\d+)?$/.test(c) || !Number.isFinite(+c)) ||
        t <= last ||
        t > 1e9 ||
        v <= 0 ||
        v > 1000 ||
        a > 10000 ||
        !Number.isInteger(gps) ||
        gps > 8 ||
        ![0, 1].includes(armed)
      )
        throw Error(
          "Datos inválidos o tiempo no creciente en fila " + (i + 2) + ".",
        );
      last = t;
      return { t, v, a, gps, armed, w: v * a };
    });
  }
  function analyze(rows) {
    let wh = 0,
      mah = 0,
      minV = Infinity,
      maxA = 0,
      maxW = 0,
      noFix = 0,
      gaps = 0,
      covered = 0,
      armed = 0;
    rows.forEach((r, i) => {
      minV = Math.min(minV, r.v);
      maxA = Math.max(maxA, r.a);
      maxW = Math.max(maxW, r.w);
      if (r.gps < 3) noFix++;
      armed += r.armed;
      if (!i) return;
      const prev = rows[i - 1],
        dt = r.t - prev.t;
      if (dt > 2) {
        gaps++;
        return;
      }
      covered += dt;
      wh += ((prev.w + r.w) * dt) / 7200;
      mah += ((prev.a + r.a) * dt) / 7.2;
    });
    return {
      samples: rows.length,
      duration: rows.at(-1).t - rows[0].t,
      covered,
      minV,
      maxA,
      maxW,
      wh: covered ? wh : null,
      mah: covered ? mah : null,
      noFix,
      armed,
      gaps,
    };
  }
  function signature(p) {
    return JSON.stringify([Power.signature(p), p.reach ?? 84]);
  }
  function catalog(p, d) {
    return [
      ...d.parts.map((t) => ["P" + t.id, t.label, t.qty]),
      ...d.hardware.map(([name, qty], i) => ["C" + (i + 1), name, qty]),
    ].map(([code, name, count]) => ({ code, name, need: count * p.qty }));
  }
  const origins = ["Fabricación colombiana", "Compra nacional", "Importación"];
  const states = [
    "En revisión",
    "Disponible",
    "Instalado",
    "Cuarentena",
    "Retirado",
  ];
  const moves = [[1, 3, 4], [2, 3, 4], [0, 3, 4], [0, 4], []];
  const id = (v) =>
    typeof v === "string" && /^[A-Z0-9][A-Z0-9_.-]{0,39}$/.test(v);
  const iso = (v) =>
    typeof v === "string" &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString() === v;
  function checkEvent(e, previous) {
    return (
      e &&
      Object.keys(e).every((k) =>
        ["at", "state", "note", "unit"].includes(k),
      ) &&
      iso(e.at) &&
      typeof e.note === "string" &&
      !!e.note.trim() &&
      e.note.length <= 100 &&
      (e.state === 2 ? id(e.unit) : e.unit === "") &&
      (previous
        ? moves[previous.state].includes(e.state) && e.at >= previous.at
        : e.state === 0)
    );
  }
  function validate(list) {
    if (!Array.isArray(list) || list.length > 500) return false;
    const ids = new Set();
    let total = 0;
    return list.every((item) => {
      if (
        !item ||
        !Object.keys(item).every((k) =>
          [
            "serial",
            "lot",
            "origin",
            "code",
            "name",
            "design",
            "events",
          ].includes(k),
        ) ||
        !id(item.serial) ||
        ids.has(item.serial) ||
        !id(item.lot) ||
        !origins.includes(item.origin) ||
        !id(item.code) ||
        typeof item.name !== "string" ||
        !item.name.length ||
        item.name.length > 120 ||
        typeof item.design !== "string" ||
        !item.design.length ||
        item.design.length > 300 ||
        !Array.isArray(item.events) ||
        !item.events.length
      )
        return false;
      ids.add(item.serial);
      total += item.events.length;
      return (
        total <= 2000 &&
        item.events.every((e, i) => checkEvent(e, item.events[i - 1]))
      );
    });
  }
  function valid(ops) {
    if (ops === undefined) return true;
    if (
      !ops ||
      Array.isArray(ops) ||
      !Object.keys(ops).every((k) => ["items", "log"].includes(k)) ||
      !validate(ops.items)
    )
      return false;
    if (ops.log === undefined) return true;
    try {
      if (
        !ops.log ||
        !Object.keys(ops.log).every((k) => ["source", "csv"].includes(k)) ||
        typeof ops.log.source !== "string" ||
        ops.log.source.length > 180
      )
        return false;
      parse(ops.log.csv);
      return true;
    } catch {
      return false;
    }
  }
  function change(
    p,
    d,
    { serial, lot, origin, code, state = 0, note, unit = "" },
  ) {
    const items = p.ops?.items || [];
    const current = items.find((i) => i.serial === serial);
    const event = {
      state,
      at: new Date().toISOString(),
      note,
      unit: state === 2 ? unit : "",
    };
    let next;
    if (current) {
      if (code !== undefined) throw Error("Serie ya registrada.");
      if (state === 2 && current.design !== signature(p))
        throw Error("El diseño de origen es diferente.");
      next = items.map((i) =>
        i === current ? { ...i, events: [...i.events, event] } : i,
      );
    } else {
      if (code === undefined) throw Error("Serie desconocida.");
      const entry = catalog(p, d).find((t) => t.code === code);
      if (!entry) throw Error("Selecciona un componente del diseño.");
      next = [
        ...items,
        {
          serial,
          lot,
          origin,
          code,
          name: entry.name,
          design: signature(p),
          events: [event],
        },
      ];
    }
    if (!validate(next))
      throw Error(
        "Revisa serie, lote, unidad, nota y estado. Máximo 500 piezas y 2 000 movimientos.",
      );
    return next;
  }
  function stock(p, d) {
    const design = signature(p);
    return catalog(p, d).map((c) => {
      const items = (p.ops?.items || []).filter(
        (i) => i.design === design && i.code === c.code && i.name === c.name,
      );
      const count = (s) =>
        items.filter((i) => i.events.at(-1).state === s).length;
      const available = count(1),
        installed = count(2);
      return {
        ...c,
        available,
        installed,
        missing: Math.max(0, c.need - available - installed),
      };
    });
  }
  function csv(rows) {
    return (
      "\ufeff" +
      rows
        .map((row) =>
          row
            .map((v) => {
              let s = String(v).replace(/[\r\n\t]/g, " ");
              if (/^\s*[=+@-]/.test(s)) s = "'" + s;
              return '"' + s.replaceAll('"', '""') + '"';
            })
            .join(";"),
        )
        .join("\r\n")
    );
  }
  function files(p, d) {
    const out = {
      "operaciones/inventario.csv": csv([
        [
          "Código",
          "Componente",
          "Necesarios",
          "Disponibles",
          "Instalados",
          "Faltantes",
        ],
        ...stock(p, d).map((c) => [
          c.code,
          c.name,
          c.need,
          c.available,
          c.installed,
          c.missing,
        ]),
      ]),
    };
    if (p.ops?.items.length)
      out["operaciones/trazabilidad.csv"] = csv([
        [
          "Serie",
          "Lote",
          "Origen",
          "Código",
          "Componente",
          "Diseño",
          "Fecha UTC",
          "Estado",
          "Unidad",
          "Nota",
        ],
        ...p.ops.items.flatMap((i) =>
          i.events.map((e) => [
            i.serial,
            i.lot,
            i.origin,
            i.code,
            i.name,
            i.design,
            e.at,
            states[e.state],
            e.unit,
            e.note,
          ]),
        ),
      ]);
    if (p.ops?.log) {
      out["operaciones/telemetria.csv"] = p.ops.log.csv;
      out["operaciones/analisis.json"] = JSON.stringify(
        { source: p.ops.log.source, ...analyze(parse(p.ops.log.csv)) },
        null,
        2,
      );
    }
    return out;
  }
  root.Ops = {
    parse,
    analyze,
    header,
    signature,
    catalog,
    origins,
    states,
    moves,
    valid,
    change,
    stock,
    files,
  };
})(
  typeof module === "object" ? module.exports : window,
  typeof module === "object" ? require("./power.js").Power : window.Power,
);
