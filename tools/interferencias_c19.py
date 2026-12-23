"""Intersecciones booleanas entre todos los sólidos montados del C19.

Usa la geometría que exporta c19.js, incluida la tornillería nominal. Falla ante
un contacto con volumen que no esté en registro.interferenciasAbiertas, y también
si uno de los abiertos ya no existe y la lista quedó obsoleta.
python tools/interferencias_c19.py --variante lo repite con otros parámetros.
"""
import itertools, json, pathlib, subprocess, sys
import manifold3d as mf, numpy as np

RAIZ = pathlib.Path(__file__).resolve().parent.parent
VARIANTE = {"diametroMotores": 330, "pata": 60, "brazo": 10, "placa": 4}
UMBRAL = 0.01  # mm³. Por debajo es redondeo de caras coincidentes.
datos = json.loads(
    subprocess.check_output(
        ["node", "-e", """
const R=require('./projects/c19/registro').con(JSON.parse(process.argv[1]));
const {d}=require('./c19')(require('./model').BSP,require('./export').Output,require('./c19-skin'),R);
console.log(JSON.stringify({cable:R.cable,abiertas:R.interferenciasAbiertas,items:d.items.map(t=>({
 clave:t.union||(t.id==='buy'?t.label:t.id),nombre:t.label||d.parts.find(p=>p.id===t.id).label,f:t.f}))}))""",
         json.dumps(VARIANTE if "--variante" in sys.argv else {})],
        cwd=RAIZ,
    )
)


def solido(f):
    """Suma los cuerpos cerrados de una pieza (la tuerca y su arandela son dos)."""
    u, i = np.unique(np.round(np.array(f).reshape(-1, 3), 5), axis=0, return_inverse=True)
    m = mf.Manifold(mf.Mesh(u.astype("f4"), i.reshape(-1, 3).astype("u4")))
    assert m.status() == mf.Error.NoError and m.volume() > 0, m.status()
    return m


piezas = [(t["clave"], t["nombre"], solido(t["f"])) for t in datos["items"]]
abiertas = {frozenset(x["entre"]): 0.0 for x in datos["abiertas"]}
nuevas = 0
for (a, na, A), (b, nb, B) in itertools.combinations(piezas, 2):
    v = (A ^ B).volume()
    if v <= UMBRAL:
        continue
    par = frozenset((a, b))
    if par in abiertas:
        abiertas[par] += v
    else:
        nuevas += 1
        print(f"INTERFERENCIA {na} [{a}] × {nb} [{b}] · {v:.2f} mm³")
# Mazo de cada motor: envolvente convexa entre puntos sucesivos de su ruta.
c = datos["cable"]
for sx, sy in itertools.product((-1, 1), repeat=2):
    disco = [
        mf.Manifold.cylinder(c["alto"], c["radio"], c["radio"], 32).translate([sx * x, sy * y, z]) for x, y, z in c["ruta"]
    ]
    tramos = [mf.Manifold.batch_hull(p) for p in itertools.pairwise(disco)]
    for clave, nombre, m in piezas:
        v = sum((t ^ m).volume() for t in tramos)
        if v > UMBRAL:
            nuevas += 1
            print(f"INTERFERENCIA cable ({sx},{sy}) × {nombre} [{clave}] · {v:.2f} mm³")
obsoletas = [sorted(p) for p, v in abiertas.items() if v == 0]
for p, v in abiertas.items():
    print("Abierta conocida:", " × ".join(sorted(p)), f"· {v:.2f} mm³")
if obsoletas:
    print("Ya no ocurre, retirar del registro:", obsoletas)
cub = next(m for c, _, m in piezas if c == "05")
holgura = min(cub.min_gap(m, 50) for c, _, m in piezas if c == "U1")
print(f"{len(piezas)} sólidos · {nuevas} interferencias nuevas · holgura carenado y unión interior {holgura:.2f} mm")
sys.exit(bool(nuevas or obsoletas))
