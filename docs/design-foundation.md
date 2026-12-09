# RYMUSIX — Design Foundation

## Product direction

RYMUSIX is a music app first. Users should be able to open the app, search for music, and reach familiar music destinations without passing through a large promotional hero or decorative landing page.

## Approved visual foundations

- **Theme:** System. Follow the operating system's light/dark preference by default.
- **Visual character:** Editorial, used lightly for typography and visual tone only. It must not dictate complicated layouts or oversized magazine-style sections.
- **Navigation:** Customizable in a later implementation stage. The agreed behavior is four or five destinations, selectable and reorderable by the user, with Home mandatory and pinned first.
- **Identity:** Original RYMUSIX branding, not a copy of Spotify, YouTube Music, or Koda.

## Current information architecture

The first app shell uses four familiar destinations:

1. Home
2. Explore
3. Library
4. Playlists

Now Playing and the mini-player should become available when real playback is integrated; they should not pretend to play audio before that exists.

## Interface principles

- Put search near the top and make it easy to reach.
- Put real music content and artwork ahead of abstract decoration.
- Keep controls, navigation, and empty states predictable.
- Use concise headings, readable text, and restrained spacing.
- Use a desktop sidebar and mobile bottom navigation.
- Keep the light and dark palettes as complete themes.
- Respect reduced-motion preferences and visible keyboard focus.

## Temporary music source

- Initial source: **YouTube Music**, accepted as an ad-supported temporary destination.
- Search from RYMUSIX opens YouTube Music search results in a new tab.
- The catalog, playback, ads, recommendations, authentication, and history remain on YouTube Music.
- This implementation does not claim an official YouTube Music API, embedded playback, account access, or playlist synchronization.
- Keep the source behind js/music-source.js so it can be replaced later.

## Current implementation boundary

Implemented: the simple four-section app shell, search handoff, mood shortcuts, and responsive navigation.

Not implemented yet: native playback, mini-player, YouTube Music account integration, listening history, library sync, playlist management, or configurable/reorderable navigation.
