import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Innertube, ClientType } from "youtubei.js";
import { normalizeMusicSearch } from "./catalog.js";

const app = express();
const port = Number(process.env.PORT) || 3000;
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(currentDir, "../public");
const searchCache = new Map();
const requestBuckets = new Map();
const CACHE_TTL_MS = 45_000;
const SEARCH_WINDOW_MS = 60_000;
const SEARCH_LIMIT_PER_WINDOW = 30;
const MAX_CACHE_ENTRIES = 500;

app.disable("x-powered-by");
// Render terminates TLS in one trusted reverse-proxy hop. Keep this opt-in
// so a direct deployment does not trust arbitrary forwarded headers.
app.set("trust proxy", process.env.TRUST_PROXY === "1" ? 1 : false);

let musicClientPromise;

async function getMusicClient() {
  if (!musicClientPromise) {
    musicClientPromise = Innertube.create({
      client_type: ClientType.MUSIC,
      generate_session_locally: true,
      retrieve_player: false,
    }).catch((error) => {
      musicClientPromise = null;
      throw error;
    });
  }
  return musicClientPromise;
}

function searchRateLimit(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const previous = requestBuckets.get(key);

  if (!previous || now - previous.startedAt >= SEARCH_WINDOW_MS) {
    requestBuckets.set(key, { startedAt: now, count: 1 });
    return next();
  }

  previous.count += 1;
  if (previous.count > SEARCH_LIMIT_PER_WINDOW) {
    res.set("Retry-After", "60");
    return res.status(429).json({
      error: "Terlalu banyak pencarian. Coba lagi sebentar.",
    });
  }

  return next();
}

function cleanCache() {
  const now = Date.now();
  for (const [key, entry] of searchCache) {
    if (now - entry.createdAt > CACHE_TTL_MS) searchCache.delete(key);
  }
  for (const [key, entry] of requestBuckets) {
    if (now - entry.startedAt > SEARCH_WINDOW_MS * 2) requestBuckets.delete(key);
  }
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: "RYMUSIX",
    catalog: "YouTube Music",
    playback: "YouTube embedded player",
  });
});

app.get("/api/search", searchRateLimit, async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!query || query.length > 120) {
    return res.status(400).json({
      error: "Masukkan kata pencarian (maksimal 120 karakter).",
    });
  }

  cleanCache();
  const cacheKey = query.toLocaleLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.createdAt < CACHE_TTL_MS) {
    return res.json({ query, tracks: cached.tracks, cached: true });
  }

  try {
    const client = await getMusicClient();
    const response = await client.music.search(query);
    const tracks = normalizeMusicSearch(response, 30);
    searchCache.set(cacheKey, { tracks, createdAt: Date.now() });

    while (searchCache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey === undefined) break;
      searchCache.delete(oldestKey);
    }

    return res.json({ query, tracks, cached: false });
  } catch (error) {
    console.error("RYMUSIX search failed:", error?.message || error);
    return res.status(502).json({
      error: "Katalog YouTube Music sedang tidak merespons. Coba lagi sebentar.",
    });
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint API tidak ditemukan." });
});

app.use(express.static(publicDir, {
  index: "index.html",
  dotfiles: "ignore",
  etag: true,
  maxAge: "1h",
}));

app.use((error, _req, res, _next) => {
  console.error("RYMUSIX server error:", error?.message || error);
  res.status(500).json({ error: "Terjadi kesalahan pada server RYMUSIX." });
});

app.listen(port, "0.0.0.0", () => {
  console.log("RYMUSIX is listening on port " + port);
});
