# Cambios

## Sistemas · 2026-12-23
- `projects/c19/sistemas.js`: propulsión, electrónica, sensores, masas, centro de masas, autonomía, brazo, conexiones y ajustes del C19, con fuente por dato. Sección nueva en `c19.html` y `Sistemas.txt` en el paquete. Todo es ESTIMACIÓN.
- `projects/flota/sistemas.js`: arquitectura sin dimensionar de 17 plataformas, visible en el Estudio y en la matriz CSV. D18 y L19 siguen sin motorización.

## C19 D y acabado común · 2026-12-23
- La malla 05 se construye con vértices sobre las superficies exactas del sólido. Separación máxima 0,036 mm, antes 0,127 mm.
- `core/acabado.js`: acero a la vista, morro blanco con bandera de Colombia, matrícula, cóndor rojo y rótulo BySP en las 19 aeronaves y el C19. Inspirado en la composición del Zhuque-3, sin su emblema ni su rótulo. Solo afecta al visor y al GLB.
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
