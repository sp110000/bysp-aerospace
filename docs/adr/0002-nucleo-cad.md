# ADR 0002 · Núcleo CAD y herramientas
Fecha: 2026-12-23 · Estado: propuesta, sin implementar

**Contexto.** Para STEP y M2 hace falta geometría sólida exacta. Hoy hay extrusiones en JavaScript y booleanas de malla con Manifold.

Versiones consultadas el 23 dic 2026 en PyPI, npm y sitios de cada proyecto:

| Herramienta | Versión | Licencia | Uso previsto |
|---|---|---|---|
| build123d | 0.15.0 (18 dic 2026) | Apache-2.0 | **Elegida** para sólidos y STEP en servicio local |
| CadQuery | 2.8.0 (21 jun 2026) | Apache-2.0 | Alternativa sobre el mismo núcleo Open CASCADE |
| cadquery-ocp | 8.0.1.1.0 | Apache-2.0 | Enlace a Open CASCADE |
| manifold3d | 4.0.0 | Apache-2.0 | En uso: cubierta e interferencias |
| trimesh | 5.2.6 | MIT | En uso: lectura de contraste |
| replicad / opencascade.js | 1.2.2 / 1.1.1 (2020) | MIT / LGPL-2.1 | Descartadas por ahora |
| Three.js | 0.188.0 | MIT | Aplazada. El visor propio cubre el C19 |
| Gmsh | 5.0.0 | AGPLv3+ según PyPI | Solo como proceso externo |
| [FreeCAD](https://github.com/FreeCAD/FreeCAD/releases) | 26.3 según prensa | sin consultar | Revisión manual de STEP |
| [OpenFOAM](https://www.openfoam.com/news/main-news/openfoam-v2606) | v2606 | sin consultar | Fase 8 |
| [CalculiX](https://calculix.de) | 2.23 | sin consultar | Fase 8 |
| [KiCad](https://www.kicad.org/blog/2026/03/Version-10.0.0-Released/) | serie 10 | sin consultar | Fase 6, STEP por `kicad-cli` |
| [PX4](https://docs.px4.io/main/en/releases/1.18) | 1.18.0 | sin consultar | Simulación de software aislada |
| [pyleecan](https://pypi.org/project/pyleecan) | 1.5.2 | Apache-2.0 | Fase 7. Su enlace con FEMM solo funciona en Windows |

**Decisión.** Reconstruir el C19 en build123d como proceso local y conservar JavaScript para el visor sin instalación. Comparar volumen, caja y diferencia simétrica contra la geometría actual antes de sustituirla.

**Sin investigar todavía.** Onshape, Fusion, SolidWorks, NX, Blender, OpenVSP, Elmer, OpenModelica, Gazebo, ArduPilot, Bambu Studio y OpenDroneMap. Para OrcaSlicer y PrusaSlicer la búsqueda no resolvió versión vigente ni uso por consola.
