# Auditoría inicial · 23 dic 2026

Base auditada: `fbd1def` (ingeniería en `94613a9`). Alcance real: lectura completa de la cadena del C19 (`c19*`, `model.js`, `export.js`, `view.js`, `master.js`, `modules.js`, `build_c19.py`, `sw.js`), lectura parcial de `studio.js`, `fleet.js`, `app.js`, `operations.js`, `index.html`, y análisis automático de referencias en el resto. `lab.js`, `power.js`, `aero.js`, `livery.js`, `flow.js`, `trials.js`, `ops-ui.js` y `parts-ui.js` no se leyeron línea a línea. Sus pruebas pasan.

## Hallazgos

| # | Gravedad | Hallazgo | Evidencia | Estado |
|---|---|---|---|---|
| 1 | Alta | La cubierta B no asienta. Las tuercas y arandelas M3 de las uniones interiores (±30,4, ±30,4) invaden la pared unos 51 mm³ cada una. La tornillería no tenía volumen en el modelo. | `tools/interferencias_c19.py` sobre la cubierta B | Corregido en C |
| 2 | Alta | La prueba del C19 revisaba objetos en memoria. Nadie abría el ZIP. | `c19.test.cjs` en B | Corregido, `core/paquete.js` |
| 3 | Media | Datos del C19 repetidos en código, HTML, textos y nombre de archivo. | `c19.html`, `c19.js` | Corregido, `projects/c19/registro.js` |
| 4 | Media | La lista de herrajes se tomaba por posición (`slice(8, -1)`) de otra familia. | `c19.js` en B | Corregido |
| 5 | Media | `componentes.csv` daba costo de material con 80 000 COP/kg por defecto, sin decir que es un supuesto. | `model.js`, `export.js` | Rotulado. Falta cotizar |
| 6 | Media | Las arandelas inferiores del adaptador tocan el volumen ilustrativo de cámara (14,9 mm³ en total). | Mismo control | Abierto hasta elegir cámara |
| 7 | Media | El tornillo M3 exterior sujeta 68 mm. Longitud poco habitual y sin proveedor. | BOM C14 | Abierto |
| 8 | Media | La altura de la torre FC/ESC se publica como 16,1 y 18,3 mm. El modelo supone 18,8 mm. El eje del V2207 aparece como 4 y 5 mm. El patrón 16 × 16 no figura en las fichas consultadas. | Fichas de vendedores y manual | Abierto, medir |
| 9 | Media | Sin integración continua. | Sin `.github/workflows` | Añadida. [Primera ejecución correcta](https://github.com/sp110000/bysp-aerospace/actions/runs/51235366692) |
| 10 | Baja | `c19.html`, `campo.html` y `taller.html` se servían desde caché aunque hubiera versión nueva. | `sw.js` | Corregido |
| 11 | Baja | Banda roja dentada en el visor: se coloreaban triángulos largos enteros. | Capturas | Corregido, solo presentación |
| 12 | Baja | Código sin uso en producción: `gallery.js`, `mini.js`, `assembly.js`, `kit.css`. `kit.js` y `solid.js` solo se usan en pruebas. Unas 1450 líneas. | Búsqueda de referencias | Abierto. No se borra sin acuerdo |

## Estado de las pruebas heredadas
Las 12 pruebas de Node pasaban antes del cambio y siguen pasando.

## Qué es cada cosa en el C19

| Categoría | Contenido |
|---|---|
| Geometría conceptual | Acabado de color, cámara, aislante y aro de barrido |
| Geometría paramétrica | Piezas 01, 02, 03, 04, 06 y 07 por extrusión. 05 por script como malla |
| Referencias comerciales | ESC, FC, RP4TD, batería y motor como envolventes de ficha |
| Dimensión verificada físicamente | Ninguna |
| Piezas fabricadas o inspeccionadas | Ninguna registrada |
| Ensamblaje comprobado | Solo digital: interferencias y cantidades |
| Pendiente | GNSS, cableado, antenas, cintas, retención, resistencia, térmica, control |

## Despliegue
GitHub Pages publica la raíz de `main`. La última publicación registrada, `fbd1def`, terminó bien y la dirección responde 200. Una fusión en `main` equivale a desplegar.
