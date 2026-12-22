# BySP Aerospace OS V2

Estudio web de chasis modulares X4, X6 y X8 para prototipos de banco. El visor incluye componentes de referencia. No se han realizado pruebas físicas ni de vuelo. El taller V1 permanece en taller.html y conserva los proyectos en bsp.v1.

## Uso
Publicar la raíz de main en GitHub Pages. Para desarrollo ejecutar python3 -m http.server 8080 y abrir http://localhost:8080/. La primera carga necesita conexión. Para una publicación nueva, cambiar la versión de la caché en sw.js. Los proyectos de drones se guardan por origen en bsp.drones.2. Guardar JSON crea una copia portable.

1. Elegir una plantilla y comprobar los patrones de montaje comerciales. Cambiar de plantilla restablece el diámetro y las hélices al valor sugerido. Duplicar permite conservar variantes.
2. Ajustar la cama, el material y la cantidad de drones. Las masas suponen sólidos sin soportes y el costo es solo de filamento. El precio predeterminado es ilustrativo.
3. Descargar ZIP y abrir las camas 3MF en un laminador que respete la posición de cada objeto. Alternativamente usar STL de cama o por pieza, en mm. Los archivos corresponden a un dron, la lista de materiales al lote. No se genera G-code ni se envían órdenes a máquinas.
4. Leer LEEME.txt. Ensayar en banco sin energía y sin hélices. La pila electrónica de 25 mm, motores, batería y accesorios en el visor son esquemáticos. La lista orienta la compra y requiere contrastar medidas y especificaciones reales. El control de distancia entre hélices y cuerpo no comprueba colisiones arbitrarias, resistencia, equilibrio, calor, carga, cableado o empuje.

## Código
- model.js genera extrusiones perforadas y transformaciones rígidas en milímetros. Triangulación Earcut 2.2.4 de Mapbox, redistribuida bajo ISC, ver earcut.LICENSE.txt.
- view.js usa un búfer de profundidad sobre Canvas. Las mallas comerciales no se incluyen en los archivos de impresión.
- export.js exporta STL binario y 3MF Core. Compara dos ordenaciones de rectángulos con giros de 90 grados, separación y margen de 5 mm. No garantiza el mínimo de camas.
- studio.js gestiona proyectos locales, lotes y controles.
- Ejecutar node test.cjs y node verify.cjs con Node 20 o superior.
