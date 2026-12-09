# RYMUSIX

RYMUSIX is being built from the ground up using plain HTML, CSS, and JavaScript.

## Current foundation

- Semantic HTML document structure
- Separate CSS files for reset, design tokens, global defaults, layout, and Home styling
- Framework-free JavaScript entry point
- Dedicated asset folders for images, icons, and fonts
- Temporary YouTube Music search handoff through a small music-source adapter

## Temporary music source

YouTube Music is the initial external music destination. Searching from RYMUSIX opens the corresponding YouTube Music search in a new tab. Users choose and play music on YouTube Music, where ads may appear.

This is **not** native in-app playback, a YouTube Music API integration, or a streaming backend. RYMUSIX does not currently control playback, read the user's YouTube Music account, or retrieve playlists. Keeping the source behind `js/music-source.js` makes a future provider change easier.

## Project principles

- Build the structure before the visual design.
- Create an original RYMUSIX visual identity.
- Keep markup, styles, and behavior separate.
- Add product features incrementally and verify them as they are implemented.
- Use external music services transparently; do not simulate unavailable integrations.

## Development status

**Stage 3 — Temporary music-source handoff:** implemented as a YouTube Music search form that opens search results externally.

**Still future work:** in-app playback, provider APIs, account integration, playlist synchronization, configurable navigation, and full library features.

No native playback or device-level testing is claimed.
