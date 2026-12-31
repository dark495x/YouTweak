[Feature index](README.md#insights) · [中文](../zh-cn/insights-subtitles.md) · [日本語](../ja/insights-subtitles.md)

<a name="insights-subtitles"></a>

# Subtitles

Check which tracks and languages are available, then choose subtitles and an export format.

<a name="insights-subtitles-view"></a>

## View Subtitle Languages and Types

Check the language code and automatic-caption label, then look for translation support. Expand the target-language list to search by name or code.

| Settings path          | Default                                                       | Introduced in | Release date |
| ---------------------- | ------------------------------------------------------------- | ------------- | ------------ |
| `Insights → Subtitles` | `List available subtitles, translation target list collapsed` | `v2.0.0`      | `2026-09-14` |

"Translatable" means the subtitles can be translated into other languages. It does not mean the video already provides separate subtitles for every target language. This section shows subtitle information. Enabling subtitles and selecting their language are still done in the player.

<a name="insights-subtitles-export"></a>

## Export subtitles

Use the download button beside a track, choose the original, translation or both, then copy the text or save a file. Translation requires an eligible track. Give a newly opened video time to load its captions.

| Settings path          | Default              | Introduced in | Release date |
| ---------------------- | -------------------- | ------------- | ------------ |
| `Insights → Subtitles` | `Manual export, SRT` | `v3.1.0`      | `2026-12-14` |

SRT and VTT include timing. TXT contains just the text. For a single language, ASS preserves some colors, positions and timed effects, while JSON3 saves the raw data. Try again later if the player returns no captions.

## Related features

- [Subtitle translation](player-subtitle-translation.md)
- [Audio tracks](insights-audio-tracks.md)
- [Lyrics](insights-lyrics.md)
