const KEYS = {
  navigation: "rymusix.navigation.v2",
  queue: "rymusix.queue.v2",
  liked: "rymusix.liked.v2",
  history: "rymusix.history.v2",
  playlists: "rymusix.playlists.v2",
};

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

function readJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function sanitizeTrack(value) {
  if (!value || typeof value !== "object") return null;
  const id = typeof value.id === "string" ? value.id : "";
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (!VIDEO_ID_PATTERN.test(id) || !title) return null;

  const artworkUrl = typeof value.artworkUrl === "string" && /^https:\/\//i.test(value.artworkUrl)
    ? value.artworkUrl
    : "";

  return {
    id,
    title: title.slice(0, 180),
    artist: typeof value.artist === "string" ? value.artist.slice(0, 180) : "Artis tidak diketahui",
    album: typeof value.album === "string" ? value.album.slice(0, 180) : "",
    artworkUrl,
    duration: typeof value.duration === "string" ? value.duration.slice(0, 20) : "",
    durationSec: Number.isFinite(Number(value.durationSec)) && Number(value.durationSec) > 0
      ? Math.floor(Number(value.durationSec))
      : null,
    source: "YouTube Music",
  };
}

function readTracks(key, limit = 100) {
  const values = readJson(key, []);
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const tracks = [];
  for (const value of values) {
    const track = sanitizeTrack(value);
    if (!track || seen.has(track.id)) continue;
    seen.add(track.id);
    tracks.push(track);
    if (tracks.length >= limit) break;
  }
  return tracks;
}

export function loadCollections() {
  const rawPlaylists = readJson(KEYS.playlists, []);
  const playlists = Array.isArray(rawPlaylists)
    ? rawPlaylists.slice(0, 100).map((playlist, index) => ({
      id: typeof playlist?.id === "string" && playlist.id.trim()
        ? playlist.id.slice(0, 80)
        : (globalThis.crypto?.randomUUID?.() || `playlist-${Date.now()}-${index}`),
      name: typeof playlist?.name === "string" ? playlist.name.trim().slice(0, 48) : "Playlist",
      tracks: Array.isArray(playlist?.tracks)
        ? playlist.tracks.map(sanitizeTrack).filter(Boolean).slice(0, 200)
        : [],
    }))
    : [];

  return {
    queue: readTracks(KEYS.queue, 100),
    liked: readTracks(KEYS.liked, 200),
    history: readTracks(KEYS.history, 60),
    playlists,
  };
}

export function saveCollections(collections) {
  const ok = [
    writeJson(KEYS.queue, collections.queue.slice(0, 100)),
    writeJson(KEYS.liked, collections.liked.slice(0, 200)),
    writeJson(KEYS.history, collections.history.slice(0, 60)),
    writeJson(KEYS.playlists, collections.playlists.slice(0, 100)),
  ].every(Boolean);
  return ok;
}

export function loadNavigation(validIds, fallback) {
  const saved = readJson(KEYS.navigation, fallback);
  if (!Array.isArray(saved)) return [...fallback];
  const valid = [...new Set(saved.filter((id) => validIds.includes(id) && id !== "home"))];
  const result = ["home", ...valid].slice(0, 5);
  return result.length === 4 || result.length === 5 ? result : [...fallback];
}

export function saveNavigation(items) {
  return writeJson(KEYS.navigation, ["home", ...items.filter((id) => id !== "home")].slice(0, 5));
}
