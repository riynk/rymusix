package com.ivor.ivormusic.ui.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.ivor.ivormusic.data.KodaProfileStore
import com.ivor.ivormusic.data.ProfileManager

/** Opens the account switcher from the profile entry point when a host provides it. */
val LocalOpenAccountSwitcher = staticCompositionLocalOf<(() -> Unit)?> { null }

/**
 * Displays the active profile's own photo or its linked account photo.
 * Avatar illustration and styling are deliberately kept generic.
 */
@Composable
fun ActiveProfileAvatar(
    modifier: Modifier = Modifier,
    accountAvatarUrl: String? = null,
) {
    val context = LocalContext.current
    val profileManager = remember(context) { ProfileManager(context) }
    val profileStore = remember(context) { KodaProfileStore(context) }
    val activeId by profileManager.activeProfileId.collectAsState()
    val profiles by profileManager.profiles.collectAsState()
    val cards by profileStore.cards.collectAsState()
    val profile = profiles.firstOrNull { it.id == activeId }

    Box(
        modifier = modifier
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.surfaceContainer),
        contentAlignment = Alignment.Center,
    ) {
        val photo = profile?.let { cards[it.id]?.photo }?.takeIf { it.isNotBlank() }
        val accountPhoto = accountAvatarUrl ?: profile?.avatarUrl
        when {
            photo != null -> {
                val version = profile?.let { cards[it.id]?.photoVersion } ?: 0L
                AsyncImage(
                    model = ImageRequest.Builder(context)
                        .data(java.io.File(photo))
                        .memoryCacheKey("$photo#$version")
                        .build(),
                    contentDescription = null,
                    modifier = Modifier.fillMaxSize().clip(CircleShape),
                )
            }
            !accountPhoto.isNullOrBlank() -> AsyncImage(
                model = accountPhoto,
                contentDescription = null,
                modifier = Modifier.fillMaxSize().clip(CircleShape),
            )
            else -> Icon(
                imageVector = Icons.Rounded.Person,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.fillMaxSize().padding(9.dp),
            )
        }
    }
}
