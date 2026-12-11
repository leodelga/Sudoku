// Bump the version whenever a published asset changes. The old app continues
// using its own cache until the last tab running that version is closed.
const prefix = `sudoku-oled:${self.registration.scope}:`;
const cacheName = prefix + "v2";
const urls = [
  "./", "./index.html", "./style.css", "./app.js", "./game.js", "./icons.js", "./puzzles.js",
  "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"
].map(path => new URL(path, self.registration.scope).href);
const assets = new Set(urls);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(urls.map(url => new Request(url, { cache: "reload" })))));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  if (!assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(url.href);
    return cached ?? fetch(request);
  })());
});
