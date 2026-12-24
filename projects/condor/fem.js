// Generado por tools/condor_fem.py con CalculiX. No editar a mano.
(function (root) {
  const api = {"programa": "CalculiX 2.21", "elemento": "S8R compuesto", "n": 5.413, "masa": 302.5, "viga": 2.7356, "mallas": [{"tramos": 24, "nudos": 1727, "elementos": 576, "flecha": 1.6368, "fuerza": 6111.4, "reaccion": 5948.1, "pandeo": [2.272, 2.562]}, {"tramos": 48, "nudos": 3407, "elementos": 1152, "flecha": 1.6362, "fuerza": 6111.4, "reaccion": 6029.8, "pandeo": [1.707, 1.853]}, {"tramos": 96, "nudos": 6767, "elementos": 2304, "flecha": 1.6356, "fuerza": 6111.4, "reaccion": 6070.6, "pandeo": [1.574, 1.693]}, {"tramos": 144, "nudos": 10127, "elementos": 3456, "flecha": 1.6357, "fuerza": 6111.4, "reaccion": 6086.3, "pandeo": [1.536, 1.618]}], "torsion": {"carga": 100, "viga": {"giro": 0.007478, "flecha": 0.154547}, "mallas": [{"tramos": 24, "giro": 0.007365, "flecha": 0.12928}, {"tramos": 48, "giro": 0.007366, "flecha": 0.12935}, {"tramos": 96, "giro": 0.007366, "flecha": 0.12935}]}};
  if (typeof module === "object") module.exports = api;
  else root.FemCondor = api;
})(typeof window === "object" ? window : globalThis);
