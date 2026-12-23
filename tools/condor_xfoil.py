#!/usr/bin/env python3
"""Polares 2D del perfil del Cóndor S1 con XFOIL 6.99.

  python3 tools/condor_xfoil.py           escribe projects/condor/polares.js
  python3 tools/condor_xfoil.py --check   repite el cálculo y lo compara

Requiere `xfoil` y `gcc` (apt-get install xfoil gcc). El paquete de Ubuntu
activa las trampas de coma flotante de gfortran y aborta en el modo viscoso.
Se anulan con una biblioteca precargada. El solucionador no se modifica.

Resultado: SIMULACIÓN 2D, sin ensayo de túnel. No es CFD ni incluye el
espesor, los escalones ni la curvatura poligonal de las células solares.
"""
import json, os, pathlib, subprocess, sys, tempfile

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "projects/condor/polares.js"
PERFIL = "4415"
REYNOLDS = [0.7e6, 1.2e6, 2.0e6]
# Limpia: transición libre. Forzada: 10 % de la cuerda arriba, donde empiezan las células.
CASOS = {"limpia": (1.0, 1.0), "forzada": (0.1, 1.0)}
CARGADOR = "void _gfortran_set_fpe(int x){(void)x;} int feenableexcept(int x){(void)x;return 0;}\n"


def corre(dir_, so, re_, xtr):
    # Dos barridos desde 0 grados: así converge mejor que empezando en pérdida.
    out = []
    for a, b in ((0, 17), (-0.5, -5)):
        paso = 0.5 if b > a else -0.5
        f = dir_ / "p.txt"
        f.unlink(missing_ok=True)
        orden = (f"PLOP\nG\n\nNACA {PERFIL}\nPANE\nOPER\nVISC {re_:.0f}\nITER 200\nVPAR\n"
                 f"XTR {xtr[0]} {xtr[1]}\n\nPACC\np.txt\n\nASEQ {a} {b} {paso}\n\nQUIT\n")
        subprocess.run(["xfoil"], input=orden, text=True, cwd=dir_, timeout=100, capture_output=True,
                       env={**os.environ, "LD_PRELOAD": str(so)})
        if f.exists():
            for l in f.read_text().splitlines()[12:]:
                v = [float(x) for x in l.split()]
                if len(v) >= 7:
                    out.append([v[0], v[1], v[2], v[4], v[5]])
    return sorted(out)


def calcula():
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d)
        (d / "c.c").write_text(CARGADOR)
        subprocess.run(["gcc", "-shared", "-fPIC", "-o", d / "c.so", d / "c.c"], check=True)
        casos = {n: [{"re": r, "puntos": corre(d, d / "c.so", r, x)} for r in REYNOLDS] for n, x in CASOS.items()}
    for n, l in casos.items():
        for p in l:
            assert len(p["puntos"]) > 25, (n, p["re"], len(p["puntos"]), "XFOIL no convergió")
    return {"perfil": "NACA " + PERFIL, "programa": "XFOIL 6.99", "ncrit": 9, "columnas": ["alfa", "cl", "cd", "cm", "xtr"], "casos": casos}


if __name__ == "__main__":
    datos = calcula()
    if "--check" in sys.argv:
        t = SALIDA.read_text()
        viejo = json.loads(t[t.index("= {") + 2 : t.rindex(";\n  if")])
        for n in CASOS:
            for a, b in zip(viejo["casos"][n], datos["casos"][n]):
                m = {p[0]: p for p in b["puntos"]}
                comunes = [(p, m[p[0]]) for p in a["puntos"] if p[0] in m and abs(p[0]) <= 8]
                assert len(comunes) > 15, "faltan puntos"
                for p, q in comunes:
                    assert abs(p[1] - q[1]) < 0.02 and abs(p[2] - q[2]) < 0.0004, (n, a["re"], p, q)
        print("Polares repetidas con XFOIL: coinciden con el archivo")
    else:
        SALIDA.write_text("// Generado por tools/condor_xfoil.py con XFOIL 6.99. No editar a mano.\n(function (root) {\n  const api = "
                          + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n"
                          "  if (typeof module === \"object\") module.exports = api;\n  else root.PolaresCondor = api;\n})(typeof window === \"object\" ? window : globalThis);\n")
        for n, l in datos["casos"].items():
            for p in l:
                print(n, p["re"], len(p["puntos"]), "clmax", max(x[1] for x in p["puntos"]), "cdmin", min(x[2] for x in p["puntos"]))
