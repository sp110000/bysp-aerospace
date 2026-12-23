# ADR 0001 · Registro maestro y verificador independiente
Fecha: 2026-12-23 · Estado: aceptada

**Contexto.** El C19 repetía medidas y cantidades en varios archivos, y ninguna prueba abría el paquete exportado.

**Decisión.** Un registro por producto en `projects/<código>/registro.js`, legible desde navegador, Node y Python. Un verificador que lee el ZIP final y no comparte código con el exportador. El visor detiene la descarga si falla.

**Consecuencias.** La definición de otro producto puede seguir el mismo esquema. Mantener dos implementaciones de lectura y escritura es un costo buscado. La comprobación es digital y no acredita resistencia.
