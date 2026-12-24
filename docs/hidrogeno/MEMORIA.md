# Toysco Hidrógeno · Memoria

Sistema de gestión de una planta que licúa hidrógeno, revisión B. Registra y calcula; no controla equipos.

## Libro

- Cada registro lleva número, fecha y responsable. El estado sale de repetir el libro desde el primero.
- Anular exige motivo. Se rechaza si deja una historia imposible, como entregar producto que nunca se produjo.
- Producto nuevo en un tanque anula su análisis anterior. Cada despacho guarda sus lotes y su análisis.
- La evaporación se obtiene al medir el tanque y comparar con el libro.
- Una copia dañada no se sobrescribe hasta que se descarga.

## Datos

| Dato | Valor | Fuente |
|---|---:|---|
| Mínimo para licuar desde 1 bar, con paso a para | 3,9 kWh/kg | DOE 9013 |
| Licuadores reales | 10 a 13 kWh/kg | DOE 9013 |
| Electrólisis, sistema | 55 kWh/kg | DOE, metas PEM |
| Evaporación | 0,17 % al día | ESTIMACIÓN: especificación de Kennedy, 637,5 de 850.000 galones al día (NASA 20110014372), llevada a 20 t por superficie y volumen |
| Umbral de accidentes mayores | 50 t | Decreto 1347 de 2021, anexo 3, leído en la hoja 18 |
| Distancias | Tabla H-4 | OSHA 1910.103 |

Producción, tanques, llenado y disponibilidad son HIPÓTESIS editables. No hay precios ni tarifas propuestos.

## Paquete técnico

- Ciclo de referencia: nitrógeno líquido hasta 80 K y Claude de hidrógeno a 21, 3,9 y 1,4 bar, turbinas y compresores al 80 % (Energies 2026, 19, 5000).
- HIPÓTESIS propias: turbinas a 75 y 47 K de entrada, 3 K de aproximación, 3 % de pérdidas en frío y 0,4 kWh por kilo de nitrógeno.
- Resultado ideal: 5,2 kWh/kg en compresores y 8,2 kg de nitrógeno por kilo. Recircula 6,0 veces el producto; el estudio, 7,4.
- Las máquinas usan el consumo de planta real, 12 kWh/kg, no el ideal. HYLIAL 600 publica 550 kW para 1 t al día.
- Decisión recomendada: comprar el primer licuador; hacer en Colombia los servicios, estructuras, recipientes y control; desarrollar primero tubería al vacío.

## Fuera de alcance

Ingeniería del ciclo de frío, control de válvulas, sistema de paro de emergencia y contabilidad oficial.
