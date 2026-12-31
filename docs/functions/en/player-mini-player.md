[Feature index](README.md#player-interface-group) · [中文](../zh-cn/player-mini-player.md) · [日本語](../ja/player-mini-player.md)

<a name="player-mini-player"></a>

# Mini-player

Keep watching while reading comments. Position the floating player and jump back to the video when ready.

<a name="player-mini-player-scroll"></a>

## Float the Video While Scrolling

Scroll down to the comments while a video plays. Once the player leaves view, drag the floating video to move it or drag a corner to resize it.

| Settings path          | Default                                                         | Introduced in | Release date |
| ---------------------- | --------------------------------------------------------------- | ------------- | ------------ |
| `Player → Mini-player` | `On, 480×270, bottom-right, 16px margin, 48px trigger distance` | `v1.1.7`      | `2026-06-12` |

- **Size** you can select 360×203, 420×236, 480×270, 560×315, 640×360, or 720×405. Custom dimensions set by dragging also appear here.
- **Position** you can select bottom-right, bottom-center, bottom-left, top-right, top-center, or top-left.
- **Screen margin** set horizontal X and vertical Y distances separately, in pixels, measured from the edges of the page's visible area at the selected corner. Centered positions remain horizontally centered.
- **Activate after scrolling past the player** set how many pixels past the original player to scroll before entering mini player mode, from 0 to 400 pixels.

In the settings preview, replay the scrolling example, drag the mini-player to move it, or drag a corner to resize it. Your changes are saved once you stop dragging.

### On the watch page

- Hold and drag an unobstructed area of the video to move the entire mini player. Player buttons, menus, and the control bar retain their own interactions.
- Drag any of the four corners to resize while preserving the video's aspect ratio. The size is limited by the page's visible area, with a minimum width of 260 pixels when enough space is available.
- When you release the mouse, the corner is selected according to whether the player's center is in the top-left, top-right, bottom-left, or bottom-right region of the page's visible area, and the X and Y margins are saved. Resizing also saves the dimensions.
- Dragging only previews changes. Settings are saved on release. Press Esc to cancel the current drag and restore the previous layout.

- This feature only takes effect on normal video watch pages.
- It will not stay in floating mini player mode during full-screen playback, picture-in-picture playback, or after the video has ended.
- The mini player has a close button. After clicking it, floating will be disabled for the current scroll. When you scroll back near the player or switch videos, triggering will be allowed again.
- When the screen is too small, the actual display size is automatically reduced to avoid exceeding the screen.
- While floating, the extension's speed buttons, function button group, and corner video time, as well as YouTube's native progress bar, ad overlays, and end-screen recommendations, are hidden. If "Progress Bar Below the Video" is enabled, a compact progress bar still appears at the bottom of the mini player.
- When the actual display width is below 520 pixels, right-side native control buttons are hidden. Below 420 pixels, only the play and mute buttons remain on the left, while subtitles remain visible. The control bar follows YouTube's automatic visibility behavior instead of staying visible while floating.
- Subtitles scale down with the player while retaining a readable font size of at least approximately 14 pixels, and long content wraps. Leaving mini player mode restores the original subtitle display without changing YouTube's subtitle font-size preference.

<a name="player-mini-return"></a>

### Return to the main player

Click the return arrow at the top right of the floating player to scroll back to the full player. You can hide the arrow and keep the floating video enabled.

| Settings path          | Default                                   | Introduced in | Release date |
| ---------------------- | ----------------------------------------- | ------------- | ------------ |
| `Player → Mini-player` | `Shown when floating playback is enabled` | `v3.2.0`      | `2026-12-21` |

Returning leaves playback running or paused as it was.

## Related features

- [Extension features](player-function-buttons.md)
