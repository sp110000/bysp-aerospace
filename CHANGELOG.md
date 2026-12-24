# Cambios

## Toysco Hidrógeno, revisión B · 2026-12-24
- Secciones nuevas: Proceso, con 10 pasos y su balance; Máquinas, con 32 equipos dimensionados; y Construir la planta, con recomendación, etapas, expertos y normas.
- Balance térmico con ecuaciones de estado (`tools/hidrogeno_termo.py`, CoolProp), contrastado con el mínimo del DOE y con plantas publicadas.
- Paquete técnico en PDF y listas en CSV para expertos y proveedores.

## Plan de probetas de soldadura del Jaguar, revisión A · 2026-12-24
- Página nueva `soldadura.html`, imprimible: tres fases, 12 placas, cortes en DXF, instrucciones, hoja de resultados y lista para cotizar.
- La exigencia sale de los anillos del diseño. Los resultados se evalúan con margen estadístico y muestran su efecto en la carga del Jaguar.
- Una gráfica de la NASA para 301 más duro da 75 a 80 % de eficiencia TIG a temperatura ambiente. El 90 % del diseño queda señalado como dudoso, sin cambiarlo hasta medir.

## Toysco Hidrógeno, revisión A · 2026-12-24
- Página nueva `hidrogeno.html`: sistema para llevar una planta que licúa hidrógeno. Producción por lotes, tanques, evaporación, calidad, pedidos, despachos, mantenimiento, seguridad, personas y dinero.
- Libro numerado que no se borra. Los errores se anulan con motivo.
- No deja despachar sin análisis aprobado, revisión de carga completa, capacitación vigente ni con un incidente grave abierto.
- Cálculo de energía, agua, enfriamiento, almacenamiento y días para reunir la carga de un Jaguar.
- Guarda en el navegador, con copias en JSON y CSV. No controla equipos.

## Jaguar R1, revisión D · 2026-12-24
- Estructura calculada: pared de 35 anillos, 6 cúpulas, partes secas y nave. Paredes de 1,3 a 3,4 mm de acero 301.
- Las masas vacías ya no son supuestas: 8,8 % y 10,9 %. La primera etapa pesa 11 t más y la carga baja de 15,9 a 12,6 t aterrizando lejos. La nave de 10 t sigue cabiendo.
- Ensamble pieza por pieza: 98 piezas en 7 conjuntos con orden de armado, vista interior, guardado y descargas en CSV y DXF. Motor general en `core/ensamble.js`.
- Hecho en Colombia: qué se puede hacer aquí, con quién, qué se importa y qué hay que desarrollar.
- La interetapa crece 1,5 m para que quepan las cúpulas y el motor. El cohete mide 75,3 m.

## Jaguar R1, revisión C · 2026-12-24
- Regreso de la nave alada desde la órbita: planeo 3D, calor en nariz, bordes y vientre, espesor de tejas, masas, aterrizaje, mecánica y electrónica. Pestañas nuevas Nave, Sistemas y Motores.
- Contraste con el transbordador, misión STS-3: calor del vientre dentro de un 25 % de lo medido en vuelo; nariz 75 °C por encima de lo publicado.
- Nave de 10 t: 30 minutos desde los 120 km, 1.508 °C en la nariz, 2,8 g y 310 km/h al tocar la pista. Quedan 1,3 t para personas y carga con un 20 % de margen de masa.
- Motores propiedad de Toysco: TM-1, TH-2, TP-3 y TP-4. Son requisitos con metas tomadas de motores publicados; no existen y no se incluye diseño interno.
- El modelo 3D muestra nariz, bordes de ataque y elevones. Planeo descargable en CSV.

## Jaguar R1, revisión B · 2026-12-24
- La segunda etapa pasa de metano a hidrógeno, con un motor de la clase BE-3U y 80 t de propelente. Aterrizando lejos lleva 15,9 t a 300 km, antes 11,6. La carga sube al 3,0 % de la masa al despegar; el Falcon 9 con barco está en 3,2 %.
- La masa vacía de esa etapa es del 11 %, como en el S-IVB, en lugar del 10 % supuesto antes. Por eso resulta menos que las 16,9 t estimadas en la revisión A.
- El cohete crece de 65 a 74 m por el volumen del hidrógeno. El metano sigue disponible en Datos y las configuraciones guardadas antes lo conservan.

## Jaguar R1, revisión A · 2026-12-24
- Proyecto nuevo: lanzador civil de dos etapas con nave alada y primera etapa recuperable. Página `jaguar.html`, con nueve pestañas y acceso desde la portada.
- Trayectoria calculada a órbita, a 100 km y a 40 km. El mismo modelo se contrasta con el Falcon 9 publicado: tiempos a menos de 7 s sin ajustar y carga un 10 % alta, corregida con un factor de 0,9125.
- Resultado inicial: 11,6 t a 300 km recuperando la primera etapa, 534 t al despegar. Es menos eficiente que el Falcon 9 que aterriza en barco.
- Once cohetes de nueve empresas en la pestaña Competidores, con fuente y estado. Sus ideas se prueban en el Jaguar: motores de la clase Zenith, 14,2 t; segunda etapa de hidrógeno, 16,9 t; ambas, 20,1 t.
- Modelo 3D paramétrico con librea de carreras, bandera y rótulos propios. Letras G, J y U nuevas en `core/acabado.js`.

## Cambio de nombre · 2026-12-24
- BySP pasa a llamarse Toysco en páginas, rótulos pintados, documentos, códigos de pieza, placa IMU y archivos generados.
- Se conservan la dirección del repositorio, las variables `BYSP_*` de las herramientas y las claves internas del navegador, para no romper enlaces ni perder proyectos guardados. Los archivos exportados del Cóndor con el nombre anterior se siguen abriendo.
- El rótulo bajo el ala del Cóndor se ajusta al ancho del ala.

## Cóndor S1, revisión A2 · 2026-12-23
- Contrapeso de los alerones al 50 % del equilibrio, editable. Suma 3,0 kg al S1 y 0,9 kg al S1-T en masa, centro de gravedad, flameo y modelo 3D. El S1 supera 1,2 VD (285 frente a 238 km/h).
- El S1 queda en 302 kg, 2,5 sobre la meta, y en 361 km de alcance.
- Corregido un escalón en la simulación: el último minuto de subida se cobraba entero.

## Cóndor S1, revisión A1 · 2026-12-23
- Flameo, divergencia, inversión de alerón y torsión del ala, en la pestaña Estructuras. Se calcula en segundo plano con las hipótesis que edites.
- Corregida VD: 198 km/h según CS 22.335(f), no 169. La estructura no cambia.
- Hallazgo: el S1 necesita contrapeso en los alerones. Sin él, el flameo aparece a 222 km/h y hay que analizar hasta 237.
- CalculiX contrasta también la rigidez a torsión.

## Cóndor S1 Solar, revisión A · 2026-12-23
- Categoría nueva: aeronaves eléctricas solares tripuladas. Página `condor.html` con 15 pestañas y acceso desde la portada.
- Arquitectura principal de sándwich de carbono. La jaula tubular S1-T queda como variante, con masa y costo propios.
- Modelo 3D paramétrico por piezas, con diez vistas, capas ocultables, despiece, corte, rayos X y piloto articulado. Visor nuevo `estudio3d.js`.
- Cálculo de masas, aerodinámica, energía, vuelo, estructura, sensibilidad e incertidumbre. XFOIL para el perfil y CalculiX para contrastar el ala.
- Biblioteca editable de materiales, taller, maqueta en STL y 3MF, presupuesto en pesos y comparación de configuraciones.
- Hallazgos: caben 13,1 m² de células y no 15, el alcance con cielo medio queda por debajo de 500 km y el presupuesto tiene 13 partidas sin cotizar.
- `core/acabado.js` ofrece su texto y emblema a otros módulos. El acabado de la flota no cambia.

## Placa de distribución · 2026-12-23
- Elegida para las 10 aeronaves que superan lo que admite la controladora, con un 10 % de margen en total y por toma. Matek PDB-HEX (140 A) en TW, H1, TA, Y3 y X4. Matek FCHUB-12S V2 (280 A) en O1, VTOL, CX, X6 y X8.
- Medida de corriente a la entrada CU2 de la controladora, con la escala publicada para cada placa.
- En H1, CX, X4 y X6 la controladora va montada sobre la placa, por falta de largo. Bandejas y masas recalculadas, sin choques. Los cascos no cambian.
- Dos fichas nuevas en `componentes.html`. El catálogo suma 33.

## Placa Toysco-IMU-1, revisión A · 2026-12-23
- Esquema y circuito impreso de 20 × 20 mm en KiCad 7, generados por `tools/placa_imu.py` desde `projects/sensores/registro.js`. Archivos de fabricación, materiales y posiciones en un ZIP.
- Corregida la orientación para ArduPilot: `ROTATION_ROLL_180`. La propuesta anterior decía `ROTATION_NONE` y habría invertido los ejes Y y Z.
- El conector pasa de JST-GH a JST-SH: el GH no cabe entre los tornillos de una placa de 20 mm. Nuevo orden de pines.
- Salida del cable del cubo de calibración ampliada a 14 mm.

## Armado, conexiones y sensores propios · 2026-12-23
- Retiradas a petición del responsable la exclusión de D18 y L19 y el alcance de montaje en seco. Ambas aeronaves reciben motores, energía, electrónica y mandos.
- `sistemas.html`: armado y desarmado paso a paso en 3D, esquema de conexiones y tabla de cables por aeronave, con CSV.
- `componentes.html`: 31 equipos por separado, con despiece, armado, desarmado, conexiones, ensayo del fabricante y descarga.
- `sensores.html`: programa de giroscopio, acelerómetro e IMU Toysco. Calibración con registros CSV, ruido de Allan, placa con chip comercial, cubo de calibración, trama de datos y primer cálculo MEMS.
- Cada bandeja reserva 20 × 20 mm y el puerto SPI3 para la IMU propia.
- Las salidas respetan los grupos de frecuencia de la H743-WING. Antes VTOL, TW e Y3 mezclaban motores de sustentación y servos.
- Hallazgo nuevo: con más de 90 A o más de dos variadores hace falta una placa de distribución aparte.
- C19: pasos de motores, electrónica, primera energía y desarmado.

## Equipos y fuselajes de la flota · 2026-12-23
- `sistemas.html`: motores, hélices, baterías, electrónica, sensores y mandos de la flota en 3D, con ficha por equipo, cálculo, salidas propuestas de ArduPilot, GLB y CSV. Todo es ESTIMACIÓN.
- `projects/flota/equipos.js`: catálogo con fuente por dato, tamaño real propuesto, colocación y cálculo. `core/componentes.js`: geometría de cada equipo.
- `tools/cascos_flota.py`: casco hueco, tapa y superficies móviles. Comprueba con sólidos que los equipos quedan dentro, no chocan y las hélices giran libres.
- Los fuselajes de `modules17/` salen de las superficies exactas de `aero.js`. Desaparece el escalonado.
- Corregido: «izquierda» y «derecha» estaban intercambiadas en las semialas. El Estudio contaba zonas de color como piezas.
- `projects/flota/sistemas.js` coincide con los equipos: DF con hélices en conducto, H1 con un solo motor, TR y TW con cola en V.

## C19 E · 2026-12-23
- Brazo 02: 9 mm con dos nervios de 8 mm y canal de cables. Flecha estimada a empuje máximo de 1,1 mm, antes 5,5 mm. Exige PC Blend para girar motores con carga.
- Carenado 05: cuatro pasos de cable. En D la pared cerraba el camino entre el motor y el variador.
- Piezas nuevas 08 y 09: plataforma y torres del GNSS, detrás del carenado y por encima de él.
- La ruta del mazo de cada motor está en el registro y se comprueba contra todos los sólidos.
- Incompatible con los brazos y la cubierta de D.

## Sistemas · 2026-12-23
- `projects/c19/sistemas.js`: propulsión, electrónica, sensores, masas, centro de masas, autonomía, brazo, conexiones y ajustes del C19, con fuente por dato. Sección nueva en `c19.html` y `Sistemas.txt` en el paquete. Todo es ESTIMACIÓN.
- `projects/flota/sistemas.js`: arquitectura sin dimensionar de 17 plataformas, visible en el Estudio y en la matriz CSV. D18 y L19 siguen sin motorización.

## C19 D y acabado común · 2026-12-23
- La malla 05 se construye con vértices sobre las superficies exactas del sólido. Separación máxima 0,036 mm, antes 0,127 mm.
- `core/acabado.js`: acero a la vista, morro blanco con bandera de Colombia, matrícula, cóndor rojo y rótulo Toysco en las 19 aeronaves y el C19. Inspirado en la composición del Zhuque-3, sin su emblema ni su rótulo. Solo afecta al visor y al GLB.
- Guía de pintura con medidas en el paquete del C19.
- Sección 14 retirada de `CLAUDE.md` a petición del responsable del proyecto.

## C19 C · Sólidos STEP · 2026-12-23
- Siete piezas y ensamble de 13 sólidos en `projects/c19/step/`, con descarga en el visor. La geometría de la revisión C no cambia.
- Contornos, taladros y posiciones de las piezas en el registro.
- Posiciones de los componentes comerciales en el registro, con control de interferencias también en una variante.
- El responsable del proyecto aprobó el modelo como provisional, sin revisión en CAD.
- M2 exige ahora la revisión de una persona responsable. El C19 sigue en M1.

## C19 C · 2026-12-23
- Carenado 05 con cuatro alivios para las uniones interiores. Sustituye a la cubierta B, que chocaba con las tuercas.
- Registro maestro, códigos internos de compra, procedencia de medidas y madurez M1 en el visor.
- La descarga se reabre y se comprueba. Si falla, se detiene.
- Corte en sección, ficha por pieza, tornillería visible y volúmenes estimados en ámbar.
- `componentes.csv` indica el precio por kg configurado en todas las familias.
- Las páginas C19, Campo y Taller buscan primero la versión en línea.
- Pruebas en paralelo, interferencias, recorrido en navegador e integración continua.
