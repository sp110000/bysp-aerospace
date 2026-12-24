# Toysco Aerospace V10 · Operaciones

En la raíz del repositorio ejecuta `python3 -m http.server 8080 --bind 127.0.0.1`. Abre [el estudio local](http://127.0.0.1:8080/) y despliega **V10 · Simulación, telemetría e inventario**. La primera visita carga las capturas y los módulos para uso posterior sin conexión. La aplicación mantiene datos locales por navegador, origen y proyecto. Evita abrir el mismo proyecto en varias pestañas a la vez.

## Simulación reproducible

La web reproduce archivos del simulador. El proceso Python inicia un ArduCopter independiente en un directorio temporal y recibe MAVLink por UDP local. Se solicita telemetría a 5 Hz. El programa no envía órdenes de armado, navegación ni motores. Detiene la captura si observa armado, falta de datos o un resultado GPS inesperado. Ejecuta una instancia a la vez en un entorno de desarrollo aislado, sin conexiones a equipos físicos.

Se probó en Linux x86-64 con ArduCopter SITL 4.7.3, revisión d9c5097c3d8333435712ffed86bca8ce00c4bb46 y pymavlink 2.4.50. El [directorio oficial de binarios](https://firmware.ardupilot.org/Copter/stable/SITL_x86_64_linux_gnu/) cambia con las versiones. Verifica la versión en git-version.txt. El binario no se redistribuye. Guarda el ejecutable de confianza como arducopter fuera de la raíz publicada y ajusta la ruta.

```bash
python3 -m venv ../bysp-env
../bysp-env/bin/python -m pip install pymavlink==2.4.50
../bysp-env/bin/python sitl/record.py ../arducopter normal ../nuevo-normal.csv
../bysp-env/bin/python sitl/record.py ../arducopter sin-gps ../nuevo-sin-gps.csv
```

El programa crea archivos nuevos sin sobrescribir los existentes. Por defecto recoge 30 segundos simulados. El argumento opcional `--seconds` admite 15–300. Importa cada captura para visualizarla. Los botones SITL muestran temporalmente las grabaciones incluidas y conservan el último CSV importado. Usa **Volver al importado** para recuperarlo.

| Registro de esta revisión | Muestras | Tiempo | Muestras con GPS inferior a 3 | Muestras armado |
|---|---:|---:|---:|---:|
| [Normal](sitl/normal.csv) | 151 | 30 s | 38 | 0 |
| [Sin GPS](sitl/sin-gps.csv) | 151 | 30 s | 151 | 0 |

El primer ensayo incluye la adquisición inicial. El segundo arranca sin GPS desde el inicio. No se ensayó pérdida en vuelo. Ambos usan el modelo quad genérico en tierra con 12,6 V y 0 A observados. No se modelaron el chasis X4, el paquete 6S, la aerodinámica, la carga ni el bobinado propios. Estos resultados verifican el circuito de captura y análisis. Para interpretar estados consulta [MAVLink Common](https://mavlink.io/en/messages/common.html) y la [documentación de SITL](https://ardupilot.org/dev/docs/using-sitl-for-ardupilot-testing.html).

## Contrato CSV

Archivo UTF-8 hasta 400 000 bytes, entre 2 y 10 000 filas de datos, punto decimal, coma como separador, sin campos vacíos ni comillas. Cabecera exacta:

```csv
time_s,voltage_v,current_a,gps_fix,armed
```

| Dato | Validación y procedencia en la captura SITL |
|---|---|
| time_s | Segundos no negativos, estrictamente crecientes, hasta 10⁹. Último tiempo de ATTITUDE relativo al inicio del muestreo |
| voltage_v | Tensión positiva hasta 1000 V, SYS_STATUS en mV dividido entre 1000 |
| current_a | Corriente no negativa hasta 10 000 A, SYS_STATUS en centiamperios dividido entre 100 |
| gps_fix | Entero 0–8, último GPS_RAW_INT recibido |
| armed | 0 o 1, último estado de HEARTBEAT |

Estos límites sirven para validar el formato. Las señales se reciben de forma asíncrona. El script descarta lecturas eléctricas ausentes. La web acepta CSV en este formato, no archivos binarios de bitácora. Cambia la variable en la gráfica, arrastra el cursor o usa Reproducir. Las pausas se limitan a dos segundos en pantalla. El análisis integra potencia y corriente por trapecios en el tiempo original. Los huecos superiores a dos segundos se excluyen de las integrales y se muestran como interrupciones. Con cobertura parcial, Wh y mAh solo corresponden a los intervalos cubiertos.

## Inventario y trazabilidad

1. Escoge el diseño y el tamaño de lote. Las necesidades provienen de las piezas y componentes de la lista de materiales del modelo. Las referencias funcionales de la lista pueden estar integradas en una misma placa. Revisa posibles equivalencias antes de comprar.
2. Da de alta una serie por pieza con lote, procedencia y una nota que identifique al responsable. Selecciona fabricación colombiana, compra nacional o importación. La procedencia es declarada. Una compra nacional no acredita fabricación local.
3. Registra el resultado de revisión antes de marcar disponible. Para instalar se exige una unidad destino. Las notas y fechas UTC quedan en el historial de la serie. Busca por serie, lote o unidad, incluso si la pieza fue desmontada.
4. Solo las piezas disponibles e instaladas del diseño activo reducen faltantes del lote. El conteo agregado no comprueba que cada unidad esté completa. Cambiar la geometría o el material separa las existencias. Restaurar la configuración permite volver a verlas en el cálculo.
5. Usa **ZIP de operaciones** para descargar el inventario, los movimientos si existen y el CSV importado con su resumen JSON si existe. Este ZIP también funciona cuando el chasis no cabe en la impresora. El ZIP principal añade la misma carpeta. Para restaurar el proyecto usa **Guardar JSON** e **Importar**.

| Estado inicial | Destinos permitidos |
|---|---|
| En revisión | Disponible, cuarentena o retirado |
| Disponible | Instalado, cuarentena o retirado |
| Instalado | En revisión, cuarentena o retirado |
| Cuarentena | En revisión o retirado |
| Retirado | Ninguno |

Se admiten 500 series y 2000 eventos por proyecto, sujetos al espacio local. No hay sincronización entre dispositivos ni unicidad global. Duplicar un proyecto crea un inventario vacío y excluye la captura importada. Importar un JSON restaura una copia con sus series. Evita sumar copias del mismo inventario. Los datos son editables externamente, sin firma ni autenticación. El responsable debe mantener las evidencias originales. Utiliza códigos internos y evita datos personales en notas.

## Comprobaciones

```bash
node test.cjs && node verify.cjs && node trials.test.cjs && node operations.test.cjs
```

Con Node 20 o superior, estas pruebas cubren mallas, cálculos, archivos de simulación, cortes de telemetría, cambios de estado y faltantes. Las capturas están disponibles sin instalar Python en el equipo del operador si usa el estudio publicado. Para generar nuevas capturas sí se requieren Python, pymavlink y el simulador.
