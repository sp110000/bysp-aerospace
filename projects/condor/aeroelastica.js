// Flameo, divergencia e inversión de alerón del ala. SI.
// Viga recta con flexión y torsión (Rayleigh-Ritz) y aerodinámica no estacionaria de
// Theodorsen por franjas, con la función de Jones. Raíces complejas exactas del sistema (método p).
// El alerón entra como un giro rígido por semiala, con su masa, su contrapeso y la rigidez del mando.
// No es un modelo de avión completo: no incluye holguras ni flameo de cola o de tubo de cola.
(function (root) {
  const nodo = typeof module === "object",
    C = nodo ? require("./calculo") : root.CalculoCondor, G3 = nodo ? require("./geometria") : root.GeometriaCondor,
    M = nodo ? require("./materiales") : root.MaterialesCondor, R = nodo ? require("./registro") : root.RegistroCondor;
  const PI = Math.PI, X1 = 0.3; // alma al 30 % de la cuerda
  // ---- Complejos ----
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, res = (a, b) => [a[0] - b[0], a[1] - b[1]], abs = (a) => Math.hypot(a[0], a[1]);
  // C(s) de R. T. Jones, s = p·b/U.
  const jones = (s) => { const s2 = mul(s, s); return div([0.5 * s2[0] + 0.2808 * s[0] + 0.01365, 0.5 * s2[1] + 0.2808 * s[1]], [s2[0] + 0.3455 * s[0] + 0.01365, s2[1] + 0.3455 * s[1]]); };
  // Coeficientes de Theodorsen (NACA TR 496) con la charnela en c semicuerdas desde el centro.
  function theodorsen(c, a) {
    const r = Math.sqrt(1 - c * c), k = Math.acos(c), T1 = -(r * (2 + c * c)) / 3 + c * k, T3 = -(0.125 + c * c) * k * k + 0.25 * c * r * k * (7 + 2 * c * c) - 0.125 * (1 - c * c) * (5 * c * c + 4), T4 = -k + c * r, T5 = -(1 - c * c) - k * k + 2 * c * r * k, T7 = -(0.125 + c * c) * k + 0.125 * c * r * (7 + 2 * c * c), T8 = -(r * (2 * c * c + 1)) / 3 + c * k, T9 = 0.5 * (r ** 3 / 3 + a * T4), T10 = r + k, T11 = k * (1 - 2 * c) + r * (2 - c), T12 = r * (2 + c) - k * (2 * c + 1), T13 = 0.5 * (-T7 - (c - a) * T1);
    return { T1, T3, T4, T5, T7, T8, T9, T10, T11, T12, T13 };
  }
  function det(A) {
    const n = A.length; let d = [1, 0];
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (abs(A[r][i]) > abs(A[p][i])) p = r;
      if (p !== i) { [A[i], A[p]] = [A[p], A[i]]; d = [-d[0], -d[1]]; }
      d = mul(d, A[i][i]);
      for (let r = i + 1; r < n; r++) { const f = div(A[r][i], A[i][i]); for (let c = i + 1; c < n; c++) A[r][c] = res(A[r][c], mul(f, A[i][c])); }
    }
    return d;
  }
  // Autovalores de K x = λ M x, simétricas pequeñas: Cholesky y Jacobi.
  function modos(K, Ma) {
    const n = K.length, L = K.map((f) => f.map(() => 0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = Ma[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
    const baja = (B) => { const Y = B.map((f) => [...f]); for (let c = 0; c < n; c++) for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) Y[i][c] -= L[i][k] * Y[k][c]; Y[i][c] /= L[i][i]; } return Y; }, tr = (B) => B[0].map((_, j) => B.map((f) => f[j]));
    const A = tr(baja(tr(baja(K)))), V = K.map((f, i) => f.map((_, j) => +(i === j)));
    for (let v = 0; v < 60; v++) {
      let o = 0, t = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) i === j ? (t += A[i][i] ** 2) : (o += A[i][j] ** 2); if (o < 1e-26 * t) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const h = (A[q][q] - A[p][p]) / (2 * A[p][q]), z = Math.sign(h || 1) / (Math.abs(h) + Math.sqrt(h * h + 1)), c = 1 / Math.sqrt(z * z + 1), s = z * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
    }
    return A.map((_, j) => { const x = V.map((f) => f[j]); for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k][i] * x[k]; x[i] /= L[i][i]; } return { w2: Math.max(0, A[j][j]), x }; }).sort((a, b) => a.w2 - b.w2);
  }

  // ---- Problema general: s(y) entrega {EI, GJ, m, S, I, b, a} ----
  // S: masa por brazo del CG al eje elástico, positivo si el CG queda detrás. a: eje elástico en semicuerdas desde el centro.
  function sistema(L, s, { borde = "empotrada", masaCentro = 0, inerciaCentro = 0, nh = 7, na = 6, franjas = 60, mando = null } = {}) {
    const fh = [], fa = [];
    if (borde === "simetrica") fh.push([() => 1, () => 0]); if (borde === "antisimetrica") fh.push([(e) => e, () => 0]);
    // Polinomios de Legendre desplazados, multiplicados por η² o η para cumplir el empotramiento.
    const leg = (n, x) => { let a = 1, b = x; if (!n) return 1; for (let k = 1; k < n; k++) [a, b] = [b, ((2 * k + 1) * x * b - k * a) / (k + 1)]; return b; }, dl = (n, x) => { let d0 = 0, d1 = 1, a = 1, b = x; if (!n) return 0; for (let k = 1; k < n; k++) { const c = ((2 * k + 1) * x * b - k * a) / (k + 1), d = ((2 * k + 1) * (b + x * d1) - k * d0) / (k + 1); a = b; b = c; d0 = d1; d1 = d; } return d1; }, d2 = (n, x) => { const h = 1e-4; return (dl(n, x + h) - dl(n, x - h)) / (2 * h); };
    for (let n = 0; n < nh; n++) fh.push([(e) => e * e * leg(n, 2 * e - 1), (e) => (2 * leg(n, 2 * e - 1) + 8 * e * dl(n, 2 * e - 1) + 4 * e * e * d2(n, 2 * e - 1)) / L ** 2]);
    for (let n = 0; n < na; n++) fa.push([(e) => e * leg(n, 2 * e - 1), (e) => (leg(n, 2 * e - 1) + 2 * e * dl(n, 2 * e - 1)) / L]);
    const N = fh.length + na + (mando ? 1 : 0), Hn = fh.length, K = Array.from({ length: N }, () => Array(N).fill(0)), Ma = K.map((f) => [...f]), fr = [], dy = L / franjas;
    // Gauss de dos puntos en cada franja.
    for (let i = 0; i < franjas; i++) for (const g of [-1, 1]) {
      const e = (i + 0.5 + g / (2 * Math.sqrt(3))) / franjas, q = s(e * L), w = dy / 2, z0 = mando ? [0] : [], h = [...fh.map((f) => f[0](e)), ...fa.map(() => 0), ...z0], al = [...fh.map(() => 0), ...fa.map((f) => f[0](e)), ...z0], be = h.map((_, k) => (mando && k === N - 1 && q.ab ? 1 : 0)), B0 = q.ab || { S: 0, I: 0, Ia: 0 }, h2 = fh.map((f) => f[1](e)), a1 = fa.map((f) => f[1](e));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        Ma[r][c] += w * (q.m * h[r] * h[c] + q.S * (h[r] * al[c] + al[r] * h[c]) + q.I * al[r] * al[c] + B0.S * (h[r] * be[c] + be[r] * h[c]) + B0.Ia * (al[r] * be[c] + be[r] * al[c]) + B0.I * be[r] * be[c]);
        if (r < Hn && c < Hn) K[r][c] += w * q.EI * h2[r] * h2[c]; if (r >= Hn && c >= Hn && r < Hn + na && c < Hn + na) K[r][c] += w * q.GJ * a1[r - Hn] * a1[c - Hn];
      }
      fr.push({ w, h, al, be, b: q.b, a: q.a, y: e * L, ...(mando && q.ab ? { T: theodorsen(q.ab.c, q.a), c: q.ab.c } : {}) });
    }
    if (borde === "simetrica") Ma[0][0] += masaCentro / 2; if (borde === "antisimetrica") Ma[0][0] += inerciaCentro / 2 / L ** 2;
    let Ib = 0; if (mando) { Ib = Ma[N - 1][N - 1]; K[N - 1][N - 1] = Ib * (2 * PI * mando.f) ** 2; }
    const mo = modos(K, Ma), rig = borde === "empotrada" ? 0 : 1, nm = Math.min(mando ? 10 : 9, N), base = mo.slice(0, nm);
    for (const f of fr) { f.H = base.map((q) => q.x.reduce((t, x, i) => t + x * f.h[i], 0)); f.A = base.map((q) => q.x.reduce((t, x, i) => t + x * f.al[i], 0)); if (f.T) f.B = base.map((q) => q.x.reduce((t, x, i) => t + x * f.be[i], 0)); }
    return { Ib, w2: base.map((q) => q.w2), frec: mo.slice(rig).map((q) => Math.sqrt(q.w2) / (2 * PI)), torsion: mo.map((q) => { const t = (z) => z.reduce((u, x) => u + x, 0), v = fr.map((f) => [q.x.reduce((u, x, i) => u + x * f.h[i], 0) ** 2, (f.b * q.x.reduce((u, x, i) => u + x * f.al[i], 0)) ** 2]); return t(v.map((z) => z[1])) / t(v.map((z) => z[0] + z[1])); }).slice(rig), fr, rig, n: nm };
  }

  // F(p) q = 0 a una velocidad verdadera U y densidad rho.
  function matriz(Q, p, U, rho) {
    const n = Q.n, F = Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0])), p2 = mul(p, p);
    for (let i = 0; i < n; i++) F[i][i] = [p2[0] + Q.w2[i], p2[1]];
    for (const { w, H, A, B, T, c, b, a } of Q.fr) {
      const k = PI * rho * b * b * w, cc = jones([(p[0] * b) / U, (p[1] * b) / U]), kc = 2 * PI * rho * U * b * w, kr = kc * cc[0], ki = kc * cc[1];
      for (let i = 0; i < n; i++) {
        const iz = H[i] - b * (a + 0.5) * A[i];
        for (let j = 0; j < n; j++) {
          const c2 = k * (H[i] * (H[j] - b * a * A[j]) - A[i] * (b * a * H[j] - b * b * (0.125 + a * a) * A[j])), c1 = k * U * (H[i] * A[j] + A[i] * b * (0.5 - a) * A[j]),
            v = H[j] + b * (0.5 - a) * A[j], r0 = iz * (p[0] * v + U * A[j]), r1 = iz * p[1] * v, f = F[i][j];
          f[0] += c2 * p2[0] + c1 * p[0] + kr * r0 - ki * r1; f[1] += c2 * p2[1] + c1 * p[1] + kr * r1 + ki * r0;
          if (!T) continue;
          // Alerón: términos no circulatorios, sus recíprocos y la circulación que él crea y siente.
          const d = rho * b * b * w, vb = (T.T11 * b * B[j]) / (2 * PI), xb = (T.T10 * U * B[j]) / PI, zb = (b * T.T12 * B[i]) / (2 * PI), z = iz + zb;
          const k2 = d * (-T.T1 * b * (H[i] * B[j] + B[i] * H[j]) + 2 * T.T13 * b * b * (A[i] * B[j] + B[i] * A[j]) - (T.T3 / PI) * b * b * B[i] * B[j]),
            k1 = d * U * (-T.T4 * H[i] * B[j] + (T.T1 - T.T8 - (c - a) * T.T4 + T.T11 / 2) * b * A[i] * B[j] + (-2 * T.T9 - T.T1 + T.T4 * (a - 0.5)) * b * B[i] * A[j] - ((T.T4 * T.T11) / (2 * PI)) * b * B[i] * B[j]),
            k0 = d * U * U * ((T.T4 + T.T10) * A[i] * B[j] + ((T.T5 - T.T4 * T.T10) / PI) * B[i] * B[j]);
          const q0 = z * (p[0] * vb + xb) + zb * (p[0] * v + U * A[j]), q1 = z * p[1] * vb + zb * p[1] * v;
          f[0] += k2 * p2[0] + k1 * p[0] + k0 + kr * q0 - ki * q1; f[1] += k2 * p2[1] + k1 * p[1] + kr * q1 + ki * q0;
        }
      }
    }
    return F;
  }
  // Raíces oscilantes inestables: vueltas de det F alrededor de un contorno del semiplano derecho (principio del argumento).
  // Cuenta sin seguir modos, así que no puede perder ninguno entre f0 y f1 Hz.
  function inestables(Q, rho, U, f0 = 0.1, f1 = 90) {
    const w0 = f0 * 2 * PI, w1 = f1 * 2 * PI, s1 = 300, f = (z) => det(matriz(Q, z, U, rho)); let giro = 0;
    const tramo = (a, b, n, geo) => {
      const en = (t) => (geo ? [0, a[1] * (b[1] / a[1]) ** t] : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      const va = (t0, z0, t1, z1, k) => { const d = div(z1, z0), g = Math.atan2(d[1], d[0]); if ((Math.abs(g) < 0.8 && abs(d) < 6 && abs(d) > 1 / 6) || k > 16) { giro += g; return; } const t = (t0 + t1) / 2, z = f(en(t)); va(t0, z0, t, z, k + 1); va(t, z, t1, z1, k + 1); };
      let z0 = f(en(0)); for (let i = 1; i <= n; i++) { const z1 = f(en(i / n)); va((i - 1) / n, z0, i / n, z1, 0); z0 = z1; }
    };
    tramo([0, w1], [0, w0], 80, true); tramo([0, w0], [s1, w0], 12); tramo([s1, w0], [s1, w1], 12); tramo([s1, w1], [0, w1], 12);
    return Math.round(giro / (2 * PI));
  }
  // Primera velocidad con alguna raíz inestable, hasta U1.
  function inicio(Q, rho, U1, pasos = 24) {
    let a = 0; for (let i = 1; i <= pasos; i++) {
      let u = (U1 * i) / pasos; if (inestables(Q, rho, u) > 0) {
        for (let k = 0; k < 7; k++) { const m = (a + u) / 2; inestables(Q, rho, m) > 0 ? (u = m) : (a = m); }
        let me = null; for (let k = 0; k <= 600; k++) { const w = 0.6 * (900) ** (k / 600), v = abs(det(matriz(Q, [0, w], u, rho))) / (1 + w * w) ** 2; (me ||= []).push([w, v]); }
        // Frecuencia: mínimo local más profundo de |det| en el eje imaginario.
        let f = null, pr = 0; for (let k = 2; k < me.length - 2; k++) if (me[k][1] < me[k - 1][1] && me[k][1] < me[k + 1][1]) { const h = Math.sqrt(me[k - 2][1] * me[k + 2][1]) / me[k][1]; if (h > pr) { pr = h; f = me[k][0] / (2 * PI); } }
        return { U: u, f };
      }
      a = u;
    }
    return null;
  }
  // Sigue cada modo elástico al subir la velocidad. Muller sobre el determinante, sin las raíces ya halladas.
  function curvas(Q, rho, U1, { pasos = 60, modos: nm = 5 } = {}) {
    const vs = Array.from({ length: pasos }, (_, i) => (U1 * (i + 1)) / pasos), l = Array.from({ length: nm }, (_, i) => ({ modo: i + 1, p: [], ant: null, pre: [0, Math.sqrt(Q.w2[i + Q.rig])] }));
    for (const U of vs) {
      const hechas = [];
      for (const q of l) {
        if (q.perdido) continue;
        const f = (z) => { let d = det(matriz(Q, z, U, rho)); for (const h of hechas) { d = div(d, res(z, h)); d = div(d, res(z, [h[0], -h[1]])); } return d; };
        const pr = q.ant ? [2 * q.pre[0] - q.ant[0], 2 * q.pre[1] - q.ant[1]] : q.pre, e = Math.max(0.02, abs(pr) * 1e-3); let a = [pr[0] - e, pr[1]], b = [pr[0], pr[1] + e], c = pr, fa = f(a), fb = f(b), fc = f(c), bien = false;
        for (let i = 0; i < 40; i++) {
          const h1 = res(b, a), h2 = res(c, b), d1 = div(res(fb, fa), h1), d2 = div(res(fc, fb), h2), A = div(res(d2, d1), [h1[0] + h2[0], h1[1] + h2[1]]), B = (() => { const t = mul(A, h2); return [t[0] + d2[0], t[1] + d2[1]]; })();
          let D = res(mul(B, B), mul([4 * A[0], 4 * A[1]], fc)); const m = Math.sqrt(abs(D)), t = Math.atan2(D[1], D[0]) / 2; D = [m * Math.cos(t), m * Math.sin(t)]; const s1 = [B[0] + D[0], B[1] + D[1]], s2 = res(B, D), dz = div([-2 * fc[0], -2 * fc[1]], abs(s1) > abs(s2) ? s1 : s2);
          [a, b, fa, fb] = [b, c, fb, fc]; c = [c[0] + dz[0], c[1] + dz[1]]; if (!Number.isFinite(c[0] + c[1])) break; if (abs(dz) < 1e-7 * Math.max(1, abs(c))) { bien = true; break; } fc = f(c); if (abs(fc) === 0) { bien = true; break; }
        }
        if (!bien) { q.perdido = U; continue; }
        c = [c[0], Math.abs(c[1])]; if (c[1] < 1e-3) { q.perdido = U; continue; } // deja de oscilar
        hechas.push(c); q.ant = q.p.length ? q.pre : null; q.pre = c; q.p.push({ U, g: -c[0] / abs(c), f: c[1] / (2 * PI) });
      }
    }
    let flameo = null; for (const q of l) for (let i = 1; i < q.p.length; i++) if (q.p[i].g < 0 && q.p[i - 1].g >= 0) { const [x, y] = [q.p[i - 1], q.p[i]], t = x.g / (x.g - y.g), U = x.U + t * (y.U - x.U); if (!flameo || U < flameo.U) flameo = { U, f: x.f + t * (y.f - x.f), modo: q.modo }; break; }
    return { modos: l, flameo };
  }
  // Divergencia: primera presión dinámica con det(K − q·S) = 0 en torsión pura.
  function estatica(L, s, datosAl) {
    const N = 200, d = L / N, e = Array.from({ length: N }, (_, i) => { const y = (i + 0.5) * d, q = s(y); return { y, c: 2 * q.b, br: q.b * (q.a + 0.5), GJ: q.GJ }; });
    // Disparo desde la raíz: θ(0)=0, T(0)=1; divergencia cuando T(L)=0. Lineal en la fuente del alerón.
    const tira = (qd, T0, del) => { let th = 0, T = T0, rol = 0; for (const x of e) { th += (T / x.GJ) * d / 2; const al = datosAl && x.y > datosAl.y0 && x.y < datosAl.y1 ? del : 0, cl = 2 * PI * th + (al ? datosAl.cl * al : 0); T -= qd * x.c * (x.br * cl + (al ? datosAl.cm * al * x.c : 0)) * d; th += (T / x.GJ) * d / 2; rol += qd * x.c * cl * x.y * d; } return { T, rol }; };
    const cero = (f, lim) => { let a = lim / 400, fa = f(a); for (let q = a * 2; q <= lim; q += lim / 400) { const fb = f(q); if (fa * fb < 0) { let x = a, y = q; for (let i = 0; i < 50; i++) { const m = (x + y) / 2; f(m) * fa > 0 ? (x = m) : (y = m); } return (x + y) / 2; } a = q; fa = fb; } return null; };
    const lim = 60000, qD = cero((q) => tira(q, 1, 0).T, lim);
    // Inversión: par en la raíz tal que T(L)=0 con el alerón, y el alabeo se anula.
    const efic = (q) => { const u = tira(q, 1, 0), v = tira(q, 0, 1), k = -v.T / u.T; return (v.rol + k * u.rol) / q; }, e0 = datosAl ? efic(1e-3) : 0, lq = Math.min(lim, (qD ?? lim) * 0.995), qR = datosAl ? cero((q) => efic(q), lq) : null;
    return { qD, qR, eficacia: (q) => efic(q) / e0 };
  }

  // ---- Propiedades del ala del Cóndor ----
  const recorrido = (x0, x1, n = 40) => { const t = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * (i / n) ** (x0 === 0 ? 2 : 1)), l = []; for (const ar of [true, false]) for (let i = 1; i <= n; i++) { const a = G3.naca(t[i - 1], ar), b = G3.naca(t[i], ar); l.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1])]); } return l; };
  const areaEntre = (x0, x1, n = 60) => { let s = 0; for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; s += ((G3.naca(x, true)[1] - G3.naca(x, false)[1]) * (x1 - x0)) / n; } return s; };
  function propiedades(P, B = C.masas(P), { continuo = false, contrapeso = P.contrapeso / 100, brazo = C.brazoLastre, kGJ = 1, kAleron = 1 } = {}) {
    const G = B.G, T = M.ver("carbonoTela"), U = M.ver("carbonoUD"), tub = P.arquitectura === "tubular", te = T.capa * 1e-3, t = 2 * te, G45 = (T.Ec / (2 * 1.04)) * 1e9, E45 = (4 / ((2 - 0.08) / T.Ec + 1 / T.G)) * 1e9, est = B.larguero.est;
    const D = { frente: recorrido(0, X1), atras: { 1: recorrido(X1, 1), [C.charnela]: recorrido(X1, C.charnela) }, A1: areaEntre(0, X1), A2: { 1: areaEntre(X1, 1), [C.charnela]: areaEntre(X1, C.charnela) }, hw: G3.naca(X1, true)[1] - G3.naca(X1, false)[1], hf: G3.naca(C.charnela, true)[1] - G3.naca(C.charnela, false)[1], zw: (G3.naca(X1, true)[1] + G3.naca(X1, false)[1]) / 2 };
    const suma = (l) => l.reduce((s, q) => s + q[2], 0), p1 = suma(D.frente);
    // Masas del cálculo repartidas a lo largo y a lo ancho. [kg total, forma en y, puntos (x,z,peso) en cuerdas]
    const kg = (re) => B.filas.filter((f) => re.test(f.nombre)).reduce((s, f) => s + f.kg, 0), todo = [...D.frente, ...D.atras[1]], placaC = Array.from({ length: 20 }, (_, i) => [0.05 + (0.9 * (i + 0.5)) / 20, D.zw, 1]), cap = [[X1, G3.naca(X1, true)[1] - 0.008, 1], [X1, G3.naca(X1, false)[1] + 0.008, 1]];
    const pc = C.celdas(P, G), enAla = pc.lista.filter((q) => q[0] === "ala"), nAla = Math.min(enAla.length, Math.max(0, pc.puestas / 2)), por = B.pv.celdas ? (kg(/^Células/) + kg(/^Soporte rígido/)) / B.pv.celdas : 0;
    const filas = [[kg(/^Pieles sándwich/), (c) => c, todo], [kg(/^Borde de ataque rígido/), (c) => c, D.frente], [kg(/^Tela ORATEX/), (c) => c, D.atras[1]], [kg(/^Costillas/), (c) => c, placaC], [kg(/^Cordones/), (c, e) => e.area, cap], [kg(/^Alma/), (c, e) => e.h * (e.capasAlma * te * T.densidad + 0.5), [[X1, D.zw, 1]]]].filter((f) => f[0]);
    const norma = filas.map((f) => { const m = f[2].reduce((s, q) => s + q[2], 0); return { p: f[2].map(([x, z, w]) => [x, z, w / m]), tot: est.reduce((s, e) => s + f[1](e.c, e), 0) * B.larguero.dy * 2, kg: f[0], f: f[1] }; });
    return (y) => {
      const c = G.cuerda(y), e = est[Math.min(est.length - 1, Math.floor((y / G.s) * est.length))], mando = !continuo && y > C.alabeo[0] * G.s && y < C.alabeo[1] * G.s, xf = mando ? C.charnela : 1, tw = e.capasAlma * te, hw = D.hw * c;
      // Bredt con dos celdas. En el S1-T la tela no trabaja y solo queda el cajón delantero.
      const d11 = (p1 * c) / (G45 * t) + hw / (G45 * tw), d12 = hw / (G45 * tw), A1 = D.A1 * c * c; let GJ, xe;
      if (tub) { GJ = (4 * A1 * A1) / d11; xe = X1 - (2 * A1 * (d12 / d11)) / hw / c; }
      else {
        const A2 = D.A2[xf] * c * c, d22 = ((suma(D.atras[xf]) + (mando ? D.hf : 0)) * c) / (G45 * t) + d12, dd = d11 * d22 - d12 * d12, q1 = 2 * (A1 * d22 + A2 * d12) / dd, q2 = 2 * (A2 * d11 + A1 * d12) / dd; GJ = 2 * A1 * q1 + 2 * A2 * q2;
        // Centro de cortante: la carga pasa por el alma y las celdas se cierran sin giro.
        const k = d12 / hw, r1 = (k * d22 - k * d12) / dd, r2 = (-k * d11 + k * d12) / dd; xe = X1 - (2 * A1 * r1 + 2 * A2 * r2) / c;
      }
      const piel = tub ? D.frente : [...D.frente, ...D.atras[xf]], Ac = 2 * e.area * U.Ec * 1e9, zc = D.zw * c, Ap = E45 * t * c, s0 = piel.reduce((q, r) => q + r[2], 0) * Ap, zn = (Ac * zc + piel.reduce((q, r) => q + r[1] * r[2], 0) * c * Ap) / (Ac + s0), hc = hw - 0.012 - e.t;
      const EI = Ac * (hc / 2) ** 2 + Ac * (zc - zn) ** 2 + piel.reduce((q, r) => q + (r[1] * c - zn) ** 2 * r[2], 0) * Ap;
      let lastre = 0, m = 0, S = 0, I = 0, ma = 0, Sa = 0, Ia = 0; const pon = (x, z, w0, k = x > C.charnela ? kAleron : 1) => { const w = mando ? w0 * k : w0; const dx = (x - xe) * c, dz = (z - D.zw) * c; m += w; S += w * dx; I += w * (dx * dx + dz * dz); if (mando && (x > C.charnela || lastre)) { const h = (x - C.charnela) * c; ma += w; Sa += w * h; Ia += w * h * h; } };
      for (const f of norma) { const w = (f.kg * f.f(c, e)) / f.tot; for (const [x, z, q] of f.p) pon(x, z, w * q); }
      if (por && !continuo) for (let i = 0; i < nAla; i++) { const q = enAla[i]; if (Math.abs(q[1] + 0.0625 - y) < 0.06375) { const x = (q[2] + 0.0625 + G.borde(q[1] + 0.0625) - G.borde(y)) / c; pon(x, G3.naca(Math.min(1, x), true)[1], por / 0.1275); } }
      // Contrapeso por delante de la charnela, a `brazo` cuerdas: fracción del momento estático que compensa.
      if (mando && contrapeso) { lastre = (contrapeso * Sa) / (brazo * c); pon(C.charnela - brazo, D.zw, lastre, 1); }
      const ab = mando ? { c: 2 * C.charnela - 1, m: ma, S: Sa, I: Ia, Ia: Ia + (C.charnela - xe) * c * Sa } : null;
      return { ab, lastre, EI, GJ: GJ * kGJ, m, S, I, b: c / 2, a: 2 * xe - 1, xe, xcg: xe + S / m / c, c };
    };
  }
  function condor(P, B = C.masas(P), { rapido = false, fijo = false } = {}) {
    const G = B.G, s = propiedades(P, B), q = C.cargas(P, B.total, G), alturas = rapido ? [P.altura] : [0, P.altura], fus = B.total - B.mAla, meta = 1.2 * q.Vd, casos = [], cm = Math.acos(1 - 2 * C.charnela), al = { y0: C.alabeo[0] * G.s, y1: C.alabeo[1] * G.s, cl: 2 * (PI - cm + Math.sin(cm)), cm: -0.5 * Math.sin(cm) * (1 - Math.cos(cm)) };
    const tope = 2.2 * q.Vd;
    for (const borde of rapido ? ["antisimetrica"] : ["empotrada", "simetrica", "antisimetrica"]) {
      // Inercia de alabeo del fuselaje: radio de giro de 0,3 m, hipótesis.
      const Q = sistema(G.s, s, { borde, masaCentro: fus, inerciaCentro: fus * 0.09, franjas: 40 });
      for (const h of alturas) { const rho = C.aire(h).rho, k = Math.sqrt(rho / 1.225), r = curvas(Q, rho, tope / k, { pasos: 55 }); casos.push({ borde, h, Q, eas: r.flameo ? r.flameo.U * k : null, f: r.flameo?.f, modo: r.flameo?.modo, perdidos: r.modos.filter((m) => m.perdido).map((m) => [m.modo, m.perdido * k]), curvas: r.modos.map((m) => ({ modo: m.modo, p: m.p.map((z) => ({ V: z.U * k, g: z.g, f: z.f })) })) }); }
    }
    const con = casos.filter((c) => c.eas), peor = con.length ? con.reduce((a, b) => (b.eas < a.eas ? b : a)) : null, e = estatica(G.s, s, al), v = (x) => (x === null ? null : Math.sqrt((2 * x) / 1.225)), VD = q.Vd;
    // Alerón: suelto y con el mando frenado a distinta rigidez, según el contrapeso.
    const aleron = [], sens = [], diseno = P.contrapeso / 100;
    if (!rapido && !fijo) {
      const ro = C.aire(0).rho;
      for (const contrapeso of [...new Set([0, 0.25, 0.5, 1, diseno])].sort((x, y) => x - y)) {
        const sb = propiedades(P, B, { contrapeso }), kg = Array.from({ length: 200 }, (_, i) => sb((G.s * (i + 0.5)) / 200).lastre).reduce((t, x) => t + x, 0) * (G.s / 200) * 2, fila = { contrapeso, kg, casos: [] };
        for (const [borde, f] of [["antisimetrica", 0], ["antisimetrica", 5], ["antisimetrica", 15], ["simetrica", 5], ["simetrica", 15]]) { const Q = sistema(G.s, sb, { borde, masaCentro: fus, inerciaCentro: fus * 0.09, franjas: 24, mando: { f } }), r = inicio(Q, ro, tope, 22); fila.casos.push({ borde, f, eas: r?.U ?? null, hz: r?.f ?? null }); }
        aleron.push(fila);
      }
      // Qué pasa si el ala sale menos rígida o el alerón más pesado que en el modelo.
      for (const [nombre, o] of [["Rigidez a torsión −20 %", { kGJ: 0.8 }], ["Alerón un 50 % más pesado", { kAleron: 1.5 }]]) sens.push({ nombre, casos: [...new Set([0, diseno])].map((contrapeso) => { const Q = sistema(G.s, propiedades(P, B, { contrapeso, ...o }), { borde: "antisimetrica", masaCentro: fus, inerciaCentro: fus * 0.09, franjas: 24, mando: { f: 0 } }); return inicio(Q, ro, tope, 22)?.U ?? null; }) });
    }
    return { s, VD, cargas: q, meta, tope, casos, aleron, sens, diseno, peor, flameo: peor?.eas ?? null, divergencia: v(e.qD), inversion: v(e.qR), eficacia: e.eficacia(0.6125 * VD * VD) };
  }
  // Lo mismo sin funciones, para enviarlo desde un proceso en segundo plano.
  const resumen = (P, o) => { const { s, casos, cargas, peor, eficacia, ...r } = condor(P, C.masas(P), o); return { ...r, vh: cargas.vh, vd1: cargas.vd1, eficacia, frecuencias: casos.filter((c) => !c.h || casos.length === 1).map((c) => ({ borde: c.borde, f: c.Q.frec.slice(0, 5), t: c.Q.torsion.slice(0, 5) })), peor: peor && { borde: peor.borde, h: peor.h, eas: peor.eas, f: peor.f, modo: peor.modo }, curvas: (peor ?? casos[0]).curvas }; };
  const api = { resumen, jones, theodorsen, modos, sistema, matriz, curvas, inestables, inicio, estatica, propiedades, condor };
  if (nodo) module.exports = api; else root.AeroelasticaCondor = api;
})(typeof window === "object" ? window : globalThis);
