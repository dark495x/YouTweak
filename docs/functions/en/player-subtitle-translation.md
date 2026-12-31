[Feature index](README.md#player-subtitle) · [中文](../zh-cn/player-subtitle-translation.md) · [日本語](../ja/player-subtitle-translation.md)

<a name="player-subtitle-translation"></a>

# Subtitle translation

Use simple mode to read a translation alongside the original. Use advanced mode to choose the source and language of each track separately.

<a name="translate-subtitle"></a>
<a name="translate-subtitle-enable"></a>

## Simple mode

In simple mode, enable subtitle translation. Play a video with captions and turn them on in the player. The default view shows both lines.

| Settings path                                 | Default                           | Introduced in | Release date |
| --------------------------------------------- | --------------------------------- | ------------- | ------------ |
| `Player → Subtitle translation → Simple mode` | `Off, bilingual mode preselected` | `v1.1.3`      | `2025-12-03` |

- **Enable subtitle translation** controls whether video subtitles are translated.
- **Translation mode** you can select "Bilingual translation" or "Show translation only".
- Target language defaults to the global translation setting. You can also choose a separate language for subtitles.
- Prefer the video’s own subtitles is on by default. The player uses an existing track in the target language when available and falls back to automatic translation.

### How the two lines appear

- **Bilingual translation** shows both the translation and the original text in the subtitles.
- **Show translation only** only shows the translated content.

- This feature requires the video itself to have available subtitles, and supports regular subtitles, auto-generated subtitles, and styled/positioned subtitles.
- Simple mode skips the target language and languages on your exclusion list. Advanced mode follows the preferences for each line.
- If subtitle content is too long or the translation service fails, the extension keeps the original subtitles.
- Subtitle translation is a feature that adjusts page loading content. If the page behaves abnormally, you can first disable this feature for troubleshooting.

<a name="player-subtitle-priority"></a>

### Preferred Subtitle Languages

Add subtitle languages in order of preference. For example, put English above French to use French only when English is unavailable.

| Settings path                                 | Default      | Introduced in | Release date |
| --------------------------------------------- | ------------ | ------------- | ------------ |
| `Player → Subtitle translation → Simple mode` | `Empty list` | `v2.0.3`      | `2026-10-14` |

- **Add language** choose a language from the drop-down list. Names are displayed as "name in the current interface language (native name)", for example, "English (English)". Base languages and their regional variants appear in the same group.
- **Subtitle type** each language offers separate choices for authored subtitles and subtitles marked "Auto-generated". Both can be added and ordered independently. "Auto-generated" means subtitles recognized from speech by YouTube, not subtitles translated from another language.
- Drag the handle on the left, or focus it and press ↑ or ↓. The first match wins.
- **Remove language** click the remove button on the right of an entry to stop automatically selecting it.

- Search the built-in language list. With a video open, the picker also includes tracks from that video and translation languages when available. A listed language may not be available for every video.
- Selecting a base language tries that language and its regional variants. Selecting a specific variant narrows the match. Authored and auto-generated subtitles are not interchangeable and must be added separately.
- Priorities apply only when captions are on. Simple mode selects original tracks. Advanced mode can also request automatic translations.
- If the current video has a usable remembered manual language choice, that memory is restored first. The priority list is used only when no usable memory exists.
- If no subtitles match, YouTube's existing selection is retained. After you manually change subtitles in the current video, the extension will not override the choice with the priority list.
- In simple mode, set the source and translation languages separately.

<a name="player-subtitle-mode"></a>

## Advanced mode

| Settings path                                   | Default                                                      | Introduced in | Release date |
| ----------------------------------------------- | ------------------------------------------------------------ | ------------- | ------------ |
| `Player → Subtitle translation → Advanced mode` | `Simple mode initially, primary track only in advanced mode` | `v3.2.0`      | `2026-12-21` |

In advanced mode, set separate priorities for the primary and secondary lines, using original or automatically translated tracks. Swap the lines in the subtitle panel. A manual choice in advanced mode can change the priority order for future videos.

Advanced mode starts with only the primary track. Enable secondary subtitles to see the second list. For example, choose English as the primary language and Chinese as the secondary language, then add automatic translation as a fallback.

## Related features

- [Extension features](player-function-buttons.md)
- [Subtitle style](player-subtitle-style.md)
- [Subtitle settings](player-subtitle-settings.md)
