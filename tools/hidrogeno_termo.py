"""Balance térmico de la licuefacción de hidrógeno con las ecuaciones de estado de CoolProp.

Genera projects/hidrogeno/termo.js. Uso: python tools/hidrogeno_termo.py [--check]
ESTIMACIÓN para dimensionar y contrastar; no es el diseño de un licuador.
Referencia de entalpía: parahidrógeno líquido a 1 atm = 0. Todo por kg de hidrógeno.
"""
import json, math, sys
from pathlib import Path
from CoolProp.CoolProp import PropsSI

SALIDA = Path(__file__).resolve().parent.parent / "projects/hidrogeno/termo.js"
# Niveles rotacionales de H2: B0 = 59,334 cm-1 y D0 = 0,0457 cm-1, pasados a kelvin.
TROT, R, M, ATM = 85.37, 8.314462618, 2.01588e-3, 101325.0


def rot(T):
    """Fracción para de equilibrio y energía rotacional media (K) de para y orto."""
    zp = zo = ep = eo = 0.0
    for J in range(0, 30):
        e = TROT * J * (J + 1) * (1 - 0.00077 * J * (J + 1))
        w = (2 * J + 1) * math.exp(-e / T)
        if J % 2:
            zo += 3 * w; eo += 3 * w * e
        else:
            zp += w; ep += w * e
    return zp / (zp + zo), ep / zp, eo / zo


def para(T):
    return rot(T)[0]


def conv(T):
    """Calor que sale al pasar todo el orto a para a temperatura T, J/kg."""
    _, p, o = rot(T)
    return (o - p) * R / M


HP0 = PropsSI("H", "P", ATM, "Q", 0, "ParaHydrogen")


def h(T, p, x=None):
    """Entalpía con fracción para x (equilibrio si no se da)."""
    x = para(T) if x is None else x
    return PropsSI("H", "T", T, "P", p, "ParaHydrogen") - HP0 + (1 - x) * conv(T)


def hsat(p):
    return PropsSI("H", "P", p, "Q", 0, "ParaHydrogen") - HP0


def minimo(p=ATM, T0=300.0, x0=0.25, eq=True, n=3000):
    """Trabajo reversible desde gas normal a T0 y p hasta líquido a 1 atm, enfriando a presión constante."""
    if not eq:
        s = lambda T, P: PropsSI("S", "T", T, "P", P, "Hydrogen")
        return T0 * (s(T0, p) - PropsSI("S", "P", ATM, "Q", 0, "Hydrogen")) - (PropsSI("H", "T", T0, "P", p, "Hydrogen") - PropsSI("H", "P", ATM, "Q", 0, "Hydrogen"))
    Tb = PropsSI("T", "P", ATM, "Q", 0, "ParaHydrogen")
    if p < 13e5:  # subcrítico: enfriar gas, condensar
        w, a = 0.0, h(T0, p, x0)
        for i in range(1, n + 1):
            T = T0 + (Tb + 1e-3 - T0) * i / n
            b = h(T, p); Tm = T + (T0 - Tb) / n / 2
            w += (a - b) * (T0 / Tm - 1); a = b
        return w + a * (T0 / Tb - 1)
    raise ValueError


def ciclo():
    """Ciclo Claude con nitrógeno. Presiones del estudio de 5 t/día (Energies 2026, 19, 5000): 1,4 / 3,9 / 21 bar y eficiencias de 80 %."""
    LP, MP, HP, eta, Tn, dT = 1.4e5, 3.9e5, 21e5, 0.80, 80.0, 3.0
    hp = lambda T, p: PropsSI("H", "T", T, "P", p, "ParaHydrogen") - HP0 + 0  # el gas de ciclo conserva su composición
    def turbina(T1, p1, p2):
        s = PropsSI("S", "T", T1, "P", p1, "Hydrogen"); a = PropsSI("H", "T", T1, "P", p1, "Hydrogen")
        w = eta * (a - PropsSI("H", "S", s, "P", p2, "Hydrogen"))
        return w, PropsSI("T", "H", a - w, "P", p2, "Hydrogen")
    pm = math.sqrt(HP * MP); w1, t1 = turbina(75.0, HP, pm); w2, t2 = turbina(47.0, pm, MP)
    H = lambda T, p: PropsSI("H", "T", T, "P", p, "Hydrogen")
    prod = hsat(1.5e5); carga = h(Tn, HP, para(Tn)) - prod
    z = 178.21 / (5000 / 24)  # rama de estrangulación del estudio, por kg de producto
    # Balance de la zona bajo 80 K: lo que entra por la alimentación sale con las turbinas y con los retornos.
    aporte_z = z * (H(Tn - dT, LP) - H(Tn, HP)); por_kg = w1 + w2 + H(Tn - dT, MP) - H(Tn, HP)
    m = (carga * 1.03 - aporte_z) / por_kg
    def comprime(p1, p2, n):
        r = (p2 / p1) ** (1 / n); w = 0
        for i in range(n):
            a = p1 * r**i; s = PropsSI("S", "T", 300, "P", a, "Hydrogen"); w += (PropsSI("H", "S", s, "P", a * r, "Hydrogen") - H(300, a)) / eta
        return w
    Wc = z * comprime(LP, MP, 1) + (m + z) * comprime(MP, HP, 3)
    q = h(300, HP, 0.25) - h(Tn, HP, para(Tn)) + (m + z) * (H(300, HP) - H(Tn, HP)) - m * (H(300 - dT, MP) - H(Tn - dT, MP)) - z * (H(300 - dT, LP) - H(Tn - dT, LP))
    n2 = PropsSI("H", "T", 290, "P", 1.2e5, "Nitrogen") - PropsSI("H", "P", 1.2e5, "Q", 0, "Nitrogen")
    ln2 = q / n2
    return {"turbina": m, "estrangula": z, "recirculado": m + z, "carga80": carga / 1e3, "T1in": 75, "T1out": t1, "T2in": 47, "T2out": t2, "pm": pm / 1e5, "w1": w1 / 1e3, "w2": w2 / 1e3, "kWh": Wc / 3.6e6, "kWturbina": m * (w1 + w2) / 3.6e6, "nitrogeno": ln2, "calorN2": q / 1e3, "kWhConN2": Wc / 3.6e6 + ln2 * 0.4}


def tabla(p=21e5):
    pts = [300, 250, 200, 150, 120, 100, 80, 70, 60, 50, 40, 33, 30, 25, 22]
    o, a = [], None
    for T in pts:
        x = 0.25 if T > 80 else para(T); b = h(T, p, x)
        o.append([T, round(100 * para(T), 1), round(100 * x, 1), round(b / 1e3, 1), round(PropsSI("D", "T", T, "P", p, "ParaHydrogen"), 2), 0 if a is None else round((a - b) / 1e3, 1)]); a = b
    return o


def calcula():
    r = lambda v: round(v, 3) if isinstance(v, float) else v
    return {"tabla": tabla(), "minimo": r(minimo() / 3.6e6), "minimoSinPara": r(minimo(eq=False) / 3.6e6), "conversion20": r(0.75 * conv(20.4) / 1e3), "ciclo": {k: r(v) for k, v in ciclo().items()}, "latente": r(PropsSI("H", "P", ATM, "Q", 1, "ParaHydrogen") / 1e3 - HP0 / 1e3), "Tsat15": r(PropsSI("T", "P", 1.5e5, "Q", 0, "ParaHydrogen")), "rho15": r(PropsSI("D", "P", 1.5e5, "Q", 0, "ParaHydrogen"))}


def texto(d):
    return "// Generado por tools/hidrogeno_termo.py. No editar a mano.\n(function (root) {\n  const api = " + json.dumps(d, ensure_ascii=False) + ';\n  if (typeof module === "object") module.exports = api; else root.TermoHidrogeno = api;\n})(typeof window === "object" ? window : globalThis);\n'


if __name__ == "__main__":
    t = texto(calcula())
    if "--check" in sys.argv:
        ok = SALIDA.read_text() == t
        print("Balance de hidrógeno: " + ("coincide" if ok else "cambió")); sys.exit(not ok)
    SALIDA.write_text(t); print(json.dumps(calcula(), indent=1, ensure_ascii=False))
