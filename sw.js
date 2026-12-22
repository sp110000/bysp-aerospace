const id = "bysp-aero-v15.0.0",
  files = [
    "./",
    "./index.html",
    "./kit.css?v=1500",
    "./kit.js?v=1500",
    "./assembly.js?v=1500",
    "./maquetas.html",
    "./mini.js?v=1400",
    "./livery.js?v=1400",
    "./lab.js?v=1200",
    "./gallery.js?v=1200",
    "./app.js?v=1300",
    "./family.css?v=1300",
    "./family.js?v=1200",
    "./balance.js?v=1200",
    "./engineering.js?v=1200",
    "./taller.html",
    "./studio.js?v=1200",
    "./aero.js?v=1400",
    "./flight-view.js?v=1100",
    "./flow.js?v=1100",
    "./fleet.js?v=1500",
    "./fleet.css?v=1100",
    "./operations.js?v=1000",
    "./ops-ui.js?v=1000",
    "./sitl/normal.csv?v=1000",
    "./sitl/sin-gps.csv?v=1000",
    "./studio.css?v=800",
    "./model.js?v=800",
    "./export.js?v=800",
    "./model.js?v=900",
    "./concept.js?v=1400",
    "./view.js?v=1500",
    "./export.js?v=900",
    "./power.js?v=910",
    "./trials.js?v=910",
    "./earcut.min.js?v=800",
    "./app.webmanifest?v=15",
    "./bysp-delta.svg",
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
