// Balance de una planta que licúa hidrógeno. ESTIMACIÓN de energía, agua y almacenamiento; no diseña el ciclo ni los equipos.
(function (root) {
  const R = typeof module === "object" ? require("./registro") : root.RegistroHidrogeno, F = R.fisica;
  function planta(P) {
    const dia = P.cap * (P.disp / 100), licuar = P.cap * P.sec, hacer = P.cap * P.elec, evapora = (P.tanque * P.ner) / 100, util = (P.tanque * P.lleno) / 100, V = P.tanque / F.rho / (P.lleno / 100), kW = licuar / 24;
    return { dia, anual: dia * 365, licuar, hacer, kW, kWtotal: (licuar + hacer) / 24, eficiencia: F.ideal / P.sec, agua: (P.cap * F.agua) / 1000, enfria: (kW * 3.6e3) / (4186 * P.dT) , evapora, neto: dia - evapora, util, volumen: P.tanque / F.rho, bruto: V, esfera: Math.cbrt((6 * V) / Math.PI), llena: dia > evapora ? util / (dia - evapora) : null, mayor: P.tanque >= F.umbral, energiaCop: P.tarifa ? (P.sec + P.elec) * P.tarifa : null };
  }
  // Días para reunir m kg partiendo de un tanque vacío. La evaporación depende del tamaño del tanque, no de cuánto tenga.
  function reune(P, m) { const X = planta(P); return m > X.util || X.neto <= 0 ? null : m / X.neto; }
  // Columna de la tabla H-4 para un tanque; null si es mayor de 30.000 galones.
  function banda(kg) { const g = kg / F.rho / F.galon; return g <= 3500 ? 1 : g <= 15000 ? 2 : g <= 30000 ? 3 : null; }
  const api = { planta, reune, banda }; if (typeof module === "object") module.exports = api; else root.CalculoHidrogeno = api;
})(typeof window === "object" ? window : globalThis);
