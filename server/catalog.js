const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const INVALID_OBJECT_TEXT = "[object Object]";

export function toPlainText(value) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (value == null) return "";

  if (typeof value === "object") {
    if (typeof value.text === "string") return value.text.trim();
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
  const source = item?.thumbnails ?? item?.thumbnail?.contents ?? item?.thumbnail;
  const candidates = Array.isArray(source) ? source : [];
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

export function normalizeMusicSearch(search, limit = 25) {
  const items = readItems(search?.songs);
  const seen = new Set();
  const tracks = [];

  for (const item of items) {
    const id = toPlainText(
      item?.id ?? item?.video_id ?? item?.endpoint?.payload?.videoId,
    );
    const title = toPlainText(item?.title ?? item?.name);

    if (!VIDEO_ID_PATTERN.test(id) || !title || seen.has(id)) continue;
    if (item?.item_type && item.item_type !== "song") continue;

    seen.add(id);
    const album = toPlainText(item?.album?.name ?? item?.album);
    const duration = readDuration(item);

    tracks.push({
      id,
      title,
      artist: readArtists(item),
      album,
      artworkUrl: readArtwork(item),
      ...duration,
      source: "YouTube Music",
    });

    if (tracks.length >= limit) break;
  }

  return tracks;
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
 * Search public YouTube Music catalogue through youtubei.js.
 * This uses YouTube's undocumented InnerTube interface; it is not an official API.
 */
export async function searchMusicCatalog(query) {
  const client = await getMusicClient();
  const result = await client.music.search(query, { type: "song" });
  return normalizeMusicSearch(result);
}
