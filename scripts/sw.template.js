/* upskills service worker (генерируется при сборке из scripts/sw.template.js). */
const VERSION = "__VERSION__";
const BASE = "__BASE__";
const SCOPE = `${BASE}/`;
const PRECACHE = __PRECACHE__;
const OFFLINE_URL = `${SCOPE}offline/`;

const SHELL_CACHE = `upskills-shell-${VERSION}`;
const PAGES_CACHE = `upskills-pages-${VERSION}`;
const RUNTIME_CACHE = `upskills-runtime-${VERSION}`;
const KEEP = new Set([SHELL_CACHE, PAGES_CACHE, RUNTIME_CACHE]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .catch((error) => console.warn("[upskills sw] precache failed", error)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("upskills-") && !KEEP.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "CACHE_TRACK") {
    const port = event.ports && event.ports[0];
    event.waitUntil(
      cacheTrack(data.trackId)
        .then((cached) => port && port.postMessage({ ok: true, cached }))
        .catch((error) => port && port.postMessage({ ok: false, error: String(error && error.message ? error.message : error) })),
    );
  }
});

async function putNormalized(cacheName, requestUrl, response) {
  if (!response || !response.ok) return;
  const cache = await caches.open(cacheName);
  await cache.put(requestUrl, response.clone());
  try {
    const url = new URL(requestUrl, self.location.origin);
    if (url.search) {
      url.search = "";
      await cache.put(url.href, response.clone());
    }
  } catch {
    // ignore
  }
}

async function cacheTrack(trackId) {
  const dataUrl = `${SCOPE}data/questions.json`;
  let payload = null;
  try {
    const response = await fetch(dataUrl, { cache: "no-store" });
    if (response.ok) payload = await response.json();
  } catch {
    // offline: try cache
  }
  if (!payload) {
    const cached = await caches.match(dataUrl);
    if (cached) payload = await cached.json();
  }
  if (!Array.isArray(payload)) throw new Error("Не удалось получить список вопросов");

  const trackQuestions = payload.filter((question) => question.track === trackId);
  const pagesCache = await caches.open(PAGES_CACHE);
  let cached = 0;
  const BATCH = 6;

  for (let index = 0; index < trackQuestions.length; index += BATCH) {
    const batch = trackQuestions.slice(index, index + BATCH);
    await Promise.all(
      batch.map(async (question) => {
        const pageUrl = `${SCOPE}questions/${question.id}/`;
        const rscUrl = `${SCOPE}questions/${question.id}/index.txt`;
        try {
          const response = await fetch(pageUrl, { cache: "no-store" });
          if (response.ok) {
            await pagesCache.put(pageUrl, response.clone());
            cached += 1;
          }
        } catch {
          // ignore one page
        }
        try {
          const rsc = await fetch(rscUrl, { cache: "no-store" });
          if (rsc.ok) await pagesCache.put(rscUrl, rsc.clone());
        } catch {
          // ignore
        }
      }),
    );
  }
  return cached;
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await putNormalized(PAGES_CACHE, request.url, response);
    }
    return response;
  } catch {
    const pages = await caches.open(PAGES_CACHE);
    const cached =
      (await pages.match(request, { ignoreSearch: true })) ||
      (await caches.match(request, { ignoreSearch: true }));
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response("Нет сети, а страница ещё не сохранена для офлайна.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function networkFirstRsc(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await putNormalized(PAGES_CACHE, request.url, response);
    }
    return response;
  } catch {
    const pages = await caches.open(PAGES_CACHE);
    const cached =
      (await pages.match(request, { ignoreSearch: true })) ||
      (await caches.match(request, { ignoreSearch: true }));
    return cached || Response.error();
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) await putNormalized(cacheName, request.url, response);
      return response;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    await putNormalized(cacheName, request.url, response);
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  const isRsc =
    request.headers.get("RSC") === "1" ||
    url.pathname.endsWith(".txt") ||
    url.searchParams.has("_rsc");
  if (isRsc) {
    event.respondWith(networkFirstRsc(request));
    return;
  }

  if (url.pathname.startsWith(`${SCOPE}data/`)) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
    return;
  }

  if (url.pathname.startsWith(`${SCOPE}runner/`)) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
    return;
  }

  if (
    url.pathname.startsWith(`${SCOPE}_next/static/`) ||
    url.pathname.startsWith(`${SCOPE}icons/`) ||
    url.pathname === `${SCOPE}manifest.webmanifest` ||
    url.pathname === `${SCOPE}favicon.svg` ||
    url.pathname === `${SCOPE}favicon.ico`
  ) {
    event.respondWith(
      cacheFirst(request, SHELL_CACHE).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || Response.error();
      }),
    );
    return;
  }

  event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
});
