#!/usr/bin/env python3
"""Local server for the Car Soccer offline mirror.
Adds cross-origin isolation headers (needed for SharedArrayBuffer / WASM
threads used by the RocketSim physics) and correct MIME types for the
game's custom asset formats. Serves ./site on http://localhost:8777
"""
import http.server, socketserver, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8777

EXTRA_TYPES = {
    ".cmf":  "application/octet-stream",
    ".pack": "application/octet-stream",
    ".bin":  "application/octet-stream",
    ".glb":  "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".obj":  "text/plain",
    ".wasm": "application/wasm",
    ".webmanifest": "application/manifest+json",
    ".js":   "text/javascript",
    ".mjs":  "text/javascript",
    ".wav":  "audio/wav",
    ".webp": "image/webp",
}

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        # cross-origin isolation so SharedArrayBuffer / threaded WASM works
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-cache")   # reuse the browser cache, re-checking for changed files
        super().end_headers()

    def guess_type(self, path):
        ext = os.path.splitext(path)[1].lower()
        if ext in EXTRA_TYPES:
            return EXTRA_TYPES[ext]
        return super().guess_type(path)

    def log_message(self, fmt, *args):
        pass  # quiet

class Srv(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

if __name__ == "__main__":
    try:
        httpd = Srv(("127.0.0.1", PORT), Handler)
    except OSError:
        sys.exit(f"Port {PORT} is already in use (Car Soccer may already be running "
                 f"at http://localhost:{PORT}/). Try another: python3 serve.py {PORT + 1}")
    print(f"Car Soccer running at  http://localhost:{PORT}/", flush=True)
    print(f"Serving {ROOT}", flush=True)
    with httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
