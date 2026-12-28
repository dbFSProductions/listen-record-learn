// Service worker: makes Xerra work with no signal once installed.
//
// App shell is precached. The Azure SDK is cached on first use rather than up
// front, so the initial load stays light. Azure and card-assistant calls are
// never cached — they're API requests and must always go to the network.

// Bumped with VERSION in js/version.js — Settings shows the two side by side,
// so forgetting one of them shows up as two different numbers on screen.
const VERSION = "xerra-v186";
// Lazy static vendor bundles (Speech SDK, jsPDF, PDF fonts) live outside the
// versioned shell cache so routine app updates don't wipe hundreds of KB of
// third-party assets. Served cache-first for good, so a changed file under
// docs/vendor/ never reaches the phone unless this name is bumped too
// (xerra-vendor-v2, …) — CLAUDE.md rule 2.
const VENDOR_CACHE = "xerra-vendor-v2";
const SHELL = [
  "./",
  "./index.html",
  "./app.css",
  "./manifest.webmanifest",
  "./js/app.js",
  "./js/about.js",
  "./js/add.js",
  "./js/ask.js",
  "./js/audio.js",
  "./js/books.js",
  "./js/card-assistant.js",
  "./js/chat.js",
  "./js/content.js",
  "./js/core.js",
  "./js/deck-manager.js",
  "./js/drill.js",
  "./js/epub.js",
  "./js/match.js",
  "./js/build.js",
  "./js/sentences.js",
  "./js/message.js",
  "./js/phonemes.js",
  "./js/phrase.js",
  "./js/pictures.js",
  "./js/practice.js",
  "./js/quick.js",
  "./js/reader.js",
  "./js/replies.js",
  "./js/score.js",
  "./js/settings.js",
  "./js/speech.js",
  "./js/store.js",
  "./js/stories.js",
  "./js/story-page.js",
  "./js/streak.js",
  "./js/version.js",
  "./js/voices.js",
  "./vendor/fonts/plus-jakarta-sans-latin.woff2",
  "./vendor/fonts/fraunces-latin.woff2",
  "./icons/crest-192.png",
  "./icons/crest-512.png",
  "./icons/crest-512-maskable.png",
  "./icons/crest-touch-180.png",
  "./icons/crest.png",
];
const SHELL_PATHS = new Set(SHELL.map((url) => new URL(url, self.location.href).pathname));

/* Precache from the network, never from the browser's own HTTP cache.
   Pages serves every asset with `max-age=600`, so for ten minutes after a
   deploy a plain `cache.add()` can still be handed the *previous* copy of a
   file. That filled a brand-new cache with a mix — a new index.html sitting
   next to the old app.js — and cache-first then served that mix for good,
   which is the one way this app has actually broken on deploy. `reload`
   bypasses the HTTP cache, so a version's cache is all of one version. */
/* And past every cache between here and Pages, too: the URL carries the
   version, so nothing in between can answer with a copy from before this
   deploy. Deb-o-lingo's v64 reached a phone as new scripts beside an old
   stylesheet, which `reload` alone did not prevent. The cache stores each
   file under that URL, so every lookup below uses `ignoreSearch`. */
const fromNetwork = (url) => {
  const busted = new URL(url, self.location.href);
  busted.searchParams.set("v", VERSION);
  return new Request(busted.href, { cache: "reload" });
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      // Individual failures shouldn't abort the whole install.
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(fromNetwork(url)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        /* Only this app's own old caches. The origin is shared with other
           GitHub Pages apps, whose caches are theirs to clear (v181). */
        Promise.all(
          keys
            .filter((key) => key.startsWith("xerra-") && key !== VERSION && key !== VENDOR_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // let Azure through untouched

  /* The document names the scripts the page will load, so it's the one file
     that must never be staler than the cache behind it: network-first bypassing
     the browser HTTP cache, with the cache as the offline fallback. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request.url, { cache: "no-cache" })
        .then((response) => {
          /* Fetched by URL, redirects are followed here, and a followed
             response handed to a navigation is refused (Safari: "Response
             served by service worker has redirections"). Hand the browser
             the redirect instead, and keep nothing. */
          if (response.redirected) return Response.redirect(response.url, 302);
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match("./index.html", { ignoreSearch: true }))
        )
    );
    return;
  }

  /* Lazy third-party vendor assets (not in SHELL) stay in VENDOR_CACHE across
     routine app updates instead of being evicted on every version bump. */
  const isLazyVendor = !SHELL_PATHS.has(url.pathname) && url.pathname.includes("/vendor/");
  const targetCache = isLazyVendor ? VENDOR_CACHE : VERSION;

  event.respondWith(
    caches.open(targetCache).then((cache) =>
      cache.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(isLazyVendor ? new Request(request.url, { cache: "no-cache" }) : fromNetwork(url.href)).then(
          (response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          }
        );
      })
    )
  );
});
