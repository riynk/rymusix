# RYMUSIX

RYMUSIX is an original music-first web app foundation built with plain HTML, CSS, and JavaScript.

## Current interface

- A simple four-destination layout: Home, Explore, Library, and Playlists.
- Desktop sidebar navigation and mobile bottom navigation.
- System-aware light and dark themes.
- Search field available at the top of the app.
- Mood and quick-search shortcuts.
- Separate Library and Playlists views with honest empty states.

## Temporary music source: YouTube Music

Searches are handed off to YouTube Music in a new browser tab. YouTube Music currently handles the music catalog, account access, playback, ads, recommendations, and listening history.

This is **not** native in-app playback, an official YouTube Music API integration, or playlist synchronization. RYMUSIX does not currently control a YouTube Music session or read a user's YouTube Music account. The provider adapter remains isolated in js/music-source.js so the source can be changed later.

## Project principles

- The app should open directly into music, not a promotional landing page.
- Primary interactions should stay familiar and easy to find.
- Editorial character belongs in typography and restrained visual details; it must not make the layout complicated.
- Keep the visual identity original to RYMUSIX.
- Do not present mock playback, fake listening history, or unsynced playlists as real functionality.
- Implement and verify features incrementally.

## Current limitations

- Search handoff to YouTube Music works from the search field and mood shortcuts.
- Native playback and a mini-player are not implemented.
- Listening history, liked songs, library sync, and playlist creation/sync are not implemented.
- Navigation is currently four fixed destinations. User-configurable four/five-item navigation and reordering remain future work.
- Google sign-in is not shown in the current interface. The previous Firebase client files remain in the repository but are not connected to this UI; an actual Firebase project and provider configuration would be required before enabling account features.

No native streaming or device-level playback testing is claimed.
