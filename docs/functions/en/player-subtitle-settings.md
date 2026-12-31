[Feature index](README.md#player-subtitle) · [中文](../zh-cn/player-subtitle-settings.md) · [日本語](../ja/player-subtitle-settings.md)

<a name="player-subtitle-settings"></a>

# Subtitle settings

Choose whether to remember caption visibility and the language selected for each video.

<a name="player-subtitle-save-status"></a>

## Remember Subtitle Enabled State

To keep captions on for a language course, enable per-channel memory and turn on captions in one lesson. Check the next lesson on that channel.

| Settings path                | Default                      | Introduced in | Release date |
| ---------------------------- | ---------------------------- | ------------- | ------------ |
| `Player → Subtitle settings` | `On. Remember by channel on` | `v1.0.4`      | `2025-08-31` |

- **Remember subtitle enabled state** records the global subtitle state.
- **Remember subtitle enabled state separately for each channel** records subtitle state by channel.

- Global and per-channel memory can be enabled independently. When both are enabled, the current channel's memory takes priority, with global memory used as a fallback.
- Clicking the player's subtitle button, turning subtitles on or off in the player settings, or successfully toggling subtitles with YouTube's C key records the new state. Automatic restoration does not overwrite remembered manual choices.
- If a video has no subtitles, the extension cannot force-generate YouTube subtitles.
- Per-channel memory requires the extension to identify the channel that owns the current video.
- If saving memory fails (for example, because browser sync storage capacity or write limits were reached), a dismissible error notice appears at the bottom-right corner of the YouTube page. If this persists, export your settings as a backup first.

<a name="player-subtitle-save-language"></a>

## Remember the Manually Selected Subtitle Language for Each Video

To use a different subtitle language for one episode, enable this option in simple mode and select the track manually. Reopening the episode recalls your choice when available.

| Settings path                | Default | Introduced in | Release date |
| ---------------------------- | ------- | ------------- | ------------ |
| `Player → Subtitle settings` | `Off`   | `v2.0.3`      | `2026-10-14` |

- Choosing a track in the player menu or subtitle panel, or cycling tracks with a shortcut, saves your choice. Automatic selection, restoration and toggling captions do not overwrite it.
- Authored and auto-generated subtitles are distinguished. If you manually choose YouTube's auto-translate option, the target language is also remembered.
- On your next visit, the language is restored only if subtitles are already on. Restoring a language will not turn subtitles on. Their on/off state remains controlled by YouTube and "Remember subtitle on/off status".
- The video's remembered language takes priority over [preferred subtitle languages](player-subtitle-translation.md#player-subtitle-priority). If the original subtitles or translation target are no longer available, the priority list is tried instead.
- These per-video memories are stored only in the extension's local storage in the current browser, without browser cloud sync. To migrate them, check "Also export memory" when exporting settings.
- Turning this option off stops recording and restoring languages but does not delete existing memories.
- If saving memory fails, a dismissible error notice appears at the bottom-right corner of the YouTube page.

## Related features

- [Subtitle translation](player-subtitle-translation.md)
