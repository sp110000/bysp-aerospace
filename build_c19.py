"""Genera la cubierta del C19 desde projects/c19/registro.js.

python build_c19.py          regenera c19-skin.js
python build_c19.py --check  falla si el archivo publicado no corresponde al registro
"""
import base64, json, math, pathlib, subprocess, sys
import manifold3d as mf, numpy as np, trimesh

RAIZ = pathlib.Path(__file__).resolve().parent
M = mf.Manifold


def node(codigo):
    return json.loads(subprocess.check_output(["node", "-e", codigo], cwd=RAIZ))


def perfil(c):
    """Doble pared facetada, antes de orejas, taladros y alivios."""
    medidas = ",".join(str(c[k]) for k in ("semilargo", "semiancho", "alto", "pared"))
    # Misma ley de perfil que el arte aprobado.
    raw = node(
        "let s=require('fs').readFileSync('master.js','utf8');"
        "eval(s.slice(s.indexOf('  function cowl'),s.indexOf('  function bench'))"
        f"+';console.log(JSON.stringify(cowl({medidas})))')"
    )
    return trimesh.Trimesh(**trimesh.triangles.to_kwargs(np.array(raw)))


def cubierta(p=None):
    p = p or node("console.log(JSON.stringify(require('./projects/c19/registro').parametros))")
    c, o, a = p["carenado"], p["carenado"]["oreja"], p["carenado"]["alivio"]
    t = perfil(c)
    s = M(mf.Mesh(t.vertices.astype("f"), t.faces.astype("I")))
    for lado in (-1, 1):
        s += M.cube([o["x1"] - o["x0"], o["largo"], o["espesor"]]).translate(
            [o["x0"] if lado > 0 else -o["x1"], -o["largo"] / 2, 0]
        )
        for k in (-1, 1):
            s -= M.cylinder(5, p["taladro"] / 2, p["taladro"] / 2, 32).translate(
                [o["x"] * lado, k * o["y"], -1]
            )
    # Entradas de aire transversales en la parte trasera.
    e = c["entradas"]
    for y in e["y"]:
        s -= M.cube([e["ancho"], e["paso"], 30]).translate([-e["ancho"] / 2, y, e["z"]])
    # Alivios para la tornillería de las uniones interiores.
    for g in p["angulos"]:
        x, y = (p["unionInterior"] * f(math.radians(g)) for f in (math.cos, math.sin))
        s -= M.cylinder(a["alto"] + 1, a["radio"], a["radio"], 48).translate([x, y, -1])
    return s


def malla(s):
    m = s.to_mesh()
    v = m.vert_properties[:, :3].astype("<f4")
    f = m.tri_verts.astype("<u2")
    t = trimesh.Trimesh(v, f, process=False)
    assert len(v) < 65536 and t.is_volume and t.body_count == 1
    return v, f, t


if __name__ == "__main__":
    s = cubierta()
    v, f, t = malla(s)
    destino = RAIZ / "c19-skin.js"
    if "--check" in sys.argv:
        n, b64 = node("console.log(JSON.stringify(require('./c19-skin')))")
        raw = base64.b64decode(b64)
        V = np.frombuffer(raw, "<f4", n * 3).reshape(-1, 3)
        F = np.frombuffer(raw, "<u2", offset=n * 12).reshape(-1, 3)
        otro = M(mf.Mesh(V.copy(), F.astype("I")))
        # Diferencia simétrica: no depende del orden de triángulos del núcleo.
        dif = (s - otro).volume() + (otro - s).volume()
        print(f"Diferencia con c19-skin.js: {dif:.4f} mm³ de {s.volume():.1f}")
        sys.exit(dif > 1)
    destino.write_text(
        'const C19Skin=[%d,"%s"];if(typeof module==="object")module.exports=C19Skin;\n'
        % (len(v), base64.b64encode(v.tobytes() + f.tobytes()).decode())
    )
    print(len(v), "vértices ·", round(t.volume, 1), "mm³")
