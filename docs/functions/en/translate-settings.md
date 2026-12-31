[Feature index](README.md#translate-common) · [中文](../zh-cn/translate-settings.md) · [日本語](../ja/translate-settings.md)

<a name="translate-settings"></a>

# Languages

Choose the language you want to read, then exclude languages you already understand. These choices apply across translation features.

<a name="translate-settings-target-language"></a>

## Translation Target Language

To read titles and comments in Japanese while keeping YouTube in English, select Japanese here and enable the two translation options separately.

| Settings path           | Default                   | Introduced in | Release date |
| ----------------------- | ------------------------- | ------------- | ------------ |
| `Translate → Languages` | `Follow YouTube language` | `v1.0.9`      | `2025-11-22` |

Set the translation language for video lists, watch page text, comments and YouTube Music lyrics. In simple mode, subtitles follow this setting unless you [choose a separate target language](player-subtitle-translation.md#translate-subtitle-enable).

- **Follow YouTube language** automatically use the current YouTube page language.
- **Specify language** choose a fixed target language from the list.

- If the source language and target language are the same, some translation features will skip automatic translation.
- After changing the target language, previously displayed old translation content may require refreshing the page or reloading comments before it updates.

<a name="translate-settings-never-translate"></a>

## Skip automatic translation

Add languages you can already read. For example, exclude familiar languages before enabling automatic comment translation.

| Settings path           | Default      | Introduced in | Release date |
| ----------------------- | ------------ | ------------- | ------------ |
| `Translate → Languages` | `Empty list` | `v1.1.2`      | `2025-11-26` |

Choose languages to skip when automatically translating video titles, descriptions, summaries, comments, YouTube Music lyrics and subtitles in simple mode.

Click “Add language”, then search for and select a language to skip. To resume automatic translation, click the remove button next to that language.

- Language detection ignores regional differences within the same language. For example, after selecting English, content in other regional varieties of English is also skipped.
- For comments in an excluded language that differs from the target language, a manual translation action is retained only when both "Translate comment content" and "Show a manual translation button for comments that do not need automatic translation" are enabled and a translation different from the original is available.
- For excluded languages, video lists, watch page text, lyrics and simple-mode subtitles keep the original text. Advanced subtitles use the priority lists for each track.

Translation requires an internet connection.

## Related features

- [Subtitle style](player-subtitle-style.md)
- [Video lists](translate-global.md)
- [Comments](translate-comment.md)
