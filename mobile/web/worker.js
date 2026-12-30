/* global RELEASE, FILES */
// The packer injects a revision and the exact exported files. A failed install
// never takes over from the last working set of assets.
const prefix = "flexwars-" + self.registration.scope + "-";
const key = prefix + RELEASE;
const urls = new Set(
  FILES.map((path) => new URL(path, self.registration.scope).href),
);
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(key)
      .then((cache) => cache.addAll([...urls]))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (name) => name.startsWith(prefix) && name !== key,
      );
      await Promise.all(old.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    req.mode === "navigate" &&
    url.pathname === new URL(self.registration.scope).pathname
  ) {
    url.search = "";
    url.pathname += "index.html";
  }

  if (
    req.mode === "navigate" &&
    ["index.html", "play.html"].some(
      (path) =>
        url.pathname === new URL(path, self.registration.scope).pathname,
    )
  ) {
    url.search = "";
    event.respondWith(
      (async () => {
        try {
          const live = await fetch(req, { cache: "no-store" });
          if (live.ok) return live;
        } catch {
          /* Offline: use the last fully installed release. */
        }
        const cache = await caches.open(key);
        return (await cache.match(url.href)) ?? Response.error();
      })(),
    );
    return;
  }
  if (req.mode === "navigate" && url.pathname.startsWith("/c/")) {
    event.respondWith(
      fetch(req).catch(async () =>
        (await caches.open(key)).match(
          new URL("index.html", self.registration.scope).href,
        ),
      ),
    );
    return;
  }
  if (!urls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(key);
      const response = await cache.match(url.href);
      if (!response) return fetch(req);
      // Media elements can ask for a byte range even when the full WAV is cached.
      const range = req.headers.get("range");
      if (!range) return response;
      const span = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!span) return response;
      const data = await response.arrayBuffer();
      const start = Number(span[1]);
      const end = Math.min(
        span[2] ? Number(span[2]) : data.byteLength - 1,
        data.byteLength - 1,
      );
      if (start > end)
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": "bytes */" + data.byteLength },
        });
      return new Response(data.slice(start, end + 1), {
        status: 206,
        headers: {
          "Content-Range": "bytes " + start + "-" + end + "/" + data.byteLength,
          "Content-Length": String(end - start + 1),
          "Content-Type": response.headers.get("content-type") || "audio/wav",
          "Accept-Ranges": "bytes",
        },
      });
    })(),
  );
});
