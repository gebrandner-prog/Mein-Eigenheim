// Offline-Speicher für „Mein Eigenheim“ (Web-Version). Bei jeder Veröffentlichung wird VERSION erhöht.
const VERSION = "eigenheim-v3";
const DATEIEN = ["./", "index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst aus dem Netz (damit Updates sofort ankommen), ohne Netz aus dem Speicher
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;   // z. B. Texterkennung von cdnjs
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((antwort) => {
    if (antwort.ok) { const kopie = antwort.clone(); caches.open(VERSION).then((c) => c.put(e.request, kopie)); }
    return antwort;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))));
});
