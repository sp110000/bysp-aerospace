"""Sólidos exactos del C19 en STEP, construidos desde projects/c19/registro.js.

python tools/cad_c19.py          escribe projects/c19/step/
python tools/cad_c19.py --check  lo publicado corresponde al registro y a los STL
python tools/cad_c19.py --variante  otros parámetros cambian sólidos y mallas por igual

Cada STEP se vuelve a leer del disco antes de compararlo con la malla que exporta
el sitio. En las piezas planas, la diferencia de volumen debe ser exactamente la de
los círculos facetados del STL. En el carenado se acota la distancia entre superficies.
"""
import json, math, pathlib, subprocess, sys, tempfile, unicodedata
from datetime import datetime

import manifold3d as mf, numpy as np, trimesh
from build123d import (
    Align, Axis, Box, BuildLine, BuildPart, BuildSketch, Circle, Color, Compound,
    Cylinder, EllipticalCenterArc, Line, Location, Locations, Mode, Plane,
    Polygon, Pos, Vertex, export_step, extrude, import_step, make_face, revolve, scale,
)
from nanocct.BRepGProp import BRepGProp
from nanocct.GProp import GProp_GProps

RAIZ = pathlib.Path(__file__).resolve().parent.parent

DESTINO = RAIZ / "projects/c19/step"
BASE = (Align.CENTER, Align.CENTER, Align.MIN)
TOLERANCIA = 0.04  # mm entre el sólido 05 y la malla que exporta el sitio.
VARIANTE = {"diametroMotores": 330, "pata": 60, "brazo": 10, "unionInterior": 44}


def definicion(cambios):
    """Registro y mallas que exporta c19.js con esos mismos parámetros."""
    return json.loads(
        subprocess.check_output(
            ["node", "-e", """
const R=require('./projects/c19/registro').con(JSON.parse(process.argv[1]));
const {d}=require('./c19')(require('./model').BSP,require('./export').Output,require('./c19-skin'),R);
console.log(JSON.stringify({codigo:R.codigo,revision:R.revision,fecha:R.fecha,P:R.parametros,
 piezas:R.piezas,mallas:Object.fromEntries(d.parts.map(t=>[t.id,t.f])),
 montaje:R.piezas.flatMap(p=>d.items.filter(t=>t.id===p.id).map(t=>t.f))}))""",
             json.dumps(cambios)],
            cwd=RAIZ,
        )
    )


def volumen(s):
    """Integración adaptativa. Shape.volume yerra un 0,3 % en las superficies del carenado."""
    g = GProp_GProps()
    BRepGProp.VolumeProperties_s(s.wrapped, g, 1e-7)
    return g.Mass()


def rectangulo(w, l, x=0, y=0, c=0):
    a, b = w / 2, l / 2
    p = (
        [(a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c)]
        if c
        else [(a, b), (-a, b), (-a, -b), (a, -b)]
    )
    return [(u + x, v + y) for u, v in p]


def plana(t):
    with BuildPart() as pieza:
        with BuildSketch():
            if "cilindro" in t:
                Circle(t["cilindro"])
            else:
                Polygon(*(t.get("contorno") or rectangulo(*t["rectangulo"])), align=None)
            for x, y, r in t["taladros"]:
                with Locations((x, y)):
                    Circle(r, mode=Mode.SUBTRACT)
            for q in t.get("calados", []) + ([t["ventana"]] if "ventana" in t else []):
                Polygon(*rectangulo(*q), align=None, mode=Mode.SUBTRACT)
        extrude(amount=t["alto"])
        if "refuerzos" in t:
            with BuildSketch(Plane.XY.offset(t["alto"])):
                for q in t["refuerzos"]:
                    Polygon(*rectangulo(*q), align=None)
            extrude(amount=t["altoRefuerzo"])
    return pieza.part


def huso(L, W, H, nariz, cola):
    """Dos semielipsoides unidos por un cilindro elíptico, mitad superior."""
    yn, yc = -nariz * L, cola * L
    with BuildPart() as p:
        with BuildSketch(Plane.XY):
            with BuildLine():
                Line((0, -L), (0, L))
                EllipticalCenterArc((0, yc), W, L - yc, start_angle=0)
                Line((W, yn), (W, yc))
                EllipticalCenterArc((0, yn), W, L + yn, start_angle=270)
            make_face()
        # Medio giro. Cortar un giro completo por su costura deja un resultado vacío.
        revolve(axis=Axis.Y, revolution_arc=-180)
    s = scale(p.part.solids()[0], by=(1, 1, H / W))
    teorico = math.pi * W * H * ((yc - yn) / 2 + (2 * L - yc + yn) / 3)
    assert abs(volumen(s) / teorico - 1) < 1e-5, (volumen(s), teorico)
    return s


def carenado(P):
    c = P["carenado"]
    o, e, a, g = c["oreja"], c["entradas"], c["alivio"], c["pared"]
    medidas = c["semilargo"], c["semiancho"], c["alto"]
    forma = c["nariz"], c["cola"]
    s = huso(*medidas, *forma) - huso(*(m - g for m in medidas), *forma)
    for lado in (-1, 1):
        s += Pos(lado * (o["x0"] + o["x1"]) / 2, 0, 0) * Box(o["x1"] - o["x0"], o["largo"], o["espesor"], align=BASE)
    for lado in (-1, 1):
        for k in (-1, 1):
            s -= Pos(lado * o["x"], k * o["y"], -1) * Cylinder(P["taladro"] / 2, 5, align=BASE)
    for y in e["y"]:
        s -= Pos(0, y + e["paso"] / 2, e["z"]) * Box(e["ancho"], e["paso"], 30, align=BASE)
    for ang in P["angulos"]:
        x, y = (P["unionInterior"] * f(math.radians(ang)) for f in (math.cos, math.sin))
        s -= Pos(x, y, -1) * Cylinder(a["radio"], a["alto"] + 1, align=BASE)
    (x0, x1), (y0, y1), h = c["pasoCable"]["x"], c["pasoCable"]["y"], c["pasoCable"]["alto"]
    for sx in (-1, 1):
        for sy in (-1, 1):
            s -= Pos(sx * (x0 + x1) / 2, sy * (y0 + y1) / 2, -1) * Box(x1 - x0, y1 - y0, h + 1, align=BASE)
    return s


def solido(t, P):
    s = carenado(P) if t.get("carenado") else plana(t)
    cuerpos = s.solids()
    assert len(cuerpos) == 1 and cuerpos[0].is_valid, (t["id"], len(cuerpos))
    s = cuerpos[0]
    s.label, s.color = ascii(f"{t['id']} {t['nombre']}"), Color(t["color"])
    return s


def soldar(v, f):
    u, i = np.unique(np.round(np.asarray(v, float), 5), axis=0, return_inverse=True)
    f = i.reshape(-1)[np.asarray(f)]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    m = mf.Manifold(mf.Mesh(u.astype("f4"), f.astype("u4")))
    assert m.status() == mf.Error.NoError and m.volume() > 0, m.status()
    return m


def malla_cad(s):
    v, f = s.tessellate(0.005, 0.05)
    return soldar([tuple(p) for p in v], f)


def malla_web(f):
    return soldar(np.array(f).reshape(-1, 3), np.arange(3 * len(f)).reshape(-1, 3))


def faceta(r, n):
    """Área que pierde un círculo al dibujarse con n lados."""
    return r * r * (math.pi - n / 2 * math.sin(2 * math.pi / n))


def separacion(s, tm):
    """Mayor distancia entre el sólido exacto y la malla, en los dos sentidos."""
    # Ida: vértices y centros de cara, medidos contra las superficies sin teselar.
    caras = Compound(s.faces())
    puntos = np.vstack([tm.vertices, tm.triangles_center])[::7]
    ida = max(caras.distance_to(Vertex(*map(float, p))) for p in puntos)
    # Vuelta: puntos del sólido contra los triángulos.
    v = np.array([tuple(p) for p in s.tessellate(0.005, 0.05)[0]])
    return ida, trimesh.proximity.closest_point(tm, v)[1].max()


def comparar(t, P, s, web):
    """Devuelve el detalle o lanza AssertionError."""
    cad = malla_cad(s)
    caja = max(abs(a - b) for a, b in zip(cad.bounding_box(), web.bounding_box()))
    dif = (cad - web).volume() + (web - cad).volume()
    if t.get("carenado"):
        # Distancia entre fronteras en los dos sentidos: detecta tanto un detalle
        # que falta en el sólido como uno que falta en la malla.
        m = web.to_mesh()
        tm = trimesh.Trimesh(m.vert_properties[:, :3], m.tri_verts, process=False)
        ida, vuelta = separacion(s, tm)
        assert max(ida, vuelta) < TOLERANCIA and caja < 0.02, (ida, vuelta, caja)
        return f"separación máxima {max(ida, vuelta):.3f} mm, tolerancia de malla {TOLERANCIA}, volumen {volumen(s) - web.volume():+.1f} mm³"
    pie = "cilindro" in t
    m3 = P["taladro"] / 2
    borde = t["alto"] * faceta(t["cilindro"], 24) if pie else 0
    huecos = t["alto"] * sum(faceta(r, 24 if pie or r != m3 else 32) for _, _, r in t["taladros"])
    esperada = borde - huecos
    real = volumen(s) - web.volume()
    # manifold guarda coordenadas en simple precisión: 1e-5 relativo.
    assert abs(real - esperada) < max(0.02, 1e-5 * volumen(s)), (t["id"], real, esperada)
    # El volumen no ve un taladro desplazado. La diferencia simétrica sí.
    assert dif < 1.05 * (borde + huecos) + 0.05, (t["id"], dif, borde + huecos)
    # Un vértice del polígono no siempre cae en el extremo del círculo.
    assert caja < (0.07 if pie else 1e-3), (t["id"], caja)
    return f"volumen CAD − STL {real:+.3f} mm³, faceteado teórico {esperada:+.3f}"


def ascii(s):
    """STEP no admite UTF-8 directo en los nombres."""
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def archivo(t):
    return f"C19-{t['id']}.step"


def escribir(cambios, carpeta):
    r = definicion(cambios)
    P, sello = r["P"], datetime.fromisoformat(r["fecha"])
    piezas = {t["id"]: solido(t, P) for t in r["piezas"]}
    for t in r["piezas"]:
        assert export_step(piezas[t["id"]], str(carpeta / archivo(t)), timestamp=sello)
    montadas = []
    for t in r["piezas"]:
        for i, (x, y, z, a, _) in enumerate(t["poses"], 1):
            k = piezas[t["id"]].located(Location((x, y, z), (0, 0, math.degrees(a))))
            k.label, k.color = ascii(f"{t['id']}-{i} {t['nombre']}"), Color(t["color"])
            montadas.append(k)
    conjunto = Compound(label=f"{r['codigo']} revision {r['revision']}", children=montadas)
    assert export_step(conjunto, str(carpeta / "C19-ensamble.step"), timestamp=sello)
    return r


def revisar(r, carpeta, cambios):
    """Relee la carpeta. Devuelve los volúmenes por pieza."""
    P, vol = r["P"], {}
    for t in r["piezas"]:
        cuerpos = import_step(str(carpeta / archivo(t))).solids()
        assert len(cuerpos) == 1 and cuerpos[0].is_valid, archivo(t)
        web = malla_web(r["mallas"][t["id"]])
        if t.get("carenado") and cambios:
            # c19-skin.js es fijo. La variante usa su generador.
            sys.path.insert(0, str(RAIZ))
            from build_c19 import cubierta

            web = cubierta(P)
        print(f"  {t['id']} {t['nombre']}: {comparar(t, P, cuerpos[0], web)}")
        vol[t["id"]] = volumen(cuerpos[0])
    conjunto = import_step(str(carpeta / "C19-ensamble.step")).solids()
    n = sum(len(t["poses"]) for t in r["piezas"])
    suma = sum(vol[t["id"]] * len(t["poses"]) for t in r["piezas"])
    assert len(conjunto) == n and abs(sum(map(volumen, conjunto)) - suma) < 1e-4 * suma
    # Mismo orden que las poses. Caja de cada sólido frente a la del sitio.
    peor = max(
        abs(a - b)
        for s, f in zip(conjunto, r["montaje"], strict=True)
        for a, b in zip(malla_cad(s).bounding_box(), malla_web(f).bounding_box())
    )
    assert peor < 0.07, f"Ensamble desplazado {peor:.3f} mm"
    print(f"  Ensamble: posiciones a {peor:.3f} mm del sitio, {n} sólidos, {suma / 1000:.2f} cm³")
    return vol


if __name__ == "__main__":
    modo = sys.argv[1] if len(sys.argv) > 1 else ""
    if modo == "":
        DESTINO.mkdir(parents=True, exist_ok=True)
        revisar(escribir({}, DESTINO), DESTINO, {})
    elif modo == "--check":
        r = definicion({})
        revisar(r, DESTINO, {})
        for t in r["piezas"]:
            viejo = import_step(str(DESTINO / archivo(t))).solids()[0]
            A, B = malla_cad(solido(t, r["P"])), malla_cad(viejo)
            dif = (A - B).volume() + (B - A).volume()
            assert dif < 1e-3 * A.volume(), f"{archivo(t)} no corresponde al registro"
        print("STEP publicado al día")
    elif modo == "--variante":
        with tempfile.TemporaryDirectory() as tmp:
            revisar(escribir(VARIANTE, pathlib.Path(tmp)), pathlib.Path(tmp), VARIANTE)
            r, v = definicion({}), definicion(VARIANTE)
            iguales = []
            for t, u in zip(r["piezas"], v["piezas"]):
                A, B = malla_cad(solido(t, r["P"])), malla_cad(solido(u, v["P"]))
                if (A - B).volume() + (B - A).volume() < 0.01:
                    iguales.append(t["id"])
        # Placas, brazo, pata y carenado dependen de lo cambiado. 06 a 09 no.
        assert iguales == ["06", "07", "08", "09"], iguales
        print("Parámetros propagados", VARIANTE)
    else:
        sys.exit("Uso: cad_c19.py [--check | --variante]")
