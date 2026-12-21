const id='bysp-aero-v1.0.0',files=['./','./index.html','./app.js','./app.webmanifest','./192.png','./512.png']
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bysp-aero-')&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&files.some(path=>new URL(path,self.registration.scope).href===e.request.url))e.respondWith(caches.open(id).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))}
