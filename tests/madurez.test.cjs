const assert = require("node:assert/strict");
const { evaluar } = require("../core/madurez"),
  R = require("../projects/c19/registro");
const base = R.madurez.evidencia;
assert.equal(evaluar(R.madurez).sostenido, 1);
// Subir el número sin evidencia no basta.
assert(!evaluar({ declarado: 2, evidencia: base }).ok);
const solido = {
  nivel: 2,
  tipo: "solido-parametrico",
  ref: "x.step",
  fecha: "2027-01-10",
  responsable: "Persona responsable",
};
assert(evaluar({ declarado: 2, evidencia: [...base, solido] }).ok);
assert(
  !evaluar({
    declarado: 2,
    evidencia: [...base, { ...solido, responsable: undefined }],
  }).ok,
);
// Una prueba de software no sostiene un nivel físico.
const m3 = { nivel: 3, tipo: "prueba-software", ref: "x", fecha: "2027-01-10" };
assert(!evaluar({ declarado: 3, evidencia: [...base, solido, m3] }).ok);
const medida = {
  ...m3,
  tipo: "medicion",
  responsable: "Persona responsable",
  sha256: "a".repeat(64),
};
assert(evaluar({ declarado: 3, evidencia: [...base, solido, medida] }).ok);
for (const falta of ["responsable", "sha256", "ref", "fecha"])
  assert(
    !evaluar({
      declarado: 3,
      evidencia: [...base, solido, { ...medida, [falta]: "" }],
    }).ok,
  );
// No se saltan niveles.
assert.equal(
  evaluar({ declarado: 3, evidencia: [...base, medida] }).sostenido,
  1,
);
assert(
  !evaluar({
    declarado: 1,
    evidencia: [...base, { ...solido, fecha: "2027-02-30" }],
  }).ok,
);
console.log("Madurez: transiciones sin evidencia rechazadas");
