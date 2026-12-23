# Memoria de cálculo del Cóndor S1

Revisión A, 23 dic 2026. Madurez **M1, modelo digital**. No es apto para volar ni está certificado.

El código está en `projects/condor/`. La página `condor.html` usa ese mismo código y las pruebas también.

## Resultado con las hipótesis de partida

Valledupar, enero, cielo medio, despegue a las 9 y crucero a 75 km/h y 2500 m.

| | S1 sándwich | S1-T tubular | Meta |
|---|---|---|---|
| Masa máxima | 299 kg | 289 kg | ≤ 300 kg |
| Masa en vacío | 219 kg | 209 kg | — |
| Planeo máximo | 29,0 | 28,9 | — |
| Alcance, cielo medio | 370 km | 408 km | 500 km |
| Autonomía | 5,0 h | 5,5 h | 4 a 6 h |
| Alcance, despejado | 506 km | 546 km | 500 km |
| Alcance, cubierto | 206 km | 218 km | 500 km |
| Alcance en térmicas de 1,5 m/s | 470 km | 471 km | 500 km |
| Alcance con incertidumbre, P10 · P50 · P90 | 185 · 220 · 293 km | 198 · 241 · 318 km | 500 km |
| Casos que llegan a 500 km | 0,0 % | 0,0 % | — |
| Costo con precio conocido | 163 M COP, 13 sin cotizar | 144 M COP, 14 sin cotizar | ≤ 200 M COP |

La meta de 500 km no se cumple con cielo medio. En el S1 se alcanza con cielo despejado. En el muestreo de incertidumbre, con rangos inclinados a lo desfavorable, casi ningún caso llega.

## Modelos

| Tema | Modelo | Clase |
|---|---|---|
| Atmósfera | ISA con desviación de temperatura | Estándar |
| Perfil | XFOIL 6.99, NACA 4415, Reynolds de 0,7 a 2 millones, transición libre y forzada | SIMULACIÓN 2D |
| Ala | Línea sustentadora de Prandtl, 24 términos | ESTIMACIÓN |
| Resto de la resistencia | Placa plana turbulenta, factor de forma y 8 % de interferencia | ESTIMACIÓN |
| Masa | Suma por piezas. Larguero, alma y tubo de cola se dimensionan y se repite hasta converger | ESTIMACIÓN |
| Ala, estructura | Viga con dos cordones y alivio por el peso propio | ESTIMACIÓN |
| Ala, contraste | CalculiX 2.21, láminas S8R compuestas, cuatro mallas | SIMULACIÓN |
| Energía | Haurwitz escalado a NASA POWER, paso de un minuto | SIMULACIÓN |
| Térmicas | Velocidad de MacCready, entre las 10:30 y las 16:00 | ESTIMACIÓN |

## Hallazgos

1. **No caben 15 m² de células en un ala de 18 m².** Con células enteras de 125 mm, y los alerones y el borde de ataque libres, caben 856: 13,1 m² y 3,1 kW de placa. Para 15 m² hace falta un ala de unos 20 m². El modelo 3D dibuja las mismas células que cuenta el cálculo.
2. **3,6 kW es potencia de placa.** Con temperatura, regulador, cables y suciedad quedan unos 2,1 kW al mediodía de enero en Valledupar. El crucero pide 3,2 kW.
3. **La ráfaga manda.** A VA, una ráfaga de 15 m/s da 5,4 g, más que los 5,3 g de maniobra. El larguero se dimensiona con el valor mayor.
4. **El S1-T sale más ligero** porque lleva tela en dos tercios del ala. Este cálculo no incluye lo que pierde en rigidez a torsión y en calidad del perfil. No es motivo para volver al tubular.
5. **La viga exagera la flecha**: 2,7 m frente a 1,6 m en CalculiX, porque no cuenta la piel.
6. **El pandeo está al límite.** El primer modo aparece a 1,54 veces la carga límite y baja al refinar la malla. El margen sobre 1,5 no está demostrado.
7. **El presupuesto no está cerrado.** Lo que tiene precio suma unos 163 millones de pesos con impuestos y contingencia. Faltan 13 partidas: moldes, horno, hélice, ingeniería y ensayos entre ellas. Es probable que supere los 200 millones.

## Límites

- Sin calcular: flameo, divergencia, torsión, uniones, impacto, fatiga, incendio de batería y estela sobre la hélice.
- El modelo de CalculiX no incluye costillas interiores, uniones, momento aerodinámico ni no linealidad. La reacción en la raíz es el 99,6 % de la carga en la malla más fina.
- CS-22 se usa como comparación. Describe motores de combustión y no cubre de forma literal uno eléctrico.
- Las masas de tren, mandos, cabina, cableado y uniones son hipótesis sin ficha.

## Repetir

```bash
node tests/condor.test.cjs
```
```bash
python3 tools/condor_xfoil.py --check
```
```bash
python3 tools/condor_fem.py --check
```

Los dos últimos necesitan los paquetes `xfoil`, `calculix-ccx` y `gcc`. Si cambian las hipótesis de partida, la geometría o las masas, ejecuta `python3 tools/condor_fem.py` sin `--check`.
