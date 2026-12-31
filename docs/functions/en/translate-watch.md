[Feature index](README.md#translate-content) · [中文](../zh-cn/translate-watch.md) · [日本語](../ja/translate-watch.md)

<a name="translate-watch"></a>

# Watch page

On regular watch pages, titles, descriptions and summaries share a [target language](translate-settings.md#translate-settings-target-language) but have separate switches. YouTube Music lyrics have their own switch. Translation needs an internet connection. If it fails, the original stays visible.

<a name="translate-watch-video-title"></a>

## Translate Watch Page Video Title

Enable this option and open a regular watch page. A translation appears under the video title. Titles on video cards have a separate setting.

| Settings path            | Default | Introduced in | Release date |
| ------------------------ | ------- | ------------- | ------------ |
| `Translate → Watch page` | `Off`   | `v1.2.1`      | `2026-07-21` |

- If the title is already in the target language, the translation is identical to the original, or translation fails, the page retains the original title.

<a name="translate-watch-video-description"></a>

## Translate Video Description

Expand the description to read translated chapter notes alongside the original. Collapse it to see the shorter translation again.

| Settings path            | Default | Introduced in | Release date |
| ------------------------ | ------- | ------------- | ------------ |
| `Translate → Watch page` | `Off`   | `v1.2.1`      | `2026-07-21` |

- The original description is retained, while the translation appears in an area with a dashed border. Links, images, and other content that cannot be translated directly remain unchanged.
- If the description contains no translatable text or translation fails, the page retains the original description.

<a name="translate-watch-video-summary"></a>

## Translate Video Summary

Open the summary on a video where YouTube provides one to read the translation beside it. Videos without a summary stay unchanged.

| Settings path            | Default | Introduced in | Release date |
| ------------------------ | ------- | ------------- | ------------ |
| `Translate → Watch page` | `Off`   | `v1.2.1`      | `2026-07-21` |

- If the summary is already in the target language, the translation is identical to the original, or translation fails, the page retains the original summary.

<a name="translate-watch-lyrics"></a>

## Translate YouTube Music lyrics

| Settings path                            | Default | Introduced in | Release date |
| ---------------------------------------- | ------- | ------------- | ------------ |
| `Translate → Watch page → YouTube Music` | `Off`   | `v3.2.0`      | `2026-12-21` |

Turn on **Translate lyrics** under Translation → Watch page, play a song and open Lyrics. Translations appear below each original line. To copy or download the lyrics, open [Insights → Lyrics](insights-lyrics.md).

If at least half the lines with a detected language are in the target language or an excluded language, the original lyrics stay visible. Select **Translate lyrics** to show an available translation or to retry a failed request.

## Related features

- [Video lists](translate-global.md)
- [Playback](player-playback-options.md)
- [Lyrics](insights-lyrics.md)
- [Languages](translate-settings.md)
