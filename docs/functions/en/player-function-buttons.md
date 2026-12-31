[Feature index](README.md#player-buttons) · [中文](../zh-cn/player-function-buttons.md) · [日本語](../ja/player-function-buttons.md)

<a name="player-function-buttons"></a>

# Extension features

Choose where controls appear, then drag your favorite buttons into order. Show the volume booster for a site to adjust its gain.

<a name="player-function-buttons-below"></a>

## Function button position

Use a separate row to keep the extension, speed, pitch and in-page fullscreen controls visible above the title of a regular video. They move back into the player temporarily in fullscreen and in-page fullscreen.

| Settings path                 | Default                                     | Introduced in | Release date |
| ----------------------------- | ------------------------------------------- | ------------- | ------------ |
| `Player → Extension features` | `Off on desktop, always separate on mobile` | `v3.3.0`      | `2026-12-28` |

<a name="player-button-list"></a>

## Add, remove and arrange buttons

Under “Function Buttons”, click an icon to add or remove that button. The preview shows the button layout. You can also click an extension button in the preview to remove it.

Drag buttons to reorder them on desktop. On narrow screens, enter reorder mode and drag the left handles or tap ↑ and ↓. In-page fullscreen has a fixed position. Right-click a supported extension button to open its settings.

<a name="player-function-buttons-subtitle-panel"></a>

### Subtitle settings button

Add the subtitle button and use it during playback to choose the original track and translation language. On desktop, right-clicking YouTube's own captions button opens the same panel.

| Settings path                 | Default | Introduced in | Release date |
| ----------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features` | `Off`   | `v3.2.0`      | `2026-12-21` |

<a name="player-function-buttons-rotate"></a>

### Rotate Video Button

For a sideways video, add the rotate button and press it once per quarter turn until the picture is upright.

| Settings path                 | Default | Introduced in | Release date |
| ----------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features` | `Off`   | `v1.0.9`      | `2025-11-22` |

- Rotation only affects the display effect on the current page and does not modify the video itself.
- When rotated by 90 or 270 degrees, the extension will try to scale the image to fit the player area.
- Turning this toggle off automatically resets the rotation angle to 0 degrees and restores the normal video orientation.

<a name="player-function-buttons-mirror"></a>

### Mirror Video Button

For a dance lesson, press Mirror to swap left and right. Press it again to restore the original view.

| Settings path                 | Default | Introduced in | Release date |
| ----------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features` | `Off`   | `v1.0.9`      | `2025-11-22` |

- Mirroring only affects the display effect and does not change the video file.
- Mirroring can be used together with rotation.
- Turning this toggle off automatically cancels the current horizontal flip and restores the normal video image.

<a name="player-function-buttons-screenshot"></a>

### Video Screenshot Button

Pause on the frame you want, then click the screenshot button. Press Ctrl+S in the new window to save the still image.

| Settings path                 | Default | Introduced in | Release date |
| ----------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features` | `Off`   | `v1.1.8`      | `2026-07-03` |

#### How to use it

- After clicking the screenshot button, the extension opens a new window showing the screenshot.
- In the screenshot window, press Ctrl+S to save the image.

- Browser popup blocking may prevent the screenshot window from opening.
- If the current video frame is not ready yet, the screenshot may fail.
- The screenshot filename will try to use the video title and current playback time.

<a name="player-function-buttons-in-page-fullscreen"></a>

### In-Page Fullscreen Button

Click the button beside YouTube's fullscreen control to fill the tab while keeping the browser toolbar visible. Click again or press Esc to exit.

| Settings path                 | Default | Introduced in | Release date |
| ----------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features` | `Off`   | `v2.0.0`      | `2026-09-14` |

This is useful when you want a larger video without entering system fullscreen. Changing pages or turning off this setting also exits in-page fullscreen.

Entering in-page fullscreen also switches to theater mode. Pressing Esc, clicking the button again, or turning off the setting returns to the normal layout, even if theater mode was already active before entering. The previous theater mode is not retained.

<a name="player-function-buttons-collapse"></a>

### Collapse function buttons

| Settings path                 | Default                  | Introduced in | Release date |
| ----------------------------- | ------------------------ | ------------- | ------------ |
| `Player → Extension features` | `Collapse automatically` | `v2.0.0`      | `2026-09-14` |

To save space on the control bar, you can group rotation, mirroring, screenshots, and volume boost. Automatic mode collapses the group only when space runs out. You can also choose to always or never collapse it. When collapsed, only the first visible button remains. Hover to expand the group. On a touchscreen, tap once to expand, then tap a button to use it and collapse the group. Tap elsewhere to dismiss it. In-page fullscreen appears separately. Configure speed buttons under “Speed controls”.

<a name="player-volume-booster"></a>
<a name="player-volume-booster-gain"></a>

## Volume booster

If a quiet recording is still hard to hear at 100%, show the gain button for the current site. Start with a small increase and adjust gradually.

| Settings path                                  | Default                                     | Introduced in | Release date |
| ---------------------------------------------- | ------------------------------------------- | ------------- | ------------ |
| `Player → Extension features → Volume booster` | `Control hidden, boost off, gain set to 2×` | `v1.1.7`      | `2026-06-12` |

- Open “Show volume booster button” and select YouTube, YT Music, or both. Clear both selections to hide the button. The volume booster tile in the button grid controls YouTube only.
- “Remember gain” defaults to off. Each selected site stores its last gain locally. Adjustments leave the preset unchanged.
- Choose a preset from 1.25× to 5×.

### How to use it

- Click the player’s booster button to turn boosting on or off. YouTube remembers the on/off state. Turning boosting back on applies the remembered gain if available, or the preset otherwise.
- Scroll over the button or use the increase and decrease shortcuts to adjust the volume by 0.25× per step. Reaching 1× turns boosting off.
- With gain memory off, YouTube keeps adjustments between videos in the same tab and restores the saved on/off state and preset on reload. YT Music turns boosting off when the track changes.
- Assign a shortcut to “Restore preset volume boost” to apply the preset even when boosting is off.

- Excessive sound boost may cause clipping, noise, or worse audio quality.
- Some browsers may require the user to interact with the page before volume boosting can actually start working.
- YouTube supports all four booster shortcuts even with its button hidden. YouTube Music requires its booster button to be enabled. Restoring the preset also updates the current site’s remembered level when gain memory is on.

YouTube and YouTube Music have separate gain buttons and share the preset gain and minimum level.

<a name="player-volume-reduction"></a>

### Allow volume reduction

Show the volume booster button for YouTube or YT Music to reveal this switch. Turn it on to choose 0.25×, 0.5× or 0.75×, or hover over the button and scroll down from 1×. The lower limit applies to both sites.

| Settings path                                  | Default | Introduced in | Release date |
| ---------------------------------------------- | ------- | ------------- | ------------ |
| `Player → Extension features → Volume booster` | `Off`   | `v3.1.0`      | `2026-12-14` |

If the preset is below 1×, turning this off also disables the booster and resets the preset to 1.25×.

## Related features

- [Playback](player-playback-options.md)
- [Built-in buttons](player-native-buttons.md)
- [Subtitle translation](player-subtitle-translation.md)
- [Video display](player-interface.md)
- [Shortcuts](other-shortcuts.md)
- [Mini-player](player-mini-player.md)
