/* Replaceable music-source boundary for RYMUSIX.
 * This adapter only creates YouTube Music search URLs; it does not provide
 * playback, account access, catalog API access, or playlist synchronization.
 */
"use strict";

window.RymusixMusicSource = Object.freeze({
  id: "youtube-music",
  label: "YouTube Music",
  createSearchUrl(query) {
    const cleanQuery = String(query || "").trim();
    return "https://music.youtube.com/search?q=" + encodeURIComponent(cleanQuery);
  }
});
