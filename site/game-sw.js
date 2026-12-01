// Minimal offline service worker for the local Car Soccer mirror.
// The original one precached the game from asset packs on car-soccer.com.
// Here every file is already on the local server, so this worker only completes
// the page's startup handshake and lets all requests go straight to the network.
const VERSION = "local-1.4.2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("message", event => {
  const kind = event.data?.kind;
  const port = event.ports[0];
  if (kind === "prepare-offline") {
    port?.postMessage({ kind: "offline-ready", version: VERSION,
      completed: 1, total: 1, bytesCompleted: 1, bytesTotal: 1 });
  } else if (kind === "activate-update") {
    port?.postMessage({ kind: "update-deferred" });
  }
});
// No fetch handler: requests are served directly by the local server.
