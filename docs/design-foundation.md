# RYMUSIX — Design Foundation

## Approved direction

- Theme mode: **System**. Follow the operating system's light/dark preference by default.
- Visual character: **Editorial**. Strong typographic hierarchy, generous spacing, deliberate composition, and artwork-led moments.
- Navigation: **Customizable**. Users can choose four or five destinations and reorder them. Home is mandatory and always remains first.

## Theme principles

- Light and dark are designed as complete palettes, not simple color inversions.
- Components consume semantic tokens such as canvas, surface, text, muted text, border, and accent.
- The initial default is `prefers-color-scheme`; explicit `data-theme="light"` and `data-theme="dark"` overrides are reserved for a future theme setting.
- Respect reduced-motion preferences and maintain visible keyboard focus.

## Editorial layout principles

- Use a clear display typeface for large editorial headlines and a highly readable system sans-serif for interface text.
- Prioritize album artwork and other music imagery as content, not decoration.
- Use asymmetry and varied content scale selectively; keep controls and navigation predictable.
- On narrow screens, use a compact top header and bottom navigation in the eventual application shell.
- On wide screens, use a persistent side navigation and a wider editorial content canvas.

## Custom navigation behavior

- Provide a four-item or five-item navigation configuration.
- Allow users to select available destinations and reorder them.
- Home is required and pinned to position one; it cannot be hidden or moved.
- Persist the user's selection locally in a later implementation stage.
- Keep navigation configuration separate from page rendering so the menu can evolve without rewriting the shell.

## Current implementation boundary

This stage establishes CSS tokens and layout primitives only. It does not yet implement navigation editing, persistence, playback, streaming, authentication, or finished page components.


## Temporary music-source decision

- Initial source: **YouTube Music**, accepted as an ad-supported temporary destination.
- RYMUSIX sends search terms to YouTube Music's web search in a new tab.
- Playback, ads, sign-in, and recommendations remain on YouTube Music.
- The current adapter is intentionally small and replaceable; it does not claim API access or embedded playback.
