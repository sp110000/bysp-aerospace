#!/usr/bin/env python3
"""Placa IMU Toysco: esquema, circuito impreso y archivos de fabricación.

Las conexiones salen de projects/sensores/registro.js. Necesita KiCad 7 y su
módulo pcbnew:  apt-get install kicad kicad-footprints
Uso:  python3 tools/placa_imu.py [--check]
"""
import json, math, re, subprocess, sys, tempfile, uuid, zipfile
from pathlib import Path

import pcbnew
from pcbnew import VECTOR2I, FromMM

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "projects/sensores/imu1"
NOMBRE = "Toysco-IMU-1"
HUELLAS = Path("/usr/share/kicad/footprints")
R = json.loads(subprocess.check_output(["node", "-e", "const s=require('./projects/sensores/registro');console.log(JSON.stringify({red:s.red,materiales:s.materiales}))"], cwd=RAIZ))
RED = {(a, b): n for a, b, _, n in R["red"]}
TITULO = {(a, b): t for a, b, t, _ in R["red"]}
FP = {
    "U1": "Package_LGA:LGA-14_3x2.5mm_P0.5mm_LayoutBorder3x4y",
    "C1": "Capacitor_SMD:C_0603_1608Metric",
    "C2": "Capacitor_SMD:C_0603_1608Metric",
    "C3": "Capacitor_SMD:C_0603_1608Metric",
    "R1": "Resistor_SMD:R_0603_1608Metric",
    "R2": "Resistor_SMD:R_0603_1608Metric",
    "J1": "Connector_JST:JST_SH_SM08B-SRSS-TB_1x08-1MP_P1.00mm_Horizontal",
}
VALOR = {"U1": "ICM-42688-P", "C1": "0,1 uF", "C2": "2,2 uF", "C3": "10 nF", "R1": "10 k", "R2": "10 k", "J1": "SM08B-SRSS-TB"}
uid = lambda *a: str(uuid.uuid5(uuid.NAMESPACE_URL, "bysp-imu1/" + "/".join(map(str, a))))

# ---------------------------------------------------------------- esquema
# Patillas a izquierda y derecha de cada símbolo.
LADOS = {
    "U1": (["12", "13", "14", "1", "4", "9"], ["8", "5", "6", "7", "2", "3", "10", "11"]),
    "J1": (["1", "2", "3", "4", "5", "6", "7", "8", "MP"], []),
}
SITIO = {"J1": (60, 90), "U1": (130, 88), "C1": (200, 60), "C2": (200, 75), "C3": (200, 90), "R1": (200, 110), "R2": (200, 125)}


def esquema():
    fuente = "(effects (font (size 1.27 1.27)))"
    libs, piezas = [], []
    raiz = uid("hoja")
    for ref, (x, y) in SITIO.items():
        izq, der = LADOS.get(ref, (["1"], ["2"]))
        ancho = {"U1": 15.24, "J1": 7.62}.get(ref, 5.08)
        n = max(len(izq), len(der))
        alto = n * 2.54 + 2.54
        arriba = round((n - 1) / 2) * 2.54
        x, y = round(x / 2.54) * 2.54, round(y / 2.54) * 2.54
        pines, etiquetas = [], []
        for lado, lista in ((-1, izq), (1, der)):
            for i, p in enumerate(lista):
                px, py = lado * (ancho + 2.54), arriba - i * 2.54
                nombre = TITULO[ref, p].split(" / ")[0].replace(" ", "_") if ref == "U1" else (RED[ref, p] if ref == "J1" else "~")
                pines.append(f'(pin passive line (at {px:g} {py:g} {0 if lado < 0 else 180}) (length 2.54) (name "{nombre}" {fuente}) (number "{p}" {fuente}))')
                etiquetas.append(
                    f'(global_label "{RED[ref, p]}" (shape passive) (at {x + px:g} {y - py:g} {180 if lado < 0 else 0}) (fields_autoplaced) '
                    f'(effects (font (size 1.27 1.27)) (justify {"right" if lado < 0 else "left"})) (uuid {uid(ref, p)}))'
                )
        tope = arriba + 2.54
        libs.append(
            f'(symbol "Toysco:{ref}" (in_bom yes) (on_board yes) (property "Reference" "{ref[0]}" (at 0 {tope + 1.27:g} 0) {fuente})'
            f'(property "Value" "{VALOR[ref]}" (at 0 {tope - alto - 2.54:g} 0) {fuente})'
            f'(symbol "{ref}_0_1" (rectangle (start {-ancho:g} {tope:g}) (end {ancho:g} {tope - alto - 1.27:g}) (stroke (width 0.254) (type default)) (fill (type background))))'
            f'(symbol "{ref}_1_1" {" ".join(pines)}))'
        )
        piezas.append(
            f'(symbol (lib_id "Toysco:{ref}") (at {x:g} {y:g} 0) (unit 1) (in_bom yes) (on_board yes) (dnp no) (uuid {uid(ref)})'
            f'(property "Reference" "{ref}" (at {x:g} {y - tope - 1.27:g} 0) {fuente})'
            f'(property "Value" "{VALOR[ref]}" (at {x:g} {y - tope + alto + 3.81:g} 0) {fuente})'
            f'(property "Footprint" "{FP[ref]}" (at {x:g} {y:g} 0) (effects (font (size 1.27 1.27)) hide))'
            + "".join(f'(pin "{p}" (uuid {uid(ref, p, "pin")}))' for p in izq + der)
            + f'(instances (project "{NOMBRE}" (path "/{raiz}" (reference "{ref}") (unit 1)))))'
            + "".join(etiquetas)
        )
    return (
        f'(kicad_sch (version 20230121) (generator eeschema) (uuid {raiz}) (paper "A4")\n'
        f'(title_block (title "Placa IMU Toysco") (date "2026-12-23") (rev "A") (company "Toysco Aerospace") (comment 1 "Sin fabricar ni ensayar"))\n'
        f'(lib_symbols {chr(10).join(libs)})\n{chr(10).join(piezas)}\n(sheet_instances (path "/" (page "1"))))\n',
        "(kicad_symbol_lib (version 20220914) (generator kicad_symbol_editor)\n" + "\n".join(libs).replace('"Toysco:', '"') + ")\n",
    )


# ---------------------------------------------------------------- placa
# Centro de la placa en (0, 0), Y hacia el conector. El morro queda en −Y.
PUESTO = {
    "U1": (0, -1, 90),
    "C1": (2.1, -3.6, 0),
    "C2": (2.1, -5.15, 0),
    "C3": (3.1, -0.5, 0),
    "R1": (-4.2, -1.5, 0),
    "R2": (4.2, 2.3, 0),
    "J1": (0, 6.9, 0),
}
PISTAS = [
    ("MISO", 0.2, [(-0.75, 0.1625), (-0.75, 1.2), (0.5, 2.45), (0.5, 4.9)]),
    ("MOSI", 0.2, [(-0.9125, -0.5), (-1.35, -0.5), (-1.35, 2.2), (-0.5, 3.05), (-0.5, 4.9)]),
    ("SCK", 0.2, [(-0.9125, -1), (-1.75, -1), (-1.75, 2.9), (-1.5, 3.15), (-1.5, 4.9)]),
    ("CS", 0.2, [(-0.9125, -1.5), (-2.15, -1.5), (-2.15, 2.7), (-2.5, 3.05), (-2.5, 4.9)]),
    ("CS", 0.2, [(-2.15, -1.5), (-3.375, -1.5)]),
    ("INT", 0.2, [(0.75, 0.1625), (0.75, 1.6), (1.5, 2.35), (1.5, 4.9)]),
    ("SYNC", 0.2, [(0.25, -2.1625), (0.25, -3.2), (0.15, -3.5)]),
    ("SYNC", 0.2, [(4.3, -3.5), (4.9, -2.9), (4.9, 0.7), (4.2, 1.4), (3.375, 1.4), (3.375, 2.3), (2.5, 3.175), (2.5, 4.9)]),
    ("3V3", 0.3, [(-3.5, 4.9), (-3.5, 3.3), (-5.025, 1.775), (-5.025, -4.4), (-4.275, -5.15), (1.325, -5.15), (1.325, -3.6)]),
    ("3V3", 0.25, [(1.325, -3.6), (0.75, -3.025), (0.75, -2.1625)]),
    ("3V3", 0.25, [(1.325, -3.6), (1.325, -3.0), (2.15, -2.175), (2.15, -0.9), (2.325, -0.5)]),
    ("3V3", 0.25, [(0.9125, -0.5), (2.325, -0.5)]),
    ("GND", 0.2, [(0.9125, -1), (1.35, -1), (1.6, -1.25)]),
    ("GND", 0.2, [(0.9125, -1.5), (1.35, -1.5), (1.6, -1.25)]),
    ("GND", 0.2, [(-0.25, 0.1625), (-0.25, 0.7), (0, 0.95)]),
    ("GND", 0.2, [(0.25, 0.1625), (0.25, 0.7), (0, 0.95)]),
    ("GND", 0.2, [(-0.25, -2.1625), (-0.25, -2.7), (-0.5, -2.95)]),
    ("GND", 0.2, [(-0.75, -2.1625), (-0.75, -2.7), (-0.5, -2.95)]),
    ("GND", 0.3, [(2.875, -3.6), (2.875, -2.7)]),
    ("GND", 0.3, [(2.875, -5.15), (4, -5.15)]),
    ("GND", 0.3, [(3.875, -0.5), (3.875, 0.5)]),
    ("GND", 0.3, [(5.025, 2.3), (6, 2.3)]),
    ("GND", 0.3, [(3.5, 4.9), (3.5, 3.6)]),
]
DORSO = [("SYNC", 0.2, [(0.15, -3.5), (4.3, -3.5)])]
VIAS = [("SYNC", 0.15, -3.5), ("SYNC", 4.3, -3.5)] + [
    ("GND", *p)
    for p in [(1.6, -1.25), (0, 0.95), (-0.5, -2.95), (2.875, -2.7), (4, -5.15), (3.875, 0.5), (6, 2.3), (3.5, 3.6)]
    + [(-8, 0), (8, 0), (0, -8), (-7, 3.8), (7.5, -3.5), (-7.5, -3.5), (-3.5, 0.5)]
]
AGUJEROS = [(-7.4, -7.4), (7.4, -7.4), (-7.4, 7.4), (7.4, 7.4)]
pt = lambda x, y: VECTOR2I(FromMM(100 + x), FromMM(100 + y))


def placa(ruta):
    b = pcbnew.NewBoard(str(ruta))
    d = b.GetDesignSettings()
    d.m_MinClearance = FromMM(0.15)
    d.m_TrackMinWidth = FromMM(0.2)
    d.m_ViasMinSize = FromMM(0.5)
    d.m_MinThroughDrill = FromMM(0.3)
    d.m_CopperEdgeClearance = FromMM(0.25)
    d.m_HoleClearance = FromMM(0.2)
    d.m_HoleToHoleMin = FromMM(0.25)
    d.SetBoardThickness(FromMM(1.6))
    clase = d.m_NetSettings.m_DefaultNetClass
    clase.SetClearance(FromMM(0.15))
    clase.SetTrackWidth(FromMM(0.2))
    clase.SetViaDiameter(FromMM(0.5))
    clase.SetViaDrill(FromMM(0.3))
    t = b.GetTitleBlock()
    t.SetTitle("Placa IMU Toysco")
    t.SetRevision("A")
    t.SetDate("2026-12-23")
    b.SetTitleBlock(t)
    redes = {}
    for n in dict.fromkeys(RED.values()):
        redes[n] = pcbnew.NETINFO_ITEM(b, n)
        b.Add(redes[n])
    for ref, (x, y, giro) in PUESTO.items():
        lib, nombre = FP[ref].split(":")
        f = pcbnew.FootprintLoad(str(HUELLAS / (lib + ".pretty")), nombre)
        f.SetFPID(pcbnew.LIB_ID(lib, nombre))
        f.SetReference(ref)
        f.SetValue(VALOR[ref])
        f.SetPath(pcbnew.KIID_PATH("/" + uid(ref)))
        b.Add(f)
        f.SetPosition(pt(x, y))
        f.SetOrientationDegrees(giro)
        for p in f.Pads():
            p.SetNet(redes[RED[ref, p.GetNumber()]])
        f.Reference().SetTextSize(VECTOR2I(FromMM(0.8), FromMM(0.8)))
        f.Reference().SetTextThickness(FromMM(0.12))
    for ref, x, y in (("U1", -2.5, -3.5), ("C1", 4.6, -2.1), ("C2", 2.1, -6.6), ("C3", 6.2, -0.5), ("R1", -4.2, -2.8), ("R2", 5.6, 1), ("J1", -6.4, 4.4)):
        b.FindFootprintByReference(ref).Reference().SetPosition(pt(x, y))
    # Tornillo M2 con cabeza de hasta 3,8 mm. El patio de la biblioteca es
    # mayor y chocaría con el conector.
    for i, (x, y) in enumerate(AGUJEROS):
        f = pcbnew.FootprintLoad(str(HUELLAS / "MountingHole.pretty"), "MountingHole_2.2mm_M2")
        for g in f.GraphicalItems():
            if g.GetLayer() == pcbnew.F_CrtYd:
                g.SetLayer(pcbnew.Dwgs_User)
        f.SetReference(f"H{i + 1}")
        f.Reference().SetVisible(False)
        f.Value().SetVisible(False)
        f.SetAttributes(pcbnew.FP_EXCLUDE_FROM_BOM | pcbnew.FP_EXCLUDE_FROM_POS_FILES | pcbnew.FP_BOARD_ONLY | pcbnew.FP_ALLOW_MISSING_COURTYARD)
        b.Add(f)
        f.SetPosition(pt(x, y))
        for p in f.Pads():
            p.SetLocalClearance(FromMM(0.9))

    def linea(a, c, capa, ancho, centro=None):
        s = pcbnew.PCB_SHAPE(b)
        s.SetLayer(capa)
        s.SetWidth(FromMM(ancho))
        if centro:
            s.SetShape(pcbnew.SHAPE_T_ARC)
            s.SetCenter(pt(*centro))
        s.SetStart(pt(*a))
        s.SetEnd(pt(*c))
        b.Add(s)

    # Contorno de 20 × 20 mm con esquinas de 1 mm.
    for i in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][i]
        g = lambda x, y: (x * c - y * s, x * s + y * c)
        linea(g(-9, -10), g(9, -10), pcbnew.Edge_Cuts, 0.1)
        linea(g(9, -10), g(10, -9), pcbnew.Edge_Cuts, 0.1, g(9, -9))
    for capa, lista in ((pcbnew.F_Cu, PISTAS), (pcbnew.B_Cu, DORSO)):
        for n, ancho, pts in lista:
            for a, c in zip(pts, pts[1:]):
                p = pcbnew.PCB_TRACK(b)
                p.SetStart(pt(*a))
                p.SetEnd(pt(*c))
                p.SetWidth(FromMM(ancho))
                p.SetLayer(capa)
                p.SetNet(redes[n])
                b.Add(p)
    for n, x, y in VIAS:
        v = pcbnew.PCB_VIA(b)
        v.SetPosition(pt(x, y))
        v.SetWidth(FromMM(0.5))
        v.SetDrill(FromMM(0.3))
        v.SetNet(redes[n])
        b.Add(v)

    def zona(capa, pts, veto=False):
        z = pcbnew.ZONE(b)
        z.SetLayer(capa)
        z.AddPolygon(pcbnew.VECTOR_VECTOR2I([pt(*p) for p in pts]))
        if veto:
            z.SetIsRuleArea(True)
            z.SetDoNotAllowCopperPour(True)
            z.SetDoNotAllowTracks(True)
            z.SetDoNotAllowVias(True)
            z.SetDoNotAllowPads(False)
            z.SetDoNotAllowFootprints(False)
        else:
            z.SetNet(redes["GND"])
            z.SetLocalClearance(FromMM(0.2))
            z.SetMinThickness(FromMM(0.2))
            z.SetThermalReliefGap(FromMM(0.2))
            z.SetThermalReliefSpokeWidth(FromMM(0.25))
            z.SetIslandRemovalMode(pcbnew.ISLAND_REMOVAL_MODE_ALWAYS)
        b.Add(z)

    borde = [(-9.7, -9.7), (9.7, -9.7), (9.7, 9.7), (-9.7, 9.7)]
    zona(pcbnew.F_Cu, borde)
    zona(pcbnew.B_Cu, borde)
    # Sin cobre bajo el chip, para no apoyarlo sobre relieve.
    zona(pcbnew.F_Cu, [(-0.55, -1.8), (0.55, -1.8), (0.55, -0.2), (-0.55, -0.2)], True)

    def texto(t, x, y, capa=pcbnew.F_SilkS, alto=0.9):
        q = pcbnew.PCB_TEXT(b)
        q.SetText(t)
        q.SetLayer(capa)
        q.SetPosition(pt(x, y))
        q.SetTextSize(VECTOR2I(FromMM(alto), FromMM(alto)))
        q.SetTextThickness(FromMM(0.13))
        q.SetMirrored(capa == pcbnew.B_SilkS)
        b.Add(q)

    texto("Toysco IMU-1 A", 0, -8.9)
    # Flecha al morro: eje X del sensor.
    for a, c in (((-7.4, 1.8), (-7.4, -2.6)), ((-7.4, -2.6), (-8, -1.8)), ((-7.4, -2.6), (-6.8, -1.8))):
        linea(a, c, pcbnew.F_SilkS, 0.15)
    texto("X", -8.7, -2.4)
    texto("Toysco Aerospace", 0, -5, pcbnew.B_SilkS, 1.1)
    texto("Colombia", 0, -3, pcbnew.B_SilkS, 1.1)
    for i in range(8):
        texto(f"{i + 1} {RED['J1', str(i + 1)]}", -3.6 if i < 4 else 3.6, 0.2 + (i % 4) * 1.4, pcbnew.B_SilkS, 0.8)
    b.BuildConnectivity()
    pcbnew.ZONE_FILLER(b).Fill(b.Zones())
    pcbnew.SaveBoard(str(ruta), b)
    return b


# ---------------------------------------------------------- comprobaciones
def nudos(texto):
    """Redes del netlist de KiCad como conjuntos de (pieza, patilla)."""
    out = {}
    for bloque in re.split(r'\(net \(code', texto)[1:]:
        n = re.search(r'\(name "([^"]*)"\)', bloque)[1].lstrip("/")
        out[n] = set(re.findall(r'\(node \(ref "([^"]+)"\) \(pin "([^"]+)"\)', bloque))
    return out


def revisa(carpeta, b):
    esperado = {}
    for k, n in RED.items():
        esperado.setdefault(n, set()).add(k)
    kicad("sch", "export", "netlist", "-o", carpeta / "red.net", carpeta / f"{NOMBRE}.kicad_sch")
    esq = nudos((carpeta / "red.net").read_text())
    assert esq == esperado, "El esquema no coincide con el registro"
    pcb = {}
    for f in b.GetFootprints():
        for p in f.Pads():
            if p.GetNetname():
                pcb.setdefault(p.GetNetname(), set()).add((f.GetReference(), p.GetNumber()))
    assert pcb == esperado, "La placa no coincide con el registro"
    informe = carpeta / "drc.txt"
    pcbnew.WriteDRCReport(b, str(informe), pcbnew.EDA_UNITS_MILLIMETRES, True)
    t = informe.read_text()
    assert "Found 0 unconnected pads" in t, t
    # La consola no carga la tabla de bibliotecas de huellas; ese aviso no es de la placa.
    errores = [x for x in re.split(r"\n(?=\[)", t) if x.startswith("[") and not x.startswith("[lib_footprint_issues]")]
    return errores


def kicad(*a):
    r = subprocess.run(["kicad-cli", *map(str, a)], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr or r.stdout)


def genera(carpeta):
    sch, sim = esquema()
    (carpeta / f"{NOMBRE}.kicad_sch").write_text(sch)
    (carpeta / "Toysco.kicad_sym").write_text(sim)
    (carpeta / "sym-lib-table").write_text('(sym_lib_table\n  (lib (name "Toysco") (type "KiCad") (uri "${KIPRJMOD}/Toysco.kicad_sym") (options "") (descr "Placa IMU Toysco"))\n)\n')
    b = placa(carpeta / f"{NOMBRE}.kicad_pcb")
    return b


def fabrica(carpeta):
    pcb = carpeta / f"{NOMBRE}.kicad_pcb"
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        kicad("pcb", "export", "gerbers", "-l", "F.Cu,B.Cu,F.Paste,F.SilkS,B.SilkS,F.Mask,B.Mask,Edge.Cuts", "-o", str(t) + "/", pcb)
        kicad("pcb", "export", "drill", "--excellon-separate-th", "-o", str(t) + "/", pcb)
        kicad("pcb", "export", "pos", "--format", "csv", "--units", "mm", "-o", t / "posiciones.csv", pcb)
        (t / "materiales.csv").write_text("\ufeff" + "\r\n".join(";".join(f'"{v}"' for v in f) for f in [["Pieza", "Descripción", "Cantidad"], *R["materiales"]]) + "\r\n")
        (t / "LEEME.txt").write_text(
            "Placa IMU Toysco, revisión A. Sin fabricar ni ensayar.\n"
            "20 x 20 mm, 2 capas, FR-4 de 1,6 mm, cobre de 35 um.\n"
            "Pista minima 0,2 mm, separacion minima 0,15 mm, via 0,5 / 0,3 mm.\n"
            "Montaje por reflujo en una cara. U1 es un LGA sin patillas.\n"
            "Alimentacion de 3,3 V. No conectar a 5 V.\n"
        )
        with zipfile.ZipFile(carpeta / f"{NOMBRE}-fabricacion.zip", "w", zipfile.ZIP_DEFLATED) as z:
            for f in sorted(t.iterdir()):
                i = zipfile.ZipInfo(f.name, (2026, 12, 23, 0, 0, 0))
                z.writestr(i, f.read_bytes(), zipfile.ZIP_DEFLATED)
        kicad("sch", "export", "svg", "-e", "-o", str(t) + "/", carpeta / f"{NOMBRE}.kicad_sch")
        (carpeta / "esquema.svg").write_text((t / f"{NOMBRE}.svg").read_text())
        for cara, l, extra in (("superior", "F", []), ("inferior", "B", ["--mirror"])):
            partes = []
            for capas in (f"{l}.Cu,{l}.Mask,Edge.Cuts", f"{l}.SilkS,Edge.Cuts"):
                kicad("pcb", "export", "svg", *extra, "-l", capas, "--page-size-mode", "2", "--exclude-drawing-sheet", "-o", t / "cara.svg", pcb)
                partes.append((t / "cara.svg").read_text())
            # La serigrafía va encima y en claro para que se lea en las dos caras.
            letras = partes[1][partes[1].index("<g") : partes[1].rindex("</svg>")].replace("#E8B2A7", "#F2EDA1")
            (carpeta / f"cara_{cara}.svg").write_text(partes[0].replace("</svg>", letras + "</svg>"))


limpia = lambda s: re.sub(r"\(tstamp [^)]*\)|\s+", "", s)


def main():
    check = "--check" in sys.argv
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        b = genera(t)
        errores = revisa(t, b)
        for e in errores:
            print(e)
        if errores:
            raise SystemExit(f"{len(errores)} avisos de reglas de diseño")
        if check:
            for n in (f"{NOMBRE}.kicad_sch", f"{NOMBRE}.kicad_pcb", "Toysco.kicad_sym"):
                if sorted(limpia(l) for l in (t / n).read_text().splitlines()) != sorted(limpia(l) for l in (DESTINO / n).read_text().splitlines()):
                    raise SystemExit(f"{n} no está al día")
            with zipfile.ZipFile(DESTINO / f"{NOMBRE}-fabricacion.zip") as z:
                assert z.testzip() is None and len(z.namelist()) >= 12
        else:
            DESTINO.mkdir(exist_ok=True)
            genera(DESTINO)
            fabrica(DESTINO)
            for f in DESTINO.glob("*.kicad_prl"):
                f.unlink()
    print(f"{NOMBRE}: esquema y placa iguales al registro, {len(set(RED.values()))} redes, reglas de diseño sin avisos")


if __name__ == "__main__":
    main()
