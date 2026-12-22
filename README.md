# BySP Aerospace OS V16

[Explorar los 19 conceptos](https://aerospace.historiasclinicas.net/) · [Orbital O1](https://aerospace.historiasclinicas.net/#O1) · [Tailsitter](https://aerospace.historiasclinicas.net/#TS)

## V16 · Maquetas derivadas de la colección

[Orbital O1](https://aerospace.historiasclinicas.net/maquetas.html#O1) y [Tailsitter](https://aerospace.historiasclinicas.net/maquetas.html#TS) ilustran el flujo de los 19 modelos. En Maquetas la vista Concepto muestra la miniatura cerrada con pintura proyectada. Acabado permite variar el acento. Montada y Despiece identifican las dos mitades. Camas aplica los giros y traslaciones que usan los archivos STL y 3MF. La cuadrícula de 20 mm es una guía del visor. Los archivos no contienen texturas ni soportes.

La escala 100 % corresponde a 120 mm en la dimensión mayor. Las dos caras de unión se orientan hacia la cama. Comprueba voladizos, soportes, espesor mínimo y espacio para el borde de adhesión en tu laminador. Los cálculos de material suponen relleno macizo. No se han impreso ni validado físicamente. El material y la escala son de exposición.

La fuente es Aero.geometry en aero.js. build_display.py muestrea la envolvente de cada escena, une detalles aislados, rellena huecos, simplifica y divide el sólido por un plano longitudinal. La discretización engrosa bordes y fusiona componentes. No es una reproducción dimensional exacta del GLB. Para regenerar los archivos de models16 se requiere Node, Python, numpy, scipy, scikit-image, trimesh, fast-simplification y manifold3d. Ejecutar python build_display.py y node solid.test.cjs. Verificar las dos mitades de cada modelo antes de publicar.

Las maquetas V16 sustituyen a las esculturas anteriores del catálogo. LAB conserva su muestrario. El kit didáctico V15 y el Estudio de banco son independientes.

## V15 · Montaje de exposición

Los 19 códigos tienen una [vista de montaje](https://aerospace.historiasclinicas.net/#kit15/X4). Cada modelo incluye una silueta simplificada, piezas decorativas de electrónica y distintivos fijos. La barra recorre seis etapas. El ZIP de maqueta contiene diez STL en mm, cantidades, colores y una guía de pegado. Se conservan las marcas de impresión por navegador y modelo. Para CX se alternan los adornos 08 y 09. Los colores sirven de guía de acabado y no van embebidos en STL.

Los modelos H1, AF, Y3, X4, VTOL, X6 y X8 enlazan además a proyectos de banco independientes y permiten exportar un registro de compras. Solo X4, X6 y X8 cuentan con formularios de ensayo. Las maquetas estáticas no se convierten en chasis de vuelo. No se han realizado impresiones, pruebas de encaje, validación eléctrica ni ensayos de vuelo de estos kits.

Pruebas de las miniaturas con `node kit.test.cjs`. Verificar cada pieza en el laminador antes de imprimir. La malla cerrada no garantiza tolerancias físicas.

## V14 · Carenados opacos

Los 19 conceptos comparten una envolvente cerrada sin acristalamiento. La paleta Colombia combina morro blanco, paneles plateados, gráficos rojos y bandera. El acabado se aplica a miniaturas, visor y exportación GLB. La vista vertical está disponible en toda la colección. Las medidas de los chasis y los sólidos de las maquetas se conservan. Las fichas existentes guardan sus datos y recalculan la caja visual con la nueva malla.

## V13 · Estudios de forma

[Delta D18](https://aerospace.historiasclinicas.net/#D18) y [Línea L19](https://aerospace.historiasclinicas.net/#L19) son esculturas digitales originales. En [comparación visual](https://aerospace.historiasclinicas.net/#ingenieria/D18) se puede descargar una lámina PNG de las dos siluetas con el acabado elegido. El recuento de vértices y triángulos corresponde a la malla de visualización seleccionada. Las vistas se encuadran individualmente. Estas dos propuestas carecen de escala física, chasis, ficha de masas y simulación de vuelo.

## V12 · Una familia de diseño

La barra superior conecta Colección, Ingeniería, Estudio, Taller, Maquetas, Banco y Operaciones. El Estudio recupera el proyecto de banco activo. Para crear uno de la familia seleccionada, usa «Abrir chasis de banco» en la colección. Las diez familias de exposición enlazan a Maquetas. Concepto usa la geometría de la colección con su acabado. Montado, despiece y camas conservan las geometrías de fabricación. Los ajustes mecánicos afectan esas vistas.

En [Ingeniería](https://aerospace.historiasclinicas.net/#ingenieria/O1) cada código tiene una ficha local compartida entre proyectos del mismo modelo. Exporta el JSON para conservar variantes. El ancho inicial de 500 mm es ilustrativo. Se aplica una escala uniforme a la caja envolvente de la malla. El origen está en su centro, con X a la derecha, Y hacia la cola y Z hacia arriba. Las posiciones se introducen en mm y permanecen fijas al cambiar la escala.

El Taller transfiere nombre y masa estimada a la ficha elegida. Comprueba el peso físico e introduce la ubicación del centro de cada pieza. El centro calculado es la media de las posiciones ponderada por gramos. Solo se incluyen piezas registradas. La alerta exterior verifica la caja envolvente y no detecta interferencias. Las proyecciones y el cálculo de masa no acreditan estabilidad, resistencia ni aptitud para volar.

Ejecuta `node balance.test.cjs` para comprobar la escala, las masas, la validación de datos y los límites.

## Colección y navegación

El catálogo comparte un visor 3D con giro, zoom, vistas ortográficas, paletas y exportación GLB y PNG. El filtro agrupa por familia. Ver todos despliega los 19 modelos en la página. La URL identifica el modelo. La última selección y el acabado se guardan por navegador. Las flechas del teclado giran el modelo enfocado y la tecla Inicio restaura la cámara. La vista vertical cambia la orientación de observación, sin simular maniobras.

Los GLB de visualización usan colores de vértice, material de doble cara y unidades conceptuales. Las superficies se solapan y no son sólidos mecánicos certificados. Maquetas usa los sólidos V16 y el banco conserva sus diseños mecánicos. Abrir un chasis de otra familia crea un proyecto nuevo para preservar las medidas actuales. El estudio mantiene el diseño mecánico y su ilustración de carcasa específica.

## Geometría y aire

- aero.js construye secciones de fuselaje con máximo espesor adelantado, alas con distribución polinómica de espesor de cuatro cifras con borde de salida cerrado y una curva de combadura independiente, carenados y conductos. Orbital combina una pareja de arcos unidos en punta. Tailsitter incorpora una planta en delta y derivas por encima y por debajo. Las hélices son ilustrativas.
- flight-view.js genera mallas indexadas, normales y colores, renderiza con WebGL 2 o un visor Canvas de respaldo y exporta glTF binario. fleet.js comparte la selección y los acabados entre vistas.
- flow.js aproxima la función de corriente estacionaria para un fluido ideal, incompresible e irrotacional en una malla de 240 × 130. La proyección lateral se trata como obstáculo impermeable con función de corriente constante. Se fija flujo uniforme en el contorno exterior y se relaja la ecuación de Laplace con SOR hasta un cambio inferior a 0,0001 o 850 iteraciones. Las curvas son isolíneas. El color destaca las líneas centrales y no representa presión ni velocidad.
- El área es otra operación. Se rasteriza la silueta frontal en una cuadrícula común y se normaliza por la de 0°. Buscar mínimo compara 11 orientaciones entre −15° y 15° cada 3°. La resolución de píxel limita las diferencias pequeñas. El mínimo de sombra frontal no determina el mínimo de arrastre. No se calculan sustentación, viscosidad, separación, turbulencia, rotación de hélices, estabilidad, escala física ni interacción tridimensional. La validación necesita requisitos de misión, CFD 3D y ensayos instrumentados.
- Como referencias de interfaz se estudiaron [eCalc](https://www.ecalc.ch/xcoptercalc.php), [FlyEval](https://flyeval.com/), [OpenVSP](https://openvsp.org/learn.shtml) y [AirShaper](https://airshaper.com/). El visor y sus geometrías son propios.

## Pruebas

Ejecutar con Node 20 o posterior `node aero.test.cjs && node test.cjs && node verify.cjs && node trials.test.cjs && node operations.test.cjs`. Si se define BYSP_OUT con una carpeta existente, la prueba del catálogo exporta allí los 19 GLB Colombia. Para probar localmente, usar `python3 -m http.server 8080 --bind 127.0.0.1` y abrir http://127.0.0.1:8080/.

## V10

[Simulación SITL, telemetría, inventario y trazabilidad](OPERACIONES.md)

V10 incorpora dos capturas reproducibles de ArduCopter en tierra, análisis CSV, inventario por proyecto y movimientos por serie. Exporta JSON V7 y lee V2–V7. Ejecuta también `node operations.test.cjs`.

[Guía de banco, fabricación y comparación de ensayos](BANCO.md)

V9.1 añade historial por proyecto, comparación de muestras con un patrón, presupuesto de cobre por lote, CSV y JSON V6 con lectura V2–V6. Para ejecutar todas las pruebas usa `node test.cjs && node verify.cjs && node trials.test.cjs`.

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

## V9 · Integración de banco

Abrir **Propulsión, electrónica y bobinado → ＋ X4 · banco 6S**. Se crea un proyecto independiente. Usar Montado o Despiece para inspeccionar las envolventes. Concepto sigue siendo ilustrativo. JSON V5 importa V2–V5. El estudio conserva los registros localmente. Guardar el JSON antes de modificar un ensayo. Los cambios de geometría o material suspenden los cálculos asociados. Duplicar con ficha vacía para documentar una variante. Al sustituir componentes sin cambiar dimensiones, crear igualmente una ficha nueva.

El perfil específico requiere X4, motor 16, torre 30,5 y hélice 5,1. Cambiar esos parámetros vuelve al modelo genérico. X6 y X8 incluyen formularios, mapa funcional y útiles, sin selección automática de equipo. Y3 carece de articulación, H1 de transmisión y AF/VTOL de superficies móviles. No extrapolar el cálculo radial a estas familias.

### Decisión de diseño

Elegimos X4 para ensayar cuatro canales con un solo ESC integrado y contrastar un motor comercial con un desarrollo propio. La misma torre con un único ESC de cuatro canales no cubre X6/X8. La alternativa Mini de 20 mm requiere cambiar el patrón de torre. Un ESC por brazo facilita recambio pero multiplica soportes y cableado. El perfil sirve para aprender sobre integración y verificar dimensiones. La selección industrial definitiva depende de carga, altitud, autonomía, viento y ciclo de servicio.

| Elemento de referencia | Decisión y comprobación pendiente |
|---|---|
| 4 × [iFlight XING2 2207 1855KV](https://shop.iflight.com/xing2-2207-4s-6s-fpv-motor-unibell-pro1464) | 12N14P, 31,6 g con cable, patrón 16 × 16 M3, eje de hélice 5 mm. Los 35,08 A de pico publicados no son régimen continuo. Confirmar tensión máxima en carga completa con el fabricante. |
| 2 pares [Nazgul F5](https://shop.iflight.com/index.php?product_id=3196&route=product%2Fproduct) | Tripala 5,1 × 3,5. Verificar buje, tuerca, giro y curva conjunta. El [Evoque F5 V2](https://shop.iflight.com/index.php?product_id=2758&route=product/product) documenta otro motor. No transferir sus resultados. |
| [Kakute H7 V2 y Tekko32 F4 50 A](https://holybro.com/products/kakute-h7-v2-stacks) | Coinciden en 30,5 mm con gomas M3. ESC 45 × 37 × 6 mm, FC 35 × 35 mm. Confirmar revisión, altura real, límite térmico simultáneo, conectores y condensador. No sumar cuatro límites por canal para aceptar el bus. |
| [Fullsend 6S 1550 mAh](https://shop.iflight.com/index.php?product_id=2411&route=product%2Fproduct) | 253 ± 5 g. Volumen nominal orientado 39 × 77 × 46,5 mm. Medir con cables, correas y conector. Verificar corriente continua real de todo el circuito. |
| Radio y navegación | Receptor compatible con emisora, avisador y GNSS con brújula externa. La [documentación de ArduPilot](https://ardupilot.org/copter/docs/common-holybro-kakuteh7-v2.html) especifica asignación de puertos y remapeo de motores. Conexiones.csv describe funciones, no posición física ni pinout. |

La base cambia los centros de ranuras de ±21 a ±24 mm. Las patas de 65 mm dejan en el modelo 11,5 mm nominales bajo la cinta. Los M3×8 con brazo de 7 mm dejan solo 1 mm teórico. Medir espesor terminado, asiento, arandelas, profundidad útil y separación al cobre. No montar sin conocer la penetración admitida. Las envolventes no resuelven todas las colisiones. En PETG macizo el modelo estima 243,8 g de chasis. Con motores y batería se alcanzan unos 623 g antes de añadir equipos, cables, hélices y tornillos.

### Producción local y verificación

- Fabricar plantillas, carrete, útiles de bobinado y galgas del ZIP. Las 12 referencias en banco/ son independientes de camas/ y se imprimen por juego. Cortar almohadilla con T07 y preparar arnés con conectores trazables. Inspeccionar crimps, continuidad, aislamiento y caída de tensión. Calificar cada material y unión del chasis con probetas, cargas y fatiga antes de reconsiderar su uso.
- Comprar inicialmente laminaciones aisladas, rodamientos, imanes, rotor equilibrado, hilo esmaltado con ficha, aislantes, hélices, electrónica y batería. Desarrollar localmente el bobinado sobre un estator de ensayo con plano trazable. Identificar cada diente, fase, sentido, espiras, comienzo y final. Verificar aislamiento de ranuras y compatibilidad térmica. Comparar la primera muestra con el patrón y registrar la dispersión entre fases. No inferir espiras ni conexión del dato 12N14P. El carrete y los postes son útiles manuales.
- Para cobre a 20 °C se usa 0,017241 Ω·mm²/m y densidad aproximada 8,96 g/cm³. [Tablas de cobre NBS](https://www.govinfo.gov/content/pkg/GOVPUB-C13-0623ad8ee79f1b1d92b7a3d7465714eb/pdf/GOVPUB-C13-0623ad8ee79f1b1d92b7a3d7465714eb.pdf). Una rama por fase, sección por hilo multiplicada por hilos paralelos. La resistencia calculada excluye soldaduras, contactos y calentamiento. Faltan ocupación de ranura, pérdidas, saturación y ensayo térmico.
- Para cada punto sostenido registrar fuente, hélice, tensión, altitud, temperatura, empuje y corriente DC del mismo ensayo. El cálculo suma canales idénticos y consumos auxiliares. El campo conjunto ESC/PDB cubre solo motores. Si la distribución alimenta auxiliares también, aplicar su límite total en arnés tomando el menor límite compartido. Verificar transitorios, caída de tensión y margen térmico por separado.
- Simular en SITL pérdida de enlace, batería baja y respuesta del controlador. Contrastar cada salida [sin hélices](https://ardupilot.org/copter/docs/set-motor-range.html), validar sensores, corte y registros. Ensayar la propulsión en instalación protegida instrumentada. Detener ante aflojamiento, rozamiento, sobretemperatura, vibración o reinicios. Exigir revisión estructural, eléctrica y operacional independiente y revisar [RAC 100 vigente de Aerocivil](https://aeropuertocali.aerocivil.gov.co/documentos/1633/rac-2025/) antes de planear pruebas exteriores. No se distribuye firmware de vuelo ni se han efectuado ensayos físicos.

Ejecutar `node test.cjs && node verify.cjs`. Los ensayos digitales cubren mallas, cálculos y compatibilidad de exportación. No validan aeronavegabilidad.
