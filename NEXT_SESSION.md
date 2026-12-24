# Continuidad

Fecha: 2026-12-24. Punto de partida de la última sesión: `main` en `5700158`, fusión de la pull request 24, desplegada y verificada. El cambio de nombre a Toysco y el Jaguar R1 se desarrollaron en `claude/modest-thompson-bc2gwr`. El commit vigente es la punta de `main`.

## Nombre

- La empresa se llama Toysco Aerospace. Conserva las claves `bysp.*` del navegador y el prefijo de caché: cambiarlas borra proyectos guardados.

## Jaguar R1

- Lee `docs/jaguar/MEMORIA.md`. Datos en `projects/jaguar/registro.js`, cálculo en `calculo.js`, forma en `geometria.js`, página en `jaguar.html` y `jaguar-ui.js`.
- Tras editar: `node tests/jaguar.test.cjs` y `node tests/jaguar.e2e.cjs`. La primera comprueba el contraste con el Falcon 9.
- Alcance: concepto y actuaciones. No se hace diseño interno de motores, propelentes ni guiado. Los motores serán propiedad de Toysco y aquí solo están sus requisitos.
- Revisión B: segunda etapa de hidrógeno. Faltan aislamiento y evaporación.
- Revisión C: regreso de la nave en `nave.js`, contrastado con el STS-3. Lo más débil son las masas.
- Revisión D: `estructura.js` (paredes y masas), `partes.js` (98 piezas) y `core/ensamble.js` (armado). Si cambias `hip` o los parámetros, compara `eps1` y `eps2` de `registro.js` con el cálculo; la prueba exige 0,1 de diferencia como máximo.
- Siguiente: probetas de soldadura de acero 301, visitas a talleres, elementos finitos de una cúpula, concepto de escape de la tripulación.

## Probetas de soldadura

- `soldadura.html`, `soldadura-ui.js` y `projects/jaguar/soldadura.js`. Pruebas `tests/soldadura.*`. Clave guardada: `toysco-soldadura-1`.
- Nada se ha ensayado. Al llegar resultados reales, revisar `hip.soldadura` en `estructura.js`, hoy 0,9.
- El plan necesita aprobación de un ingeniero de soldadura y ASTM E8 vigente.

## Toysco Hidrógeno

- Lee `docs/hidrogeno/MEMORIA.md`. Reglas en `projects/hidrogeno/operacion.js`, cálculo en `calculo.js`, página en `hidrogeno.html` y `hidrogeno-ui.js`.
- Paquete técnico en `ingenieria.js`; propiedades en `termo.js`, generado con `python tools/hidrogeno_termo.py` y comprobado con `--check`.
- Tras editar: `node tests/hidrogeno.test.cjs` y `node tests/hidrogeno.e2e.cjs`.
- No cambies la clave `toysco-hidrogeno-1` ni quites tipos de registro: los libros guardados dejarían de abrir.
- Siguiente, si el responsable lo aprueba: servidor con usuarios y permisos para que varias personas usen el mismo libro.

## Cóndor S1 Solar

- Datos en `projects/condor/registro.js`, física en `calculo.js`, forma en `geometria.js`, página en `condor.html` y `condor-ui.js`. Lee `docs/condor/MEMORIA.md` y `docs/condor/DECISIONES.md`.
- Tras cambiar masas, planta o laminado: `python3 tools/condor_fem.py`, `node tests/condor.test.cjs` y `node tests/condor.e2e.cjs`.
- Flameo en `aeroelastica.js`, con pruebas en `tests/condor-flameo.test.cjs`. El S1 lleva contrapeso de alerón al 50 % (`contrapeso` en `registro.js`). Sin él no llega a 1,2 VD.
- Siguiente: bajar 2,5 kg para volver a la meta de 300, flameo de cola y timones, contraste con OpenVSP, perfil laminar, superficies STEP y cotizar moldes, hélice, ingeniería y ensayos. Confirmar los RAC vigentes con Aerocivil.

## Hecho

- `sistemas.html`: equipos en 3D, cálculo y salidas de 19 modelos, con armado y conexiones. Datos en `projects/flota/equipos.js`.
- Fuselajes de `modules17/` desde superficies exactas. Ejes de `aero.js`: morro en −y, izquierda en +x.

- C19 revisión D: carenado desde superficies exactas, a 0,036 mm del sólido como máximo.
- Acabado Toysco Acero con bandera de Colombia y cóndor en las 19 aeronaves y el C19 (`core/acabado.js`). Solo afecta al visor y al GLB.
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
- D18 y L19 llevan motores eléctricos y sistemas desde el 23 dic 2026, por decisión del responsable. Entonces no había cohetes; el Jaguar R1 se añadió el 24 dic 2026.

## Siguiente

1. Imprimir un brazo de la revisión E y medirlo. Ensayar vibración y temperatura en banco.
2. Elegir cámara. Condiciona masa, disparo y el contacto abierto con U4.
3. Banco del motor con la Gemfan 5136, para sustituir la extrapolación.
4. Elegir un modelo de la flota y diseñar su estructura, soportes y cableado. El X4 es el más sencillo.
5. Revisión humana de la placa Toysco-IMU-1 (`projects/sensores/imu1/`) y cotización de fabricación. Se regenera con `python3 tools/placa_imu.py` y se comprueba con `--check` (KiCad 7).
6. Comprar una placa de distribución y medir su temperatura con la corriente máxima. Diseñar las fijaciones de los equipos al casco.
7. Corregir la posición del ala o de los motores del VTOL: margen estático negativo.

## Espera a una persona

- Revisión de los STEP en CAD (M2) y medidas de los componentes comprados.
- Proveedor del tornillo M3 para sujetar 70 mm.
- Permiso para retirar `gallery.js`, `mini.js`, `assembly.js` y `kit.css`, sin uso.

## Comprobar

`node pruebas.cjs --e2e` · `python tools/cascos_flota.py --check` · `python build_c19.py --check` · `python tools/cad_c19.py --check` y `--variante` · `python tools/interferencias_c19.py`
