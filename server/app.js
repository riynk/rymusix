import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchMusicCatalog } from "./catalog.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public");
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg",
};
const CACHE_TTL = 30_000;
const MAX_CACHE = 300;
const MAX_QUERY = 100;
const RATE_LIMIT = 24;
const SEARCH_TYPES = new Set(["song", "album", "artist", "playlist"]);

function json(res, status, body, method = "GET") {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(data),
  });
  res.end(method === "HEAD" ? undefined : data);
}
function secureHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", [
    "default-src 'self'",
    "script-src 'self' https://www.youtube.com https://s.ytimg.com",
    "style-src 'self'",
    "img-src 'self' data: https:",
    "connect-src 'self'",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  ].join("; "));
}
function clientKey(req) {
  if (process.env.TRUST_PROXY === "1") {
    const forwarded = req.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0].trim().slice(0, 80);
  }
  return req.socket.remoteAddress || "unknown";
}
async function staticFile(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { json(res, 400, { error: "Alamat halaman tidak valid." }, req.method); return; }
  if (pathname === "/") pathname = "/index.html";
  const filename = path.resolve(ROOT, `.${pathname}`);
  if (filename !== ROOT && !filename.startsWith(`${ROOT}${path.sep}`)) {
    json(res, 404, { error: "Halaman tidak ditemukan." }, req.method); return;
  }
  try {
    const info = await stat(filename);
    if (!info.isFile()) throw Object.assign(new Error("Not a file"), { code: "ENOENT" });
    const body = await readFile(filename);
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filename).toLowerCase()] || "application/octet-stream",
      "Cache-Control": path.basename(filename) === "index.html" ? "no-cache" : "public, max-age=3600",
      "Content-Length": body.length,
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (error) {
    if (error?.code === "ENOENT" || error?.code === "ENOTDIR") {
      json(res, 404, { error: "Halaman tidak ditemukan." }, req.method); return;
    }
    throw error;
  }
}

export function createAppServer({ searchCatalog = searchMusicCatalog, now = Date.now } = {}) {
  const cache = new Map();
  const buckets = new Map();
  return createServer(async (req, res) => {
    secureHeaders(res);
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      json(res, 405, { error: "Metode tidak didukung." }, req.method);
      return;
    }
    let url;
    try { url = new URL(req.url || "/", "http://localhost"); }
    catch { json(res, 400, { error: "Permintaan tidak valid." }, req.method); return; }

    if (url.pathname === "/api/health") {
      json(res, 200, {
        status: "ok", app: "RYMUSIX", catalog: "YouTube Music",
        catalogIntegration: "unofficial InnerTube client",
        supportedSearchTypes: [...SEARCH_TYPES],
        playback: "YouTube embedded player", accountLinking: false,
      }, req.method);
      return;
    }
    if (url.pathname === "/api/search") {
      const query = (url.searchParams.get("q") || "").trim();
      const type = url.searchParams.get("type") || "song";
      if (!query || query.length > MAX_QUERY) {
        json(res, 400, { error: `Masukkan kata pencarian (maksimal ${MAX_QUERY} karakter).` }, req.method); return;
      }
      if (!SEARCH_TYPES.has(type)) {
        json(res, 400, { error: "Pilih jenis pencarian lagu, album, artis, atau playlist." }, req.method); return;
      }
      const nowAt = now();
      const key = clientKey(req);
      let bucket = buckets.get(key);
      if (!bucket || nowAt - bucket.startedAt >= 60_000) {
        if (buckets.size > 5_000) buckets.clear();
        bucket = { startedAt: nowAt, count: 0 };
        buckets.set(key, bucket);
      }
      bucket.count += 1;
      if (bucket.count > RATE_LIMIT) {
        res.setHeader("Retry-After", "60");
        json(res, 429, { error: "Terlalu banyak pencarian. Coba lagi sebentar." }, req.method); return;
      }
      const cacheKey = `${type}:${query.toLocaleLowerCase("id-ID")}`;
      const cached = cache.get(cacheKey);
      if (cached && nowAt - cached.createdAt < CACHE_TTL) {
        json(res, 200, { query, type, results: cached.results, cached: true }, req.method); return;
      }
      try {
        const results = await searchCatalog(query, type);
        const safeResults = Array.isArray(results) ? results.slice(0, 25) : [];
        cache.set(cacheKey, { createdAt: now(), results: safeResults });
        while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
        json(res, 200, { query, type, results: safeResults, cached: false }, req.method);
      } catch (error) {
        console.error("RYMUSIX catalogue search failed:", error?.message || error);
        json(res, 502, { error: "Katalog YouTube Music sedang tidak merespons. Coba lagi sebentar." }, req.method);
      }
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      json(res, 404, { error: "Endpoint API tidak ditemukan." }, req.method); return;
    }
    try { await staticFile(req, res, url); }
    catch (error) {
      console.error("RYMUSIX static server error:", error?.message || error);
      json(res, 500, { error: "Terjadi kesalahan pada server RYMUSIX." }, req.method);
    }
  });
}
