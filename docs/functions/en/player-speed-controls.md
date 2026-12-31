[Feature index](README.md#player-buttons) · [中文](../zh-cn/player-speed-controls.md) · [日本語](../ja/player-speed-controls.md)

<a name="player-speed-controls"></a>

# Speed controls

Choose speed controls and whether pitch changes with speed. To reuse a speed across videos, see Playback options.

<a name="player-speed-button-show"></a>

## Show Speed Buttons and Speed Slider

Pick the speeds you use most, then click one during playback. Keep at least two presets and enable the slider to fine-tune the speed between them.

| Settings path             | Default                                                                                                                                                           | Introduced in | Release date |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------ |
| `Player → Speed controls` | `Off. When enabled, the presets are 0.5×, 1×, 1.5× and 2×. Buttons collapse automatically. The slider is on and the wheel follows the presets. Custom step 0.25×` | `v1.0.0`      | `2025-05-19` |

- Open “Show speed controls” and select YouTube, YT Music, or both. Enable either site to edit the shared speed list. You can select the pitch button only for sites with speed controls enabled.
- Choose a speed from the “＋ Add” menu to add its button. The menu lists only speeds you haven’t added yet. To remove a speed, hover over it in the settings list and click the remove button in the upper right. The preview is read-only.
- **Collapse speed buttons** choose never, always, or automatically when the player control bar runs out of space. When collapsed, only the active speed button is shown. Hovering over it or dragging the slider expands all buttons automatically. On a touchscreen, tap once to expand, then tap a speed to select it and collapse the group. Tap elsewhere to dismiss it.

<a name="player-speed-rules"></a>

## Playback behavior

<a name="player-speed-button-music"></a>

### Start Music Videos at 1×

Enable this option to start videos that YouTube classifies as music at 1×. It takes precedence over saved speeds and also works with speed memory off.

| Settings path                                 | Default | Introduced in | Release date |
| --------------------------------------------- | ------- | ------------- | ------------ |
| `Player → Speed controls → Playback behavior` | `Off`   | `v2.0.0`      | `2026-09-14` |

- You can still change the speed manually afterward. This option does not keep forcing 1× during playback.
- Starting at 1× does not overwrite saved speeds. Later changes made with the extension's speed controls still follow your enabled speed memory options.
- Detection uses the video's category. A video that contains music but is not categorized as music may not be recognized.

<a name="player-speed-pitch"></a>

### Let pitch follow playback speed

Click the pitch button beside the speed controls to lower the pitch when you slow down a song. Save the choice per channel or enable it automatically for music.

| Settings path                                 | Default                                                                      | Introduced in | Release date |
| --------------------------------------------- | ---------------------------------------------------------------------------- | ------------- | ------------ |
| `Player → Speed controls → Playback behavior` | `Button shown when speed controls are enabled, automatic mode for music off` | `v3.2.0`      | `2026-12-21` |

Show both speed controls and the pitch button for YouTube to use “Automatically match pitch to playback speed for music videos only”.

<a name="player-speed-slider"></a>

## Speed slider

- **Enable speed slider** after enabling this, you can hold and drag left or right on the speed area to adjust speed continuously.
- **Mouse wheel step** wheel speed adjustment can follow the enabled speed buttons, or use 0.0625, 0.125, 0.25, 0.5, 1, or a custom step.

- Dragging and wheel adjustment require “Show speed controls” for the site, “Enable speed slider” and at least two speeds.
- Once these conditions are met, place the mouse over the speed area and scroll the wheel to adjust playback speed.
- Dragging and mouse wheel adjustment are limited to the lowest and highest enabled button speeds. Custom mouse wheel steps cannot exceed this range either. For example, with only 1x, 1.5x, and 2x enabled, adjustment is limited to 1x through 2x.
- Set the custom wheel step from 0.0001 to 10. Smaller steps slow down adjustments, while larger steps cause bigger jumps in speed.

## Related features

- [Playback](player-playback-options.md)
- [Widgets](other-widgets-settings.md)
