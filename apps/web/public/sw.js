// Service worker do site público da Barbearia Rodrigues.
//
// Propositalmente conservador: só dá resiliência offline ao site público (home, agendamento,
// conta do cliente) e aos arquivos estáticos (imagens, CSS, JS). Nunca intercepta `/admin/*` nem
// qualquer chamada para a API (origem diferente) — o painel administrativo é um sistema
// transacional (agenda, caixa, estoque) onde servir uma resposta em cache por engano seria pior
// do que simplesmente falhar (ver next.config.ts, que desliga Cache Components pelo mesmo motivo).
const CACHE_VERSION = "v1";
const PRECACHE = `br-precache-${CACHE_VERSION}`;
const RUNTIME = `br-runtime-${CACHE_VERSION}`;

const PRECACHE_URLS = ["/", "/offline", "/logo.jpg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== PRECACHE && key !== RUNTIME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // chamadas à API ficam de fora, sempre
  if (url.pathname.startsWith("/admin")) return; // painel administrativo fica de fora, sempre

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/offline"))),
    );
    return;
  }

  // Arquivos estáticos (imagens, CSS, JS): stale-while-revalidate — responde do cache na hora se
  // existir, e atualiza o cache em segundo plano para a próxima vez.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
