// Conexiones, armado y desarmado de cada aeronave, derivados de equipos.js.
(function (root) {
  const nodo = typeof module === "object",
    E = nodo ? require("./equipos") : root.EquiposFlota;
  const n1 = (x) => x.toLocaleString("es-CO", { maximumFractionDigits: 1 });
  // Hipótesis de cableado: 10 A por mm² de cobre en tramos cortos y ventilados.
  const DENSIDAD = 10;
  const AWG = [[20, 0.52], [18, 0.82], [16, 1.31], [14, 2.08], [12, 3.31], [10, 5.26], [8, 8.37]];
  const calibre = (a) => {
    const s = a / DENSIDAD,
      c = AWG.find((x) => x[1] >= s);
    return c ? `${c[0]} AWG` : `${Math.ceil(s / 5.26)} × 10 AWG`;
  };
  const cuenta = (r, f) => r.lista.filter(f).length;

  // [origen, destino, qué lleva, cómo se conecta, cantidad, tipo]
  function conexiones(id) {
    const r = E.calcular(id),
      nEsc = r.esc[1],
      porEsc = r.amperios / nEsc,
      reparto = r.porPlaca ? "Controladora" : "Placa de distribución",
      o = [],
      va = (de, a, que, como, n, tipo) => o.push({ de, a, que, como, n, tipo });
    va("Batería", reparto, "Positivo y negativo", `${calibre(r.amperios)} o más para ${Math.round(r.amperios)} A. ${r.amperios > 60 ? "Un XT60 no basta" : "Conector XT60"}`, 1, "potencia");
    if (!r.porPlaca) va("Placa de distribución", "Controladora", "Alimentación BAT y GND", "18 AWG. Solo alimenta la placa y los servos", 1, "potencia");
    if (!r.porPlaca) va("Placa de distribución", "Controladora CU2", "Medida de corriente, Curr y GND", `BATT_CURR_PIN = 7, BATT_AMP_PERVLT = ${E.catalogo[r.reparto.ref].escala}`, 1, "senal");
    va(reparto, "Variadores", "Positivo y negativo", `${calibre(porEsc)} o el cable de fábrica del variador${!r.reparto ? "" : r.reparto.porEsc > 1 ? `. ${r.reparto.porEsc} tomas por variador, con cables iguales` : r.reparto.escs > 1 ? `. Hasta ${r.reparto.escs} por toma` : ". Uno por toma"}`, nEsc, "potencia");
    const interna = id === "H1";
    va("Variadores", id === "O1" ? "Ventiladores" : "Motores", "Tres fases", "Orden libre. Invertir dos cambia el giro", nEsc, "potencia");
    const motor = r.salidas.filter((s) => !/ervo|Actuador|Paso de cola/.test(s[1])),
      mando = r.salidas.filter((s) => !motor.includes(s));
    for (const [n, nombre] of motor) va("Controladora S" + n, nombre, "Señal y GND del variador", "Aislar el cable rojo fino del variador", 1, "senal");
    for (const [n, nombre] of mando) va("Controladora S" + n, nombre, "Señal, Vx y GND", interna ? "Servo incluido en la mecánica. Confirmar su tensión" : "Tres hilos, 5 V desde Vx", 1, "senal");
    va("Controladora TX2 y RX2", "GNSS", "5 V, GND y serie cruzada", "JST-GH de 6 pines. SERIAL3", 1, "senal");
    va("Controladora I²C", "Brújula del GNSS", "SCL y SDA", "Mismo conector del GNSS", 1, "senal");
    va("Controladora TX6 y RX6", "Receptor ELRS", "5 V, GND y serie cruzada", "SERIAL7 con BRD_ALT_CONFIG = 1", 1, "senal");
    if (cuenta(r, (e) => e.ref === "ASPD")) {
      va("Controladora I²C", "Velocidad del aire", "5 V, SCL, SDA y GND", "JST-GH de 4 pines", 1, "senal");
      va("Velocidad del aire", "Tubo de Pitot", "Presión total y estática", "Dos tubos de silicona", 1, "aire");
    }
    // Las últimas salidas libres sirven de entrada de pulsos. GPIO = 49 + salida.
    const usadas = new Set(r.salidas.map((s) => s[0]));
    let libre = 13;
    r.lista.filter((e) => e.ref === "RPM").forEach((e, i) => {
      while (usadas.has(libre)) libre--;
      usadas.add(libre);
      va("Controladora S" + libre, "Captador de revoluciones" + (i ? " 2" : ""), "Pulsos y alimentación", `SERVO${libre}_FUNCTION = -1, RPM${i + 1}_TYPE = 2, RPM${i + 1}_PIN = ${49 + libre}`, 1, "senal");
    });
    if (cuenta(r, (e) => e.ref === "ANG")) va("Controladora", r.lista.find((e) => e.ref === "ANG").nombre, "Analógica o I²C", "Depende del producto, sin elegir", 1, "senal");
    va("Controladora SPI3 y CS2", "IMU Toysco", "SCK, MISO, MOSI, CS, 3,3 V y GND", "Reservado. Sin conectar hoy", 1, "futuro");
    return o;
  }

  const es = {
    electronica: (e) => ["FC", "RX", "IMU1", "ASPD"].includes(e.ref),
    variador: (e) => e.forma === "variador",
    motor: (e) => ["motor", "edf"].includes(e.forma),
    servo: (e) => e.forma === "servo" || e.forma === "aleta",
    mecanica: (e) => ["transmision", "batido", "captador"].includes(e.forma),
    helice: (e) => ["helice", "rotor", "rotorCola"].includes(e.forma),
  };
  function pasos(id) {
    const r = E.calcular(id),
      L = r.lista,
      de = (f) => L.flatMap((e, i) => (f(e) ? [i] : [])),
      o = [],
      paso = (titulo, equipos, hacer, comprobar, deshacer, capas = []) => o.push({ titulo, equipos, hacer, comprobar, deshacer, capas });
    const n = (f) => cuenta(r, f),
      plural = (k, a, b) => `${k} ${k === 1 ? a : b}`,
      rotor = r.tipo === "rotor";
    paso(
      "Casco vacío",
      [],
      ["Retirar la tapa de acceso y limpiar el interior.", ...(r.movibles.length ? ["Montar las superficies móviles con su bisagra y comprobar que giran libres."] : [])],
      "La tapa cierra sin forzar.",
      ["Desmontar las superficies móviles si hay que repararlas.", "Limpiar, revisar grietas y guardar el casco con la tapa puesta."],
      ["casco", "movil"],
    );
    const mec = de(es.mecanica);
    if (mec.length && (rotor || r.tipo === "batido"))
      paso(
        rotor ? "Transmisión" : "Mecanismo de batido",
        [...mec, ...(rotor ? [] : de(es.motor))],
        [rotor ? "Fijar la caja al casco por sus placas, con el eje vertical." : "Fijar la reductora y su motor en el hueco delantero.", "Colocar los captadores frente a su imán."],
        "Gira a mano un ciclo completo sin puntos duros.",
        ["Soltar los captadores.", rotor ? "Soltar las placas y sacar la transmisión por arriba." : "Soltar las bielas y sacar la reductora con el motor."],
      );
    const mot = rotor || r.tipo !== "batido" ? de(es.motor) : [];
    if (mot.length)
      paso(
        "Motores",
        mot,
        [
          `Montar ${plural(mot.length, "motor", "motores")} con los tornillos de fabricante.`,
          "Llevar las tres fases hasta la bandeja y marcarlas con el número de motor.",
          ...(r.salidas.some((s) => /antihorario/.test(s[1])) ? ["Anotar el sentido de giro de la tabla de salidas."] : []),
        ],
        "Cada motor gira libre a mano y sus cables no rozan.",
        ["Desconectar las fases y marcar su orden.", "Soltar los tornillos y sacar cada motor."],
      );
    // Los captadores que no van en una transmisión se montan con los mandos.
    const ser = de((e) => es.servo(e) || (!rotor && r.tipo !== "batido" && e.forma === "captador"));
    if (ser.length)
      paso(
        "Servos y mandos",
        ser,
        [`Montar ${plural(n((e) => e.forma === "servo"), "servo", "servos")} con el brazo centrado a 1500 µs.`, "Unir cada brazo a su mando con una varilla sin holgura.", "Llevar los cables a la bandeja con el número de salida."],
        "El recorrido completo no fuerza el servo.",
        ["Soltar las varillas.", "Desconectar y retirar los servos."],
      );
    paso(
      "Bandeja, fuera de la aeronave",
      [...de((e) => e.ref === "BANDEJA"), ...de(es.electronica), ...de((e) => e.forma === "distribucion"), ...de(es.variador)],
      [
        ...(r.reparto ? [`Fijar la ${E.catalogo[r.reparto.ref].nombre.replace("Distribución", "placa")} sobre separadores aislantes. Soldar batería y variadores, y su condensador en la entrada.`] : []),
        r.reparto?.apilada ? "Montar la controladora encima, con separadores de nailon, goma y una lámina aislante. La flecha va al morro." : "Montar la controladora sobre goma, con la flecha al morro.",
        `Fijar ${plural(r.esc[1], "variador", "variadores")} con el disipador descubierto.`,
        "Pegar el receptor con las antenas a 90°.",
        ...(L.some((e) => e.ref === "ASPD") ? ["Fijar el sensor de velocidad del aire."] : []),
        "Dejar libre el espacio de la IMU Toysco.",
      ],
      "Nada metálico toca la parte inferior de las placas.",
      ["Desmontar cada placa soltando antes sus conectores.", "Guardarlas en bolsa antiestática."],
    );
    paso(
      "GNSS y brújula",
      de((e) => e.ref === "GNSS"),
      ["Colocar el módulo con la antena arriba y la flecha al morro.", "Separar su cable de los de potencia."],
      "La antena no queda bajo metal ni carbono.",
      ["Soltar el conector y el módulo."],
    );
    paso(
      "Bandeja en la aeronave",
      [],
      ["Meter la bandeja por la abertura y fijarla.", "Conectar fases, servos y sensores según la tabla de conexiones.", "Medir continuidad: no debe haber corto entre positivo y negativo."],
      "Todos los conectores llevan etiqueta y ningún cable cruza una pieza móvil.",
      ["Etiquetar y soltar los cables que salen de la bandeja.", "Sacar la bandeja completa."],
    );
    if (L.some((e) => e.ref === "PITOT"))
      paso("Pitot", de((e) => e.ref === "PITOT"), ["Pasar el tubo por su orificio y alinearlo con el vuelo.", "Conectar presión total y estática."], "Al soplar suave cerca de la punta, la lectura sube.", ["Soltar los dos tubos y sacarlo hacia delante."]);
    paso(
      "Primera energía, sin hélices",
      [],
      [
        "Alimentar con una fuente limitada en corriente.",
        "Cargar el programa y revisar las funciones de la tabla de salidas.",
        "Calibrar acelerómetros, brújula, emisora y variadores.",
        "Probar cada motor por separado y corregir su sentido.",
        "Comprobar la pérdida de enlace y la parada de motores.",
      ],
      "Cada salida mueve lo que dice la tabla.",
      ["Descargar los registros y guardar una copia de los ajustes."],
    );
    paso(
      "Batería y centro de masas",
      de((e) => e.forma === "bateria"),
      [
        "Colocar la batería y sujetarla con dos cintas.",
        `Medir el centro de masas. El cálculo lo pone a ${n1(Math.abs(r.objetivo))} mm ${r.objetivo < 0 ? "por delante" : "por detrás"} del origen del modelo 3D.`,
        "Mover la batería hasta acertar y marcar su sitio.",
      ],
      "La aeronave se equilibra en el punto marcado.",
      ["Desconectar la batería. Es siempre lo primero.", "Soltar las cintas y sacarla."],
    );
    paso("Tapa", [], ["Cerrar la tapa sin pellizcar cables."], "La tapa no se mueve al agitarla con la mano.", ["Soltar la tapa y apartarla."], ["tapa"]);
    const hel = de(es.helice);
    if (hel.length)
      paso(
        rotor ? "Rotores" : "Hélices, al final",
        hel,
        [
          "Desconectar la batería antes de montarlas.",
          rotor ? "Montar las palas en su cabeza y revisar el seguimiento." : "Montar cada hélice según el giro de su motor y apretar la tuerca.",
          "Girar a mano una vuelta completa.",
        ],
        "Ninguna pala toca nada y el apriete está revisado.",
        [rotor ? "Quitar las palas y marcarlas." : "Quitar las hélices antes de cualquier trabajo."],
      );
    return o;
  }
  // El desarmado quita primero energía y hélices, y luego sigue el orden inverso.
  const inverso = {
    "Casco vacío": "Desmontar superficies y guardar el casco",
    Transmisión: "Sacar la transmisión",
    "Mecanismo de batido": "Sacar el mecanismo de batido",
    Motores: "Desmontar los motores",
    "Servos y mandos": "Desmontar servos y mandos",
    "Bandeja, fuera de la aeronave": "Desarmar la bandeja",
    "GNSS y brújula": "Soltar el GNSS",
    "Bandeja en la aeronave": "Sacar la bandeja",
    Pitot: "Sacar el Pitot",
    "Primera energía, sin hélices": "Guardar los registros por USB",
    "Batería y centro de masas": "Desconectar y sacar la batería",
    Tapa: "Abrir la tapa con los motores desarmados",
    Rotores: "Quitar las palas",
    "Hélices, al final": "Quitar las hélices",
  };
  function desarme(id) {
    const p = pasos(id).map((x, i) => ({ ...x, i })),
      orden = ["Tapa", "Batería y centro de masas", "Rotores", "Hélices, al final", "Primera energía, sin hélices"],
      cabeza = orden.flatMap((t) => p.filter((x) => x.titulo === t));
    return [...cabeza, ...p.filter((x) => !cabeza.includes(x)).reverse()].map((x) => ({ ...x, titulo: inverso[x.titulo] }));
  }
  const api = { conexiones, pasos, desarme, calibre };
  if (nodo) module.exports = api;
  else root.MontajeFlota = api;
})(typeof window === "undefined" ? globalThis : window);
