// Service Worker - Factory Capture PWA
// Versión del caché: actualizar para forzar re-instalación
const CACHE_VERSION = "v1.0.0";
const STATIC_CACHE  = `factory-static-${CACHE_VERSION}`;
const API_CACHE     = `factory-api-${CACHE_VERSION}`;

// Recursos estáticos a cachear al instalar
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/static/js/main.chunk.js",
  "/static/css/main.chunk.css",
];

// ─── INSTALACIÓN ──────────────────────────────────────────────────────────────
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// ─── ACTIVACIÓN (limpia cachés viejos) ────────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== STATIC_CACHE && k !== API_CACHE)
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ─── FETCH ────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);

  // Peticiones a la API: Network first, sin caché (los datos de fábrica deben ser frescos)
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkOnly(request));
    return;
  }

  // Login Azure AD: siempre red
  if (url.hostname.includes("microsoftonline.com") || url.hostname.includes("login.microsoft")) {
    event.respondWith(networkOnly(request));
    return;
  }

  // Assets estáticos: Cache first, fallback a red
  event.respondWith(cacheFirst(request));
});

// ─── ESTRATEGIAS ──────────────────────────────────────────────────────────────
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Fallback: devolver index.html para rutas SPA
    const fallback = await caches.match("/index.html");
    return fallback || new Response("Offline", { status: 503 });
  }
}

async function networkOnly(request) {
  try {
    return await fetch(request);
  } catch {
    return new Response(
      JSON.stringify({ error: "Sin conexión", offline: true }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }
}

// ─── BACKGROUND SYNC ──────────────────────────────────────────────────────────
// Si el navegador soporta Background Sync, intentar sincronizar al recuperar red
self.addEventListener("sync", event => {
  if (event.tag === "sync-partes") {
    event.waitUntil(
      self.clients.matchAll().then(clients =>
        clients.forEach(client =>
          client.postMessage({ type: "SYNC_REQUESTED" })
        )
      )
    );
  }
});
