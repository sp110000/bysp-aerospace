# Deuda técnica

| Prioridad | Asunto | Acción |
|---|---|---|
| Media | `modules17/` (160 mm) y `projects/flota/cascos/` (tamaño real) parten de `aero.js` por dos generadores | Unificarlos cuando haya estructura interna |
| Media | `models16/` conserva las mallas de exposición antiguas | Regenerarlas o retirarlas con autorización |
| Media | `gallery.js`, `mini.js`, `assembly.js`, `kit.css` sin uso en páginas | Retirar con autorización |
| Media | `view.js?v=1500` y `?v=1600` son el mismo archivo | Unificar versiones |
| Media | Tres visores distintos (`view.js`, `flight-view.js`, `app.js`) | Unificar tras definir requisitos |
| Media | `view.js` recorta por software en CPU | Medir en teléfonos reales antes de cambiar |
| Baja | Versiones de caché manuales | Generarlas por contenido |
| Baja | `lab.js`, `app.js` y `studio.js` insertan HTML con plantillas | Revisar cada origen de datos |
