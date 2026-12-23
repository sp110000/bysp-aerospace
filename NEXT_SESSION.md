# Próxima sesión

La revisión C (PR #16) y sus sólidos STEP (PR #17) están en `main`, commit `3da9ad8`, y se comprobaron en producción el 23 dic 2026: archivos servidos idénticos, recorrido en navegador con descargas y actualización desde la caché de la versión anterior.

**Hecho.** Registro maestro con contornos, piezas en build123d, STEP por pieza y de ensamble, comparación con los STL, variante paramétrica y autotest del comparador.

**Pruebas.** Node, recorrido en navegador, cubierta, interferencias, `cad_c19.py --check`, `--variante` y `test_cad_c19.py` correctos en local.

**Decisiones.** El responsable del proyecto aprobó el modelo como provisional el 23 dic 2026 y no consideró necesario revisarlo. No es evidencia de M2. ADR 0002 aceptada. M2 pasa a exigir una persona responsable: el software no sube la madurez por sí solo.

**Siguiente, en orden**
1. Teselar la cubierta del sitio desde el sólido y retirar la malla propia. Cambia el STL 05 hasta 0,13 mm, así que requiere revisión D y otra pull request.
2. Añadir tornillos de motor y torre, cintas y paso de antenas al control de interferencias.
3. Enlazar el C19 en Colección y Estudio con el mismo registro.

**Necesita a una persona**
- Abrir `projects/c19/step/C19-ensamble.step` en FreeCAD u otro CAD, revisarlo y registrar nombre y fecha como evidencia de M2.
- Medir motor (patrón y profundidad de rosca), torre, batería y receptor.
- Elegir cámara. Cierra el contacto abierto del adaptador.
- Confirmar proveedor del tornillo M3 para 68 mm o aceptar cambiar la unión de la pata.
- Autorizar el retiro del código sin uso listado en TECHNICAL_DEBT.md.
