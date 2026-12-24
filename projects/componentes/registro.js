// Cada equipo como producto aparte: piezas, armado, desarmado y conexiones.
// piezas: [nombre, cuántos sólidos seguidos ocupa, desplazamiento [x, y, z]].
// El despiece es ilustrativo. No sustituye el manual del fabricante.
(function (root) {
  const nodo = typeof module === "object",
    E = nodo ? require("../flota/equipos") : root.EquiposFlota,
    C = nodo ? require("../../core/componentes") : root.Componentes;
  const esc = "https://cdn.shopify.com/s/files/1/0087/9050/7597/files/HW-SMA202DUL01_Skywalker_V2-Manual-20230618.pdf";
  const matek = "https://www.mateksys.com/?portfolio=";
  const formas = {
    motor: {
      piezas: [
        ["Base con soporte", 1, [0, 0, -22]],
        ["Núcleo del estátor", 1, [0, 0, 0]],
        ["Bobinas de cobre", 12, [0, 0, 0]],
        ["Aro de la campana", 1, [0, 0, 42]],
        ["Imanes", 14, [0, 0, 42]],
        ["Tapa de la campana", 8, [0, 0, 58]],
        ["Eje", 1, [0, 0, 74]],
      ],
      armar: [
        "Limpiar la base y comprobar que no hay virutas pegadas a los imanes.",
        "Pasar los tres cables por la ranura del soporte antes de atornillar.",
        "Atornillar la base con los tornillos del fabricante. La punta no debe llegar a las bobinas.",
        "Girar la campana a mano. Debe ir suave, sin roce ni juego axial apreciable.",
        "Poner el adaptador de hélice y apretarlo. La hélice va al final del montaje de la aeronave.",
      ],
      desarmar: [
        "Desconectar la batería. Quitar la hélice y su adaptador.",
        "Desconectar las tres fases y marcar su orden.",
        "Soltar los tornillos de la base y sacar el motor con sus cables.",
        "Para abrirlo, retirar el fijador del eje y separar la campana con tracción recta. Los imanes tiran con fuerza.",
        "Cambiar los rodamientos si hay ruido o juego. No rebobinar una unidad de vuelo sin ensayo posterior.",
      ],
      conectar: [
        ["Fases A, B y C", "Salidas del variador", "Orden libre. Invertir dos cambia el sentido de giro"],
      ],
    },
    helice: {
      piezas: [["Palas", 2, [0, 0, 0]], ["Cubo", 1, [0, 0, -14]], ["Tuerca y cono", 1, [0, 0, 18]]],
      armar: [
        "Revisar que no haya muescas ni grietas y equilibrar.",
        "Comprobar el sentido: el borde de ataque avanza con el giro del motor.",
        "Montar con la inscripción hacia el flujo de aire y apretar la tuerca.",
      ],
      desarmar: ["Desconectar la batería.", "Sujetar la campana, soltar la tuerca y sacar la hélice.", "Desechar la hélice si tocó algo girando."],
      conectar: [["Cubo", "Eje del motor", "Con adaptador del diámetro del eje"]],
    },
    edf: {
      piezas: [["Conducto", 1, [0, 0, 0]], ["Rotor de 12 palas", 12, [0, 0, 62]], ["Cono", 1, [0, 0, 92]], ["Brazos del estátor", 5, [0, 0, 0]], ["Motor", 1, [0, 0, -52]]],
      armar: ["Meter el conjunto en la góndola con el cono hacia la entrada de aire.", "Sacar los tres cables sin que rocen el rotor.", "Sujetar el aro y girar el rotor a mano para comprobar la holgura."],
      desarmar: ["Desconectar la batería.", "Soltar las tres fases y la sujeción del aro.", "Sacar el conjunto por la popa de la góndola."],
      conectar: [["Fases A, B y C", "Salidas del variador", "Orden libre. Invertir dos cambia el sentido de giro"]],
    },
    distribucion: {
      piezas: [["Placa", 2, [0, 0, 0]], ["Resistencia de medida", 1, [0, 0, 8]], ["Regulador", 1, [0, 0, 16]], ["Conector", 1, [0, 0, 8]], ["Contactos de batería", 2, [0, 0, 4]], ["Tomas", 6, [0, 0, 4]]],
      armar: [
        "Fijarla con tornillos M3 y separadores aislantes de nailon.",
        "Soldar a la entrada los cables de batería y el condensador, con la polaridad marcada en la placa.",
        "Soldar cada variador a su toma, rojo a + y negro a −.",
        "Medir que no haya corto entre + y − antes de conectar la batería.",
      ],
      desarmar: ["Desconectar la batería y esperar a que se descargue el condensador.", "Desoldar variadores y batería. Aislar cada punta.", "Soltar los tornillos."],
      conectar: [
        ["Entrada + y −", "Batería", "Más de 6S no corresponde a esta flota"],
        ["Tomas + y −", "Variadores", "Reparto indicado en la tabla de cada aeronave"],
        ["Vbat y G", "BAT y GND de la controladora", "Alimenta la controladora"],
        ["Curr y G", "CU2 y GND de la controladora", "Señal de 0 a 3,3 V"],
        ["Salidas del regulador", "Sin conectar", "La controladora ya tiene sus reguladores"],
        ["S y Tlm", "Sin conectar", "La señal va directa de la controladora al variador"],
      ],
    },
    variador: {
      piezas: [["Placa y funda", 1, [0, 0, 0]], ["Etiqueta", 1, [0, 0, 8]], ["Disipador", 7, [0, 0, 16]]],
      armar: [
        "Fijarlo a la bandeja con el disipador descubierto.",
        "Aislar cada unión con termorretráctil.",
        "Calibrar el recorrido del acelerador sin hélice. De fábrica va de 1100 a 1940 µs.",
      ],
      desarmar: ["Desconectar la batería y esperar a que se descargue el condensador.", "Desconectar señal, fases y alimentación, en ese orden.", "Soltarlo de la bandeja."],
      conectar: [
        ["Rojo y negro gruesos", "Batería o placa de distribución", "Rojo a positivo. Invertirlos destruye el variador"],
        ["Tres salidas", "Fases del motor", ""],
        ["Cable blanco", "Salida de señal de la controladora", ""],
        ["Cable negro fino", "GND de la controladora", "Referencia de la señal"],
        ["Cable rojo fino", "Aislado, sin conectar", "Es la salida de 5 V del variador. La controladora ya tiene la suya"],
        ["Cable amarillo", "Sin conectar", "Freno inverso o caja de programación"],
      ],
      ficha: esc,
    },
    bateria: {
      piezas: [["Celdas y funda", 1, [0, 0, 0]], ["Etiquetas", 3, [0, 0, 14]]],
      armar: [
        "Revisar que no esté hinchada ni golpeada y medir cada celda.",
        "Colocarla en la posición que da el cálculo de centro de masas.",
        "Sujetarla con dos cintas sin tapar el conector.",
        "Conectarla la última.",
      ],
      desarmar: ["Desconectarla la primera.", "Soltar las cintas y sacarla.", "Guardarla en carga de almacenamiento, en recipiente ignífugo."],
      conectar: [
        ["Conector principal", "Distribución o controladora", "Rojo a positivo"],
        ["Conector de equilibrado", "Cargador", "Solo para cargar, fuera de la aeronave"],
      ],
    },
    controladora: {
      piezas: [["Placa", 1, [0, 0, 0]], ["Procesador y sensores", 4, [0, 0, 16]], ["Conectores laterales", 8, [0, 0, 28]], ["Pines de servo", 9, [0, 12, 28]]],
      armar: [
        "Montarla sobre los cuatro pasamuros de goma, separación de 30,5 mm.",
        "Orientar la flecha al morro. Si no es posible, ajustar la orientación en el programa.",
        "Dejar accesible el cable USB.",
        "Soldar el condensador incluido en la entrada de batería.",
      ],
      desarmar: ["Desconectar la batería y el USB.", "Fotografiar el cableado y soltar cada conector por el cuerpo, sin tirar del cable.", "Quitar los cuatro tornillos."],
      conectar: [
        ["BAT y GND", "Batería, de 8 a 36 V", ""],
        ["S1 a S13", "Señal de variadores y servos", "Grupos de igual frecuencia: 1-2, 3-6, 7-10, 11-12 y 13"],
        ["TX2 y RX2", "GNSS", "SERIAL3"],
        ["TX6 y RX6", "Receptor ELRS", "SERIAL7, con BRD_ALT_CONFIG = 1"],
        ["Dos puertos I²C", "Brújula y velocidad del aire", ""],
        ["SPI3, CS1 y CS2", "IMU Toysco", "Libre hoy. Es el puerto reservado"],
        ["Vx", "Alimentación de servos", "5 V, 8 A continuos"],
      ],
      ficha: E.fuentes.fc,
    },
    gnss: {
      piezas: [["Placa", 1, [0, 0, 0]], ["Antena cerámica", 3, [0, 0, 14]], ["Conector", 1, [0, 14, 0]]],
      armar: ["Colocarlo con la antena hacia el cielo y la flecha al morro.", "Alejarlo de cables de potencia y variadores.", "Calibrar la brújula con todo montado."],
      desarmar: ["Desconectar la batería.", "Soltar el conector JST-GH de 6 pines y la sujeción."],
      conectar: [
        ["5V y G", "5 V y GND de la controladora", ""],
        ["TX", "RX2", "Cruzado"],
        ["RX", "TX2", "Cruzado"],
        ["CL", "SCL", "Brújula"],
        ["DA", "SDA", "Brújula"],
      ],
      ficha: matek + "m10-5883",
    },
    receptor: {
      piezas: [["Placa", 1, [0, 0, 0]], ["Blindaje y oscilador", 2, [0, 0, 10]], ["Dos antenas", 2, [10, 0, 0]]],
      armar: ["Pegarlo en la bandeja, lejos de los variadores.", "Separar las antenas 90° y dejarlas fuera de piezas metálicas o de carbono.", "Enlazarlo con la emisora antes de cerrar."],
      desarmar: ["Desconectar la batería.", "Desconectar los cuatro cables y despegar el módulo sin tirar de las antenas."],
      conectar: [["5V y GND", "5 V y GND de la controladora", ""], ["TX", "RX6", "Cruzado, CRSF"], ["RX", "TX6", "Cruzado, telemetría"]],
    },
    servo: {
      piezas: [["Caja con motor y engranajes", 1, [0, 0, 0]], ["Orejas de fijación", 1, [0, 0, 0]], ["Tapa y eje", 2, [0, 0, 14]], ["Brazo", 1, [0, 0, 28]]],
      armar: [
        "Alimentarlo con 1500 µs y poner el brazo a 90° de la varilla.",
        "Atornillar las dos orejas y conectar la varilla a la superficie móvil.",
        "Comprobar el recorrido completo sin que fuerce en los extremos.",
      ],
      desarmar: ["Desconectar la batería.", "Soltar la varilla, el conector y las dos orejas."],
      conectar: [["Señal", "Salida S de la controladora", "Cable claro"], ["Positivo", "Vx", "Cable rojo"], ["Negativo", "GND", "Cable oscuro"]],
    },
    velocidad: {
      piezas: [["Placa", 1, [0, 0, 0]], ["Sensor de presión", 1, [0, 0, 8]], ["Dos tomas", 2, [0, 0, 20]]],
      armar: ["Fijarlo cerca del Pitot.", "Unir la toma de presión total y la estática con tubos de silicona sin dobleces.", "Tapar el Pitot y poner a cero antes de cada salida."],
      desarmar: ["Desconectar la batería.", "Marcar cada tubo, soltarlos y sacar el conector JST-GH de 4 pines."],
      conectar: [["5V", "5 V", ""], ["SCL", "SCL de I²C", ""], ["SDA", "SDA de I²C", ""], ["GND", "GND", ""]],
      ficha: matek + "aspd-4525",
    },
    pitot: {
      piezas: [["Tubo", 1, [0, 0, 0]], ["Punta", 1, [0, -20, 0]]],
      armar: ["Pasarlo por el orificio del morro o del ala, alineado con la dirección de vuelo.", "Dejar las tomas laterales libres, fuera del chorro de la hélice."],
      desarmar: ["Soltar los dos tubos por dentro.", "Sacarlo hacia delante."],
      conectar: [["Presión total", "Toma del sensor", "Orificio frontal"], ["Presión estática", "La otra toma", "Orificios laterales"]],
    },
    imu: {
      piezas: [["Placa Toysco", 1, [0, 0, 0]], ["Sensor inercial", 1, [0, 0, 8]], ["Conector", 1, [0, 0, 16]]],
      armar: ["Hoy solo se reserva el espacio.", "Cuando exista la placa, fijarla con cuatro tornillos y la flecha al morro.", "Cargar su calibración antes de usarla."],
      desarmar: ["Desconectar la batería.", "Soltar el conector y los cuatro tornillos."],
      conectar: [["SCK, MISO y MOSI", "SPI3 de la controladora", ""], ["CS", "CS2", "PE2 en el procesador"], ["3V3 y GND", "3,3 V y GND", ""], ["INT", "Sin conectar", "El programa actual lee por tiempo"]],
      enlace: "sensores.html",
    },
    captador: {
      piezas: [["Placa", 1, [0, 0, 0]], ["Cabeza del sensor", 1, [0, 0, 12]]],
      armar: ["Colocar el imán en la pieza que gira.", "Fijar el sensor con la separación que pida su ficha.", "Girar a mano y ver la lectura en pantalla."],
      desarmar: ["Desconectar la batería.", "Soltar el conector y la fijación."],
      conectar: [["Alimentación y GND", "Según el producto elegido", ""], ["Señal", "Salida libre usada como entrada", "Producto sin elegir"]],
    },
    bandeja: {
      piezas: [["Bandeja", 1, [0, 0, 0]]],
      armar: ["Presentarla en el casco y comprobar que no toca los laterales.", "Fijar los equipos fuera de la aeronave.", "Meterla ya cableada."],
      desarmar: ["Desconectar la batería y los cables que salen de la bandeja.", "Sacarla completa por la tapa."],
      conectar: [],
    },
    aleta: {
      piezas: [["Aleta", 1, [0, 0, 0]]],
      armar: ["Pasar el eje por los dos soportes.", "Unir el eje al servo y centrar."],
      desarmar: ["Soltar el servo.", "Sacar el eje y la aleta."],
      conectar: [["Eje", "Brazo del servo", ""]],
    },
    rotor: {
      piezas: [["Cabeza", 2, [0, 0, 0]], ["Pala y portapala 1", 2, [40, 0, 0]], ["Pala y portapala 2", 2, [-40, 0, 0]]],
      armar: ["Equilibrar las dos palas en masa y centro de masas.", "Montarlas con el apriete que indique el fabricante, de modo que se alineen al girar.", "Ajustar el seguimiento de las puntas."],
      desarmar: ["Desconectar la batería.", "Quitar los pernos de pala y guardar cada pala con su marca.", "Revisar rodamientos y eje de batimiento."],
      conectar: [["Cabeza", "Eje principal", "Perno pasante"], ["Portapalas", "Plato cíclico", "Bieletas"]],
    },
    rotorCola: {
      piezas: [["Cubo", 1, [0, 0, 0]], ["Palas de cola", 2, [0, 0, 12]]],
      armar: ["Montar el cubo en el eje de cola con su prisionero.", "Comprobar que el paso cambia en ambos sentidos."],
      desarmar: ["Desconectar la batería.", "Soltar la varilla de paso y el prisionero del cubo."],
      conectar: [["Cubo", "Eje de cola", "Movido por el motor principal"], ["Mando de paso", "Servo de cola", "Varilla"]],
    },
    transmision: {
      piezas: [["Eje principal", 1, [0, 0, 40]], ["Corona", 3, [0, 0, 0]], ["Piñón", 1, [0, -30, 0]], ["Plato cíclico", 2, [0, 0, 24]], ["Placa derecha", 1, [-34, 0, 0]], ["Placa izquierda", 1, [34, 0, 0]]],
      armar: ["Montar rodamientos, eje y corona entre las dos placas.", "Ajustar la holgura entre piñón y corona.", "Montar el plato cíclico y sus bieletas."],
      desarmar: ["Quitar los rotores.", "Soltar las bieletas del plato.", "Abrir las placas y sacar eje, corona y piñón. Revisar dientes y rodamientos."],
      conectar: [["Piñón", "Eje del motor", ""], ["Eje principal", "Cabeza del rotor", ""], ["Plato cíclico", "Servos", "Varillas"]],
    },
    batido: {
      piezas: [["Corona", 1, [0, 0, 0]], ["Eje", 1, [0, 0, 24]], ["Manivela", 1, [0, -26, 0]], ["Placa trasera", 1, [0, 30, 0]], ["Placa delantera", 1, [0, -46, 0]]],
      armar: ["Montar corona y eje entre las placas.", "Fijar la manivela en su punto alto.", "Girar a mano un ciclo completo y comprobar que las alas suben y bajan a la par."],
      desarmar: ["Desconectar la batería.", "Soltar las bielas de las alas.", "Quitar la manivela, el eje y la corona."],
      conectar: [["Corona", "Piñón del motor", ""], ["Manivela", "Bielas de las alas", ""]],
    },
  };
  // Sólidos del componente con nombre de pieza y despiece.
  function piezas(ref) {
    const e = E.catalogo[ref],
      op = e.forma === "transmision" ? { mastil: e.medidas[2] + 20 } : {},
      s = C.construir(e, op),
      f = formas[e.forma],
      varia = (p) => (p[0] === "Tomas" ? e.tomas : p[0] === "Palas" || p[0].startsWith("Rotor de 12") ? (e.palas ?? p[1]) : p[1]),
      total = f.piezas.reduce((a, p) => a + varia(p), 0);
    if (total !== s.length) throw Error(`${ref}: ${s.length} sólidos y ${total} nombrados`);
    let i = 0;
    // El despiece se ajusta al tamaño de cada equipo.
    const alto = Math.max(e.medidas[2], 12) / (e.forma === "motor" || e.forma === "edf" ? 55 : e.forma === "transmision" ? 74 : 24);
    return f.piezas.map(([nombre, n, d]) => {
      const m = varia([nombre, n]),
        solidos = s.slice(i, (i += m));
      return { nombre, cantidad: m, d: d.map((x) => x * Math.min(1.6, Math.max(0.5, alto))), solidos };
    });
  }
  const usos = (ref) => E.ids.filter((id) => E.calcular(id).lista.some((e) => e.ref === ref));
  const api = { formas, piezas, usos, refs: Object.keys(E.catalogo) };
  if (nodo) module.exports = api;
  else root.RegistroComponentes = api;
})(typeof window === "undefined" ? globalThis : window);
