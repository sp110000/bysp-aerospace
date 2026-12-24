const id = "bysp-aero-v26.6.0",
  files = [
    "./",
    "./index.html",
    "./campo.html",
    "./sistemas.html",
    "./componentes.html",
    "./sensores.html",
    "./condor.html",
    "./hidrogeno.html",
    "./hidrogeno-ui.js?v=2870",
    "./projects/hidrogeno/termo.js?v=2870",
    "./projects/hidrogeno/ingenieria.js?v=2870",
    "./projects/hidrogeno/registro.js?v=2870",
    "./projects/hidrogeno/calculo.js?v=2850",
    "./projects/hidrogeno/operacion.js?v=2850",
    "./soldadura.html",
    "./soldadura-ui.js?v=2860",
    "./projects/jaguar/soldadura.js?v=2860",
    "./jaguar.html",
    "./jaguar-ui.js?v=2860",
    "./projects/jaguar/registro.js?v=2840",
    "./projects/jaguar/calculo.js?v=2840",
    "./projects/jaguar/nave.js?v=2840",
    "./projects/jaguar/geometria.js?v=2840",
    "./projects/jaguar/estructura.js?v=2840",
    "./projects/jaguar/partes.js?v=2840",
    "./core/ensamble.js?v=2840",
    "./ficha.css?v=2410",
    "./sistemas-ui.js?v=2800",
    "./componentes-ui.js?v=2800",
    "./sensores-ui.js?v=2800",
    "./core/imu.js?v=2800",
    "./core/mems.js?v=2400",
    "./projects/flota/montaje.js?v=2800",
    "./projects/componentes/registro.js?v=2800",
    "./projects/sensores/registro.js?v=2800",
    "./projects/sensores/imu1/cara_superior.svg",
    "./projects/sensores/imu1/cara_inferior.svg",
    "./projects/flota/cascos/D18.bin?v=2400",
    "./projects/flota/cascos/L19.bin?v=2400",
    "./core/componentes.js?v=2800",
    "./projects/flota/cascos.js?v=2420",
    "./projects/flota/equipos.js?v=2800",
    "./projects/flota/conjunto.js?v=2400",
    "./projects/flota/cascos/O1.bin?v=2400",
    "./projects/flota/cascos/TS.bin?v=2400",
    "./projects/flota/cascos/AV.bin?v=2400",
    "./projects/flota/cascos/DF.bin?v=2400",
    "./projects/flota/cascos/AF.bin?v=2400",
    "./projects/flota/cascos/VTOL.bin?v=2400",
    "./projects/flota/cascos/TR.bin?v=2400",
    "./projects/flota/cascos/TW.bin?v=2400",
    "./projects/flota/cascos/OR.bin?v=2400",
    "./projects/flota/cascos/AE.bin?v=2400",
    "./projects/flota/cascos/H1.bin?v=2400",
    "./projects/flota/cascos/CX.bin?v=2400",
    "./projects/flota/cascos/TA.bin?v=2400",
    "./projects/flota/cascos/Y3.bin?v=2400",
    "./projects/flota/cascos/X4.bin?v=2400",
    "./projects/flota/cascos/X6.bin?v=2400",
    "./projects/flota/cascos/X8.bin?v=2400",
    "./c19.html",
    "./c19.js?v=2800",
    "./core/paquete.js?v=2200",
    "./core/acabado.js?v=2800",
    "./condor.css?v=2500",
    "./estudio3d.js?v=2500",
    "./condor-ui.js?v=2800",
    "./projects/condor/materiales.js?v=2700",
    "./projects/condor/registro.js?v=2700",
    "./projects/condor/polares.js?v=2700",
    "./projects/condor/fem.js?v=2700",
    "./projects/condor/taller.js?v=2700",
    "./projects/condor/calculo.js?v=2700",
    "./projects/condor/geometria.js?v=2800",
    "./projects/condor/aeroelastica.js?v=2700",
    "./projects/condor/aeroelastica.worker.js?v=2700",
    "./core/madurez.js?v=2210",
    "./projects/c19/registro.js?v=2800",
    "./c19-skin.js?v=2310",
    "./campo.js",
    "./master.js?v=2400",
    "./master.css?v=2000",
    "./parts.css?v=1700",
    "./modules.js?v=2800",
    "./telemetry18.js?v=1800",
    "./projects/flota/sistemas.js?v=2400",
    "./projects/c19/sistemas.js?v=2400",
    "./hardware18.js?v=2400",
    "./sourcing18.js?v=2800",
    "./parts-ui.js?v=2800",
    "./supply18.css?v=1800",
    "./maquetas.html",
    "./export.js?v=2800",
    "./modules17/AE.bin",
    "./modules17/AV.bin",
    "./modules17/CX.bin",
    "./modules17/D18.bin",
    "./modules17/DF.bin",
    "./modules17/L19.bin",
    "./modules17/O1.bin",
    "./modules17/OR.bin",
    "./modules17/TA.bin",
    "./modules17/TR.bin",
    "./modules17/TS.bin",
    "./modules17/TW.bin",
    "./livery.js?v=2800",
    "./lab.js?v=1200",
    "./app.js?v=2800",
    "./family.css?v=1300",
    "./family.js?v=2800",
    "./balance.js?v=1200",
    "./engineering.js?v=2800",
    "./taller.html",
    "./studio.js?v=2800",
    "./aero.js?v=2800",
    "./flight-view.js?v=2800",
    "./flow.js?v=1100",
    "./fleet.js?v=2800",
    "./fleet.css?v=1100",
    "./operations.js?v=1000",
    "./ops-ui.js?v=2800",
    "./sitl/normal.csv?v=1000",
    "./sitl/sin-gps.csv?v=1000",
    "./studio.css?v=800",
    "./model.js?v=2400",
    "./concept.js?v=1400",
    "./view.js?v=2300",
    "./power.js?v=910",
    "./trials.js?v=910",
    "./earcut.min.js?v=800",
    "./app.webmanifest?v=2800",
    "./toysco-delta.svg",
    "./delta-48.png",
    "./delta-192.png",
    "./delta-512.png",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(id)
      .then((c) =>
        c.addAll(
          files.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("bysp-aero-") && k !== id)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  const base = new URL(self.registration.scope);
  if (
    e.request.mode === "navigate" &&
    url.origin === base.origin &&
    [
      base.pathname,
      base.pathname + "index.html",
      base.pathname + "maquetas.html",
      base.pathname + "c19.html",
      base.pathname + "sistemas.html",
      base.pathname + "componentes.html",
      base.pathname + "sensores.html",
      base.pathname + "condor.html",
      base.pathname + "jaguar.html",
      base.pathname + "soldadura.html",
      base.pathname + "hidrogeno.html",
      base.pathname + "campo.html",
      base.pathname + "taller.html",
    ].includes(url.pathname)
  ) {
    e.respondWith(
      fetch(e.request, { cache: "no-store" })
        .then((r) => {
          if (!r.ok) throw Error("Sin conexión");
          return r;
        })
        .catch(async () =>
          (await caches.open(id)).match(new URL(url.pathname, base).href),
        ),
    );
    return;
  }
  if (
    e.request.method === "GET" &&
    files.some(
      (path) => new URL(path, self.registration.scope).href === e.request.url,
    )
  )
    e.respondWith(
      caches
        .open(id)
        .then((c) => c.match(e.request))
        .then((hit) => hit || fetch(e.request)),
    );
};
