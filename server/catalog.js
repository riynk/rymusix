const INVALID_OBJECT_TEXT = "[object Object]";

export function toPlainText(value) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (!value || typeof value !== "object") return "";

  if (typeof value.text === "string") return value.text.trim();
  if (typeof value.toString === "function") {
    const text = value.toString();
    return text && text !== INVALID_OBJECT_TEXT ? String(text).trim() : "";
  }
  return "";
}

function getArtists(item) {
  const candidates = Array.isArray(item?.artists)
    ? item.artists
    : Array.isArray(item?.authors)
      ? item.authors
      : item?.author
        ? [item.author]
        : [];

  const names = candidates
    .map((artist) => toPlainText(artist?.name ?? artist?.text))
    .filter(Boolean);

  if (names.length) return [...new Set(names)].join(", ");
  return toPlainText(item?.subtitle) || "Unknown artist";
}

function getArtwork(item) {
  const source = item?.thumbnails ?? item?.thumbnail;
  const candidates = Array.isArray(source)
    ? source
    : Array.isArray(source?.contents)
      ? source.contents
      : [];

  const valid = candidates
    .filter((entry) => typeof entry?.url === "string" && /^https?:\/\//i.test(entry.url))
    .sort((a, b) => (Number(b.width) || 0) - (Number(a.width) || 0));

  return valid[0]?.url ?? "";
}

function getShelfItems(shelf) {
  if (Array.isArray(shelf)) return shelf;
  if (Array.isArray(shelf?.contents)) return shelf.contents;
  return [];
}

export function normalizeMusicSearch(response, limit = 30) {
  const shelves = [
    response?.songs,
    response?.videos,
    response?.tracks,
    response?.page,
  ];

  const seen = new Set();
  const tracks = [];

  for (const shelf of shelves) {
    for (const item of getShelfItems(shelf)) {
      const id = toPlainText(
        item?.id ?? item?.video_id ?? item?.endpoint?.payload?.videoId,
      );
      const title = toPlainText(item?.title);

      if (!id || !title || !/^[A-Za-z0-9_-]{6,20}$/.test(id) || seen.has(id)) {
        continue;
      }

      seen.add(id);
      const durationText = toPlainText(item?.duration?.text ?? item?.duration);
      const durationSeconds = Number(item?.duration?.seconds);

      tracks.push({
        id,
        title,
        artist: getArtists(item),
        album: toPlainText(item?.album?.name ?? item?.album),
        artworkUrl: getArtwork(item),
        duration: durationText,
        durationSec: Number.isFinite(durationSeconds) && durationSeconds > 0
          ? durationSeconds
          : null,
        source: "YouTube Music",
      });

      if (tracks.length >= limit) return tracks;
    }
  }

  return tracks;
}