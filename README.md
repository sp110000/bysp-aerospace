# BySP Aerospace OS V1

Editor paramétrico de prototipos de banco. HTML, Canvas y JavaScript sin compilación ni dependencias de ejecución. Incluye tres familias de piezas, inventario por proyecto, costo de material en COP, exportación STL y copia JSON.

## Uso
Ejecuta `python3 -m http.server 8080` en la raíz y abre http://localhost:8080/ en Chromium. Para GitHub Pages selecciona main y la carpeta raíz. Instala desde el menú del navegador compatible tras la primera carga HTTPS. Cambia la versión de la caché en sw.js en cada publicación.

Los proyectos están en localStorage del origen. Exporta JSON antes de cambiar de dominio, perfil o dispositivo. Importar crea una copia. El valor de 80.000 COP/kg es ilustrativo. Masa y precio se calculan con volumen sólido y densidad de referencia. Verifica el STL en milímetros con tu laminador. No hay simulación estructural, validación de vuelo, control de máquinas ni diseño de propulsión.

## Pruebas
Ejecuta `node test.cjs` con Node 20 o posterior. El test genera las mallas predeterminadas y las combinaciones de extremos y comprueba las aristas y el volumen.

## Publicación prevista
Publicar en aerospace.historiasclinicas.net con GitHub Pages y HTTPS. Vincular primero el dominio en Pages y luego configurar CNAME aerospace hacia sp110000.github.io en el DNS autoritativo. No modificar www ni el dominio raíz.
