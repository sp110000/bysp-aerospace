"""Malla de la cubierta 05 del C19 para el visor y los STL.

python build_c19.py          regenera c19-skin.js
python build_c19.py --check  falla si el archivo publicado no corresponde al registro

Los vértices de la doble pared caen sobre las superficies exactas del sólido de
tools/cad_c19.py, que después comprueba la separación en los dos sentidos. No se usa el
teselador de Open CASCADE porque en estas superficies se desvía 0,42 mm al pedir 0,02.
"""
import base64, json, math, pathlib, subprocess, sys

import manifold3d as mf, numpy as np, trimesh

RAIZ = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ / "tools"))
import cad_c19 as cad

DESTINO = RAIZ / "c19-skin.js"
M = mf.Manifold
SECTOR, CASQUETE = 56, 28  # Divisiones de la media sección y de cada casquete.


def huso(L, W, H, nariz, cola):
    """Dos semielipsoides y un cilindro elíptico, cerrados por abajo en Z = 0."""
    yn, yc = -nariz * L, cola * L
    paso = [math.pi / 2 * i / CASQUETE for i in range(1, CASQUETE + 1)]
    filas = [(yn - (L + yn) * math.cos(a), math.sin(a)) for a in paso]
    filas += [(yc + (L - yc) * math.cos(a), math.sin(a)) for a in reversed(paso)]
    n = SECTOR + 1
    v = [
        (W * r * math.cos(math.pi * j / SECTOR), y, H * r * math.sin(math.pi * j / SECTOR) if 0 < j < SECTOR else 0)
        for y, r in filas
        for j in range(n)
    ]
    proa, popa = len(v), len(v) + 1
    v += [(0, -L, 0), (0, L, 0)]
    f, u = [], (len(filas) - 1) * n
    for i in range(len(filas) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n  # j = SECTOR cierra la base plana.
            f += [(a, a + n, b + n), (a, b + n, b)]
    for j in range(n):
        k = (j + 1) % n
        f += [(proa, j, k), (popa, u + k, u + j)]
    s = M(mf.Mesh(np.array(v, "f4"), np.array(f, "u4")))
    assert s.status() == mf.Error.NoError
    return s if s.volume() > 0 else M(mf.Mesh(np.array(v, "f4"), np.array(f, "u4")[:, ::-1]))


def cubierta(P):
    c = P["carenado"]
    o, e, a, g = c["oreja"], c["entradas"], c["alivio"], c["pared"]
    medidas, forma = (c["semilargo"], c["semiancho"], c["alto"]), (c["nariz"], c["cola"])
    s = huso(*medidas, *forma) - huso(*(m - g for m in medidas), *forma)
    cilindro = lambda h, r, n, x, y: M.cylinder(h, r, r, n).translate([x, y, -1])
    for lado in (-1, 1):
        s += M.cube([o["x1"] - o["x0"], o["largo"], o["espesor"]]).translate(
            [o["x0"] if lado > 0 else -o["x1"], -o["largo"] / 2, 0]
        )
        for k in (-1, 1):
            s -= cilindro(5, P["taladro"] / 2, 48, o["x"] * lado, k * o["y"])
    # Entradas de aire transversales en la parte trasera.
    for y in e["y"]:
        s -= M.cube([e["ancho"], e["paso"], 30]).translate([-e["ancho"] / 2, y, e["z"]])
    # Alivios para la tornillería de las uniones interiores.
    for q in P["angulos"]:
        x, y = (P["unionInterior"] * t(math.radians(q)) for t in (math.cos, math.sin))
        s -= cilindro(a["alto"] + 1, a["radio"], 64, x, y)
    # Pasos de los cables de motor.
    (x0, x1), (y0, y1), h = c["pasoCable"]["x"], c["pasoCable"]["y"], c["pasoCable"]["alto"]
    for x in (x0, -x1):
        for y in (y0, -y1):
            s -= M.cube([x1 - x0, y1 - y0, h + 1]).translate([x, y, -1])
    return s


def publicada():
    n, b64 = json.loads(
        subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require('./c19-skin')))"], cwd=RAIZ)
    )
    raw = base64.b64decode(b64)
    v = np.frombuffer(raw, "<f4", n * 3).reshape(-1, 3)
    return cad.soldar(v, np.frombuffer(raw, "<u2", offset=n * 12).reshape(-1, 3))


if __name__ == "__main__":
    s = cubierta(cad.definicion({})["P"])
    if "--check" in sys.argv:
        otro = publicada()
        # Diferencia simétrica: no depende del orden de triángulos del núcleo.
        dif = (s - otro).volume() + (otro - s).volume()
        print(f"Diferencia con c19-skin.js: {dif:.4f} mm³ de {s.volume():.1f}")
        sys.exit(dif > 1)
    m = s.to_mesh()
    v, f = m.vert_properties[:, :3].astype("<f4"), m.tri_verts.astype("<u2")
    t = trimesh.Trimesh(v, f, process=False)
    assert len(v) < 65536 and t.is_volume and t.body_count == 1
    DESTINO.write_text(
        'const C19Skin=[%d,"%s"];if(typeof module==="object")module.exports=C19Skin;\n'
        % (len(v), base64.b64encode(v.tobytes() + f.tobytes()).decode())
    )
    print(len(v), "vértices ·", len(f), "triángulos ·", round(t.volume, 1), "mm³")
