# Jaguar R1 · Memoria

Lanzador civil de dos etapas, acero, metano y oxígeno líquidos. Lleva una nave alada o una cofia. Concepto digital, madurez M1, revisión A.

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

| Regreso | Carga a 300 km |
|---|---:|
| No regresa | 17,6 t |
| Aterriza lejos | 11,6 t |
| Vuelve a la base | 8,3 t |

Despega con 534 t y mide 65 m. La carga es el 2,2 % de la masa al despegar; el Falcon 9 con barco está en 3,2 %. Con un motor de ciclo completo a este tamaño, que no existe, daría 17,5 t y 3,2 %.

## Competidores

Consulta del 24 de diciembre de 2026, casi toda por Wikipedia: Falcon 9, Starship, New Glenn, Neutron, Terran R, Nova, Zhuque-3E, Long March 12A, Tianlong-3, Vulcan y Ariane 64. New Glenn, Neutron y Terran R quedan sin porcentaje de carga porque no se encontró su masa al despegue.

| Idea probada, aterrizando lejos | Carga a 300 km |
|---|---:|
| Datos actuales | 11,6 t |
| 16 motores de la clase Zenith (Stoke Space) | 14,2 t |
| Segunda etapa de hidrógeno (New Glenn, Vulcan, Ariane) | 16,9 t |
| Las dos | 20,1 t |

Con hidrógeno se supone una masa vacía del 10 %. Falta rehacer el volumen del tanque y elegir un motor. No se adoptaron como diseño base.

## Decisiones

- Nueve motores iguales: permiten aterrizar con uno. El empuje mínimo de un motor grande sería excesivo para la etapa vacía.
- La segunda etapa no se recupera.
- Empujes del Zhuque-3 (800 y 944 kN). Impulso del TQ-12 anterior, porque no se encontró el del TQ-12A.

## Fuera de alcance

Diseño de motores, propelentes, guiado y aterrizaje automático. Requieren programas autorizados y especialistas.
