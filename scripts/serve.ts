import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import path from "node:path";

const ROOT = path.join(process.cwd(), "out");
const PORT = Number(process.env.PORT || 4173);
const BASE = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".data": "application/octet-stream",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

function sendFile(res: ServerResponse, file: string, status = 200) {
  const ext = path.extname(file).toLowerCase();
  const isHtml = ext === ".html";
  res.writeHead(status, {
    "Content-Type": MIME[ext] ?? "application/octet-stream",
    "Cache-Control": isHtml || file.endsWith("sw.js") ? "no-cache" : "public, max-age=31536000, immutable",
  });
  createReadStream(file).pipe(res);
}

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    let pathname = decodeURIComponent(url.pathname);

    if (BASE) {
      if (pathname === BASE) {
        res.writeHead(302, { Location: `${BASE}/${url.search}` });
        res.end();
        return;
      }
      if (!pathname.startsWith(`${BASE}/`)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`upskills preview: приложение собрано с basePath "${BASE}". Откройте http://localhost:${PORT}${BASE}/`);
        return;
      }
      pathname = pathname.slice(BASE.length) || "/";
    }

    let candidate = path.join(ROOT, pathname);
    if (!candidate.startsWith(ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    if (!existsSync(candidate)) {
      const htmlCandidate = path.join(ROOT, pathname, "index.html");
      const htmlFile = path.join(ROOT, `${pathname}.html`);
      if (existsSync(htmlCandidate) && statSync(htmlCandidate).isFile()) candidate = htmlCandidate;
      else if (existsSync(htmlFile) && statSync(htmlFile).isFile()) candidate = htmlFile;
    } else if (statSync(candidate).isDirectory()) {
      candidate = path.join(candidate, "index.html");
    }

    if (existsSync(candidate) && statSync(candidate).isFile()) {
      sendFile(res, candidate);
      return;
    }

    const notFound = path.join(ROOT, "404.html");
    if (existsSync(notFound)) sendFile(res, notFound, 404);
    else {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    }
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(error instanceof Error ? error.message : "Server error");
  }
});

server.listen(PORT, () => {
  console.log(`[preview] http://localhost:${PORT}${BASE}/  (out, static)`);
});
