# Comparación de siluetas V20

Proyección ortogonal en Chromium a 360 × 360 píxeles con parámetros predeterminados. Cada conjunto se centra y se normaliza por su mayor dimensión. Se divide el área común por la unión. No se comparan color, espesor ni escala absoluta. La posición angular de las palas también modifica el resultado.

| Familia | Planta | Perfil |
|---|---:|---:|
| O1 | 96.7 % | 93.0 % |
| TS | 96.8 % | 93.7 % |
| AV | 94.9 % | 85.5 % |
| DF | 86.2 % | 93.8 % |
| AF | 31.1 % | 18.2 % |
| VTOL | 51.7 % | 40.4 % |
| TR | 85.6 % | 85.3 % |
| TW | 89.0 % | 89.1 % |
| OR | 89.2 % | 86.9 % |
| AE | 97.4 % | 97.7 % |
| H1 | 28.1 % | 34.7 % |
| CX | 90.3 % | 86.8 % |
| TA | 92.5 % | 90.6 % |
| Y3 | 19.4 % | 32.4 % |
| X4 | 44.6 % | 44.5 % |
| X6 | 34.0 % | 39.6 % |
| X8 | 38.2 % | 40.6 % |
| D18 | 96.0 % | 93.0 % |
| L19 | 93.7 % | 90.0 % |

En H1, AF, VTOL, Y3, X4, X6 y X8 solo se ha adaptado el carenado dorsal al chasis. Faltan rediseño de la estructura, fijaciones y validación de tolerancias. La forma aprobada sigue siendo el objetivo. Las demás geometrías parten de mallas discretizadas. Su ajuste dimensional y su bandeja paramétrica no las convierten en sistemas de vuelo.

Para repetir el control de contacto nominal, ejecutar python fit20.py con Node, NumPy, trimesh y manifold3d. Solo se inspeccionan las interfaces nuevas. Una distancia nula no demuestra retención ni resistencia.
