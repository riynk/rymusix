# Koda reading log

Source repository: https://github.com/Ivorisnoob/Koda
Source ref: beta
Source tree SHA: 39c08939cf37a4ffa4ebe28cf788787f05f76b07
Target repository: https://github.com/riynk/rymusix
Target branch: Koda

## Exact source inventory

- 1,092 files
- 142 directories
- Recursive tree response: not truncated
- Full path, byte size, and blob SHA inventory: [KODA-SOURCE-MANIFEST.md](KODA-SOURCE-MANIFEST.md)

## Files read in this pass

- README.md
- docs/recap.md
- docs/playback-music.md
- docs/playback-streams.md
- docs/youtube-data.md
- docs/settings.md
- settings.gradle.kts
- build.gradle.kts
- gradle/libs.versions.toml

## Confirmed high-level facts from README and technical references

- Android project; root Gradle project name is IvorMusic and includes the :app module.
- Music and video playback are separate pipelines.
- Music playback is service-owned through Media3 MediaLibraryService; Video playback uses its own ExoPlayer owner and publishes a media session through a separate service.
- README describes music search/stream/download, songs/albums/artists/playlists, multiple player styles, synced lyrics, crossfade/AutoMix, speed/pitch, sleep timer, playlists/likes/history, recap, and local music.
- README describes video feed/search/library/player, subscriptions/channels/comments/live chat, high-resolution playback, captions/chapters/PiP, SponsorBlock, dubbed audio, shaders/smooth motion, Shorts controls, and channel follows.
- README also lists offline downloads, multiple profiles/accounts, incognito, backups, dynamic colors, widgets, Android Auto, tablet support, keyboard shortcuts, and localization.
- Dependencies and exact versions are recorded in gradle/libs.versions.toml; do not assume versions from older snapshots.

## Review discipline

This log records only files actually fetched in this pass. The remaining files are not reviewed yet. Continue by source path and blob SHA from the manifest; never infer file contents from filenames or summaries.
