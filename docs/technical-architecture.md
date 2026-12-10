# RYMUSIX — Technical Architecture

## Browser

The app is kept in vanilla HTML, CSS, and JavaScript:

- `public/index.html`: application structure.
- `public/css/app.css`: responsive system light/dark interface.
- `public/js/app.js`: navigation, search UI, queue, liked tracks, history, and local playlists.
- `public/js/player.js`: wrapper around the official YouTube IFrame Player API.

## Server

Node.js and Express serve the static app and provide:

- `GET /api/health`: server health check.
- `GET /api/search?q=...`: YouTube Music catalogue search with input validation, a short in-memory cache, and a per-IP request limit.

The server creates a `youtubei.js` Music client lazily. The library communicates with YouTube Music's internal interface. This is an unofficial integration and may need maintenance when the upstream service changes.

## Playback boundary

The selected track's video ID is loaded into the YouTube embedded player. Playback stays on the RYMUSIX page, but YouTube remains the playback provider and can show its controls, ads, sign-in prompts, regional restrictions, or embed errors.

RYMUSIX does not relay, download, decrypt, or store audio.

## Account boundary

The previous prototype included an unused Firebase configuration placeholder and an unconnected sign-in script. Those files were removed. The current release does not implement Google sign-in or private YouTube Music account linking.

A future account layer must distinguish:
- authentication to a RYMUSIX user account;
- authorization/linking to a YouTube Music account;
- access to private library and playlist data.

Do not treat these as interchangeable.

## Hosting

The app needs a persistent Node.js web service to serve the search endpoint. GitHub Pages is static hosting and cannot run this backend. `render.yaml` describes a Render web service using the root `package.json`.

## Verification

The repository includes unit tests for catalogue normalization. The CI workflow runs the tests and JavaScript syntax checks. Search and real playback still require a live upstream connection and browser testing.