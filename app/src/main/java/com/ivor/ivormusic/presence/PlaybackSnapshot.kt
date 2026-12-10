package com.ivor.ivormusic.presence

import android.net.Uri
import androidx.media3.common.Player

/**
 * Minimal playback state shared by optional integrations.
 * Kept outside presentation and launcher-widget code.
 */
data class PlaybackSnapshot(
    val hasMedia: Boolean,
    val isPlaying: Boolean,
    val title: String?,
    val artist: String?,
    val artworkUri: Uri?,
    val positionMs: Long,
    val durationMs: Long,
    val mediaId: String?,
    val album: String?,
)

/** Capture the active player on its owning thread. */
internal fun Player.toPlaybackSnapshot(): PlaybackSnapshot {
    val hasMedia = !currentTimeline.isEmpty
    return PlaybackSnapshot(
        hasMedia = hasMedia,
        isPlaying = playWhenReady,
        title = mediaMetadata.title?.toString()?.takeIf { it.isNotBlank() },
        artist = mediaMetadata.artist?.toString()?.takeIf { it.isNotBlank() },
        artworkUri = mediaMetadata.artworkUri?.takeIf { it.toString().isNotBlank() },
        positionMs = currentPosition.coerceAtLeast(0L),
        durationMs = duration.takeIf { it > 0L } ?: 0L,
        mediaId = currentMediaItem?.mediaId?.takeIf { it.isNotBlank() },
        album = mediaMetadata.albumTitle?.toString()?.takeIf { it.isNotBlank() },
    )
}
