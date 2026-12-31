[Feature index](README.md#translate-content) · [中文](../zh-cn/translate-comment.md) · [日本語](../ja/translate-comment.md)

<a name="translate-comment"></a>

# Comments

Turn on comment translation to pair each line with its translation or translate a skipped comment on demand.

<a name="translate-comment-content"></a>

## Translate Comment Content

Choose a target language and languages to skip in [language preferences](translate-settings.md), then turn on comment translation. Both options below require it.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Translate → Comments` | `Off`   | `v1.0.0`      | `2025-05-19` |

- Blank comments and comments containing only numbers or punctuation are skipped. Comments in the target language do not show the extension's manual translation button either.
- Translations preserve emoji, images, links, and text styling from the original comment wherever possible. Video timestamp links in the translation remain clickable and jump to the corresponding time.
- After comment sorting, loading more comments, or YouTube dynamically refreshing the comment area, the extension continues processing newly appearing comments.
- If the translation service is unavailable, comments remain unchanged.

<a name="translate-comment-line-by-line"></a>

### Show Translation Line by Line Below the Original Text

For multi-line comments such as timestamp lists, each translation follows its original line. Single-line comments look the same.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Translate → Comments` | `On`    | `v1.1.7`      | `2026-06-12` |

<a name="translate-comment-manual-button"></a>

### Translate skipped comments manually

Enable the manual translation button for skipped comments. Select it to reveal just that comment’s translation.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Translate → Comments` | `On`    | `v1.2.2`      | `2026-07-25` |

The button appears only for an excluded language other than the target, and only if the translation differs from the original. Turning it off leaves automatic translation of other comments unchanged.

Translation requires an internet connection.

## Related features

- [Content filters](other-filters.md)
- [Languages](translate-settings.md)
