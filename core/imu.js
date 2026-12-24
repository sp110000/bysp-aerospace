// Lectura, calibración y ruido de una IMU, propia o comercial.
// Unidades: tiempo en µs, giro en °/s, aceleración en g y temperatura en °C.
(function (root) {
  const campos = ["t_us", "gx", "gy", "gz", "ax", "ay", "az", "temp"];
  const caras = { "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+Z": [0, 0, 1], "-Z": [0, 0, -1] };
  function lee(texto) {
    const l = texto.replace(/^\ufeff/, "").trim().split(/\r?\n/),
      cab = l[0].split(",").map((x) => x.trim());
    const falta = campos.slice(0, 7).filter((c) => !cab.includes(c));
    if (falta.length) throw Error("Faltan columnas: " + falta.join(", "));
    const filas = l.slice(1).map((r, i) => {
      const v = r.split(","),
        o = {};
      cab.forEach((c, j) => (o[c] = c === "etapa" ? (v[j] ?? "").trim() : +v[j]));
      if (campos.slice(0, 7).some((c) => v[cab.indexOf(c)]?.trim() === "" || !Number.isFinite(o[c]))) throw Error("Dato no válido en la línea " + (i + 2));
      if (i && o.t_us <= prev) throw Error("El tiempo no avanza en la línea " + (i + 2));
      prev = o.t_us;
      return o;
    });
    if (filas.length < 2) throw Error("Hacen falta al menos dos muestras");
    return filas;
  }
  let prev = 0;
  const media = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const prom = (f, c) => c.map((k) => media(f.map((r) => r[k])));
  // Sistema lineal por eliminación con pivote.
  function resuelve(A, b) {
    const n = b.length,
      M = A.map((f, i) => [...f, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      if (Math.abs(M[p][i]) < 1e-9) throw Error("Los datos no determinan la calibración");
      [M[i], M[p]] = [M[p], M[i]];
      for (let j = 0; j < n; j++)
        if (j !== i) {
          const f = M[j][i] / M[i][i];
          for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k];
        }
    }
    return M.map((f, i) => f[n] / f[i]);
  }
  // Mínimos cuadrados de real = C · medido + d, con todos los ejes cruzados.
  function ajusta(medido, real) {
    if (medido.length < 4) throw Error("Hacen falta más posiciones");
    const X = medido.map((m) => [...m, 1]),
      N = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => X.reduce((s, x) => s + x[i] * x[j], 0)));
    const f = [0, 1, 2].map((e) => resuelve(N, [0, 1, 2, 3].map((i) => X.reduce((s, x, k) => s + x[i] * real[k][e], 0))));
    return { matriz: f.map((x) => x.slice(0, 3)), desplazamiento: f.map((x) => x[3]) };
  }
  const aplica = (c, v) => c.matriz.map((f, i) => f[0] * v[0] + f[1] * v[1] + f[2] * v[2] + c.desplazamiento[i]);
  const rms = (e) => Math.sqrt(media(e.flat().map((x) => x * x)));
  // Etapas del registro: +X … -Z en reposo y "wx=90" para giros conocidos.
  function calibra(filas) {
    const g = new Map();
    for (const r of filas) if (r.etapa) g.set(r.etapa, [...(g.get(r.etapa) ?? []), r]);
    const falta = Object.keys(caras).filter((k) => !g.has(k));
    if (falta.length) throw Error("Faltan posiciones: " + falta.join(", "));
    const A = Object.keys(caras).map((k) => prom(g.get(k), ["ax", "ay", "az"])),
      real = Object.values(caras),
      acel = ajusta(A, real);
    acel.residuo = rms(A.map((m, i) => aplica(acel, m).map((x, j) => x - real[i][j])));
    acel.sinCorregir = rms(A.map((m, i) => m.map((x, j) => x - real[i][j])));
    const quieto = Object.keys(caras).flatMap((k) => g.get(k)),
      sesgo = prom(quieto, ["gx", "gy", "gz"]),
      giro = { sesgo };
    const vueltas = [...g].flatMap(([k, f]) => {
      const m = /^w([xyz])=(-?\d+(?:\.\d+)?)$/.exec(k);
      return m ? [{ f, w: [0, 1, 2].map((i) => ("xyz"[i] === m[1] ? +m[2] : 0)) }] : [];
    });
    if (vueltas.length) {
      const m = [sesgo, ...vueltas.map((v) => prom(v.f, ["gx", "gy", "gz"]))],
        w = [[0, 0, 0], ...vueltas.map((v) => v.w)];
      Object.assign(giro, ajusta(m, w));
      giro.residuo = rms(m.map((x, i) => aplica(giro, x).map((y, j) => y - w[i][j])));
    }
    return { formato: "toysco-imu-cal-1", acel, giro };
  }
  // Desviación de Allan con solape. Datos en reposo a intervalo constante.
  function allan(x, dt) {
    const N = x.length,
      s = new Float64Array(N + 1);
    if (N < 64) throw Error("Hacen falta al menos 64 muestras");
    for (let i = 0; i < N; i++) s[i + 1] = s[i] + x[i] * dt;
    const o = [];
    let ult = 0;
    for (let e = 0; ; e++) {
      const m = Math.round(2 ** (e / 3));
      if (m > (N - 1) / 4) break;
      if (m === ult) continue;
      ult = m;
      let a = 0,
        n = 0;
      for (let i = 0; i + 2 * m <= N; i++, n++) a += (s[i + 2 * m] - 2 * s[i + m] + s[i]) ** 2;
      o.push([m * dt, Math.sqrt(a / (2 * n)) / (m * dt)]);
    }
    return o;
  }
  // Densidad de ruido blanco e inestabilidad de sesgo leídas de la curva.
  function ruido(curva) {
    const min = curva.reduce((a, b) => (b[1] < a[1] ? b : a)),
      blanco = curva.filter((p) => p[0] <= min[0] / 5),
      usa = blanco.length ? blanco : curva.slice(0, 1);
    return {
      densidad: Math.exp(media(usa.map(([t, a]) => Math.log(a * Math.sqrt(t))))),
      inestabilidad: min[1] / 0.664,
      tau: min[0],
      // Si el mínimo está al final, el registro es corto para verla.
      suficiente: min !== curva.at(-1),
    };
  }
  const periodo = (filas) => {
    const d = filas.slice(1).map((r, i) => r.t_us - filas[i].t_us),
      dt = media(d);
    if (d.some((x) => Math.abs(x - dt) > 0.2 * dt)) throw Error("El intervalo entre muestras no es constante");
    return dt * 1e-6;
  };
  // Trama propia de 40 bytes, igual para una placa comercial o un sensor Toysco.
  function crc(b, n) {
    let c = 0xffff;
    for (let i = 0; i < n; i++) {
      c ^= b[i] << 8;
      for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
    }
    return c;
  }
  function codifica({ sensor = 1, serie, t_us, giro, acel, temp, estado = 0 }) {
    const b = new Uint8Array(40),
      v = new DataView(b.buffer);
    b.set([0xb5, 0x1d, 1, sensor]);
    v.setUint16(4, serie & 0xffff, true);
    v.setUint32(6, t_us >>> 0, true);
    giro.forEach((x, i) => v.setInt32(10 + 4 * i, Math.round(x * 1e6), true));
    acel.forEach((x, i) => v.setInt32(22 + 4 * i, Math.round(x * 1e6), true));
    v.setInt16(34, Math.round(temp * 100), true);
    v.setUint16(36, estado, true);
    v.setUint16(38, crc(b, 38), true);
    return b;
  }
  function decodifica(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (b.length !== 40 || b[0] !== 0xb5 || b[1] !== 0x1d) throw Error("No es una trama Toysco");
    if (b[2] !== 1) throw Error("Versión de trama desconocida");
    if (v.getUint16(38, true) !== crc(b, 38)) throw Error("Suma de control incorrecta");
    const tres = (o) => [0, 1, 2].map((i) => v.getInt32(o + 4 * i, true) / 1e6);
    return { sensor: b[3], serie: v.getUint16(4, true), t_us: v.getUint32(6, true), giro: tres(10), acel: tres(22), temp: v.getInt16(34, true) / 100, estado: v.getUint16(36, true) };
  }
  // Registro sintético con errores conocidos. Solo para probar la herramienta.
  function ejemplo(semilla = 7) {
    let s = semilla;
    const azar = () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) + 0.5) / 0x80000000,
      gauss = () => Math.sqrt(-2 * Math.log(azar())) * Math.cos(2 * Math.PI * azar()),
      filas = [];
    let t = 0;
    const mete = (etapa, a, w, n) => {
      for (let i = 0; i < n; i++)
        filas.push(
          [
            (t += 5000),
            ...[0.42, -0.31, 0.18].map((b, j) => (b + 1.004 * w[j] + 0.03 * gauss()).toFixed(5)),
            ...[0.021, -0.014, 0.032].map((b, j) => (b + [1.006, 0.995, 1.011][j] * a[j] + 0.004 * a[(j + 1) % 3] + 0.001 * gauss()).toFixed(6)),
            25,
            etapa,
          ].join(","),
        );
    };
    for (const [k, a] of Object.entries(caras)) mete(k, a, [0, 0, 0], 400);
    for (const [k, w] of [["wx=90", [90, 0, 0]], ["wy=90", [0, 90, 0]], ["wz=90", [0, 0, 90]]]) mete(k, [0, 0, 1], w, 400);
    return campos.join(",") + ",etapa\n" + filas.join("\n") + "\n";
  }
  const api = { campos, caras, lee, calibra, aplica, allan, ruido, periodo, codifica, decodifica, ejemplo };
  if (typeof module === "object") module.exports = api;
  else root.IMU = api;
})(typeof window === "undefined" ? globalThis : window);
