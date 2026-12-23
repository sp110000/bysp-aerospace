# Continuidad

Fecha: 2026-12-23. `main` en `6b5ef92`, fusión de la pull request 18, desplegada y verificada: 113 archivos idénticos, recorrido completo en producción y actualización de un visitante con caché antigua.

La rama `claude/modest-thompson-bc2gwr` añade los equipos de la flota y los fuselajes nuevos. Pull request 19 abierta. Fusión y despliegue los decide el usuario.

## Hecho

- `sistemas.html`: equipos en 3D, cálculo y salidas de 19 modelos, con armado y conexiones. Datos en `projects/flota/equipos.js`.
- Fuselajes de `modules17/` desde superficies exactas. Ejes de `aero.js`: morro en −y, izquierda en +x.

- C19 revisión D: carenado desde superficies exactas, a 0,036 mm del sólido como máximo.
- Acabado BySP Acero con bandera de Colombia y cóndor en las 19 aeronaves y el C19 (`core/acabado.js`). Solo afecta al visor y al GLB.
- Sección 14 de `CLAUDE.md` retirada a petición del usuario.
- Sistemas del C19 (`projects/c19/sistemas.js`) y arquitectura de 19 plataformas (`projects/flota/sistemas.js`).

- C19 revisión E: brazo nervado de 9 mm, pasos de cable en el carenado y plataforma del GNSS. Ruta de cables comprobada contra los sólidos.

- `componentes.html` y `sensores.html`. El programa de sensores va de S0 a S5 en `projects/sensores/registro.js`.

## Decisiones

- El brazo pasa a PC Blend antes de girar motores con carga: 113 °C frente a 92 °C medidos por T-Motor en el motor.
- La plataforma admite 25 × 25 mm porque el vendedor del AN122 no publica medidas.

- La tabla de T-Motor empieza en unos 550 gf por motor. El vuelo estacionario pide unos 200 gf y se extrapola con T^1,5.
- Se omite la fila del 65 % con T5143S: repite la corriente del 60 %.
- XT60: 30 A continuos y 60 A instantáneos, según Holybro. Otros vendedores publican valores mayores.
- D18 y L19 llevan motores eléctricos y sistemas desde el 23 dic 2026, por decisión del responsable. El repositorio no contiene cohetes.

## Siguiente

1. Imprimir un brazo de la revisión E y medirlo. Ensayar vibración y temperatura en banco.
2. Elegir cámara. Condiciona masa, disparo y el contacto abierto con U4.
3. Banco del motor con la Gemfan 5136, para sustituir la extrapolación.
4. Elegir un modelo de la flota y diseñar su estructura, soportes y cableado. El X4 es el más sencillo.
5. Revisión humana de la placa BySP-IMU-1 (`projects/sensores/imu1/`) y cotización de fabricación. Se regenera con `python3 tools/placa_imu.py` y se comprueba con `--check` (KiCad 7).
6. Comprar una placa de distribución y medir su temperatura con la corriente máxima. Diseñar las fijaciones de los equipos al casco.
7. Corregir la posición del ala o de los motores del VTOL: margen estático negativo.

## Espera a una persona

- Revisión de los STEP en CAD (M2) y medidas de los componentes comprados.
- Proveedor del tornillo M3 para sujetar 70 mm.
- Permiso para retirar `gallery.js`, `mini.js`, `assembly.js` y `kit.css`, sin uso.

## Comprobar

`node pruebas.cjs --e2e` · `python tools/cascos_flota.py --check` · `python build_c19.py --check` · `python tools/cad_c19.py --check` y `--variante` · `python tools/interferencias_c19.py`
