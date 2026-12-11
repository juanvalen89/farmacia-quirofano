// Service worker (etapa 2 de la auditoría): la app abre aunque no haya wifi al recargar.
// Primero va a la red; si no hay conexión, usa la última copia guardada de la pantalla y de shim.js.
// Los datos (/api/...), las fotos (/_blob/...), el login y el portal de médicos NUNCA se guardan acá:
// los datos sin conexión ya los maneja shim.js en el celular.
const VERSION = "__VERSION__";
const CACHE = "fq-app-" + VERSION;
const SHELL = ["/", "/shim.js", "/raleway.woff2", "/icon.svg", "/manifest.webmanifest"];

self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("fq-app-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || !SHELL.includes(url.pathname)) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      // Solo se guarda una respuesta buena de la app (no la pantalla de login tras una redirección).
      if (res.ok && !res.redirected) { const c = await caches.open(CACHE); await c.put(url.pathname, res.clone()); }
      return res;
    } catch (err) {
      const hit = await caches.match(url.pathname);
      if (hit) return hit;
      throw err;
    }
  })());
});
