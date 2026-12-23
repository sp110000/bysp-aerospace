// Primer cálculo de un acelerómetro capacitivo y un giroscopio vibratorio MEMS.
// Fórmulas de libro para vigas empotradas-guiadas. Sin efectos parásitos,
// tensiones residuales ni electrónica. No sustituye elementos finitos.
(function (root) {
  const kB = 1.380649e-23,
    e0 = 8.8541878128e-12,
    g = 9.80665,
    { PI, sqrt } = Math;
  // Polisilicio: densidad y módulo de uso habitual. Espesor: Poly1 de PolyMUMPs.
  const silicio = { densidad: 2330, young: 160e9 };
  const positivos = (o) => {
    for (const [k, v] of Object.entries(o)) if (!(Number.isFinite(v) && v > 0)) throw Error("Valor no válido: " + k);
  };
  // Cuatro vigas empotradas-guiadas: k = 4 · E · t · w³ / L³.
  const muelle = (t, w, L) => (4 * silicio.young * t * w ** 3) / L ** 3;
  // Entradas en micras. q es el factor de calidad y T la temperatura en kelvin.
  function acelerometro({ masaX, masaY, espesor, viga, largo, dedos, solape, hueco, q, T = 300 }) {
    positivos({ masaX, masaY, espesor, viga, largo, dedos, solape, hueco, q, T });
    const u = 1e-6,
      t = espesor * u,
      m = silicio.densidad * masaX * masaY * u * u * t,
      k = muelle(t, viga * u, largo * u),
      w0 = sqrt(k / m),
      x = (m * g) / k,
      C0 = (dedos * e0 * t * solape * u) / (hueco * u);
    return {
      masa: m,
      rigidez: k,
      frecuencia: w0 / (2 * PI),
      nmPorG: x * 1e9,
      capacidad: C0,
      // Par diferencial con desplazamiento pequeño: ΔC = 2 · C0 · x / d.
      aFporG: ((2 * C0 * x) / (hueco * u)) * 1e18,
      ruido: (sqrt((4 * kB * T * w0) / (m * q)) / g) * 1e6,
      // Tope razonable: un tercio del hueco, antes del pegado electrostático.
      rango: (hueco * u) / 3 / x,
    };
  }
  function giroscopo({ masaX, masaY, espesor, viga, largo, amplitud, separacion, q, T = 300 }) {
    positivos({ masaX, masaY, espesor, viga, largo, amplitud, separacion, q, T });
    const u = 1e-6,
      t = espesor * u,
      m = silicio.densidad * masaX * masaY * u * u * t,
      wd = sqrt(muelle(t, viga * u, largo * u) / m),
      ws = wd + 2 * PI * separacion,
      X = amplitud * u,
      rad = PI / 180;
    return {
      masa: m,
      excitacion: wd / (2 * PI),
      lectura: ws / (2 * PI),
      // Coriolis: 2 · Ω · wd · X, filtrada por el modo de lectura.
      pmPorGrado: ((2 * rad * wd * X) / sqrt((ws * ws - wd * wd) ** 2 + ((wd * ws) / q) ** 2)) * 1e12,
      banda: 0.54 * separacion,
      ruido: (sqrt((4 * kB * T * ws) / (m * q)) / (2 * wd * X)) / rad,
    };
  }
  const api = { silicio, acelerometro, giroscopo };
  if (typeof module === "object") module.exports = api;
  else root.MEMS = api;
})(typeof window === "undefined" ? globalThis : window);
