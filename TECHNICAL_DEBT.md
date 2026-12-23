# Deuda técnica

| Prioridad | Asunto | Acción |
|---|---|---|
| Alta | Cubierta 05 como malla | Sólido en build123d (ADR 0002) |
| Alta | `build_c19.py` extrae `cowl` de `master.js` recortando texto y ejecutándolo | Exportar la función |
| Media | Contornos de 01, 03 y 06 en `c19.js` | Llevarlos al registro |
| Media | `gallery.js`, `mini.js`, `assembly.js`, `kit.css` sin uso en páginas | Retirar con autorización |
| Media | `model.js?v=800` y `?v=900`, `view.js?v=1500` y `?v=1600` son el mismo archivo | Unificar versiones |
| Media | Tres visores distintos (`view.js`, `flight-view.js`, `app.js`) | Unificar tras definir requisitos |
| Media | `view.js` recorta por software en CPU | Medir en teléfonos reales antes de cambiar |
| Baja | Versiones de caché manuales | Generarlas por contenido |
| Baja | `lab.js`, `app.js` y `studio.js` insertan HTML con plantillas | Revisar cada origen de datos |
