# RYMUSIX

RYMUSIX is an original music-first web app. Search for music, choose a result, and play it inside the RYMUSIX page instead of sending the listener to a separate YouTube Music tab.

## What is implemented

- Plain HTML, CSS, and JavaScript in the browser.
- A small Node.js server for the music catalogue.
- In-page YouTube Music catalogue search powered by the community-maintained `youtubei.js` library.
- Playback through the visible YouTube embedded player and its official IFrame Player API.
- A RYMUSIX playback dock with play/pause, replay, next-in-queue, seek, and volume controls.
- Queue, liked songs, listening history, and user-created playlists stored in the current browser.
- System light/dark appearance.
- Four or five configurable navigation destinations. Home is pinned first; the remaining destinations can be reordered.

## Important account distinction

The Google sign-in helper from the previous prototype was only an unconfigured Firebase sample and was not connected to the interface. It has been removed rather than shown as a fake login.

This first integrated playback foundation does **not** yet connect to a listener's private YouTube Music account. Local likes, history, and playlists are stored in this browser and are not synchronized with YouTube Music. A Google login to RYMUSIX and a linked YouTube Music account are separate capabilities; neither is claimed as implemented here.

## How playback works

Search requests are sent to the RYMUSIX server and normalized into track results. When a track is selected, its YouTube video ID is loaded into the embedded YouTube player on the same page. The YouTube player remains visible and retains YouTube's own controls, branding, ads, and playback restrictions. RYMUSIX does not download or proxy the audio.

The embedded player must remain visible and meet YouTube's minimum viewport requirements. The app does not hide the player to create an audio-only stream.

The catalogue adapter uses YouTube Music's internal web interface through `youtubei.js`; this is not an official YouTube Music API and can change without notice. The official embedded player handles playback.

## Run locally

Requirements: Node.js 22 or newer.

1. Install dependencies with `npm install`.
2. Start the app with `npm start`.
3. Open `http://localhost:3000`.

Run the project checks with `npm test`.

## Deployment

This app now requires a Node.js server. GitHub Pages only hosted the previous static prototype, so that deployment workflow has been removed; a Pages-only deployment cannot run the search API.

A Render blueprint is included in `render.yaml`. Connect this repository to Render and deploy the web service. The service serves both the browser app and the same-origin search endpoint.

## Current boundaries

- YouTube Music account linking, Google sign-in for RYMUSIX, and private library synchronization are not yet implemented.
- Local data is browser-local and can be cleared with browser storage.
- Lyrics, recommendations, and cross-device synchronization are not yet implemented.
- Search availability depends on the upstream YouTube Music internal interface.
- Real-device playback and deployment to an external hosting account still need to be verified.

RYMUSIX is an independent project and is not affiliated with YouTube or Google.