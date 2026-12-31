[Feature index](README.md#player-playback) · [中文](../zh-cn/player-playback-options.md) · [日本語](../ja/player-playback-options.md)

<a name="player-quality"></a>
<a name="player-playback-options"></a>

# Playback

Choose how videos start, from quality and speed to volume. Some controls apply only to mobile or YouTube Music.

<a name="player-quality-auto-switch"></a>

## Automatically Switch Video Quality

Enable automatic quality switching, choose your preferred resolution and open another video. If you choose 4K and the best available stream is 1080p, YouTweak will select 1080p.

| Settings path                       | Default                     | Introduced in | Release date |
| ----------------------------------- | --------------------------- | ------------- | ------------ |
| `Player → Playback → Video quality` | `Off. Target quality 1080p` | `v1.0.1`      | `2025-06-09` |

- **Target quality** you can select 8K, 4K, 1440p, 1080p, 720p, 480p, 360p, 240p, or 144p.

- If the current video does not provide your selected quality, the extension will automatically fall back to the highest available quality below that selection.
- This feature only affects video watch pages.
- The qualities available from YouTube itself depend on the video source, device, network, and account status.

<a name="player-speed-button"></a>
<a name="player-speed-button-save"></a>

## Remember Playback Speed

To play lectures at 1.5× and interviews at 1×, enable speed memory and per-channel memory. Set the speed once on each channel.

| Settings path                        | Default                                           | Introduced in | Release date |
| ------------------------------------ | ------------------------------------------------- | ------------- | ------------ |
| `Player → Playback → Playback speed` | `YouTube on, YT Music off, per-channel memory on` | `v1.0.1`      | `2025-06-09` |

The extension remembers speeds set with YouTube’s playback menu or keyboard shortcuts, as well as its own buttons, slider, and mouse wheel controls. It restores the saved speed on later videos.

- Under “Remember playback speed”, choose YouTube, YT Music, or both. Each site remembers its own speed. YT Music applies the saved speed when its speed controls are enabled.
- “Remember playback speed per channel” is an independent setting for YouTube only.

- When both global memory and per-channel memory are enabled, per-channel memory has priority. Restoring global memory does not automatically overwrite the current channel's per-channel memory.
- You can hide the extension’s speed buttons and still save speeds through YouTube’s controls.
- Dragging the speed slider saves the speed when you release the mouse. Adjusting with the mouse wheel saves after a short pause or when leaving the page.
- On desktop watch pages, the channel must be identified before a saved speed can be restored. On Shorts and mobile, global speed memory can still apply if the channel is unknown.
- Under General → Configuration, you can export saved YouTube speeds with your settings. YouTube Music stores its own speed on the site and it is not included in the export.
- If saving memory fails (for example, because browser sync storage capacity or write limits were reached), a dismissible error notice appears at the bottom-right corner of the YouTube page. If this persists, export your settings as a backup first.

On regular videos and Shorts, holding to speed up temporarily leaves the saved speed unchanged. Channel-specific speed and caption settings follow the channel across both types of video.

To start music videos at normal speed, see [Start music videos at 1×](player-speed-controls.md#player-speed-button-music).

<a name="player-volume-balance"></a>

## Volume normalization

Enable volume balancing if the sound jumps between videos. YouTweak uses the supplied loudness data first. If both that data and the local cache are missing, it loads the full audio track for analysis. This can use extra mobile data.

| Settings path                | Default | Introduced in | Release date |
| ---------------------------- | ------- | ------------- | ------------ |
| `Player → Playback → Volume` | `Off`   | `v3.2.0`      | `2026-12-21` |

<a name="player-mobile-controls"></a>

## Mobile player controls

Play a video on the mobile site and look between the picture and the title. Swipe across the toolbar to reach more buttons or tap the speed icon to open the second row.

| Settings path                        | Default                              | Introduced in | Release date |
| ------------------------------------ | ------------------------------------ | ------------- | ------------ |
| `Player → Playback → Mobile devices` | `Video volume on, volume memory off` | `v3.3.0`      | `2026-12-28` |

On `m.youtube.com`, the standalone toolbar sits between the video and its title. It uses the same buttons, order and playback speeds as the desktop toolbar. In Shorts, tap a collapsed group to expand it.

When the controls don't fit on one row, swipe sideways through the first row and tap the speed icon to show or hide a second row of speed and pitch controls. In-page fullscreen leaves room for the toolbar as it expands or collapses.

On narrow screens in portrait mode, scroll to the top of the page. Drag the handle above the toolbar down with your finger or mouse and release to enter fullscreen. This also works during muted autoplay and keeps the video muted.

Under **Player → Playback options → Mobile devices**, video volume is on by default and volume memory is off. The slider changes the current video's volume from 0% to 100% without changing device volume. The mobile site has no volume booster. When the browser locks media volume, the extension hides the control.

<a name="player-music-controls"></a>

## YouTube Music playback controls

Choose YT Music alone if you want speed controls on the music player without changing the YouTube toolbar. Showing controls and remembering speeds have separate settings.

| Settings path                  | Default                                             | Introduced in | Release date |
| ------------------------------ | --------------------------------------------------- | ------------- | ------------ |
| `Player → Playback → YT Music` | `All YouTube Music controls and memory options off` | `v3.2.0`      | `2026-12-21` |

Select YT Music under Player → Speed controls → Show speed controls, then enable the pitch button if desired. Both sites share the speed list, slider and wheel step. To show the booster button, select YT Music under Player → Extension features → Show volume booster button. Right-click an extension button in the Music player bar to open its settings.

To remember playback speed, select YT Music under Player → Playback → Remember playback speed.

Under Player → Playback → YT Music, you can enable wheel adjustment and volume memory. Scrolling over the volume control changes the volume by five percentage points per step. YouTube uses its own volume controls and memory.

Under Player → Playback → Other, you can disable confirmation when closing YT Music. Configure gain memory under Player → Extension features → Volume booster.

For translated lyrics, turn on Translate → Watch page → Translate lyrics. Open Insights to view track details or export lyrics.

<a name="player-other"></a>
<a name="player-other-nonstop"></a>

## Disable Automatic Video Pause

Turn this on before a long podcast or playlist. YouTweak will try to continue playback when YouTube asks if you are still watching.

| Settings path               | Default | Introduced in | Release date |
| --------------------------- | ------- | ------------- | ------------ |
| `Player → Playback → Other` | `Off`   | `v1.1.5`      | `2026-04-11` |

- This feature only targets YouTube automatic pause behavior.
- If a video stops because the user paused it manually, because of network issues, or because of page restrictions, the extension does not guarantee continued playback.

## Related features

- [Video qualities](insights-video-formats.md)
- [Video display](player-interface.md)
- [Speed controls](player-speed-controls.md)
- [Extension features](player-function-buttons.md)
- [Enhancements](other-enhancements.md)
- [Watch page](translate-watch.md)
