# BySP Aerospace OS V4

Estudio web de chasis modulares X4, X6, X8, Y3, H1, ala fija y VTOL para prototipos de banco. El visor incluye componentes de referencia. No se han realizado pruebas físicas ni de vuelo. El taller V1 permanece en taller.html y conserva los proyectos en bsp.v1.

## Nuevas plantillas de banco
- H1 usa dos costados, dos patines, cola y bancada. El rotor principal y el de cola se muestran como referencias. La transmisión y los controles requieren integración aparte.
- Y3 lleva tres brazos fijos, sin la articulación de guiñada. El diámetro corresponde al círculo que pasa por los tres ejes.
- AF usa dos semialas planas, mamparo, fuselaje y cola desmontable. VTOL añade dos brazos y cuatro motores verticales de referencia. Las alas son placas de encaje sin superficies de control móviles. No se ha modelado la transición de vuelo.
- El formato JSON V3 conserva la lectura de proyectos V2. Al cambiar de familia, duplica primero si quieres guardar la variante anterior. El ZIP incluye instrucciones propias de cada familia.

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

## V3.1 · BySP Delta D1

El enlace #delta-d1 abre la maqueta decorativa existente o crea un proyecto independiente sin modificar los diseños anteriores. Permite variar el ancho, la altura de la columna y el ancho de la peana. Las siete piezas se unen por contacto superficial con adhesivo adecuado al material. La simulación de LED de la peana solo ilustra corriente y potencia en un circuito ideal. No contiene sistemas de vuelo, electrónica física ni propulsión.

## V4
La ruta #delta-d2 abre la escultura estática D2 Concept. Se personalizan el tamaño, la base, el acabado virtual y el emblema. El ZIP contiene STL, 3MF, inventario, proyecto JSON V4 e instrucciones. Se siguen leyendo proyectos V2 y V3.

El registro de banco de los modelos civiles permite anotar masas y observaciones por proyecto. Las estimaciones de material suponen piezas macizas. Estos datos no certifican carga ni vuelo.

La ruta #limpiar permite buscar y limpiar nombres y registros locales en este navegador. Cierra las demás pestañas del estudio y del taller para que no sobrescriban los cambios. Las copias exportadas son independientes.
