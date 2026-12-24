# Jaguar R1 · Memoria

Lanzador civil de dos etapas. La primera usa metano y oxígeno líquidos en acero; la segunda, hidrógeno y oxígeno. Lleva una nave alada o una cofia. Concepto digital, madurez M1, revisión B.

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

## Motores propios

Decisión del responsable, 24 de diciembre de 2026: los motores deben ser propiedad de Toysco. `nave.js` guarda sus requisitos y la página explica cómo asegurar la propiedad. Las cifras del TQ-12, BE-3U y AR2-3 son metas, no compras. El secreto comercial no va en este repositorio, que es público.

## Fuera de alcance

Diseño interno de motores, propelentes, guiado y aterrizaje automático. Requieren programas autorizados y especialistas.
