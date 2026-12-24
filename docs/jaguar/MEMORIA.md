# Jaguar R1 · Memoria

Lanzador civil de dos etapas. La primera usa metano y oxígeno líquidos en acero; la segunda, hidrógeno y oxígeno. Lleva una nave alada o una cofia. Concepto digital, madurez M1, revisión D.

## Origen de los datos

SpaceX no ha liberado sus cohetes: los protege como secreto comercial y casi no patenta. La promesa abierta de Elon Musk corresponde a patentes de Tesla. Se usan solo cifras publicadas del Falcon 9 y del Zhuque-3, con su fuente en `projects/jaguar/registro.js`. No hay planos, marcas ni piezas de terceros.

## Modelo

- Masa puntual en un plano sobre Tierra esférica en rotación. Atmósfera estándar de 1976. Resistencia típica de un cuerpo esbelto, supuesta.
- Primera etapa: subida vertical, giro inicial y vuelo alineado con la velocidad. Segunda: ley clásica de tangente lineal hasta órbita circular. Sirve para estimar carga, no para guiar.
- Regreso: solo propelente reservado. Frenado de 1.750 m/s antes del aire denso y 900 m/s para aterrizar; ambos se ajustaron a la carga publicada del Falcon 9 en barco. Volver a la base añade 1,15 veces la velocidad horizontal más 200 m/s, hipótesis sin contrastar.
- Órbita con reserva del 1 % del propelente de la segunda etapa.

## Contraste con el Falcon 9

| Dato | Publicado | Modelo |
|---|---:|---:|
| Apagado de la primera etapa | 145 s | 138 s |
| Llegada a la órbita | 514 s | 510 s |
| Presión máxima del aire | 67 s | 64,5 s |
| Carga sin regreso | 22,8 t | 25,0 t |
| Carga con barco | 17,5 t | 19,2 t |

Los tiempos no se ajustaron. Las cargas se multiplican por 0,9125. Ese factor sale de un solo cohete.

## Resultado

La revisión D cambia las masas vacías supuestas por las calculadas: 8,8 % y 10,9 %. Carga: 21,5 t sin regreso, 12,6 t aterrizando lejos y 9,5 t volviendo a la base. Despega con 540 t y mide 75,3 m. La carga es el 2,3 % de la masa al despegar. Las tablas siguientes son de revisiones anteriores.

| Regreso | Revisión A, metano arriba | Revisión B, hidrógeno arriba |
|---|---:|---:|
| No regresa | 17,6 t | 23,4 t |
| Aterriza lejos | 11,6 t | 15,9 t |
| Vuelve a la base | 8,3 t | 11,4 t |

La revisión B despega con 529 t y mide 74 m. Aterrizando lejos, la carga es el 3,0 % de la masa al despegar; el Falcon 9 con barco está en 3,2 %.

## Segunda etapa de hidrógeno

- Un motor de la clase BE-3U: 889,5 kN y 445 s, publicados.
- Masa vacía del 11 %, la del S-IVB con 109 t de propelente. La etapa Centaur III publica un 9,7 % y la de Ariane 6, un 15,8 %.
- Mezcla 5,88 a 1, la del RL10. No se encontró la del BE-3U.
- 80 t de propelente: máximo del barrido de reparto, el 16 % del total.
- Sin calcular: aislamiento, evaporación y pérdidas en espera.

## Competidores

Consulta del 24 de diciembre de 2026, casi toda por Wikipedia: Falcon 9, Starship, New Glenn, Neutron, Terran R, Nova, Zhuque-3E, Long March 12A, Tianlong-3, Vulcan y Ariane 64. New Glenn, Neutron y Terran R quedan sin porcentaje de carga porque no se encontró su masa al despegue.

Sobre la revisión B, 16 motores de la clase Zenith (Stoke Space) darían 19,1 t aterrizando lejos. Ese motor sigue en desarrollo y no se adopta.

## Decisiones

- Nueve motores iguales: permiten aterrizar con uno. El empuje mínimo de un motor grande sería excesivo para la etapa vacía.
- La segunda etapa no se recupera.
- Empuje de la primera etapa del Zhuque-3, 800 kN. Impulso del TQ-12 anterior, porque no se encontró el del TQ-12A.

## Regreso de la nave (revisión C)

`projects/jaguar/nave.js`. Todo es ESTIMACIÓN.

- Planeo: masa puntual 3D sobre una Tierra que gira, Newton para placa inclinada y ángulo de ataque de 40° hasta Mach 12. Inclinación lateral de 60° con cambios de lado.
- Calor: ecuaciones 40, 41, 48 y 56 de NASA TP-2914. Turbulento desde Mach 10, HIPÓTESIS.
- Tejas: conducción de una dimensión con las propiedades de la tabla 3 de NASA TM 104773. La estructura no pasa de 177 °C contando 40 minutos en tierra. Por encima de 538 °C la conductividad se extrapola.
- Contraste: figura 7 del TM 104773 (STS-3, 400 s), leída a ojo. La planta (350 m²), el radio de nariz (0,65 m) y el perigeo del transbordador son estimaciones; el perigeo se eligió para acercarse al vuelo.
- Borde del ala: factor 1,7 por choque de ondas, de la figura 10 del mismo informe (530 frente a unos 310 kW/m²).
- Masas: el HL-20 pesaba 10,4 t vacío con 8,8 m. Nuestra nave de 10,9 m sale más liviana; es el punto más débil.
- Con 15 t la nariz iguala el límite del TUFROC y pide más radio.

## Estructura (revisión D)

`projects/jaguar/estructura.js`. ESTIMACIÓN con fórmulas, sin elementos finitos ni ensayos.

- Acero 301 de media dureza (1.034 y 758 MPa, AZoM), factor 1,4 a rotura y 1,0 a fluencia con prototipo de ensayo (NASA-STD-5001B). Resistencia a temperatura ambiente; en frío el acero gana, y no se cuenta.
- Cada anillo resiste presión más columna de líquido, y compresión axial más flexión con NASA SP-8007, ecuación 33. El refuerzo por presión se leyó de la figura 6.
- Cuatro momentos: despegue, máxima presión del aire con 3° de ángulo de ataque, y final de cada etapa.
- Cúpulas elípticas de proporción √2. Las comunes cuelgan hacia el tanque de abajo.
- HIPÓTESIS: presión de 4 bar, soldadura al 90 %, paneles secos a 280 MPa, masa de motores por relación empuje a peso de 110 y 55, largueros 15 %, patas 9 %, margen 15 %.
- 4 bar es casi el óptimo: con 2,5 bar la pared se decide por pandeo y se pierden 2 t de carga.
- Contraste: anillo del Super Heavy, 3,97 mm publicados y 4,06 calculados a 6 bar. La aleación es distinta (304L), así que es solo una comprobación de orden.
- Nave: 2,5 t calculadas frente a 3,2 reservadas. Se mantiene la reserva.
- La segunda etapa de metano pasa del 5 al 7,7 %.

## Armado y fabricación (revisión D)

- `core/ensamble.js` es el motor general: dependencias, orden, montar, quitar, conjuntos y resumen. Sirve para otro cohete si se le da su lista de piezas.
- `projects/jaguar/partes.js` genera las 98 piezas desde `estructura.js` y `nave.js`. Cada una tiene una pieza en 3D con `parte` en `geometria.js` (opción `E`).
- Las masas de las piezas suman las etapas sin margen ni restos de propelente. Lo comprueba la prueba.
- El origen colombiano es una valoración con información pública. No hay acuerdos con Tecnitanques, COTECMAR, CIAC ni Alutions.
- El armado se guarda en el navegador con la clave `toysco-jaguar-armado-1`. No sube la madurez.

## Motores propios

Decisión del responsable, 24 de diciembre de 2026: los motores deben ser propiedad de Toysco. `nave.js` guarda sus requisitos y la página explica cómo asegurar la propiedad. Las cifras del TQ-12, BE-3U y AR2-3 son metas, no compras. El secreto comercial no va en este repositorio, que es público.

## Fuera de alcance

Diseño interno de motores, propelentes, guiado y aterrizaje automático. Requieren programas autorizados y especialistas.

## Probetas de soldadura

- Plan en `projects/jaguar/soldadura.js`. Exige 931 MPa de rotura y 665 MPa de fluencia, la tensión de aro máxima de los anillos con factores 1,4 y 1,0.
- PUBLICADO: 301 laminado 60 %, 0,635 mm, TIG a tope. Eficiencia 75 a 80 % a 27 °C, 91 a 95 % a −196 °C y 57 a 62 % a −253 °C. Lectura propia de la figura 12.2 del manual NASA 19720022812.
- Probeta de lámina de 12,5 mm con mínimos leídos en ASTM E8M-99. Confirmar con la edición vigente.
- Valor seguro: media menos k por desviación, 90 % de las piezas con 95 % de confianza. Los factores se contrastaron con SciPy.
- Estado: CONCEPTO. No hay ninguna MEDICIÓN.
