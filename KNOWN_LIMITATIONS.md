# Limitaciones conocidas

- Probetas: plan sin ejecutar. Los valores publicados se leyeron de una gráfica con otra dureza y espesor. No hay laboratorio confirmado para −196 °C en Colombia. No cubre fatiga, hidrógeno ni −253 °C.
- Paquete técnico del hidrógeno: estimación para iniciar ingeniería. El ciclo es ideal y no incluye caídas de presión, pérdidas de calor ni dimensionado de intercambiadores. No sustituye P&ID, HAZOP ni cálculo de alivio. EIGA leído en la edición de 2002; existe la de 2019.
- Toysco Hidrógeno: un solo navegador, sin usuarios ni contraseñas; quien lo abra puede registrar a nombre de otro. La planta es un balance, no un diseño del ciclo. Límites de calidad de la edición 2019 de ISO 14687. No es contabilidad oficial ni sistema de seguridad.
- Estructura del Jaguar: fórmulas, sin elementos finitos, vibración, fatiga ni golpe de aterrizaje. Soldadura al 90 % supuesta. Las plantillas DXF son medidas netas de estudio. La lista de talleres es información pública, sin acuerdos.
- Nave del Jaguar: calor con fórmulas de ingeniería, sin CFD ni túnel de viento. Sin lomo, uniones entre tejas, compuertas, daños, estabilidad ni control. Masas en gran parte supuestas. No calcula el regreso de los saltos a 100 y 40 km. Los motores Toysco no existen.
- Jaguar R1: masa puntual en un plano, masas vacías estimadas y factor de carga ajustado con un solo cohete. El regreso es un presupuesto de propelente, no una trayectoria. Aislamiento y evaporación del hidrógeno solo a primer orden. Sin estabilidad ni control. Las cifras publicadas llegan en parte por Wikipedia.
- Cóndor S1: geometría conceptual sin plano. Flameo solo del ala y el alerón, sin cola ni herrajes. El S1 pesa 302 kg con el contrapeso de los alerones, sobre la meta de 300. Sin uniones, impacto ni CFD. Masas de equipos supuestas. 13 partidas sin cotizar. Textos RAC sin consultar. El detalle está en `docs/condor/MEMORIA.md`.

- Los equipos de la flota son un diseño de escritorio. No están diseñados la estructura de las alas, los soportes, el cableado ni la refrigeración. El tamaño real es una propuesta.
- VTOL: margen estático negativo en crucero. AV: necesita lastre en el morro. TW: cuatro motores en línea, sin control de cabeceo en vertical. OR: sin dato de sustentación. DF, OR, CX y AE: sin mezcla estándar de ArduPilot comprobada. TW: sin función de motor asignada.
- Algunas piezas no tienen producto o medida publicada: hélices, Pitot, sensores de ángulo y revoluciones, transmisiones de CX y TA, batido de OR. Aparecen en ámbar o marcadas en la lista.
- El armado describe el orden y las conexiones. Las fijaciones al casco están por diseñar. Los límites de las placas de distribución son los publicados, sin ensayo térmico dentro del casco. Donde un variador usa dos tomas, el reparto entre ellas depende de cables iguales y hay que medirlo. La sección de cable es una estimación.
- Toysco-IMU-1: sin reglas eléctricas automáticas (KiCad 7 no las ofrece por consola). Las dos figuras de ejes de la ficha del chip se contradicen en Y; se usa la 15 y hay que confirmarla con el cubo. El conector no tiene cierre.
- Sensores Toysco: no hay placa fabricada, sensor ni registro real. Las líneas de ArduPilot están sin compilar. El cálculo MEMS omite efectos parásitos y no se ha comparado con elementos finitos.
- Los precios de los equipos de la flota no se han consultado.

- El C19 no se ha fabricado ni volado. Nada aquí acredita resistencia, vuelo o cartografía.
- La tornillería usa valores nominales de catálogo. El tramo de tornillo que sobresale de la tuerca no está modelado. El alivio deja 3,5 mm sobre ella.
- La plataforma del GNSS reserva 25 × 25 mm: la medida del AN122 no está publicada. La cámara es un volumen ilustrativo.
- Precios del 22 dic 2026 sin IVA ni transporte confirmados. Solo se anunciaban 3 de 4 motores. No se volvieron a consultar.
- El verificador admite ZIP sin compresión y 3MF sin transformaciones, que es lo que genera la plataforma. No detecta autointersecciones ni sustituye al laminador.
- El STEP contiene las 16 piezas impresas, sin componentes comerciales ni tornillería. Solo se ha releído con el mismo núcleo que lo escribió.
- La prueba móvil es emulación. No se midió rendimiento en un teléfono.
- No hay prueba automática de accesibilidad ni de regresión visual por comparación de imágenes.
