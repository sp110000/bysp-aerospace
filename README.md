# BySP Aerospace OS V8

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

## V4
El ZIP contiene STL, 3MF, inventario, proyecto JSON V4 e instrucciones. Se siguen leyendo proyectos V2 y V3.

El registro de banco de los modelos civiles permite anotar masas y observaciones por proyecto. Las estimaciones de material suponen piezas macizas. Estos datos no certifican carga ni vuelo.

La ruta #limpiar permite buscar y limpiar nombres y registros locales en este navegador. Cierra las demás pestañas del estudio y del taller para que no sobrescriban los cambios. Las copias exportadas son independientes.

## Vista Concepto
El visor V5 presenta siete carrocerías virtuales. El acabado se recuerda en este navegador y se aplica solo a Concepto. Montado y Despiece muestran los componentes del proyecto. La ilustración no forma parte de las medidas, inventario, masa ni archivos de impresión.

## Maquetas 3D · V6
En maquetas.html se pueden elegir diez esculturas estáticas de exposición. Cada modelo recuerda escala, peana, acento y parámetros de impresión en este navegador. El ZIP contiene STL individuales y por cama, 3MF por cama, parámetros JSON, inventario y guía. Los colores son sugeridos. Los modelos son decorativos, sin carga ni sistemas de vuelo. La validación digital de las mallas no sustituye la impresión de prueba.

## V7 · Estudio y taller de exposición

Los siete prototipos de banco, las diez maquetas incluida Orbital O1 y el muestrario de componentes comparten el panel de ingeniería. La vista de sección recorta por profundidad desde la cámara. Las superficies usan una aproximación de iluminación directa con distribución GGX. La animación de despiece respeta la preferencia de movimiento reducido.

En Ingeniería y calidad se pueden consultar las comprobaciones de malla, restaurar las últimas 30 revisiones del modelo y registrar inspecciones con un identificador de ejemplar. La ficha digital es manual. El informe JSON incluye mediciones, ajustes, estado y presupuesto. Se guarda por navegador y por proyecto de estudio o modelo de galería. La exportación del proyecto de diseño es independiente del informe.

La estimación de gastos por unidad combina filamento, merma, energía, mantenimiento y otros costos en COP. Un consumo del laminador reemplaza la estimación maciza. Las densidades nominales son orientativas y se puede registrar una ficha del proveedor. Los controles de malla no certifican uso físico ni aptitud de vuelo.

El taller en maquetas.html#LAB ofrece un muestrario decorativo de 12 piezas macizas. Las partes eléctricas son representaciones sin función. El taller paramétrico anterior continúa en taller.html.

## V8 · Colección Colombia
La vista Concepto aplica gráficos de BySP Aerospace y la bandera colombiana a las siete familias del estudio y las diez maquetas de exposición. El botón PNG guarda la imagen actual del visor con la firma. Los acabados gráficos son virtuales y no cambian los modelos de fabricación. La galería se abre desde el panel de diseño y conserva Orbital O1 en su selector.
