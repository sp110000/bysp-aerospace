# Toysco Aerospace · Cuaderno de banco V9.1

El objetivo del primer ciclo es comparar un motor comercial y una muestra bobinada localmente bajo condiciones documentadas. La aplicación registra datos manuales. No controla un ESC, no ejecuta SITL ni autoriza vuelos. El perfil X4 es una hipótesis de integración. Las fichas y los enlaces de fabricante se encuentran en [README](README.md).

## Inicio rápido

1. Abre el estudio en **Propulsión, electrónica y bobinado**. Pulsa **＋ X4 · banco 6S** para crear una copia de trabajo. La vista Montado permite revisar los volúmenes. Para X6 y X8 selecciona la familia y documenta el hardware utilizado.
2. Asigna un identificador al proyecto. Para reproducir un ensayo conserva el JSON, la ficha del fabricante, la identificación de instrumentos, el plano de la muestra y los datos brutos fuera del navegador.
3. Registra motor, hélice, batería y enlace o código de la medición en el campo de referencia. Define un protocolo según la sección siguiente. Introduce segundos, empuje en gf, corriente continua de entrada al canal en A y tensión bajo carga en V, todos del mismo intervalo.
4. Selecciona **Patrón comercial** y pulsa **Guardar punto**. Para otra muestra actualiza la referencia, el lote, las mediciones y las evidencias. El formulario conserva los valores anteriores. Revisa cada campo antes de guardar. Usa **Duplicar con ficha vacía** para conservar la geometría y el historial con un borrador nuevo.
5. Selecciona **Bobinado propio**. El lote es obligatorio en este caso. Guarda el segundo punto y elige los dos números de registro. Pulsa un número de la tabla para consultar la ficha completa.
6. Exporta **CSV de ensayos** para análisis o **Guardar JSON** para restaurar el proyecto completo. La fecha UTC es la de registro en este equipo. El navegador conserva hasta 80 puntos por proyecto, sujeto a espacio local disponible. Si se agota, exporta antes de cerrar. El ZIP añade banco/ensayos.csv cuando hay registros. Importar un proyecto crea una copia.

## Formato de protocolo

Cada código debe identificar una única revisión. Ejemplo de identificador ficticio: LAB-A-R01. Cambia de código si varía alguna condición relevante para interpretar la diferencia. Conserva una ficha externa por código.

| Campo | Contenido mínimo |
|---|---|
| Responsable y fecha | Operador, revisor, ubicación, altitud y condiciones ambientales |
| Configuración común | Hélice, alimentación, ESC, revisión de firmware, montaje y ventilación |
| Instrumentación | Identificador, unidades, calibración, frecuencia de muestreo, incertidumbre y tara |
| Medición | Intervalo sostenido, regla de promedio, repeticiones, eventos y archivos originales |
| Muestra individual | Número de serie, lote, plano y revisión, terminación, material y condición térmica |
| Cierre | Desviaciones, incidentes, decisión del revisor y evidencia firmada |

El software comprueba igualdad exacta de código, duración, tensión, empuje y diseño del proyecto. La persona responsable verifica que el código corresponda a condiciones equivalentes. No redondear las entradas para forzar una coincidencia. Si los puntos difieren, conservar ambos y analizar las curvas externamente. El selector solo ofrece registros del diseño activo. Cambiar cantidad de drones modifica el presupuesto, sin alterar la firma geométrica. Al cambiar de familia o material las fichas antiguas siguen en el historial. La comparación no confirma que los equipos utilizados coincidan con el dibujo.

## Lectura del informe

- Potencia de entrada por canal en W = tensión bajo carga × corriente DC. El cociente gf/W describe empuje estático por potencia eléctrica. No mide rendimiento mecánico ni autonomía.
- Variación relativa en porcentaje = 100 × (potencia propia / potencia del patrón − 1). Un valor negativo indica menor potencia registrada en ese punto. Evaluar dispersión, incertidumbre y temperatura antes de atribuir una diferencia al diseño.
- Los cálculos del conjunto suponen canales iguales y añaden el consumo auxiliar una sola vez. La cifra por canal no incluye auxiliares. Los límites térmicos y eléctricos se documentan de forma independiente.
- El cálculo de cobre considera tres fases idénticas, una rama por fase y la longitud total de terminales por fase y por hilo. El diámetro excluye esmalte. Para el lote se multiplican las cantidades por rotores × drones × (1 + reserva / 100). Reserva vacía equivale a cero. El costo en COP usa la masa del cobre desnudo y redondea al peso superior. No incorpora esmalte, materiales auxiliares, desperdicios adicionales, mano de obra ni mínimos de compra.
- La dispersión eléctrica usa 100 × (máximo − mínimo) / media de las tres resistencias entre líneas a 20 °C. No se aplica un umbral universal de aceptación.

## Fabricación y revisión

| Etapa | Evidencia para cerrar la etapa |
|---|---|
| Recepción | Revisiones y trazabilidad de componentes, tolerancias, estado del aislamiento y documentación del proveedor |
| Presentación | Medidas reales, holguras, fotografía del encaje con energía desconectada, rosca útil, distancia al cobre y recorrido de cables |
| Producción local | Identificación del lote de hilo, estator y plano de bobinado aprobado, control dimensional, resistencias y aislamiento frente al núcleo |
| Electrónica | Informe de polaridad, continuidad, alimentación, lectura de sensores, mapa de canales y pruebas sin hélices |
| Simulación | Versión y configuración del simulador, pérdida de enlace, batería baja, resultado esperado y observado, registro de fallos |
| Ensayo protegido | Registro de instalación de ensayo, instrumentación, contención, vibración, corriente, temperaturas y criterio de parada definido por el responsable |
| Revisión independiente | Documentar defectos abiertos y plan de corrección. Cualquier evaluación de vuelo requiere un proceso separado de ingeniería y cumplimiento operacional |

Los STL T01–T12 son útiles de taller. El carrete y los postes permiten trabajar con muestras. No representan un estator real. Los archivos de impresión del chasis están separados de estos útiles. El plano del motor, la calificación térmica y la integridad del rotor siguen pendientes.

## Datos y mantenimiento del software

- Los proyectos se guardan localmente en bsp.drones.2. JSON V7 incluye drone.power como borrador y drone.trials como lista de copias de los datos registrados. Admite importaciones V2 a V7 hasta 8 MB. El modo de limpieza de nombres antiguo no borra las fichas de ensayos. Evita incluir datos personales o secretos.
- El CSV usa UTF-8, separador de punto y coma, comillas dobles y punto decimal. Importa identificadores como texto. El exportador neutraliza prefijos de fórmulas en texto. Los registros son editables en un archivo externo y no tienen firma digital.
- Pruebas reproducibles desde la raíz con Node 20 o superior: `node test.cjs && node verify.cjs && node trials.test.cjs`. Las cifras de los tests son sintéticas. Para probar la interfaz sirve la raíz con `python3 -m http.server 8080`, abre el navegador, registra dos puntos, descarga el ZIP, reimporta proyecto.json y comprueba que el historial se conserva. Cambia un montaje y confirma que las fichas anteriores quedan fuera del selector.
