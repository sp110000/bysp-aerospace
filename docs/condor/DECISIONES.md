# Decisiones del Cóndor S1

| Nº | Decisión | Motivo | Se revisa si |
|---|---|---|---|
| 1 | Sándwich de carbono como arquitectura principal. Jaula 4130 como variante aparte | Corrección prioritaria del responsable. Masas, laminado y costos se calculan por separado | Un ingeniero estructural propone otra |
| 2 | Perfil NACA 4415 | Conocido, grueso para el larguero y fácil de repetir en XFOIL | Se contrasta un perfil laminar moderno |
| 3 | Cola en T montada en el tubo, con la deriva sobre todo hacia abajo | Silueta pedida, rueda en la punta y hélice protegida del suelo | La estela afecta a la hélice |
| 4 | Motor al final del tubo de cola | Silueta pedida con hélice propulsora. Es decisión propia, no un dato del Sunseeker II | Vibración o centrado lo impiden |
| 5 | Batería detrás del piloto y bajo el larguero | Equilibra el avión al 30 % de la cuerda | El estudio de incendio pide otra zona |
| 6 | Resistencia de ficha al 50 % y factor 1,5 | Margen propio por defectos, fatiga y agujeros mientras no haya probetas | Hay ensayos de probetas |
| 7 | Solo se cuentan células enteras que caben | Evita prometer superficie que la forma no permite | Cambia el formato de célula |
| 8 | Las partidas sin precio no suman y se avisa | Un precio inventado escondería el riesgo | Llegan cotizaciones |
| 9 | Visor propio en `estudio3d.js` | Perspectiva, sombra y transparencia sin librería nueva. El visor de la flota no cambia | Hace falta importar CAD |
| 10 | El rótulo sigue a la variante: «CÓNDOR S1 SOLAR» o «CÓNDOR S1-T SOLAR» | La corrección renombra la versión principal | Lo pide el responsable |

## Herramientas

| Herramienta | Decisión |
|---|---|
| XFOIL, CalculiX, Python | En uso, desde `tools/` y en la integración continua |
| JavaScript y WebGL2 | En uso, sin dependencias nuevas |
| FreeCAD, Open CASCADE, CadQuery | Próxima etapa: superficies maestras y STEP |
| OpenVSP | Próximo contraste aerodinámico |
| OpenFOAM, Gmsh, ParaView | No ejecutados. No hay resultados CFD |
| NumPy, SciPy, Three.js, WebAssembly | No hicieron falta |
