// Vite prepends the build ID and [path, integrity] manifest to this file.
const scope = self.registration.scope;
const prefix = "common-reach:" + scope + ":";
const cacheName = prefix + build;
const pack = new Map(files.map(([file, integrity]) => [new URL(file, scope).href, integrity]));

function request(url) {
  return new Request(url, { integrity: pack.get(url), cache: "reload" });
}

self.addEventListener("install", event => {
  // addAll is atomic. A deployment changing mid-install fails the integrity
  // check and leaves the running version in control until a later retry.
  const requests = Array.from(pack.keys(), request);
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});

// Normal activation waits for the previous build's tabs to close.
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (event.request.mode === "navigate") url.search = "";
  const key = url.href === scope ? scope + "index.html" : url.href;
  if (!pack.has(key)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const stored = await cache.match(key);
    if (stored) return stored;
    // Never fill an evicted entry with bytes from a different deployment.
    return fetch(request(key));
  }));
});

self.addEventListener("message", event => {
  if (event.data?.type !== "verify-pack" || !event.ports[0]) return;
  event.waitUntil(caches.open(cacheName).then(async cache => {
    if (!pack.has(event.data.entry)) return false;
    const stored = new Set((await cache.keys()).map(request => request.url));
    const missing = Array.from(pack.keys()).filter(url => !stored.has(url));
    if (missing.length) await cache.addAll(missing.map(request));
    return true;
  }).catch(() => false).then(ready => event.ports[0].postMessage(ready)));
});
