// App-Dateien offline verfügbar halten: erst Netz, sonst Cache. Bilder inklusive.
const C = "training-v3";
const FILES = ["./","index.html","app.js","seed.js","logic.js","exercises.json","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES).then(() => fetch("exercises.json")).then(r => r.json()).then(list => c.addAll(list.flatMap(e => [`img/${e.id}-0.jpg`, `img/${e.id}-1.jpg`])))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch:true })));
});
