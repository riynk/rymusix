import test from "node:test";
import assert from "node:assert/strict";
import { normalizeMusicSearch, toPlainText } from "../server/catalog.js";

test("toPlainText handles strings and parsed text objects", () => {
  assert.equal(toPlainText("  Track name  "), "Track name");
  assert.equal(toPlainText({ text: "Artist name" }), "Artist name");
  assert.equal(toPlainText(null), "");
});

test("normalizes YouTube Music song shelves", () => {
  const response = {
    songs: {
      contents: [
        {
          id: "abcdefghijk",
          title: "A song",
          artists: [{ name: "An artist" }],
          album: { name: "An album" },
          duration: { text: "3:42", seconds: 222 },
          thumbnails: [
            { url: "https://img.youtube.com/small.jpg", width: 120 },
            { url: "https://img.youtube.com/large.jpg", width: 544 },
          ],
        },
      ],
    },
  };

  assert.deepEqual(normalizeMusicSearch(response), [
    {
      id: "abcdefghijk",
      title: "A song",
      artist: "An artist",
      album: "An album",
      artworkUrl: "https://img.youtube.com/large.jpg",
      duration: "3:42",
      durationSec: 222,
      source: "YouTube Music",
    },
  ]);
});

test("removes duplicates and incomplete search results", () => {
  const response = {
    songs: {
      contents: [
        { id: "abcdefghijk", title: "First", author: { name: "Artist" } },
        { id: "abcdefghijk", title: "Duplicate", author: { name: "Artist" } },
        { id: "short", title: "Invalid ID" },
        { id: "lmnopqrstuv", title: "" },
      ],
    },
    videos: {
      contents: [
        { video_id: "zyxwvutsrqp", title: "Second", subtitle: "Another artist" },
      ],
    },
  };

  const tracks = normalizeMusicSearch(response);
  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks.map((track) => track.id), ["abcdefghijk", "zyxwvutsrqp"]);
  assert.equal(tracks[1].artist, "Another artist");
});

test("returns an empty list for an empty response", () => {
  assert.deepEqual(normalizeMusicSearch(null), []);
});