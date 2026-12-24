# Matriz de validación · C19 C

Clases: CONCEPTO, ESTIMACIÓN, SIMULACIÓN, MEDICIÓN, VALIDACIÓN FÍSICA. Una comprobación digital no pertenece a las dos últimas.

| Requisito | Comprobación | Evidencia | Clase | Resultado |
|---|---|---|---|---|
| 9 referencias, 16 piezas, 2 camas | Reapertura del ZIP | `c19.test.cjs` | Digital | Cumple |
| Mallas cerradas y un cuerpo por STL | Aristas opuestas y componentes | `core/paquete.js`, contraste manual con trimesh | Digital | Cumple |
| BOM = STL = camas = ensamble | Conteo cruzado | `tests/paquete.test.cjs`, 23 daños detectados | Digital | Cumple |
| Sin interferencias nuevas | Booleanas | `tools/interferencias_c19.py` | Digital | Cumple, un contacto abierto con la cámara |
| Cubierta publicada = registro | Diferencia simétrica | `build_c19.py --check` | Digital | Cumple |
| STEP = STL publicado | Relectura, volumen, diferencia simétrica y distancia | `tools/cad_c19.py --check` | Digital | Cumple. Separación máxima 0,036 mm en el carenado, por faceteado del STL |
| Paso de los cables de motor | Mazo de 5,4 × 1,8 mm contra 72 sólidos | `tools/interferencias_c19.py` | Digital, sección estimada | Cumple |
| Probetas: plan | Cortes, exigencia, estadística y hoja | `tests/soldadura.test.cjs`, `tests/soldadura.e2e.cjs` | Digital | Cumple |
| Soldadura 301 | Rotura y fluencia de la costura | Probetas físicas | Medición | Pendiente |
| Hidrógeno: balance térmico | 3,97 kWh/kg de mínimo frente a 3,9 del DOE; 527 kJ/kg de conversión | `tools/hidrogeno_termo.py --check`, `tests/hidrogeno.test.cjs` | Estimación | Cumple |
| Hidrógeno: libro | Bloqueos, anulaciones y balance de masa | `tests/hidrogeno.test.cjs` | Digital | Cumple |
| Hidrógeno: página | Registro completo, copias y móvil | `tests/hidrogeno.e2e.cjs` | Digital | Cumple |
| Jaguar: subida | Repetición del Falcon 9 publicado | `tests/jaguar.test.cjs` | ESTIMACIÓN | Tiempos a menos de 7 s. Carga 10 % alta, corregida |
| Jaguar: regreso de la nave | Repetición del STS-3 publicado | `tests/jaguar.test.cjs` | ESTIMACIÓN | Calor del vientre a menos de 25 % de lo medido |
| Jaguar: tanques | Anillo publicado del Super Heavy | `tests/jaguar.test.cjs` | ESTIMACIÓN | 4,06 mm frente a 3,97, con otra aleación |
| Jaguar: armado | Orden, masas y pieza 3D de cada una | `tests/jaguar.test.cjs` | Digital | Cumple |
| Jaguar: página | Pestañas, misiones, edición y descargas | `tests/jaguar.e2e.cjs` | Digital | Cumple |
| Cóndor: física contra casos conocidos | ISA, Glauert, suma solar, equilibrio y balance de energía | `tests/condor.test.cjs` | Digital | Cumple |
| Cóndor: perfil | Repetición de XFOIL | `tools/condor_xfoil.py --check` | SIMULACIÓN | Repetible |
| Cóndor: ala | CalculiX, cuatro mallas | `tools/condor_fem.py --check` | SIMULACIÓN | Flecha convergida. Pandeo sin converger, 1,54 |
| Cóndor: alcance de 500 km | Vuelo minuto a minuto | `projects/condor/calculo.js` | SIMULACIÓN | No cumple con cielo medio |
| Cóndor: página | Pestañas, capas, edición y descargas | `tests/condor.e2e.cjs` | Digital | Cumple |
| El acabado no altera piezas | Geometría, área y bandera en 19 aeronaves y C19 | `tests/acabado.test.cjs` | Digital | Cumple |
| Cálculo de sistemas del C19 | Tabla del fabricante coherente, cuentas independientes, propagación | `tests/sistemas.test.cjs` | Estimación | Cumple como software. Sin banco |
| Equipos de la flota dentro del casco, sin choques y hélices libres | Booleanas en 19 modelos | `tools/cascos_flota.py --check` | Digital | Cumple. Sin cables ni soportes |
| Cálculo de equipos de la flota | Tablas, masas, salidas, sólidos cerrados | `tests/equipos.test.cjs` | Estimación | Cumple como software. Sin banco |
| Armado y conexiones | Cada equipo se monta una vez, energía y hélices en orden, salidas sin repetir | `tests/montaje.test.cjs` | Digital | Cumple. Sin montaje real |
| Calibración de IMU | Errores conocidos, Allan con solución exacta, trama bit a bit | `tests/sensores.test.cjs` | Digital, datos sintéticos | Cumple. Sin registros reales |
| Placa Toysco-IMU-1 | Esquema y placa iguales al registro, reglas de diseño de KiCad | `tools/placa_imu.py --check` | Digital | Cumple. Sin revisión humana ni placa fabricada |
| Páginas de sistemas, equipos y sensores | Chromium, escritorio y Pixel 7 emulado | `tests/sistemas.e2e.cjs` | Digital | Cumple |
| Propagación de parámetros | Variante de cuatro parámetros | `tools/cad_c19.py --variante` | Digital | Cumple |
| El comparador CAD detecta errores | Siete sabotajes | `tools/test_cad_c19.py` | Digital | Cumple |
| Interferencias en variante | Booleanas con cuatro parámetros distintos | `tools/interferencias_c19.py --variante` | Digital | Cumple |
| STEP abierto en un CAD por una persona | Revisión registrada | Ninguna | Digital | Pendiente, bloquea M2 |
| Visor y descarga | Chromium, escritorio y Pixel 7 emulado | `tests/c19.e2e.cjs` | Digital | Cumple |
| Masa impresa | Volumen × densidad nominal | `c19.js` | ESTIMACIÓN | 308,1 g |
| Dimensiones comerciales | Calibre sobre pieza recibida | Ninguna | MEDICIÓN | Pendiente |
| Encaje impreso | Montaje en seco | Ninguna | VALIDACIÓN FÍSICA | Pendiente |
| Resistencia, vibración, térmica, empuje, control | Banco | Ninguna | VALIDACIÓN FÍSICA | Pendiente |
| Vuelo | Sin ensayo registrado | Ninguna | VALIDACIÓN FÍSICA | Pendiente |
