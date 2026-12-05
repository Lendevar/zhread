/* Zhread service worker: app shell and offline corpus. */

const VERSION = "2026-12-05.17";
const SHELL_CACHE = `zhread-shell-${VERSION}`;
const DATA_CACHE = "zhread-data-v1";
const scope = self.registration.scope;

const SHELL = [
  "./",
  "index.html",
  "manifest.json",
  "css/tokens.css",
  "css/base.css",
  "css/library.css",
  "css/text.css",
  "css/reader.css",
  "css/card.css",
  "css/about.css",
  "js/app.js",
  "js/ui.js",
  "js/header.js",
  "js/data.js",
  "js/store.js",
  "js/settings.js",
  "js/library.js",
  "js/text.js",
  "js/reader.js",
  "js/segment.js",
  "js/dict.js",
  "js/card.js",
  "js/card-content.js",
  "js/reader-tokens.js",
  "js/credits.js",
  "js/about.js",
  "js/pwa.js",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "icons/apple-touch-icon.png",
].map((path) => new URL(path, scope).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("zhread-shell-") && key !== SHELL_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      return caches.match(new URL("index.html", scope).href);
    }
    throw new Error(`Нет сети и кэша для ${request.url}`);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(DATA_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached || network;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes("/data/")) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  event.respondWith(networkFirst(request));
});

async function cacheCorpus(client, requestId, urls) {
  const total = urls.length;
  let done = 0;
  let bytes = 0;
  const cache = await caches.open(DATA_CACHE);
  const post = (payload) => {
    if (client) client.postMessage({ requestId, ...payload });
  };

  try {
    for (const raw of urls) {
      const url = new URL(raw, scope).href;
      try {
        const response = await fetch(url, { cache: "reload" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const length = Number(response.headers.get("content-length") || 0);
        bytes += Number.isFinite(length) ? length : 0;
        await cache.put(url, response.clone());
      } catch (error) {
        post({ type: "CACHE_ERROR", message: `Не удалось сохранить ${url}: ${error.message}` });
        return;
      }
      done += 1;
      if (done % 3 === 0 || done === total) {
        post({ type: "CACHE_PROGRESS", done, total, bytes });
      }
    }
    post({ type: "CACHE_DONE", total, bytes });
  } catch (error) {
    post({ type: "CACHE_ERROR", message: error.message });
  }
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === "CACHE_CORPUS" && Array.isArray(data.urls)) {
    event.waitUntil(cacheCorpus(event.source, data.requestId, data.urls));
  } else if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
