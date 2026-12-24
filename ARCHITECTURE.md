# Arquitectura

Sitio estático sin compilación, publicado desde `main`. Los módulos son guiones clásicos que también cargan en Node, por lo que las pruebas ejecutan el mismo código que el navegador.

```
projects/c19/registro.js   definición maestra del C19
        │
        ├── build_c19.py ──► c19-skin.js   cubierta 05 (malla)
        ├── c19.js                         piezas, ensamble, BOM, paquete
        │     └── export.js                STL, 3MF, ZIP, camas
        ├── c19.html                       visor y expediente
        ├── tools/cad_c19.py ──► projects/c19/step/   sólidos exactos y ensamble
        └── tools/interferencias_c19.py    booleanas del ensamble
core/paquete.js    reabre el ZIP y lo contrasta con el inventario
core/madurez.js    escala M0–M8 con evidencia
projects/flota/equipos.js      catálogo, colocación y cálculo de 19 modelos
        ├── tools/cascos_flota.py ──► cascos.js y cascos/*.bin, con control de choques
        ├── core/componentes.js        geometría de los equipos
        └── projects/flota/conjunto.js ──► sistemas.html
projects/flota/montaje.js      armado y conexiones, derivados de equipos.js
projects/componentes/registro.js ──► componentes.html
core/imu.js, core/mems.js, projects/sensores/registro.js ──► sensores.html
master.js          registro de los 19 conceptos (pendiente de migrar)
```

Reglas:
- Un dato del C19 se escribe una vez, en el registro. `registro.con({...})` deriva una variante completa. Las posiciones de los volúmenes comerciales también se derivan de los parámetros. `build_c19.py` genera `c19-skin.js` y `tools/cad_c19.py` comprueba su distancia al sólido. `projects/c19/sistemas.js` calcula los sistemas a partir del registro. `core/acabado.js` viste cualquier conjunto montado sin tocar sus piezas.
- `core/paquete.js` no importa `export.js`. Un error del exportador no puede ocultarse a sí mismo.
- Cambiar geometría exige revisión nueva, entrada en `historial`, `python build_c19.py`, `python tools/cad_c19.py` y ambos `--check`.
- Cambiar un recurso exige subir su `?v=` en HTML y en `sw.js`, además del identificador de la caché. `tests/sitio.test.cjs` comprueba la coincidencia.

- Cambiar `equipos.js` o `aero.js` exige `python tools/cascos_flota.py` y después `--check`. El tamaño del casco influye en las masas y viceversa solo a través de `cascos.js`.

Decisiones en [docs/adr](docs/adr).

## Toysco Hidrógeno

`projects/hidrogeno/operacion.js` define los registros, valida cada uno y calcula el estado repitiendo el libro completo. `registro.js` guarda datos con fuente y `calculo.js` el balance de la planta. `hidrogeno-ui.js` genera los formularios desde esas definiciones.

## Jaguar R1

`projects/jaguar/registro.js` guarda datos públicos con fuente e hipótesis. `calculo.js` deriva masas, subida y largos; `geometria.js` usa esos largos. `nave.js` calcula el regreso de la nave, sus sistemas y los requisitos de los motores propios. `estructura.js` calcula paredes y masas; `partes.js` deriva de ahí la lista de piezas y `core/ensamble.js` controla el armado. `jaguar-ui.js` solo muestra y edita. El visor es `estudio3d.js`, a 200 unidades por metro.

## Cóndor S1

```
projects/condor/registro.js + materiales.js   datos y fuentes
        ├── tools/condor_xfoil.py ──► polares.js
        ├── calculo.js     masas, vuelo, estructura, presupuesto
        │     └── tools/condor_fem.py ──► fem.js
        ├── geometria.js   piezas 3D y maqueta, con las mismas medidas y células
        └── condor-ui.js + estudio3d.js ──► condor.html
```
