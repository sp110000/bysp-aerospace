"""El comparador de tools/cad_c19.py debe rechazar sólidos con errores plausibles."""
import copy

import cad_c19 as c

r = c.definicion({})
P = r["P"]
pieza = {t["id"]: t for t in r["piezas"]}


def rechaza(nombre, id, t=None, p=None):
    t, p = t or pieza[id], p or P
    s = c.solido(t, p)
    try:
        detalle = c.comparar(pieza[id], P, s, c.malla_web(r["mallas"][id]))
    except AssertionError:
        print("rechazado:", nombre)
    else:
        raise SystemExit(f"Aceptó {nombre}: {detalle}")


def cambia(id, f):
    t = copy.deepcopy(pieza[id])
    f(t)
    return t


def con(ruta, valor):
    p = copy.deepcopy(P)
    d = p["carenado"]
    for k in ruta[:-1]:
        d = d[k]
    d[ruta[-1]] = valor
    return p


rechaza("quilla sin un taladro", "01", cambia("01", lambda t: t["taladros"].pop()))
rechaza("brazo 0,1 mm más alto", "02", cambia("02", lambda t: t.update(alto=9.1)))
rechaza("taladro de brazo 0,1 mm mayor", "02", cambia("02", lambda t: t["taladros"][0].__setitem__(2, 1.75)))
rechaza("taladro desplazado 1 mm", "02", cambia("02", lambda t: t["taladros"][0].__setitem__(0, 44)))
rechaza("carenado sin alivios de la revisión C", "05", p=con(["alivio", "alto"], 0.001))
rechaza("brazo sin un nervio", "02", cambia("02", lambda t: t["refuerzos"].pop()))
rechaza("nervio 0,2 mm más alto", "02", cambia("02", lambda t: t.update(altoRefuerzo=8.2)))
rechaza("carenado sin pasos de cable", "05", p=con(["pasoCable", "alto"], 0.001))
rechaza("carenado con dos entradas de aire", "05", p=con(["entradas", "y"], [34, 40]))
rechaza("pared de 2,3 mm", "05", p=con(["pared"], 2.3))
print("Comparador CAD comprobado")
