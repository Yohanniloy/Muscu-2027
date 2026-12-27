/* Muscu 2027 — Service worker : met l'appli en cache pour un
   démarrage rapide et un usage hors-ligne de l'interface.
   Les DONNÉES restent gérées par l'appli (localStorage ou Supabase).
   Pense à augmenter VERSION à chaque grosse mise à jour. */
const VERSION = "muscu2027-v2";
const FICHIERS = [
  "./", "./index.html", "./styles.css", "./config.js", "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Jamais de cache pour Supabase : toujours le réseau.
  if (url.hostname.endsWith("supabase.co")) return;
  if (e.request.method !== "GET") return;
  // Réseau d'abord pour les fichiers de l'appli (versions fraîches),
  // cache en secours si hors-ligne.
  e.respondWith(
    fetch(e.request).then((rep) => {
      if (url.origin === location.origin) {
        const copie = rep.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copie));
      }
      return rep;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
