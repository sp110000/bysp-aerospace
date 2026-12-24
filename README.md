# Toysco Aerospace OS V21

[C19 · Cuadricóptero civil Toysco](https://aerospace.historiasclinicas.net/c19.html) · Revisión E, madurez M1. Corrige el carenado de la revisión B, que chocaba con la tornillería interior. Sin validación de vuelo.

[Motores, baterías y electrónica de la flota](https://aerospace.historiasclinicas.net/sistemas.html) · 19 aeronaves con equipos en 3D, armado, conexiones y cálculo preliminar. [Equipos por separado](https://aerospace.historiasclinicas.net/componentes.html) · [Sensores Toysco](https://aerospace.historiasclinicas.net/sensores.html). Sin banco ni vuelo.

[Toysco Hidrógeno](https://aerospace.historiasclinicas.net/hidrogeno.html) · Sistema para manejar una planta que licúa hidrógeno. No controla equipos. [Memoria](docs/hidrogeno/MEMORIA.md)

[Jaguar R1](https://aerospace.historiasclinicas.net/jaguar.html) · Cohete civil de dos etapas con primera etapa recuperable. Concepto digital, madurez M1, no apto para volar. [Memoria](docs/jaguar/MEMORIA.md)

[Cóndor S1 Solar](https://aerospace.historiasclinicas.net/condor.html) · Motovelero eléctrico solar de una plaza. Concepto digital, madurez M1, no apto para volar. [Memoria](docs/condor/MEMORIA.md)

Pruebas: `node pruebas.cjs --e2e`. Estado y continuidad: [ingeniería](ENGINEERING_STATUS.md) · [auditoría](AUDIT.md) · [arquitectura](ARCHITECTURE.md) · [validación](VALIDATION_MATRIX.md) · [hoja de ruta](ROADMAP.md) · [limitaciones](KNOWN_LIMITATIONS.md) · [próxima sesión](NEXT_SESSION.md)

[Explorar los 19 conceptos](https://aerospace.historiasclinicas.net/) · [Orbital O1](https://aerospace.historiasclinicas.net/#O1) · [Tailsitter](https://aerospace.historiasclinicas.net/#TS)

## V20 · Ajuste digital parcial

[Comparación de los 19 modelos](AJUSTE20.md). El carenado hueco C1 cambia la lista de piezas de las siete familias de banco. Presentarlo sin energía y retirarlo antes de cualquier prueba. Las otras doce familias permiten transformar la envolvente por ejes y modificar la holgura de la bandeja interior con apoyos de tapa. Son conjuntos inertes. En los ZIP, Referencia/Ensamble.3mf muestra posiciones montadas de piezas impresas. Usar las camas para laminar. Ningún conjunto está liberado para fabricación en serie o vuelo.

## V19 · Proyecto activo

El registro de master.js selecciona una sola geometría por código. Colección, GLB, Ingeniería y Estudio usan las instancias montadas. Taller y los ZIP usan las piezas de ese conjunto con sus cantidades. Los artículos comerciales se muestran en el montaje y en Compras, separados de las piezas impresas. La referencia exterior aprobada se consulta en una ventana sin exportación.

H1, AF, Y3, X4, VTOL, X6 y X8 utilizan el proyecto paramétrico local de cada familia. La ruta #chasis abre el proyecto seleccionado. Taller comparte el editor y abre sus camas. Los útiles independientes siguen en taller.html. Las doce familias estáticas comparten escala y geometría entre sus vistas. No tienen banco operativo asociado. Los sólidos de muestra externos quedan fuera de su inventario.

Ejecutar `node master.test.cjs` para comprobar procedencia y cantidades de los 19 conjuntos. La coherencia del software no acredita resistencia, montaje físico o vuelo.

## V18 · Fabricación y compras

[Estudio](https://aerospace.historiasclinicas.net/#estudio/X4) abre la evaluación por plataforma. La matriz CSV orienta solicitudes de cotización. No constituye una lista de materiales liberada. Los 19 códigos carecen de evidencia de integración completa. Los siete chasis previos son de banco. Los STL históricos se conservan bajo Archivo visual. D18 y L19 quedan fuera de la integración de propulsión y guiado.

La referencia [Holybro X500 V2](https://holybro.com/collections/multicopter-kit/products/px4-development-kit-x500-v2) con [Pixhawk 6C en PX4](https://docs.px4.io/v1.17/en/frames_multicopter/holybro_x500v2_pixhawk6c) permite comparar un sistema comercial documentado sin asignarlo al X4. Un círculo de 310 mm con cuatro ejes equidistantes da 219,2 mm entre vecinos. Las hélices de 254 mm invaden el disco adyacente en 34,8 mm. Las plantillas de banco personalizadas deben revisarse con sus dimensiones reales.

La revisión de fichas comprueba dos intervalos de alimentación y límites continuos. Para compras faltan las referencias exactas, la masa con carga útil, autonomía objetivo, condiciones de operación, dimensiones, anclajes y consumo medido. Para fabricación local, empezar por probetas y soportes no críticos de [PETG](https://help.prusa3d.com/es/article/petg_2059). Registrar impresora, material, orientación, tolerancias y fallos. Mantener palas, elementos rotativos, baterías y electrónica como compras de fabricante hasta una calificación específica.

El lector procesa localmente hasta 32 MiB de [MAVLink 1/2](https://mavlink.io/en/guide/serialization.html). Resume HEARTBEAT, SYS_STATUS, BATTERY_STATUS y RAW_RPM según [common.xml](https://mavlink.io/en/messages/common.html). Los registros son datos no autenticados. Se verifica CRC para los mensajes admitidos, sin verificar firmas. Los contadores de candidatos descartados no miden pérdida de paquetes. No se envían órdenes. El resultado no distingue simulación de hardware. Se prueba con vectores sintéticos de pymavlink mediante `node hardware18.test.cjs`.

Contrastar la configuración con [PX4](https://docs.px4.io/v1.18/en/dev_airframes/) o [ArduPilot](https://ardupilot.org/ardupilot/docs/common-all-vehicle-types.html). La [simulación SITL y HITL](https://docs.px4.io/v1.18/en/simulation/index) y la instrumentación de banco son actividades pendientes para cada diseño. No existe evidencia de vuelo en esta entrega.

## V17 · Estudio de componentes

[Estudio](https://aerospace.historiasclinicas.net/#estudio/TS) reúne los 19 códigos. Selecciona una pieza para aislarla y descargar su STL. Interior muestra la bandeja y los tres volúmenes de electrónica. Propulsión muestra dos muestras externas compartidas. Los rotores fijos de la envolvente se listan aparte cuando se han podido separar. El ZIP incluye inventario, STL individuales y las mismas piezas en camas STL y 3MF. Verificar espesor, contacto, holguras y soportes en el laminador. Sin validación física.

La envolvente discretizada de V16 se recompone antes de segmentar. Las juntas seccionadas requieren ajuste y no incluyen herrajes. Algunos detalles permanecen unidos. El conjunto estático y sus volúmenes inertes no definen medidas de hardware ni un sistema de vuelo. Los siete proyectos de banco tienen dimensiones independientes. Sus descargas base no incluyen cambios guardados en el editor.

Regeneración desde models16 y display_origins.json con numpy, trimesh y manifold3d mediante `python build_modules.py`. Las comprobaciones de piezas y camas a 100 % en 220 mm se ejecutan con `node modules.test.cjs`. Los enlaces antiguos de exposición redirigen a Estudio. Las secciones siguientes son el registro histórico de versiones.

## V14 · Carenados opacos

Los 19 conceptos comparten una envolvente cerrada sin acristalamiento. La paleta Colombia combina morro blanco, paneles plateados, gráficos rojos y bandera. El acabado se aplica a miniaturas, visor y exportación GLB. La vista vertical está disponible en toda la colección. Las medidas de los chasis y los sólidos de las maquetas se conservan. Las fichas existentes guardan sus datos y recalculan la caja visual con la nueva malla.

## V13 · Estudios de forma

[Delta D18](https://aerospace.historiasclinicas.net/#D18) y [Línea L19](https://aerospace.historiasclinicas.net/#L19) son formas originales, con motores y sistemas en la página de sistemas. En [comparación visual](https://aerospace.historiasclinicas.net/#ingenieria/D18) se puede descargar una lámina PNG de las dos siluetas con el acabado elegido. El recuento de vértices y triángulos corresponde a la malla de visualización seleccionada. Las vistas se encuadran individualmente.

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
La vista Concepto aplica gráficos de Toysco Aerospace y la bandera colombiana a las siete familias del estudio y las diez maquetas de exposición. El botón PNG guarda la imagen actual del visor con la firma. Los acabados gráficos son virtuales y no cambian los modelos de fabricación. La galería se abre desde el panel de diseño y conserva Orbital O1 en su selector.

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
