// Offline-Speicher für „Mein Eigenheim“ (Web-Version). Bei jeder Veröffentlichung wird VERSION erhöht.
const VERSION = "eigenheim-v5";
const DATEIEN = ["./", "index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst aus dem Netz (damit Updates sofort ankommen). Ohne Netz oder nach 3 Sekunden Warten aus dem Speicher –
// die neue Fassung wird dann im Hintergrund fertig geladen und gilt beim nächsten Öffnen.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;   // z. B. Texterkennung von cdnjs
  const netz = fetch(e.request, { cache: "no-cache" }).then(async (antwort) => {
    if (antwort.ok) { const c = await caches.open(VERSION); await c.put(e.request, antwort.clone()); }
    return antwort;
  });
  const speicher = () => caches.match(e.request).then((r) => r || (e.request.mode === "navigate" ? caches.match("index.html") : undefined));
  e.waitUntil(netz.catch(() => {}));
  e.respondWith((async () => {
    const warten = new Promise((ok) => setTimeout(ok, 3000, "zu langsam"));
    const erstes = await Promise.race([netz.catch(() => "offline"), warten]);
    if (erstes instanceof Response) return erstes;
    return (await speicher()) || netz;
  })());
});
