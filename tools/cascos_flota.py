"""Cascos huecos de la flota y comprobación de que los equipos caben.

  python tools/cascos_flota.py            regenera projects/flota/cascos.js y .bin
  python tools/cascos_flota.py --check    comprueba sin escribir

Comprueba con sólidos: cada equipo interior queda dentro del casco, ningún
equipo corta el casco ni a otro equipo, y las hélices giran sin tocar nada.
No comprueba cableado, sujeción, resistencia ni la estructura interna del ala.
"""
import json, pathlib, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, manifold3d as mf, trimesh

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
ARG = sys.argv[1:]
M = mf.Manifold
from tools._solidos import solido, barra  # noqa: E402

COLOR = {"casco": "#e2e9f3", "tapa": "#97a9bd", "movil": "#d51938"}
SALIDA = RAIZ / "projects/flota/cascos"


def datos():
    return json.loads(subprocess.check_output(["node", str(RAIZ / "tools/cascos.cjs")]))


def malla(tris):
    t = trimesh.Trimesh(**trimesh.triangles.to_kwargs(np.array(tris, float)))
    m = M(mf.Mesh(t.vertices.astype("f"), t.faces.astype("I")))
    assert m.volume() > 0, m.status()
    return m


def caja(a, margen):
    b = np.array(a.bounding_box())
    lo, hi = b[:3] - margen, b[3:] + margen
    return M.cube((hi - lo).tolist()).translate(lo.tolist())


def gira(m, g, p):
    return m.rotate(g).translate([float(x) for x in p])


def construye(id, d):
    k = d["k"]
    sup = [solido(s) for s in d["superficies"]]
    casco = M.batch_boolean(sup, mf.OpType.Add)
    eq = d["equipos"]
    motores = [e for e in eq if e["forma"] == "motor"]
    # Soportes propios de esta fase, en unidades de aero.js.
    for e in motores:
        x, y, z = np.array(e["pos"]) / k
        r = (e["medidas"][0] / 2 + 2.5) / k
        if e["giro"] == [0, 0, 0] and not e["dentro"] and id != "DF":
            casco += M.cylinder(7, r, r, 40).translate([x, y, z - 7])
            casco -= M.cylinder(20, r, r, 40).translate([x, y, z])
        if id == "DF":
            casco += M.cylinder(3 / k, r, r, 40).translate([x, y, z - 3 / k])
            casco -= M.cylinder(e["medidas"][2] * 0.7 / k, r, r, 40).translate([x, y, z])
            for g in np.radians([90, 210, 330]):
                casco += barra([x + r * 0.6 * np.cos(g), y + r * 0.6 * np.sin(g), z - 3 / k - 1.1], [x + 40 * np.cos(g), y + 40 * np.sin(g), -1], 1.1)
    if id == "DF":
        for s in (-1, 1):
            for yy in (-12, 12):
                for lado in (-1, 1):
                    casco += barra([s * 64 + lado * 38, yy, 0], [s * 64 + lado * 38, yy, -20], 1.2)
    for c in d["capotas"]:
        casco += barra(c["a"], c["b"], (motores[0]["medidas"][0] / 2 + 4) / k)
    if id == "AE":
        for e in motores:
            x, y, z = np.array(e["pos"]) / k
            casco += barra([0, y - 1, z + 4], [x, y - 1, z], 0.7)
    while len(l := sorted(casco.decompose(), key=lambda s: -s.volume())) > 1:
        from scipy.spatial import cKDTree
        v = [np.array(s.to_mesh().vert_properties[:, :3], float) for s in l[:2]]
        dd, i = cKDTree(v[0]).query(v[1])
        j = dd.argmin()
        p, q = v[0][i[j]], v[1][j]
        assert dd[j] < 14, (id, dd[j])
        u = (q - p) / max(dd[j], 1e-6) * 1.5
        casco += barra(p - u, q + u, 0.8)
    exterior = casco
    # Cavidad central: el fuselaje reducido en el espesor de pared.
    c = d["cabina"]
    base = sup[1] if id == "AE" else sup[0]
    o = [0, c.get("y", 0), c.get("z", 0)]
    pared = 2 / k
    hueco = base.translate([-x for x in o]).scale([(c[i] - pared) / c[i] for i in "wlh"]).translate(o)
    vacios = []
    for e in eq:
        p = np.array(e["pos"]) / k
        if e["forma"] == "edf":
            # Conducto abierto por delante y por detrás de la góndola.
            r = (e["medidas"][0] / 2 + 0.5) / k
            tubo = lambda q: gira(M.cylinder(126, q, q, 64), [-90, 0, 0], [p[0], -16, p[2]])
            hueco -= tubo(r + 1.6 / k)
            vacios.append(tubo(r))
        elif e["forma"] == "motor" and e["giro"][0]:
            l, r = (e["medidas"][2] + 45) / k, (e["medidas"][0] / 2 + 1.5) / k
            vacios.append(gira(M.cylinder(l + 2 / k, r, r, 48).translate([0, 0, -2 / k]), e["giro"], p))
        elif e["ref"] in ("SERVO", "ANG", "RPM"):
            m = M.batch_boolean([malla(s) for s in e["solidos"]], mf.OpType.Add)
            vacios.append(caja(m, 0.8).scale([1 / k] * 3))
        elif e["forma"] == "transmision":
            r = 21 / k
            vacios.append(M.cylinder(90, r, r, 40).translate(p.tolist()))
        elif e["forma"] == "pitot":
            r = 3.5 / k
            vacios.append(gira(M.cylinder(110 / k, r, r, 20).translate([0, 0, -50 / k]), [90, 0, 0], p))
    casco -= hueco
    for v in vacios:
        casco -= v
    # Tapa de acceso. En el aerostato la góndola se abre por debajo.
    W, L, z0 = c["w"] * 0.8, c["l"], c.get("z", 0)
    corte = M.cube([2 * W, 0.9 * L, 200]).translate([-W, o[1] - 0.52 * L, z0 - 200 if id == "AE" else z0])
    tapa = casco ^ corte
    casco -= corte
    piezas = []
    for m in d["moviles"]:
        a, b = (solido({"filas": m[x], "toro": False}) for x in ("pieza", "hueco"))
        casco -= b
        piezas.append((m["nombre"], "movil", a))
    # Las virutas de los cortes se descartan y el resto se conserva entero.
    limpia = lambda m, n: M.batch_boolean([t for t in m.decompose() if t.volume() * k**3 > n], mf.OpType.Add)
    partes = [("Casco", "casco", limpia(casco, 150)), ("Tapa de acceso", "tapa", limpia(tapa, 150)), *piezas]
    t = exterior.to_mesh()
    q = np.array(t.vert_properties[:, :3], float)[np.array(t.tri_verts)]
    ar = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) / 2
    bb = np.array(exterior.bounding_box())
    info = {
        "area": round(float(ar.sum()), 1),
        "y": round(float((ar * q.mean(1)[:, 1]).sum() / ar.sum()), 3),
        "medidas": np.round(bb[3:] - bb[:3], 2).tolist(),
    }
    if id == "AE":
        g = sup[0].to_mesh()
        v = np.array(g.vert_properties[:, :3], float)[np.array(g.tri_verts)]
        vol = np.einsum("ij,ij->i", v[:, 0], np.cross(v[:, 1], v[:, 2])) / 6
        info.update(gas=round(float(vol.sum()), 1), centro=round(float((vol * v.sum(1)[:, 1] / 4).sum() / vol.sum()), 3), areaCabina=round(float(sup[1].surface_area()), 1))
    return partes, exterior, info


def comprueba(id, d, partes, exterior):
    k, fallos = d["k"], []
    esc = lambda m: m.scale([k] * 3)
    fijo = [(n, esc(m)) for n, _, m in partes]
    ext = esc(exterior)
    eq = [(e, M.batch_boolean([malla(s) for s in e["solidos"]], mf.OpType.Add)) for e in d["equipos"]]
    nota = lambda *x: fallos.append(" · ".join(map(str, x)))
    for i, (e, m) in enumerate(eq):
        if e["dentro"]:
            fuera = (m - ext).volume()
            if fuera > 1:
                nota(id, e["nombre"], f"sobresale {fuera:.0f} mm³")
        for n, f in fijo:
            v = (m ^ f).volume()
            if v > 1 and e["forma"] != "pitot":
                nota(id, e["nombre"], n, f"corta {v:.0f} mm³")
        for e2, m2 in eq[:i]:
            # Hélice en su motor, rotor en su eje y equipo sobre la bandeja.
            par = {e["forma"], e2["forma"]}
            if par in ({"motor", "helice"}, {"transmision", "rotor"}, {"aleta", "servo"}, {"batido", "motor"}):
                continue
            v = (m ^ m2).volume()
            if v > 1:
                nota(id, e["nombre"], e2["nombre"], f"chocan {v:.0f} mm³")
    # Discos barridos.
    discos = []
    for e, m in eq:
        if e["forma"] not in ("helice", "rotor", "rotorCola"):
            continue
        r = e["medidas"][0] / 2
        g = e["giro"] if e["forma"] != "rotor" else [0, 0, 0]
        alto = 10 if e["forma"] == "helice" else 14
        dis = gira(M.cylinder(alto, r + 1, r + 1, 96, True), g, e["pos"])
        buje = gira(M.cylinder(60, 24, 24, 32, True), g, e["pos"])
        for n, f in fijo:
            v = ((dis - buje) ^ f).volume()
            if v > 1:
                nota(id, "barrido de " + e["nombre"], n, f"toca {v:.0f} mm³")
        for e2, m2 in eq:
            if e2 is not e and e2["forma"] not in ("helice", "rotor", "motor", "transmision"):
                v = ((dis - buje) ^ m2).volume()
                if v > 1:
                    nota(id, "barrido de " + e["nombre"], e2["nombre"], f"toca {v:.0f} mm³")
        for e2, o in discos:
            v = (dis ^ o).volume()
            if v > 1:
                nota(id, "barridos", e["nombre"], f"se cruzan {v:.0f} mm³")
        discos.append((e, dis))
    return fallos


def empaqueta(partes):
    meta, out = [], bytearray()
    for n, tipo, m in partes:
        a = m.simplify(0.03).to_mesh()
        v = np.array(a.vert_properties[:, :3], "<f4")
        assert len(v) < 65536, n
        f = np.array(a.tri_verts, "<u2")
        meta.append([n, tipo, COLOR[tipo], len(v), len(f)])
        out += v.tobytes() + f.tobytes()
    h = json.dumps(meta, separators=(",", ":"), ensure_ascii=False).encode()
    return struct.pack("<I", len(h)) + h + out


def ejecuta(d):
    with ThreadPoolExecutor(4) as p:
        return dict(zip(d, p.map(lambda i: construye(i, d[i]), d)))


def escribe(r):
    filas = ",\n".join(f"    {i}: {json.dumps(x[2])}" for i, x in r.items())
    return (
        "// Generado por tools/cascos_flota.py. Medidas en unidades de aero.js.\n"
        "(function (root) {\n  const datos = {\n" + filas + ",\n  };\n"
        '  if (typeof module === "object") module.exports = datos;\n  else root.CascosFlota = datos;\n'
        '})(typeof window === "undefined" ? globalThis : window);\n'
    )


if __name__ == "__main__":
    js = RAIZ / "projects/flota/cascos.js"
    comprobar = "--check" in ARG
    d = datos()
    r = ejecuta(d)
    texto = escribe(r)
    if not js.exists() or js.read_text() != texto:
        assert not comprobar, "cascos.js no corresponde a las fuentes"
        # La masa del casco mueve la batería: se repite con los datos nuevos.
        js.write_text(texto)
        d = datos()
        r = ejecuta(d)
    with ThreadPoolExecutor(4) as p:
        fallos = [f for l in p.map(lambda i: comprueba(i, d[i], r[i][0], r[i][1]), d) for f in l]
    SALIDA.mkdir(exist_ok=True)
    for i, x in r.items():
        b, ruta = empaqueta(x[0]), SALIDA / (i + ".bin")
        if comprobar:
            if not ruta.exists() or ruta.read_bytes() != b:
                fallos.append(f"{i} · casco distinto del publicado")
        else:
            ruta.write_bytes(b)
        print(i, f"{len(x[0])} piezas, {sum(m.num_tri() for *_, m in x[0])} caras, {len(b) // 1024} KB")
    print("\n".join(fallos) or "Sin choques: equipos dentro y barridos libres")
    sys.exit(bool(fallos))
