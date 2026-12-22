const id = "bysp-aero-v7.0.0",
  files = [
    "./",
    "./index.html",
    "./maquetas.html",
    "./mini.js?v=700",
    "./lab.js?v=700",
    "./gallery.js?v=700",
    "./app.js",
    "./taller.html",
    "./studio.js?v=700",
    "./studio.css?v=700",
    "./model.js?v=700",
    "./concept.js?v=700",
    "./view.js?v=700",
    "./export.js?v=700",
    "./earcut.min.js?v=700",
    "./app.webmanifest",
    "./192.png?v=2",
    "./512.png?v=2",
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
