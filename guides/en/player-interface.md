[Feature index](README.md#player-interface-group) · [中文](../zh-cn/player-interface.md) · [日本語](../ja/player-interface.md)

<a name="player-ui"></a>
<a name="player-interface"></a>

# Video display

Use the tabs below the preview to adjust the progress bar, time, network speed, end screen and zoom. Mobile shows the first three tabs.

<a name="player-ui-progress-bar"></a>

## Progress bar

Move the pointer away and let the controls disappear. The thin line along the bottom still shows your position. Increase its height if it is hard to see.

| Settings path                           | Default          | Introduced in | Release date |
| --------------------------------------- | ---------------- | ------------- | ------------ |
| `Player → Video display → Progress bar` | `On. Height 2px` | `v1.0.8`      | `2025-11-14` |

Choose a height from 1 to 20 pixels. The bar appears when desktop controls hide and stays visible on mobile. Live streams do not show it.

<a name="player-ui-time-tag"></a>

## Video time

Drag the time label in the preview to a corner clear of subtitles. It shows the current position and total running time together.

| Settings path                         | Default                                     | Introduced in | Release date |
| ------------------------------------- | ------------------------------------------- | ------------- | ------------ |
| `Player → Video display → Video time` | `On. Font size 12. Bottom-left. Margin 5px` | `v1.0.8`      | `2025-11-14` |

With video time enabled, drag the time label in the preview to adjust its position and distance from the edge.

- Whether to show video time.
- Font size, supporting 8 to 48.
- Offset from the edge, supporting 0 to 200 pixels.
- **Display position** bottom-left, bottom-right, top-left, or top-right.

- On desktop the time appears when the controls hide. On mobile it stays visible.
- Live videos usually only show the current playback time.

<a name="player-ui-network-speed"></a>

## Network speed

Choose where to show the transfer rate and play a video. The number rises as the video buffers and may drop to zero once the buffer fills. Enable the data counter for a running estimate.

| Settings path                            | Default                                      | Introduced in | Release date |
| ---------------------------------------- | -------------------------------------------- | ------------- | ------------ |
| `Player → Video display → Network speed` | `Off, MB/s selected, page traffic total off` | `v2.0.0`      | `2026-09-14` |

- On desktop, turn it off, show it in the controls, or show it in both the controls and the lower right corner. On mobile, the speed appears at the top right of the video.
- **Rate unit** always show MB/s, or switch automatically between KB/s and MB/s.
- **Track page traffic** adds an estimated cumulative transfer total beside the speed. The total resets when you change videos, navigate to another page, or restart tracking.

- The figures reflect traffic reported by the player, not all traffic from the browser or device. They are approximate and can fall to zero when playback uses buffered data.
- Turning the display off grays out the unit and traffic options without clearing their saved choices.

<a name="player-ui-ending-overlay"></a>

## End screen

If end cards cover the last few seconds, make them translucent. Hover over a card to see it clearly before clicking it.

| Settings path                         | Default | Introduced in | Release date |
| ------------------------------------- | ------- | ------------- | ------------ |
| `Player → Video display → End screen` | `On`    | `v1.0.0`      | `2025-05-19` |

- When the mouse hovers over these recommendation elements, they return to normal display for easy clicking.
- This feature only affects end-screen overlay elements in the player.

<a name="player-video-zoom"></a>
<a name="player-video-zoom-wheel"></a>

## Video zoom

For small text in a tutorial, scroll up near the center of the picture, then drag to inspect a detail. Scroll down to return to the original size.

| Settings path                         | Default | Introduced in | Release date |
| ------------------------------------- | ------- | ------------- | ------------ |
| `Player → Video display → Video zoom` | `Off`   | `v1.1.8`      | `2026-07-03` |

### How to use it

- Move the mouse to the middle area of the video image and scroll up to zoom in.
- After zooming in, scroll down to zoom out until the original size is restored.
- After zooming in, hold the left mouse button and drag to move the image.
- In the scrolling mini player, dragging moves the entire floating player instead of panning the zoomed image.

- The maximum zoom is 4x.
- Video zoom will not trigger when the mouse is over player buttons, the control bar, links, input boxes, or similar areas.
- When the video is at its original size, only the area in the center of the video where the zoom hint appears captures the mouse wheel. The rest of the page can still scroll normally.
- Turning this toggle off or switching videos automatically restores the original video size.
- This feature only affects the current video image and does not change the video source file.

## Related features

- [Playback](player-playback-options.md)
- [Video qualities](insights-video-formats.md)
- [YouTube Shorts](other-shorts.md)
- [Extension features](player-function-buttons.md)
- [Shortcuts](other-shortcuts.md)
