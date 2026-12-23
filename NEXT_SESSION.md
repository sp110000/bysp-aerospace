# Continuidad

Fecha: 2026-12-23. Rama `claude/modest-thompson-bc2gwr`, sobre `main` en `3da9ad8`. Sin pull request ni despliegue.

## Hecho

- C19 revisión D: carenado desde superficies exactas, a 0,036 mm del sólido como máximo.
- Acabado BySP Acero con bandera de Colombia y cóndor en las 19 aeronaves y el C19 (`core/acabado.js`). Solo afecta al visor y al GLB.
- Sección 14 de `CLAUDE.md` retirada a petición del usuario.
- Sistemas del C19 (`projects/c19/sistemas.js`) y arquitectura de 17 plataformas (`projects/flota/sistemas.js`).

## Decisiones

- La tabla de T-Motor empieza en unos 550 gf por motor. El vuelo estacionario pide unos 200 gf y se extrapola con T^1,5.
- Se omite la fila del 65 % con T5143S: repite la corriente del 60 %.
- XT60: 30 A continuos y 60 A instantáneos, según Holybro. Otros vendedores publican valores mayores.
- D18 y L19 quedan fuera de motorización y guiado. El repositorio no contiene cohetes.

## Siguiente

1. Revisión E del C19: brazo más rígido y resistente al calor, soporte del GNSS y paso de cables.
2. Elegir cámara. Condiciona masa, disparo y el contacto abierto con U4.
3. Banco del motor con la Gemfan 5136, para sustituir la extrapolación.
4. Fijar masa y tamaño reales de las diez maquetas de 160 mm antes de dimensionarlas.

## Espera a una persona

- Revisión de los STEP en CAD (M2) y medidas de los componentes comprados.
- Proveedor del tornillo M3 para sujetar 68 mm.
- Permiso para retirar `gallery.js`, `mini.js`, `assembly.js` y `kit.css`, sin uso.

## Comprobar

`node pruebas.cjs --e2e` · `python build_c19.py --check` · `python tools/cad_c19.py --check` y `--variante` · `python tools/interferencias_c19.py`
