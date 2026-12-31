[Feature index](README.md#insights) · [中文](../zh-cn/insights-video-formats.md) · [日本語](../ja/insights-video-formats.md)

<a name="insights-video-formats"></a>
<a name="insights-video-formats-view"></a>

# Video qualities

To check for a higher frame rate at 1080p, expand the 1080p group, compare frame rates and codecs, then open an individual format.

| Settings path                | Default                                                | Introduced in | Release date |
| ---------------------------- | ------------------------------------------------------ | ------------- | ------------ |
| `Insights → Video qualities` | `Load additional formats on opening, groups collapsed` | `v2.0.0`      | `2026-09-14` |

Formats are grouped by resolution. Click a group to compare versions of the same quality. Shared values appear once and different values appear side by side. Click a column heading to sort and click again to reverse the order. Expand a format row for details. The small labels beneath the fields help you match them to the raw data.

## Format labels

| Label      | Meaning                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Codec name | The video compression format, such as H.264, VP9, or AV1.                                                                       |
| FPS        | The number of frames per second, also called the frame rate.                                                                    |
| HDR / SDR  | High dynamic range or standard dynamic range video, respectively.                                                               |
| kbps       | The bitrate, or amount of data transferred per second. This value alone cannot determine image quality across different codecs. |
| KB / MB    | The known media size, which may not include separately listed audio.                                                            |
| itag       | The number YouTube uses to distinguish media formats.                                                                           |
| A/V        | This format contains both video and audio.                                                                                      |
| Premium    | Premium enhanced-bitrate quality listed by YouTube.                                                                             |

Opening Video qualities or Audio formats for the first time loads additional formats for both. If loading fails, switch tabs and return to retry. A listed Premium quality does not guarantee access for your account.

Video and audio formats appear as cards when the settings window is 560 pixels wide or narrower. Choose a field above the list and use the arrow to reverse the sort order. Tap a format to see its details.

## Related features

- [Playback](player-playback-options.md)
- [Video display](player-interface.md)
- [Overview](insights-info.md)
