[Feature index](README.md#other) · [中文](../zh-cn/other-shortcuts.md) · [日本語](../ja/other-shortcuts.md)

<a name="other-shortcuts"></a>
<a name="other-shortcuts-custom"></a>

# Shortcuts

Choose an action such as stepping forward one frame, then record a key or key combination. Try it on a video and check the brief indicator at the bottom.

| Settings path       | Default          | Introduced in | Release date |
| ------------------- | ---------------- | ------------- | ------------ |
| `Other → Shortcuts` | `On. Empty list` | `v2.1.0`      | `2026-11-23` |

The shortcut editor is hidden when the settings window is 560 pixels wide or narrower. On mobile YouTube, shortcuts for volume boost, zoom, the mini player and theater mode are unavailable. Clearing visible shortcuts preserves hidden bindings.

## Options

- **Enable custom keyboard shortcuts** master switch controlling whether all configured shortcuts are active.
- **Add shortcut** opens the editor modal where you click the recording area and press a single key or combination (supports `Ctrl`, `Alt`, `Shift`, `Meta` combined with another key), search or filter by category to choose an action, and configure optional parameters
    - **Speed step** set a custom step value (0.05× to 5×), or select "Follow speed buttons" to step through your currently enabled speed button presets.
    - **Target speed** supports 0.1× to 16× with quick preset values.
    - **Seek seconds** supports 1 to 3600 seconds with quick options such as 5s, 15s, 30s, and 85s.
    - **Volume value** adjust in steps (1% to 100%) or set directly to a specific volume (0% to 100%).
    - **Target quality** set to Auto or a specific resolution from 144p to 8K.
- **Presets** three built-in preset packs that can be imported with one click (keys that already exist in your list are skipped automatically without overwriting existing bindings)
    - **Speed controls** `D` speed up (+0.25×), `S` slow down (-0.25×), `R` toggle 1×, `A` toggle 2×.
    - **View tools** `W` toggle in-page fullscreen, `P` toggle picture-in-picture, `Shift + S` take video screenshot, `Shift + M` toggle horizontal mirror.
    - **Seek & loop** `[` seek backward 5 seconds, `]` seek forward 85 seconds, `Shift + L` toggle video loop.
- **Manage the list** Use the switch in the Enabled column to toggle individual shortcuts. Click a row to edit it or a key badge to record a new key combination. Delete individual entries or confirm “Clear all” at the bottom of the list to remove them all.

## Actions you can assign

- **Playback speed** speed up, slow down, toggle target speed (press again to return to the previous speed), set fixed playback speed, and hold for temporary speed (automatically restores the original speed when you release the key, switch tabs, or leave the window).
- **Playback controls** play / pause, seek forward, seek backward, next frame, previous frame (automatically pauses when stepping frames), restart video, toggle video loop, jump to live edge, previous video, and next video.
- **Volume & booster** mute / unmute, volume up, volume down, set volume, toggle volume booster, increase or decrease volume boost, and restore preset volume boost.
- **View & tools** toggle in-page fullscreen, toggle fullscreen, toggle theater mode, toggle picture-in-picture, toggle mini player (exits the extension's scrolling mini player first if active), rotate 90° clockwise, rotate 90° counterclockwise, toggle horizontal mirror, zoom in, zoom out, reset video zoom, reset all video transforms, take video screenshot, and hide / show player controls.
- **Subtitles & quality** toggle subtitles, cycle subtitle language, set video quality, increase video quality, and decrease video quality.
- **Page & tools** copy video URL at current time, copy video URL, scroll to comments / back to top, and open full-resolution thumbnail in a new tab.

## Things to know

- Custom shortcuts are automatically skipped while typing in search boxes, comment inputs, or during IME composition, so normal typing is unaffected.
- Shortcuts invoke each capability directly and do not require turning on the corresponding speed buttons, rotate, mirror, screenshot, video zoom, in-page fullscreen, or volume booster buttons in the player control bar.
- Press `Esc` while recording to cancel. Standalone `Esc` or modifier-only keys cannot be bound as shortcuts.
- If a recorded key duplicates an existing shortcut or overlaps with a common YouTube built-in shortcut, the editor displays a notice. When multiple enabled shortcuts share the same key, conflicting rows are highlighted in red and the earlier item in the list takes precedence. When overlapping a YouTube built-in shortcut, the custom shortcut takes precedence while enabled.
- Player-related actions only trigger when an active video player is present on the page. Changes to the master switch or shortcut list take effect immediately without reloading the page.
- Adjusting playback speed, subtitle state, or subtitle tracks via shortcuts respects your enabled memory settings, "Hold for temporary speed" is temporary only and does not overwrite saved speed memory.

## Related features

- [Video display](player-interface.md)
- [Extension features](player-function-buttons.md)
- [Speed controls](player-speed-controls.md)
