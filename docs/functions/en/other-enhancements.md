[Feature index](README.md#other) · [中文](../zh-cn/other-enhancements.md) · [日本語](../ja/other-enhancements.md)

<a name="other-enhancements"></a>

# Enhancements

Save to multiple playlists, skip video warnings or use the desktop site on mobile.

<a name="other-multi-save"></a>

## Save to multiple playlists

To file a tutorial in two playlists, open Save once, select both playlists, then close the panel. This also works on the mobile site.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Other → Enhancements` | `On`    | `v3.2.0`      | `2026-12-21` |

<a name="other-auto-skip-warning"></a>

## Automatically skip video warnings

Leave this off to read each content warning first. When enabled, YouTweak selects the available button to continue playback. Sign-in requirements and restrictions with no confirmation button still apply.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Other → Enhancements` | `Off`   | `v3.3.0`      | `2026-12-28` |

<a name="other-force-desktop"></a>

## Force desktop YouTube

On a phone, enable the experimental option under Mobile devices to request the desktop site. If you only need more extension settings, try showing all settings first.

| Settings path          | Default | Introduced in | Release date |
| ---------------------- | ------- | ------------- | ------------ |
| `Other → Enhancements` | `Off`   | `v3.3.0`      | `2026-12-28` |

When you open `m.youtube.com` directly or YouTube redirects you there, the extension switches to `www.youtube.com` as the mobile page starts loading. This adds one navigation and sets `app=desktop` while removing `persist_app`. Your browser’s user agent, YT Music, and embedded players are unaffected.

Turning this off leaves existing tabs unchanged. Open a link without `app=desktop` to return to YouTube’s usual behavior.

## Related features

- [Playback](player-playback-options.md)
- [Content filters](other-filters.md)
- [Overview](insights-info.md)
