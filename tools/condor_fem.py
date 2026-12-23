#!/usr/bin/env python3
"""Contraste del ala del Cóndor S1 con CalculiX (ccx 2.21). Semiala de láminas compuestas.

  python3 tools/condor_fem.py           calcula y escribe projects/condor/fem.js
  python3 tools/condor_fem.py --check   repite y compara

Modelo: elementos S8R con capas (tela ±45 / núcleo / tela ±45), cordones de
carbono UD dentro de la piel, alma sándwich al 30 % de la cuerda, costillas
rígidas en su plano solo por la malla. Raíz empotrada. Sustentación de la línea
sustentadora menos el peso del ala, aplicada en el alma. Sin costillas interiores,
torsión aerodinámica, uniones, contacto ni no linealidad.
Un segundo cálculo une la punta a un cuerpo rígido y aplica par y fuerza unitarios:
da la rigidez a torsión y a flexión que usa el análisis de flameo.
Resultado: SIMULACIÓN de contraste. No demuestra resistencia ni sirve para volar.
"""
from concurrent.futures import ThreadPoolExecutor
import json, math, pathlib, re, subprocess, sys, tempfile
RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "projects/condor/fem.js"
JS = """const R=require('./projects/condor/registro'),C=require('./projects/condor/calculo'),M=require('./projects/condor/materiales'),A=require('./projects/condor/aeroelastica');
const P=R.base,B=C.masas(P),L=B.larguero;const s=A.propiedades(P,B,{continuo:true}),l=P.b/2;let gi=0,fl=0;for(let i=0;i<400;i++){const y=(i+.5)*l/400,q=s(y);gi+=l/400/q.GJ;fl+=(l-y)**2*l/400/q.EI}console.log(JSON.stringify({b:P.b,cr:B.G.cr,ct:B.G.ct,est:L.est,dy:L.dy,nd:B.nd,m:B.total,mAla:B.mAla,S:P.S,
tela:M.ver('carbonoTela'),ud:M.ver('carbonoUD'),nuc:M.ver(P.nucleo),torsion:{giro:100*gi,flecha:100*fl},viga:{limite:L.flechaLimite,g1:L.flecha1g},carga:L.est.map(e=>C.ala(B.G.AR,P.estrecha).carga(e.y/(P.b/2)))}))"""


def naca(x, arriba, t=0.15, m=0.04, p=0.4):
    yt = 5 * t * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x**2 + 0.2843 * x**3 - 0.1036 * x**4)
    yc = m / p**2 * (2 * p * x - x * x) if x < p else m / (1 - p) ** 2 * (1 - 2 * p + 2 * p * x - x * x)
    d = math.atan(2 * m / p**2 * (p - x) if x < p else 2 * m / (1 - p) ** 2 * (p - x))
    return (x - yt * math.sin(d), yc + yt * math.cos(d)) if arriba else (x + yt * math.sin(d), yc - yt * math.cos(d))


def modelo(D, ny, punta_rigida=False):
    # Contorno en nudos de esquina: borde de salida, arriba, borde de ataque, abajo.
    xs = [1, .85, .7, .55, .43, .3375, .30, .2625, .18, .1, .04, 0]
    medio = lambda a, b: ((math.sqrt(a) + math.sqrt(b)) / 2) ** 2
    def fino(l):
        o = [l[0]]
        for a, b in zip(l, l[1:]): o += [medio(a, b), b]
        return o
    arr, aba = fino(xs), fino(xs[::-1])
    contorno = [naca(x, True) for x in arr] + [naca(x, False) for x in aba[1:-1]]
    n = len(contorno); iu, il = arr.index(.30), len(arr) - 1 + aba.index(.30)
    s = D["b"] / 2; nodos = {}; ident = {}
    def nodo(i, j):
        k = (i, j)
        if k not in ident:
            y = s * j / (2 * ny); c = D["cr"] + (D["ct"] - D["cr"]) * y / s
            if isinstance(i, int): x, z = contorno[i % n]
            else: f = i[1] / 4; (x0, z0), (x1, z1) = contorno[iu], contorno[il]; x, z = x0 + (x1 - x0) * f, z0 + (z1 - z0) * f
            ident[k] = len(ident) + 1; nodos[ident[k]] = ((x - .3) * c, y, z * c)
        return ident[k]
    grupos = {}; e = 0; ne = n // 2
    for j in range(ny):
        for i in range(ne):
            a, b = 2 * i, (2 * i + 2) % n; m = 2 * i + 1; x = contorno[m][0]
            q = [nodo(a, 2*j), nodo(b, 2*j), nodo(b, 2*j+2), nodo(a, 2*j+2), nodo(m, 2*j), nodo(b, 2*j+1), nodo(m, 2*j+2), nodo(a, 2*j+1)]
            e += 1; grupos.setdefault(("C" if .262 < x < .338 else "P") + str(j), []).append((e, q))
        A = [iu, ("w", 1), ("w", 2), ("w", 3), il]
        for r in range(2):
            a, m, b = A[2*r], A[2*r+1], A[2*r+2]
            q = [nodo(a, 2*j), nodo(b, 2*j), nodo(b, 2*j+2), nodo(a, 2*j+2), nodo(m, 2*j), nodo(b, 2*j+1), nodo(m, 2*j+2), nodo(a, 2*j+1)]
            e += 1; grupos.setdefault("W" + str(j), []).append((e, q))
    T, U, K = D["tela"], D["ud"], D["nuc"]; o = ["*NODE, NSET=TODO"]
    o += [f"{i},{p[0]:.6f},{p[1]:.6f},{p[2]:.6f}" for i, p in nodos.items()]
    for g, l in grupos.items():
        o.append(f"*ELEMENT, TYPE=S8R, ELSET={g}"); o += [f"{i}," + ",".join(map(str, q)) for i, q in l]
    def orto(nm, E1, E2, E3, v, G, r): return [f"*MATERIAL, NAME={nm}", "*ELASTIC, TYPE=ENGINEERING CONSTANTS", f"{E1:.5g},{E2:.5g},{E3:.5g},{v},{v},{v},{G[0]:.5g},{G[1]:.5g}", f"{G[2]:.5g}", "*DENSITY", str(r)]
    o += orto("TELA", T["Ec"]*1e9, T["Ec"]*1e9, 9e9, .04, [T["G"]*1e9]*3, T["densidad"])
    o += orto("UD", U["Ec"]*1e9, U["E90"]*1e9, U["E90"]*1e9, .3, [U["G"]*1e9]*3, U["densidad"])
    o += orto("NUC", K["E"]*1e9, K["E"]*1e9, K["E"]*1e9, .3, [K["G"]*1e9]*3, K["densidad"])
    # Ejes locales: 1 a 45 grados de la envergadura, y 1 según la envergadura.
    r = math.sqrt(.5)
    o += ["*ORIENTATION, NAME=O45", f"{r},{r},0,{-r},{r},0", "*ORIENTATION, NAME=O0", "0,1,0,-1,0,0", "*ORIENTATION, NAME=W45", f"0,{r},{r},0,{-r},{r}"]
    te = T["capa"] * 1e-3
    for j in range(ny):
        y = s * (j + .5) / ny; E = min(D["est"], key=lambda q: abs(q["y"] - y)); w = E["capasAlma"] * te / 2
        o += [f"*SHELL SECTION, ELSET=P{j}, COMPOSITE", f"{te},,TELA,O45", "0.005,,NUC,O45", f"{te},,TELA,O45"]
        o += [f"*SHELL SECTION, ELSET=C{j}, COMPOSITE", f"{te},,TELA,O45", f"{E['t']:.6f},,UD,O0", f"{te},,TELA,O45"]
        o += [f"*SHELL SECTION, ELSET=W{j}, COMPOSITE", f"{w:.6f},,TELA,W45", "0.008,,NUC,W45", f"{w:.6f},,TELA,W45"]
    raiz = [i for i, p in nodos.items() if p[1] < 1e-9]; o += ["*NSET, NSET=RAIZ"] + [str(i) for i in raiz]
    o += ["*BOUNDARY", "RAIZ,1,3"]
    f = {}; g = 9.80665; q = D["carga"]; suma = sum(q) * D["dy"]; paso = s / ny
    for E, c in zip(D["est"], q):
        y = E["y"] + D["dy"] / 2; F = (D["nd"]*D["m"]*g*c/(2*suma) - D["nd"]*D["mAla"]*g*E["c"]/D["S"]) * D["dy"]
        j = min(ny - 1, int(y / paso)); t = y / paso - j
        for k, z in ((j, 1 - t), (j + 1, t)):
            for i in (iu, ("w", 2), il): f[nodo(i, 2*k)] = f.get(nodo(i, 2*k), 0) + F * z / 3
    punta = nodo(("w", 2), 2 * ny); o += [f"*NSET, NSET=PUNTA\n{punta}"]
    cl = "*CLOAD\n" + "\n".join(f"{i},3,{v:.5f}" for i, v in f.items())
    o += ["*STEP", "*STATIC", cl, "*NODE PRINT, NSET=PUNTA", "U", "*NODE PRINT, NSET=RAIZ, TOTALS=ONLY", "RF", "*END STEP",
          "*STEP", "*BUCKLE", "2", cl, "*END STEP"]
    if punta_rigida:
        o = o[:o.index("*STEP")]; bordes = [i for i, p in nodos.items() if p[1] > s - 1e-9]; r1 = len(nodos) + 1; z = nodos[punta][2]
        o += ["*NODE", f"{r1},0,{s},{z}", f"{r1+1},0,{s},{z}", "*NSET, NSET=BORDE"] + [str(i) for i in bordes] + [f"*NSET, NSET=REF\n{r1},{r1+1}", f"*RIGID BODY, NSET=BORDE, REF NODE={r1}, ROT NODE={r1+1}"]
        for c in (f"{r1+1},2,100.", f"{r1},3,100."): o += ["*STEP", "*STATIC", "*CLOAD, OP=NEW", c, "*NODE PRINT, NSET=REF", "U", "*END STEP"]
    return "\n".join(o) + "\n", len(nodos), e, sum(f.values())


def corre(D, ny):
    with tempfile.TemporaryDirectory() as d:
        t, nn, ne, F = modelo(D, ny); p = pathlib.Path(d); (p / "ala.inp").write_text(t)
        r = subprocess.run(["ccx", "-i", "ala"], cwd=d, capture_output=True, text=True, timeout=280)
        dat = (p / "ala.dat").read_text() if (p / "ala.dat").exists() else ""
        num = r"[-+]?\d*\.\d+E[-+]\d+"
        u = re.search(r"displacements.*?\n\s*\n\s*\d+\s+(%s)\s+(%s)\s+(%s)" % (num, num, num), dat)
        rf = re.search(r"total force.*?\n\s*\n\s+(%s)\s+(%s)\s+(%s)" % (num, num, num), dat)
        pan = re.findall(r"^\s+\d\s+(%s|\d+\.\d+E?[-+]?\d*)\s*$" % num, dat[dat.find("B U C K"):], re.M)
        assert u and rf, r.stdout[-1500:] + dat[-500:]
        return {"tramos": ny, "nudos": nn, "elementos": ne, "flecha": round(float(u[3]), 4), "fuerza": round(F, 1), "reaccion": round(-float(rf[3]), 1), "pandeo": [round(float(x), 3) for x in pan]}


def torsion(D, ny):
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d); (p / "ala.inp").write_text(modelo(D, ny, True)[0])
        r = subprocess.run(["ccx", "-i", "ala"], cwd=d, capture_output=True, text=True, timeout=280); t = (p / "ala.dat").read_text()
        u = [[float(x) for x in l.split()] for l in t.splitlines() if re.match(r"^\s+\d+\s+[-\d.]+E", l)]
        assert len(u) == 4, r.stdout[-1500:] + t
        return {"tramos": ny, "giro": round(abs(u[1][2]), 6), "flecha": round(u[2][3], 5)}


if __name__ == "__main__":
    D = json.loads(subprocess.run(["node", "-e", JS], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)
    mallas = [corre(D, n) for n in ((24,) if "--check" in sys.argv else (24, 48, 96, 144))]
    if "--check" in sys.argv:
        v = json.loads(re.search(r"= (\{.*\});", SALIDA.read_text())[1]); a = next(x for x in v["mallas"] if x["tramos"] == 24)
        assert abs(a["flecha"] - mallas[0]["flecha"]) < .01 * abs(a["flecha"]), (a, mallas[0])
        assert abs(v["viga"] - D["viga"]["limite"]) < .01 * v["viga"], "El cálculo cambió: regenerar fem.js"
        t, w = torsion(D, 24), v["torsion"]; b = next(x for x in w["mallas"] if x["tramos"] == 24)
        assert abs(t["giro"] - b["giro"]) < .01 * b["giro"], (t, b)
        assert abs(w["viga"]["giro"] - D["torsion"]["giro"]) < .01 * w["viga"]["giro"], "La rigidez cambió: regenerar fem.js"
        print("CalculiX repetido: coincide con el archivo")
    else:
        d = {"programa": "CalculiX 2.21", "elemento": "S8R compuesto", "n": round(D["nd"], 3), "masa": round(D["m"], 1), "viga": round(D["viga"]["limite"], 4), "mallas": mallas,
             "torsion": {"carga": 100, "viga": {k: round(x, 6) for k, x in D["torsion"].items()}, "mallas": [torsion(D, n) for n in (24, 48, 96)]}}
        assert all(abs(m["reaccion"] - m["fuerza"]) < 0.04 * m["fuerza"] for m in mallas), mallas
        SALIDA.write_text("// Generado por tools/condor_fem.py con CalculiX. No editar a mano.\n(function (root) {\n  const api = " + json.dumps(d) + ";\n  if (typeof module === \"object\") module.exports = api;\n  else root.FemCondor = api;\n})(typeof window === \"object\" ? window : globalThis);\n")
        print(json.dumps(d, indent=1))
