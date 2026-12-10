const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const INVALID_OBJECT_TEXT = "[object Object]";
const SHELVES = {
  song: "songs",
  album: "albums",
  artist: "artists",
  playlist: "playlists",
};

export function toPlainText(value) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(toPlainText).filter(Boolean).join(" ");

  if (typeof value === "object") {
    if (typeof value.text === "string") return value.text.trim();
    if (Array.isArray(value.runs)) {
      return value.runs.map((run) => toPlainText(run?.text)).filter(Boolean).join("");
    }
    try {
      const rendered = String(value).trim();
      return rendered && rendered !== INVALID_OBJECT_TEXT ? rendered : "";
    } catch {
      return "";
    }
  }
  return "";
}

function readItems(shelf) {
  if (Array.isArray(shelf)) return shelf;
  if (Array.isArray(shelf?.contents)) return shelf.contents;
  return [];
}

function readArtists(item) {
  const source = Array.isArray(item?.artists)
    ? item.artists
    : Array.isArray(item?.authors)
      ? item.authors
      : item?.author ? [item.author] : [];

  const names = source
    .map((artist) => toPlainText(artist?.name ?? artist?.text ?? artist))
    .filter(Boolean);

  if (names.length) return [...new Set(names)].join(", ");
  return toPlainText(item?.subtitle) || "Artis tidak diketahui";
}

function readArtwork(item) {
  const source = item?.thumbnails
    ?? item?.thumbnail?.contents
    ?? item?.thumbnail;
  const candidates = Array.isArray(source) ? source : source?.url ? [source] : [];
  const valid = candidates
    .map((entry) => ({
      url: toPlainText(entry?.url),
      width: Number(entry?.width) || 0,
    }))
    .filter((entry) => /^https:\/\//i.test(entry.url))
    .sort((a, b) => b.width - a.width);

  return valid[0]?.url ?? "";
}

function readDuration(item) {
  const durationText = toPlainText(item?.duration?.text ?? item?.duration);
  const durationSeconds = Number(item?.duration?.seconds);
  return {
    duration: durationText,
    durationSec: Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.floor(durationSeconds)
      : null,
  };
}

function readEntityId(item) {
  return toPlainText(
    item?.browse_id
    ?? item?.browseId
    ?? item?.playlist_id
    ?? item?.playlistId
    ?? item?.id
    ?? item?.endpoint?.payload?.browseId
    ?? item?.endpoint?.payload?.playlistId,
  );
}

function normalizeSong(item) {
  const id = toPlainText(
    item?.id ?? item?.video_id ?? item?.endpoint?.payload?.videoId,
  );
  const title = toPlainText(item?.title ?? item?.name);
  if (!VIDEO_ID_PATTERN.test(id) || !title || (item?.item_type && item.item_type !== "song")) return null;

  return {
    id,
    kind: "song",
    title,
    artist: readArtists(item),
    album: toPlainText(item?.album?.name ?? item?.album),
    artworkUrl: readArtwork(item),
    ...readDuration(item),
    source: "YouTube Music",
  };
}

function normalizeEntity(item, kind) {
  const id = readEntityId(item);
  const title = toPlainText(item?.title ?? item?.name);
  if (!id || !title) return null;

  const subtitle = toPlainText(
    item?.subtitle
    ?? item?.description
    ?? item?.artists?.map?.((artist) => artist?.name).filter(Boolean).join(", ")
    ?? item?.author?.name,
  );
  const playlistId = toPlainText(item?.playlist_id ?? item?.playlistId);
  const linkId = kind === "playlist" ? (playlistId || id.replace(/^VL/, "")) : id;
  const url = kind === "playlist"
    ? `https://music.youtube.com/playlist?list=${encodeURIComponent(linkId)}`
    : `https://music.youtube.com/browse/${encodeURIComponent(id)}`;

  return {
    id,
    kind,
    title,
    subtitle,
    artworkUrl: readArtwork(item),
    url,
    source: "YouTube Music",
  };
}

/**
 * Normalize public YouTube Music search results.
 * The numeric second argument remains supported for existing song-only callers.
 */
export function normalizeMusicSearch(search, type = "song", limit = 25) {
  if (typeof type === "number") {
    limit = type;
    type = "song";
  }
  if (!Object.hasOwn(SHELVES, type)) return [];

  const items = readItems(search?.[SHELVES[type]]);
  const seen = new Set();
  const results = [];

  for (const item of items) {
    const result = type === "song" ? normalizeSong(item) : normalizeEntity(item, type);
    if (!result || seen.has(result.id)) continue;
    seen.add(result.id);
    results.push(result);
    if (results.length >= limit) break;
  }
  return results;
}

let clientPromise;

async function getMusicClient() {
  if (!clientPromise) {
    clientPromise = import("youtubei.js")
      .then(({ Innertube }) => Innertube.create())
      .catch((error) => {
        clientPromise = undefined;
        throw error;
      });
  }
  return clientPromise;
}

/**
 * Search the public YouTube Music catalogue through youtubei.js.
 * InnerTube is undocumented and unofficial; upstream behaviour can change.
 */
export async function searchMusicCatalog(query, type = "song") {
  if (!Object.hasOwn(SHELVES, type)) {
    throw new Error("Jenis pencarian tidak didukung.");
  }
  const client = await getMusicClient();
  const result = await client.music.search(query, { type });
  return normalizeMusicSearch(result, type);
}
