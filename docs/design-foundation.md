# RYMUSIX — Design Foundation

## Product direction

RYMUSIX is a music player first. The primary path is deliberately short:

1. Open RYMUSIX.
2. Search for a song, artist, or album.
3. Select a result and listen without leaving the RYMUSIX page.

## Identity and appearance

- Original RYMUSIX identity; do not copy the YouTube Music, Spotify, or Koda interface.
- System appearance: follow the device's light or dark preference.
- Editorial character is limited to typography, spacing, and restrained visual details.
- Keep search, play, queue, and library controls easy to recognize.
- Desktop sidebar and mobile bottom navigation.
- Responsive player area with a visible YouTube embed.

## Navigation

The available destinations are Home, Explore, Library, Playlists, and Queue. The user can display four or five, toggle the optional destination, and reorder the menu. Home is mandatory and pinned first.

## Playback

The browser uses the official YouTube embedded player inside the RYMUSIX page. The player remains visible and retains YouTube's own controls and restrictions. A RYMUSIX dock provides additional queue and playback controls.

The app must not hide the embedded player or pretend that it is an audio-only stream.

## Data

Liked songs, history, queue, and personal playlists currently use browser-local storage. These are not YouTube Music account data and do not synchronize across devices.

## Explicitly not represented as complete

- Google sign-in for RYMUSIX.
- Linking a private YouTube Music account.
- Syncing YouTube Music's private library or playlists.
- Lyrics and recommendations.

These features require separate implementation and testing; a Google identity session alone is not a YouTube Music account link.