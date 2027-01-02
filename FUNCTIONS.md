<a name="functions"></a>

# Feature Guide

[中文](/docs/zh-cn/FUNCTIONS.md) | [English](/FUNCTIONS.md) | [日本語](/docs/ja/FUNCTIONS.md)

This guide covers **YouTweak 3.3.1** on desktop and mobile YouTube and YouTube Music. Features depend on the site and browser. Select the extension icon on desktop to open settings. Select a question mark for help. Defaults refer to the settings after a reset.

<a name="settings"></a>

## Using the settings panel

<a name="settings-mobile"></a>

### Open settings on a phone or tablet

Default: `Simplified settings on the mobile site` | Version: `v3.3.0 (2026-12-28)`

- **iPhone and iPad** — Follow the [Safari setup guide](/docs/en/help/ios.md#safari-enable). Open YouTube in Safari and select **YouTweak** from the page menu.
- **Android** — In Firefox 142 or later, install [YouTweak](https://addons.mozilla.org/android/addon/youtube-tweak/), reload the YouTube tab and choose **⋮ → Extensions → YouTweak**. Desktop Firefox requires version 140 or later.

Open [mobile YouTube](https://m.youtube.com/) in your browser. The extension does not run inside the YouTube app. On narrow screens, choose a category at the bottom, tap an item and use the back button at the top to return to the list.

On the mobile site, select **All settings** in the menu to see desktop options, then **Compact view** to return. Showing an option does not enable desktop features such as the mini player on the mobile site.

Start with [touch controls](#player-mobile-controls), [subtitle languages](#player-subtitle-priority), [subtitle styles](#player-subtitle-style) or [videos per row](#other-home-video-per-row). To use the desktop site instead, see [Force desktop YouTube](#other-force-desktop).

<a name="settings-navigation"></a>

### Switch pages and resume where you left off

Default: `Remember the last subpage and scroll position automatically` | Version: `v3.0.0 (2026-12-13)`

Choose a category at the top, then select a feature on the left. In Insights, the tabs run horizontally below the video information. When you return to a page, the panel tries to restore your previous scroll position so you can continue adjusting settings.

<a name="settings-preview"></a>

### Preview changes

Default: `Expanded` | Version: `v3.0.0 (2026-12-13)`

Some settings include a preview so you can compare the effects of turning options on and off. Videos, comments, and translations are examples only. Where the preview prompts you to click or drag, doing so changes the corresponding settings directly.

Larger previews shrink as you scroll down. Click “Collapse” to make more room or “Expand” to restore the preview. This choice applies across pages. Collapsing the preview leaves the feature enabled.

<a name="settings-window"></a>

### Open in new window

Default: `Open manually in supported browsers` | Version: `v3.0.0 (2026-12-13)`

To adjust settings while watching a video, click “Open in new window” in the upper right of the panel. Settings open in a separate 800 × 600 window and the popup closes. Click the extension icon again to return to that window. Regular and private browsing each use a separate settings window.

<a name="player"></a>

# Player

These features enhance the viewing experience on video watch pages and mainly affect the YouTube player and the video watch page.

Dependent settings are grouped below their main switch. Turning off quality locking, speed controls, the mini player, the progress bar, or corner video time grays out the related options without clearing their saved values. Turning off network speed display similarly disables its unit and traffic options.

<a name="player-quality"></a>

## Playback

<a name="player-quality-auto-switch"></a>

### Automatically Switch Video Quality

Default: `Off; target quality 1080p` | Version: `v1.0.1 (2025-06-09)`

After enabling this, the extension will try to switch the video quality to your selected resolution every time you enter or switch videos.

Suitable use cases:

- You want every video to use a fixed resolution as much as possible.
- You do not want to open YouTube's settings menu each time to adjust quality manually.
- Your network is stable and you want to prioritize 1080p, 1440p, 4K, or higher quality.

Configurable options:

- Switch: controls whether video quality is switched automatically.
- Target quality: you can select 8K, 4K, 1440p, 1080p, 720p, 480p, 360p, 240p, or 144p.

Notes:

- If the current video does not provide your selected quality, the extension will automatically fall back to the highest available quality below that selection.
- This feature only affects video watch pages.
- The qualities available from YouTube itself depend on the video source, device, network, and account status.

<a name="player-speed-button"></a>

<a name="player-speed-button-save"></a>

### Remember Playback Speed

Default: `YouTube on, YT Music off, per-channel memory on` | Version: `v1.0.1 (2025-06-09)`

The extension remembers speeds set with YouTube’s playback menu or keyboard shortcuts, as well as its own buttons, slider, and mouse wheel controls. It restores the saved speed on later videos.

Suitable use cases:

- You usually watch most videos at the same speed.
- You want to use different speeds for different channels.
- You often switch between study, entertainment, and music channels.

Configurable options:

- Under “Remember playback speed”, choose YouTube, YT Music, or both. Each site remembers its own speed. YT Music applies the saved speed when its speed controls are enabled.
- “Remember playback speed per channel” is an independent setting for YouTube only.

Notes:

- When both global memory and per-channel memory are enabled, per-channel memory has priority; restoring global memory does not automatically overwrite the current channel's per-channel memory.
- You can hide the extension’s speed buttons and still save speeds through YouTube’s controls.
- Dragging the speed slider saves the speed when you release the mouse; adjusting with the mouse wheel saves after a short pause or when leaving the page.
- On desktop watch pages, the channel must be identified before a saved speed can be restored. On Shorts and mobile, global speed memory can still apply if the channel is unknown.
- Under General → Configuration, you can export saved YouTube speeds with your settings. YouTube Music stores its own speed on the site and it is not included in the export.
- If saving memory fails (for example, because browser sync storage capacity or write limits were reached), a dismissible error notice appears at the bottom-right corner of the YouTube page; if this persists, export your settings as a backup first.

On regular videos and Shorts, holding to speed up temporarily leaves the saved speed unchanged. Channel-specific speed and caption settings follow the channel across both types of video.

<a name="player-speed-button-music"></a>

### Start Music Videos at 1×

Default: `Off` | Version: `v2.0.0 (2026-09-14)`

When a video loads and YouTube identifies its category as music, this option starts playback at 1× instead of restoring a saved global or channel speed. It also works when speed memory is turned off.

This is useful when you watch other videos at a faster speed but want music to start at its original tempo.

Notes:

- You can still change the speed manually afterward; this option does not keep forcing 1× during playback.
- Starting at 1× does not overwrite saved speeds. Later changes made with the extension's speed controls still follow your enabled speed memory options.
- Detection uses the video's category. A video that contains music but is not categorized as music may not be recognized.

<a name="player-other"></a>

<a name="player-other-nonstop"></a>

### Disable Automatic Video Pause

Default: `Off` | Version: `v1.1.5 (2026-04-11)`

After enabling this, the extension will try to prevent YouTube's automatic pause prompt after long playback and automatically handle dialogs such as "Video paused. Continue playing?" when detected.

Suitable use cases:

- You play music, podcasts, livestream replays, or study videos for a long time.
- You do not want YouTube to pause because there has been no operation for a long time.

Notes:

- This feature only targets YouTube automatic pause behavior.
- If a video stops because the user paused it manually, because of network issues, or because of page restrictions, the extension does not guarantee continued playback.

<a name="player-volume-balance"></a>

### Volume normalization

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Reduce volume differences between videos. The extension uses the video’s loudness data first. If neither loudness data nor a cached result is available, it downloads the full audio track for analysis. This uses extra data.

<a name="player-mobile-controls"></a>

### Mobile player controls

Default: `Video volume on, volume memory off` | Version: `v3.3.0 (2026-12-28)`

On `m.youtube.com`, the standalone toolbar sits between the video and its title. It uses the same buttons, order and playback speeds as the desktop toolbar. In Shorts, tap a collapsed group to expand it.

When the controls don't fit on one row, swipe sideways through the first row and tap the speed icon to show or hide a second row of speed and pitch controls. In-page fullscreen leaves room for the toolbar as it expands or collapses.

On narrow screens in portrait mode, scroll to the top of the page. Drag the handle above the toolbar down with your finger or mouse and release to enter fullscreen. This also works during muted autoplay and keeps the video muted.

Under **Player → Playback options → Mobile devices**, video volume is on by default and volume memory is off. The slider changes the current video's volume from 0% to 100% without changing device volume. The mobile site has no volume booster. When the browser locks media volume, the extension hides the control.

<a name="player-music-controls"></a>

### YouTube Music playback controls

Default: `All YouTube Music controls and memory options off` | Version: `v3.2.0 (2026-12-21)`

Select YT Music under Player → Speed controls → Show speed controls, then enable the pitch button if desired. Both sites share the speed list, slider and wheel step. To show the booster button, select YT Music under Player → Extension features → Show volume booster button. Right-click an extension button in the Music player bar to open its settings.

To remember playback speed, select YT Music under Player → Playback → Remember playback speed.

Under Player → Playback → YT Music, you can enable wheel adjustment and volume memory. Scrolling over the volume control changes the volume by five percentage points per step. YouTube uses its own volume controls and memory.

Under Player → Playback → Other, you can disable confirmation when closing YT Music. Configure gain memory under Player → Extension features → Volume booster.

For translated lyrics, turn on Translate → Watch page → Translate lyrics. Open Insights to view track details or export lyrics.

<a name="player-ui"></a>

## Video display

Open “Video display” under “UI”. Use the tabs below the preview to switch between the progress bar, video time, network speed, end screen, and video zoom.

On the mobile site, simplified settings show only the progress bar, time and network speed.

<a name="player-ui-progress-bar"></a>

### Progress Bar Below the Video

Default: `On; height 2px` | Version: `v1.0.8 (2025-11-14)`

A thin bar at the bottom of the video lets you see playback progress without bringing up the controls.

Suitable use cases:

- You want to see playback progress without showing the full control bar.
- You want to reduce obstruction from YouTube's native progress bar and control bar.

Configurable options:

- Whether to show the progress bar.
- Progress bar height, supporting 1 to 20 pixels.

Notes:

- On desktop the bar appears when the controls hide. On mobile it stays visible throughout regular videos. It is hidden on live streams.
- Live videos do not show this progress bar.

<a name="player-ui-time-tag"></a>

### Corner Video Time

Default: `On; font size 12; bottom-left; margin 5px` | Version: `v1.0.8 (2025-11-14)`

Show the current time and total duration in a corner of the video.

Suitable use cases:

- You want to know where playback is at any time without opening the full control bar.
- You need a more obvious time indicator when watching long videos.

With video time enabled, drag the time label in the preview to adjust its position and distance from the edge.

Configurable options:

- Whether to show video time.
- Font size, supporting 8 to 48.
- Offset from the edge, supporting 0 to 200 pixels.
- Display position: bottom-left, bottom-right, top-left, or top-right.

Notes:

- On desktop the time appears when the controls hide. On mobile it stays visible.
- Live videos usually only show the current playback time.

<a name="player-ui-network-speed"></a>

### Real-Time Network Speed

Default: `Off, MB/s selected, page traffic total off` | Version: `v2.0.0 (2026-09-14)`

Shows the current player transfer speed so you can tell when the video is loading data. These settings are under Player → UI.

Configurable options:

- On desktop, turn it off, show it in the controls, or show it in both the controls and the lower right corner. On mobile, the speed appears at the top right of the video.
- Rate unit: always show MB/s, or switch automatically between KB/s and MB/s.
- Track page traffic: adds an estimated cumulative transfer total beside the speed. The total resets when you change videos, navigate to another page, or restart tracking.

Notes:

- The figures reflect traffic reported by the player, not all traffic from the browser or device. They are approximate and can fall to zero when playback uses buffered data.
- Turning the display off grays out the unit and traffic options without clearing their saved choices.

<a name="player-ui-ending-overlay"></a>

### Translucent End-Screen Recommendations

Default: `On` | Version: `v1.0.0 (2025-05-19)`

After enabling this, recommended videos, author entries, and other elements overlaid on the video at the end will become translucent to reduce obstruction.

Suitable use cases:

- End-screen recommendation cards often block the video image.
- You want to see the last few seconds of the video clearly.

Notes:

- When the mouse hovers over these recommendation elements, they return to normal display for easy clicking.
- This feature only affects end-screen overlay elements in the player.

<a name="player-video-zoom"></a>

<a name="player-video-zoom-wheel"></a>

### Zoom the Video with the Mouse Wheel

Default: `Off` | Version: `v1.1.8 (2026-07-03)`

After enabling this, you can scroll the mouse wheel over the video image to zoom in or out. After zooming in, you can drag the image to move the viewing area.

Suitable use cases:

- The video contains small text, fine details, or distant content that you need to see clearly.
- You want to zoom into a local area of a landscape video.
- You need to temporarily inspect details while watching teaching videos, screen recordings, or monitoring footage.

Usage:

- Move the mouse to the middle area of the video image and scroll up to zoom in.
- After zooming in, scroll down to zoom out until the original size is restored.
- After zooming in, hold the left mouse button and drag to move the image.
- In the scrolling mini player, dragging moves the entire floating player instead of panning the zoomed image.

Notes:

- The maximum zoom is 4x.
- Video zoom will not trigger when the mouse is over player buttons, the control bar, links, input boxes, or similar areas.
- When the video is at its original size, only the area in the center of the video where the zoom hint appears captures the mouse wheel; the rest of the page can still scroll normally.
- Turning this toggle off or switching videos automatically restores the original video size.
- This feature only affects the current video image and does not change the video source file.

<a name="player-mini-player"></a>

## Mini-player

<a name="player-mini-player-scroll"></a>

### Float the Video While Scrolling

Default: `On, 480×270, bottom-right, 16px margin, 48px trigger distance` | Version: `v1.1.7 (2026-06-12)`

After enabling this, when you scroll down and leave the player on a video watch page, the current video becomes a floating mini player, making it easier to browse comments or recommendations while watching.

Suitable use cases:

- You want to browse the comment area while watching a video.
- You want to scroll down the watch page without letting the video leave your view.
- You need to look for information while watching a long video.

Configurable options:

- Show the “Return to main player” button (on by default). Click the arrow in the top-right corner to scroll back to the video without changing playback.
- Size: you can select 360×203, 420×236, 480×270, 560×315, 640×360, or 720×405. Custom dimensions set by dragging also appear here.
- Position: you can select bottom-right, bottom-center, bottom-left, top-right, top-center, or top-left.
- Screen margin: set horizontal X and vertical Y distances separately, in pixels, measured from the edges of the page's visible area at the selected corner. Centered positions remain horizontally centered.
- Activate after scrolling past the player: set how many pixels past the original player to scroll before entering mini player mode, from 0 to 400 pixels.

In the settings preview, replay the scrolling example, drag the mini-player to move it, or drag a corner to resize it. Your changes are saved once you stop dragging.

On the watch page

- Hold and drag an unobstructed area of the video to move the entire mini player. Player buttons, menus, and the control bar retain their own interactions.
- Drag any of the four corners to resize while preserving the video's aspect ratio. The size is limited by the page's visible area, with a minimum width of 260 pixels when enough space is available.
- When you release the mouse, the corner is selected according to whether the player's center is in the top-left, top-right, bottom-left, or bottom-right region of the page's visible area, and the X and Y margins are saved. Resizing also saves the dimensions.
- Dragging only previews changes; settings are saved on release. Press Esc to cancel the current drag and restore the previous layout.

Notes:

- This feature only takes effect on normal video watch pages.
- It will not stay in floating mini player mode during full-screen playback, picture-in-picture playback, or after the video has ended.
- The mini player has a close button. After clicking it, floating will be disabled for the current scroll; when you scroll back near the player or switch videos, triggering will be allowed again.
- When the screen is too small, the actual display size is automatically reduced to avoid exceeding the screen.
- While floating, the extension's speed buttons, function button group, and corner video time, as well as YouTube's native progress bar, ad overlays, and end-screen recommendations, are hidden. If "Progress Bar Below the Video" is enabled, a compact progress bar still appears at the bottom of the mini player.
- When the actual display width is below 520 pixels, right-side native control buttons are hidden; below 420 pixels, only the play and mute buttons remain on the left, while subtitles remain visible. The control bar follows YouTube's automatic visibility behavior instead of staying visible while floating.
- Subtitles scale down with the player while retaining a readable font size of at least approximately 14 pixels, and long content wraps. Leaving mini player mode restores the original subtitle display without changing YouTube's subtitle font-size preference.

<a name="player-mini-return"></a>

### Return to the main player

Default: `Shown when floating playback is enabled` | Version: `v3.2.0 (2026-12-21)`

With floating playback enabled, click the return button on the mini player to go back to the main player on the page. You can hide this button separately.

<a name="player-function-buttons"></a>

## Extension features

Under “Function Buttons”, click an icon to add or remove that button. The preview shows the button layout. You can also click an extension button in the preview to remove it.

Drag buttons to reorder them on desktop. On narrow screens, enter reorder mode and drag the left handles or tap ↑ and ↓. In-page fullscreen has a fixed position. Right-click a supported extension button to open its settings.

Show the booster button independently on YouTube and YouTube Music. Enabling either button reveals the shared preset and minimum volume settings.

<a name="player-function-buttons-below"></a>

### Show buttons below the player

Default: `Off on desktop, always separate on mobile` | Version: `v3.3.0 (2026-12-28)`

Turn on “Always show extension buttons below the player” to keep the function, speed, pitch and in-page fullscreen controls above the video title. They stay expanded when the player controls disappear. In fullscreen or in-page fullscreen, the buttons return to the player until you exit.

<a name="player-function-buttons-subtitle-panel"></a>

### Subtitle settings button

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Add this button to choose subtitle and translation languages while watching. On desktop you can also right-click YouTube’s own captions button to open the panel. See [primary and secondary subtitles](#player-subtitle-mode).

<a name="player-function-buttons-rotate"></a>

### Rotate Video Button

Default: `Off` | Version: `v1.0.9 (2025-11-22)`

After enabling this, a rotate button will appear in the player. Each click rotates the video image by 90 degrees.

Suitable use cases:

- The video was uploaded with the wrong orientation.
- You want to watch vertical content in landscape mode, or temporarily adjust the viewing orientation.

Notes:

- Rotation only affects the display effect on the current page and does not modify the video itself.
- When rotated by 90 or 270 degrees, the extension will try to scale the image to fit the player area.
- Turning this toggle off automatically resets the rotation angle to 0 degrees and restores the normal video orientation.

<a name="player-function-buttons-mirror"></a>

### Mirror Video Button

Default: `Off` | Version: `v1.0.9 (2025-11-22)`

After enabling this, a mirror button will appear in the player. Clicking it flips the video image horizontally, and clicking again restores it.

Suitable use cases:

- When following dance, fitness, or instrument movements, you want left and right to better match your own perspective.
- You want to temporarily restore the direction of a video that was uploaded mirrored.

Notes:

- Mirroring only affects the display effect and does not change the video file.
- Mirroring can be used together with rotation.
- Turning this toggle off automatically cancels the current horizontal flip and restores the normal video image.

<a name="player-function-buttons-screenshot"></a>

### Video Screenshot Button

Default: `Off` | Version: `v1.1.8 (2026-07-03)`

After enabling this, a screenshot button will appear in the player. Clicking it captures the current video frame and opens the image in a new window.

Suitable use cases:

- You want to save a frame from a video.
- You want to take notes, record tutorial steps, or save visual references.

Usage:

- After clicking the screenshot button, the extension opens a new window showing the screenshot.
- In the screenshot window, press Ctrl+S to save the image.

Notes:

- Browser popup blocking may prevent the screenshot window from opening.
- If the current video frame is not ready yet, the screenshot may fail.
- The screenshot filename will try to use the video title and current playback time.

<a name="player-function-buttons-in-page-fullscreen"></a>

### In-Page Fullscreen Button

Default: `Off` | Version: `v2.0.0 (2026-09-14)`

Shows an additional button beside YouTube's fullscreen button on normal video watch pages. Click it to fill the browser page with the video while keeping the browser tabs and toolbar available; click the button again or press Esc to leave this view.

This is useful when you want a larger video without entering system fullscreen. Changing pages or turning off this setting also exits in-page fullscreen.

Entering in-page fullscreen also switches to theater mode. Pressing Esc, clicking the button again, or turning off the setting returns to the normal layout, even if theater mode was already active before entering; the previous theater mode is not retained.

<a name="player-function-buttons-collapse"></a>

### Collapse function buttons

Default: `Collapse automatically` | Version: `v2.0.0 (2026-09-14)`

To save space on the control bar, you can group rotation, mirroring, screenshots, and volume boost. Automatic mode collapses the group only when space runs out. You can also choose to always or never collapse it. When collapsed, only the first visible button remains. Hover to expand the group. On a touchscreen, tap once to expand, then tap a button to use it and collapse the group. Tap elsewhere to dismiss it. In-page fullscreen appears separately. Configure speed buttons under “Speed controls”.

<a name="player-volume-booster"></a>

<a name="player-volume-booster-gain"></a>

### Add Real Volume Gain in the Player

Default: `Control hidden, boost off, gain set to 2×` | Version: `v1.1.7 (2026-06-12)`

After enabling this, the extension can raise the sound above YouTube's built-in 100% volume and show a volume booster button in the player.

Suitable use cases:

- The video's own audio is too quiet.
- System volume is already high, but YouTube is still not loud enough.
- You want to adjust volume gain quickly in the player.

Configurable options:

- Open “Show volume booster button” and select YouTube, YT Music, or both. Clear both selections to hide the button. The volume booster tile in the button grid controls YouTube only.
- “Remember gain” defaults to off. Each selected site stores its last gain locally. Adjustments leave the preset unchanged.
- Choose a preset boost level from 1.25× to 5×. Allow volume reduction to also choose 0.25×, 0.5× or 0.75×.

Usage:

- Click the player’s booster button to turn boosting on or off. YouTube remembers the on/off state. Turning boosting back on applies the remembered gain if available, or the preset otherwise.
- Scroll over the button or use the increase and decrease shortcuts to adjust the volume by 0.25× per step. Reaching 1× turns boosting off.
- With gain memory off, YouTube keeps adjustments between videos in the same tab and restores the saved on/off state and preset on reload. YT Music turns boosting off when the track changes.
- Assign a shortcut to “Restore preset volume boost” to apply the preset even when boosting is off.

Notes:

- Excessive sound boost may cause clipping, noise, or worse audio quality.
- Some browsers may require the user to interact with the page before volume boosting can actually start working.
- YouTube supports all four booster shortcuts even with its button hidden. YouTube Music requires its booster button to be enabled. Restoring the preset also updates the current site’s remembered level when gain memory is on.

<a name="player-volume-reduction"></a>

### Allow volume reduction

Default: `Off` | Version: `v3.1.0 (2026-12-14)`

Turn this on under Player → Extension features. The inactive boost button shows 1.0×. Scroll down over the button to reduce the volume below its original level, down to 0.25×.

<a name="player-button-display"></a>

## Built-in buttons

<a name="player-button-display-native"></a>

### Control Native Player Button Display

Default: `All buttons set to automatic` | Version: `v1.0.0 (2025-05-19)`

This feature controls the display mode of some native buttons in the YouTube player, making the player control bar cleaner.

Suitable use cases:

- You do not use certain native YouTube buttons and want to reduce distractions.
- You want to force-show certain buttons that YouTube hides.
- You want the player control bar to better match your personal habits.

Configurable buttons:

- Autoplay button.
- Subtitles button.
- Settings button.
- Mini player button.
- Picture-in-picture button.
- Theater mode button.
- Play on TV button.
- Full screen button.

Under Function Buttons, select Built-in buttons. Click an icon in the preview or its tile to cycle through these modes.

- Default lets YouTube decide when to show the button.
- Force enable tries to keep the button visible.
- Force disable hides the button.

Simplified mobile settings list only autoplay, captions, settings and fullscreen. Each can use the default behavior or be hidden.

Notes:

- Showing a button cannot make an unavailable feature work. For example, showing the subtitles button does not add captions to a video without a subtitle track.
- If YouTube's page structure changes, display control for individual buttons may temporarily stop working.

<a name="player-speed-controls"></a>

## Speed controls

<a name="player-speed-button-show"></a>

### Show Speed Buttons and Speed Slider

Default: `Off. When enabled, the presets are 0.5×, 1×, 1.5× and 2×. Buttons collapse automatically. The slider is on and the wheel follows the presets. Custom step 0.25×` | Version: `v1.0.0 (2025-05-19)`

After enabling this, custom speed buttons will appear in the player control bar. You can click the buttons directly to change playback speed without opening YouTube's original settings menu.

Suitable use cases:

- You often switch between fixed speeds such as 1.5x and 2x.
- You need to adjust speed quickly when watching tutorials, livestream replays, or long videos.
- You want to place frequently used speeds directly on the player.

Configurable options:

- Open “Show speed controls” and select YouTube, YT Music, or both. Enable either site to edit the shared speed list. You can select the pitch button only for sites with speed controls enabled.
- Choose a speed from the “＋ Add” menu to add its button. The menu lists only speeds you haven’t added yet. To remove a speed, hover over it in the settings list and click the remove button in the upper right. The preview is read-only.
- Collapse speed buttons: choose never, always, or automatically when the player control bar runs out of space. When collapsed, only the active speed button is shown; hovering over it or dragging the slider expands all buttons automatically. On a touchscreen, tap once to expand, then tap a speed to select it and collapse the group. Tap elsewhere to dismiss it.
- Enable speed slider: after enabling this, you can hold and drag left or right on the speed area to adjust speed continuously.
- Mouse wheel step: wheel speed adjustment can follow the enabled speed buttons, or use 0.0625, 0.125, 0.25, 0.5, 1, or a custom step.

Notes:

- Dragging and wheel adjustment require “Show speed controls” for the site, “Enable speed slider” and at least two speeds.
- Once these conditions are met, place the mouse over the speed area and scroll the wheel to adjust playback speed.
- Dragging and mouse wheel adjustment are limited to the lowest and highest enabled button speeds. Custom mouse wheel steps cannot exceed this range either. For example, with only 1x, 1.5x, and 2x enabled, adjustment is limited to 1x through 2x.
- Set the custom wheel step from 0.0001 to 10. Smaller steps slow down adjustments, while larger steps cause bigger jumps in speed.

<a name="player-speed-pitch"></a>

### Let pitch follow playback speed

Default: `Button shown when speed controls are enabled, automatic mode for music off` | Version: `v3.2.0 (2026-12-21)`

Use the pitch button next to the speed controls to raise or lower pitch with playback speed. The choice can be remembered per channel. Enable automatic mode to apply the effect to music videos.

<a name="player-subtitle"></a>

## Subtitles

<a name="player-subtitle-save-status"></a>

### Remember Subtitle Enabled State

Default: `On; remember by channel on` | Version: `v1.0.4 (2025-08-31)`

After enabling this, the extension will record whether you turned subtitles on and try to restore the subtitle state in later videos.

Suitable use cases:

- You often watch foreign-language videos and want subtitles to stay enabled by default.
- Some channels need subtitles while others do not.
- You do not want to manually turn subtitles on or off for every video.

Configurable options:

- Remember subtitle enabled state: records the global subtitle state.
- Remember subtitle enabled state separately for each channel: records subtitle state by channel.

Notes:

- Global and per-channel memory can be enabled independently. When both are enabled, the current channel's memory takes priority, with global memory used as a fallback.
- Clicking the player's subtitle button, turning subtitles on or off in the player settings, or successfully toggling subtitles with YouTube's C key records the new state. Automatic restoration does not overwrite remembered manual choices.
- If a video has no subtitles, the extension cannot force-generate YouTube subtitles.
- Per-channel memory requires the extension to identify the channel that owns the current video.
- If saving memory fails (for example, because browser sync storage capacity or write limits were reached), a dismissible error notice appears at the bottom-right corner of the YouTube page; if this persists, export your settings as a backup first.

<a name="player-subtitle-save-language"></a>

### Remember the Manually Selected Subtitle Language for Each Video

Default: `Off` | Version: `v2.0.3 (2026-10-14)`

In simple mode you can remember subtitles for each regular video. For example, you can prefer English for a channel but keep watching one episode with the Japanese track you last selected.

Notes:

- Choosing a track in the player menu or subtitle panel, or cycling tracks with a shortcut, saves your choice. Automatic selection, restoration and toggling captions do not overwrite it.
- Authored and auto-generated subtitles are distinguished. If you manually choose YouTube's auto-translate option, the target language is also remembered.
- On your next visit, the language is restored only if subtitles are already on. Restoring a language will not turn subtitles on; their on/off state remains controlled by YouTube and "Remember subtitle on/off status".
- The video's remembered language takes priority over "Preferred subtitle languages" below. If the original subtitles or translation target are no longer available, the priority list is tried instead.
- These per-video memories are stored only in the extension's local storage in the current browser, without browser cloud sync. To migrate them, check "Also export memory" when exporting settings.
- Turning this option off stops recording and restoring languages but does not delete existing memories.
- If saving memory fails, a dismissible error notice appears at the bottom-right corner of the YouTube page.

<a name="player-subtitle-priority"></a>

### Preferred Subtitle Languages

Default: `Empty list` | Version: `v2.0.3 (2026-10-14)`

Set the order in which subtitle languages are selected on normal video watch pages. For example, after adding Chinese, English, and Japanese in that order, the extension first looks for Chinese subtitles, then English if Chinese is unavailable, and finally Japanese.

Configurable options:

- Add language: choose a language from the drop-down list. Names are displayed as "name in the current interface language (native name)", for example, "English (English)". Base languages and their regional variants appear in the same group.
- Subtitle type: each language offers separate choices for authored subtitles and subtitles marked "Auto-generated". Both can be added and ordered independently. "Auto-generated" means subtitles recognized from speech by YouTube, not subtitles translated from another language.
- Drag the handle on the left, or focus it and press ↑ or ↓. The first match wins.
- Remove language: click the remove button on the right of an entry to stop automatically selecting it.

Notes:

- Search the built-in language list. With a video open, the picker also includes tracks from that video and translation languages when available. A listed language may not be available for every video.
- Selecting a base language tries that language and its regional variants; selecting a specific variant narrows the match. Authored and auto-generated subtitles are not interchangeable and must be added separately.
- Priorities apply only when captions are on. Simple mode selects original tracks. Advanced mode can also request automatic translations.
- If the current video has a usable remembered manual language choice, that memory is restored first. The priority list is used only when no usable memory exists.
- If no subtitles match, YouTube's existing selection is retained. After you manually change subtitles in the current video, the extension will not override the choice with the priority list.
- In simple mode, set the source and translation languages separately.

<a name="player-subtitle-mode"></a>

### Choose primary and secondary subtitles

Default: `Simple mode, prefer the video’s own tracks` | Version: `v3.2.0 (2026-12-21)`

In simple mode, choose an original track and optionally turn on [subtitle translation](#translate-subtitle-enable). In advanced mode, set separate priorities for the primary and secondary lines, using original or automatically translated tracks. Swap the lines in the subtitle panel. A manual choice in advanced mode can change the priority order for future videos.

Advanced mode starts with only the primary track. Enable secondary subtitles to see the second list. For example, choose English as the primary language and Chinese as the secondary language, then add automatic translation as a fallback.

<a name="player-subtitle-style"></a>

### Subtitle styling

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Choose a preset or adjust the font, size, colors, background, outline and shadow. Secondary subtitles can inherit the primary style or use their own. Regular captions keep this style after you drag them or change player settings. Your browser may ask for permission to list local fonts.

<a name="translate-subtitle"></a>

<a name="translate-subtitle-enable"></a>

### Enable Subtitle Translation

Default: `Off, bilingual mode preselected` | Version: `v1.1.3 (2025-12-03)`

Turn this on in simple mode under Player → Subtitles to translate captions as YouTube loads them and show the translation in the player.

Suitable use cases:

- You need subtitle translation when watching foreign-language videos.
- You want to keep the original subtitles while also seeing the translation.
- You want to directly replace subtitles with the target language.

Configurable options:

- Enable subtitle translation: controls whether video subtitles are translated.
- Translation mode: you can select "Bilingual translation" or "Show translation only".
- Target language defaults to the global translation setting. You can also choose a separate language for subtitles.
- Prefer the video’s own subtitles is on by default. The player uses an existing track in the target language when available and falls back to automatic translation.

Translation mode descriptions:

- Bilingual translation: shows both the translation and the original text in the subtitles.
- Show translation only: only shows the translated content.

Notes:

- This feature requires the video itself to have available subtitles, and supports regular subtitles, auto-generated subtitles, and styled/positioned subtitles.
- Simple mode skips the target language and languages on your exclusion list. Advanced mode follows the preferences for each line.
- If subtitle content is too long or the translation service fails, the extension keeps the original subtitles.
- Subtitle translation is a feature that adjusts page loading content. If the page behaves abnormally, you can first disable this feature for troubleshooting.

<a name="translate"></a>

# Translation

These features are used to translate video list titles, watch page text, subtitles, and comments. All translation features use online translation services, so network access is required.

<a name="translate-settings"></a>

## Languages

<a name="translate-settings-target-language"></a>

### Translation Target Language

Default: `Follow YouTube language` | Version: `v1.0.9 (2025-11-22)`

Set the translation language for video lists, watch page text, comments and YouTube Music lyrics. In simple mode, subtitles follow this setting unless you [choose a separate target language](#translate-subtitle-enable).

Configurable options:

- Follow YouTube language: automatically use the current YouTube page language.
- Specify language: choose a fixed target language from the list.

Notes:

- If the source language and target language are the same, some translation features will skip automatic translation.
- After changing the target language, previously displayed old translation content may require refreshing the page or reloading comments before it updates.

<a name="translate-settings-never-translate"></a>

### Skip automatic translation

Default: `Empty list` | Version: `v1.1.2 (2025-11-26)`

Choose languages to skip when automatically translating video titles, descriptions, summaries, comments, YouTube Music lyrics and subtitles in simple mode.

Suitable use cases:

- You can read certain languages directly and do not want them to be translated automatically.
- You want to avoid translated text repeatedly appearing for Chinese, English, or other familiar languages.

Click “Add language”, then search for and select a language to skip. To resume automatic translation, click the remove button next to that language.

Notes:

- Language detection ignores regional differences within the same language. For example, after selecting English, content in other regional varieties of English is also skipped.
- For comments in an excluded language that differs from the target language, a manual translation action is retained only when both "Translate comment content" and "Show a manual translation button for comments that do not need automatic translation" are enabled and a translation different from the original is available.
- For excluded languages, video lists, watch page text, lyrics and simple-mode subtitles keep the original text. Advanced subtitles use the priority lists for each track.

<a name="translate-global"></a>

## Video lists

<a name="translate-global-video-list-title"></a>

### Translate Video List Titles

Default: `Off` | Version: `v1.2.1 (2026-07-21)`

After enabling this, the extension displays translations below the original titles in video lists, allowing you to understand video content directly while browsing without first opening the watch page.

Suitable use cases:

- You browse foreign-language home pages, search results, or recommendation lists.
- You view Shorts titles and player end-screen recommendations and want to see translations at the same time.
- You want to keep the original titles so you can compare them with the translations.

Scope:

- The YouTube home page, search results, watch-page recommendation lists, and other areas that use video cards.
- The playlist sidebar on watch pages.
- Shorts video cards.
- Recommended videos displayed at the end of the player.

Notes:

- This feature does not depend on the subtitle translation or comment translation options.
- Translations use the "Translation Target Language" setting. When "Follow YouTube language" is selected, the current YouTube page language is used.
- Original titles are retained, while translations appear below them with a dashed underline to distinguish them.
- If a title is already in the target language, the translation is identical to the original, or translation fails, the extension does not display a duplicate translation.

<a name="translate-watch"></a>

## Watch page

<a name="translate-watch-video-title"></a>

### Translate Watch Page Video Title

Default: `Off` | Version: `v1.2.1 (2026-07-21)`

After enabling this, regular video watch pages display a title translation below the original title while retaining the original title.

Suitable use cases:

- You want to quickly understand the title when watching a foreign-language video.
- You need to compare the original title with the translation to avoid losing the original context by viewing only the translation.

Notes:

- This feature only applies to regular video watch pages.
- Translations use the "Translation Target Language" setting and do not depend on the description, summary, subtitle, or comment translation options.
- If the title is already in the target language, the translation is identical to the original, or translation fails, the page retains the original title.

<a name="translate-watch-video-description"></a>

### Translate Video Description

Default: `Off` | Version: `v1.2.1 (2026-07-21)`

After enabling this, regular video watch pages display a translated description near the original description. The corresponding translation remains visible whether the description is collapsed or expanded.

Suitable use cases:

- You read content descriptions, chapter information, or supplementary material for foreign-language videos.
- You want to retain the links, images, and formatting in the original description while reading the translation.

Notes:

- This feature only applies to regular video watch pages.
- Translations use the "Translation Target Language" setting and do not depend on the title, summary, subtitle, or comment translation options.
- The original description is retained, while the translation appears in an area with a dashed border. Links, images, and other content that cannot be translated directly remain unchanged.
- If the description contains no translatable text or translation fails, the page retains the original description.

<a name="translate-watch-video-summary"></a>

### Translate Video Summary

Default: `Off` | Version: `v1.2.1 (2026-07-21)`

After enabling this, if YouTube provides a video summary on a regular video watch page, the extension displays a translated summary near the original summary. The appropriate translation is shown whether the summary is collapsed or expanded.

Suitable use cases:

- You want to understand the general content of a foreign-language video through its summary first.
- YouTube displays a summary, but the summary language is difficult for you to read.

Notes:

- This feature only applies to regular video watch pages where YouTube provides a summary.
- The extension only translates existing summaries and does not automatically generate summaries for videos without one.
- Translations use the "Translation Target Language" setting and do not depend on the title, description, subtitle, or comment translation options.
- If the summary is already in the target language, the translation is identical to the original, or translation fails, the page retains the original summary.

<a name="translate-watch-lyrics"></a>

### Translate YouTube Music lyrics

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Turn on **Translate lyrics** under Translation → Watch page, play a song and open Lyrics. Translations appear below each original line. To copy or download the lyrics, open [Insights → Lyrics](#insights-lyrics).

If at least half the lines with a detected language are in the target language or an excluded language, the original lyrics stay visible. Select **Translate lyrics** to show an available translation or to retry a failed request.

<a name="translate-comment"></a>

## Comments

<a name="translate-comment-content"></a>

### Translate Comment Content

Default: `Off` | Version: `v1.0.0 (2025-05-19)`

After enabling this, the extension automatically translates comments in the comment area and displays the translation near the original comment.

Suitable use cases:

- You browse multilingual comment areas.
- You want to quickly understand comments when watching overseas videos.
- You do not want to click YouTube's native translate button one by one.

Configurable options:

- Translate comment content: controls whether comments are translated automatically.
- Show a manual translation button for comments that do not need automatic translation: keeps a manual translation action for comments excluded from automatic translation, subject to the conditions described below.
- Translation target language: determines which language comments are translated into.
- “Skip automatic translation” lets you exclude languages you already understand.

Notes:

- Blank comments and comments containing only numbers or punctuation are skipped. Comments in the target language do not show the extension's manual translation button either.
- Translations preserve emoji, images, links, and text styling from the original comment wherever possible; video timestamp links in the translation remain clickable and jump to the corresponding time.
- After comment sorting, loading more comments, or YouTube dynamically refreshing the comment area, the extension continues processing newly appearing comments.
- If the translation service is unavailable, comments remain unchanged.

<a name="translate-comment-line-by-line"></a>

### Show Translation Line by Line Below the Original Text

Default: `On` | Version: `v1.1.7 (2026-06-12)`

After enabling this, for comments containing multiple lines, the extension tries to place each translated line below the corresponding original line instead of stacking the whole translated paragraph at the end of the comment.

Suitable use cases:

- Translating lyrics, segmented explanations, long comments, or multi-line timelines.
- You want to read the original text and translation line by line.

Notes:

- This feature depends on "Translate comment content" being enabled.
- Line-by-line display is only obvious when the comment itself contains line breaks; normal single-line comments still show translation in the normal way.

<a name="translate-comment-manual-button"></a>

### Show a Manual Translation Button for Comments That Do Not Need Automatic Translation

Default: `On` | Version: `v1.2.2 (2026-07-25)`

When enabled, a manual translation button appears beside comments in a language listed under “Skip automatic translation” if it differs from the target language and the translation service returns text different from the original. Click the button to see the translation.

This is useful when you can usually read a language directly but occasionally need to view a translation of an individual comment.

Notes:

- This feature depends on "Translate comment content" being enabled.
- Comments in the target language do not show this button. Blank comments and comments containing only numbers or punctuation are skipped, and the button is also absent when the translation is identical to the original.
- When disabled, excluded comments show neither an automatic translation nor the manual translation button; comments that need normal translation continue to be translated automatically.

<a name="other"></a>

# Other

These features are used to adjust YouTube page layout, comment display, ad distractions, Shorts, branding, old layouts, and custom styles.

<a name="other-home"></a>

## Videos per row

<a name="other-home-video-per-row"></a>

### Lock the Number of Recommended Videos per Row on the Home Page

Default: `Off on both sites, 4 per row on desktop and 2 on mobile` | Version: `v1.0.0 (2025-05-19)`

Desktop and mobile each have their own switch and row count. Leave the switch off to keep YouTube’s native layout on that site.

Suitable use cases:

- You want home page cards to be denser or looser.
- You do not like YouTube automatically adjusting the number per row based on window width.
- You want to show more videos on a large screen.

Configurable options:

- **PC** uses a fixed number of videos per row, initially 4.
- On **Mobile devices**, choose the maximum number of videos per row on `m.youtube.com`. The initial limit is 2. Narrow screens can show fewer videos.
- Drag the slider to choose a value from 1 to 15 and preview the layout.

Notes:

- This feature mainly affects the recommended video grid on the home page.
- When the page width is too narrow, YouTube's own layout may still affect the actual display.

<a name="other-comment"></a>

## Comments

<a name="other-comment-nickname"></a>

### Show Commenter Nicknames

Default: `On` | Version: `v1.0.0 (2025-05-19)`

After enabling this, the extension tries to display the commenter's channel name and show the original account name as auxiliary information.

Suitable use cases:

- You want to see a more complete channel display name for commenters.
- You are not used to only seeing YouTube account names or handles.

Notes:

- This feature needs to access the commenter's channel page to read the name, so loading speed depends on the network and YouTube page response.
- If channel information cannot be read, comment display stays unchanged from YouTube's original display.

<a name="other-comment-auto-more"></a>

### Automatically Expand Long Comments

Default: `On` | Version: `v1.0.0 (2025-05-19)`

After enabling this, long comments are automatically expanded, and the "Show more" and "Show less" buttons in comments are hidden.

Suitable use cases:

- You often read long comments or lyric comments.
- You do not want to repeatedly click "Show more".

Notes:

- This feature mainly affects the comment area.
- After enabling this, long comments are expanded by default, and the manual collapse entry is hidden.

<a name="other-comment-hide-music"></a>

### Hide the YouTube Music comments tab

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Turn on **Hide comments tab** under Other → Comments to remove the tab on YouTube Music. Comments under regular YouTube videos are unaffected.

<a name="other-filters"></a>

## Content filters

<a name="other-comment-blocked-users"></a>

### Hide Comments from Selected Users

Default: `Empty list` | Version: `v2.0.3 (2026-10-14)`

Under Other → Content filters, add a comment author rule and enter one handle starting with @ per line. Existing blocked handles are converted to rules automatically.

On mobile YouTube, filters also apply to video lists and comments. Open a video or comment menu to add a rule. Use [comment translation](#translate-comment) to read comments in your preferred language.

<a name="other-filter-rules"></a>

### Filter by keyword and channel

Default: `On, no rules` | Version: `v3.1.0 (2026-12-14)`

Choose a comment keyword, video title keyword or video channel and enter one rule per line. Keywords match the original text regardless of case. Use a full channel name or @handle when the page provides it.

Pause, edit or delete rules individually. Click the hidden comment notice to reveal a comment temporarily. This does not delete comments or block accounts.

You can also block an author or channel from a comment or video menu. Select Undo in the notice to reverse the action.

<a name="other-anti-ad"></a>

## Distraction Blocking

<a name="other-hide-app-banner"></a>

### Hide the app download banner in Safari

Default: `Off` | Version: `v3.3.0 (2026-12-28)`

On iPhone and iPad, turn on **Other → Distraction Blocking → Hide the app download banner** and reload the page. This is off by default. If YouTube is installed, Safari’s **Open** banner cannot be hidden.

<a name="other-anti-ad-image"></a>

### Block Image and Text Ads

Default: `Off` | Version: `v1.0.0 (2025-05-19)`

After enabling this, the extension hides image/text ads, ad slots, some Premium promotions, and page ad modules on YouTube pages.

Suitable use cases:

- You want to reduce ad distractions on the home page, watch page, and sidebar.
- You want the recommendation content area to be cleaner.

Notes:

- This is an experimental feature and is not guaranteed to block all ads.
- After YouTube's page structure changes, some ads may reappear.

<a name="other-anti-ad-merch"></a>

### Block Creator Product Recommendations

Default: `Off` | Version: `v1.0.0 (2025-05-19)`

After enabling this, the extension hides creator product recommendations, shopping recommendation shelves, ticket recommendations, and some product recommendation entries in the player.

Suitable use cases:

- You do not want to see merchandise shelves or shopping promotions on watch pages.
- You want to reduce commercial recommendations around videos.

Notes:

- This feature only hides related page elements and does not change the video content itself.
- After YouTube's page structure changes, individual product modules may temporarily fail to hide.

<a name="other-anti-ad-survey"></a>

### Hide video rating surveys

Default: `Off` | Version: `v3.2.1 (2026-12-23)`

Off by default. Hides the entire video rating survey row in the Home feed without hiding the surrounding recommendations.

<a name="other-anti-ad-playables"></a>

### Hide Playables on the Home page

Default: `Off` | Version: `v3.3.1 (2026-12-31)`

Hide the Playables shelf on the YouTube Home page on desktop and mobile. This setting is independent of display ad and Shorts blocking. Starting with 3.3.1, turn it on separately to keep hiding Playables.

<a name="other-anti-ad-ask-youtube"></a>

### Hide Ask YouTube

Turn this on in **Other → Distraction Blocking** to hide Ask YouTube in the search box, search filters, video actions, player shortcuts and video descriptions. This setting is off by default and leaves regular search available.

<a name="other-anti-ad-crisis-panel"></a>

### Hide You're not alone

Turn this on in **Other → Distraction Blocking** to hide the “You're not alone” panel and its support links below videos on desktop. This setting is off by default and leaves warnings shown before playback unchanged.

<a name="other-shorts"></a>

## Shorts

The three Shorts blocking options work independently.

<a name="other-shorts-controls"></a>

### Shorts controls and caption placement

Default: `Shared player settings, bottom captions off` | Version: `v3.1.0 (2026-12-14)`

On desktop Shorts, hover over the speed button to see your presets. Rotation, mirroring, screenshots, volume boost and shortcuts use the regular player settings. Turn off bottom captions in Other → Shorts to restore the original position.

<a name="other-shorts-home-search"></a>

### Block Shorts on the Home Page and in Search Results

Default: `Off` | Version: `v1.0.1 (2025-06-09)`

After enabling this, Shorts sections in home page recommendations are hidden, and Shorts sections in search results are hidden together.

Suitable use cases:

- You do not want to see Shorts recommendations on the home page.
- You only want to see normal video results when searching content.

Notes:

- This feature affects Shorts recommendation areas on the home page and search pages.
- It does not delete Shorts content on YouTube; it only hides the corresponding entries or sections.

<a name="other-shorts-watch"></a>

### Block Shorts Recommendations on Video Watch Pages

Default: `Off` | Version: `v1.0.1 (2025-06-09)`

After enabling this, Shorts recommendations in the video watch page sidebar, description area, or related recommendation area are hidden.

Suitable use cases:

- You do not want Shorts recommendations to interrupt you while watching normal videos.
- You want the watch page recommendation area to focus more on normal videos.

<a name="other-shorts-menu"></a>

### Block Shorts in the Sidebar

Default: `Off` | Version: `v1.0.1 (2025-06-09)`

After enabling this, Shorts entries in the YouTube sidebar, mini sidebar, and mobile web bottom navigation are hidden.

Suitable use cases:

- You do not use Shorts and want to reduce entry-point distractions.
- You want to avoid accidentally clicking Shorts.

Notes:

- This feature mainly hides entry points and does not affect directly opening Shorts links.
- Under different YouTube languages or layouts, individual entries may not be hidden.

<a name="other-rollback-player-layout"></a>

<a name="other-rollback"></a>

## Rollback

The four options work independently. The dates next to the switches identify different YouTube redesigns. Restoring the old description or recommendation list also resizes the player on two-column watch pages based on window height to help keep the title and channel avatar visible without scrolling. Results depend on window size, title length, and YouTube’s current layout.

<a name="other-rollback-description"></a>

### Restore the old video description

Default: `Off` | Version: `v3.0.0 (2026-12-13)`

If the description takes up space in the recommendations on the right, enable this option to hide the new side navigation and move the view count, publication date, and description back below the video.

<a name="other-rollback-compact-list"></a>

### Restore compact recommendations (small thumbnails)

Default: `Off` | Version: `v1.1.7 (2026-06-12)`

If the recommendation cards on the right of the watch page are too large, enable this to narrow the column and shrink thumbnails so more videos fit on screen.

<a name="other-rollback-title-font"></a>

### Restore the old title font

Default: `Off` | Version: `v3.0.0 (2026-12-13)`

Enable this if titles suddenly look narrow and bold. On pages that use YouTube Marquee, the watch page title, comment count, playlist titles, and home page section headings switch to Roboto immediately. Pages that do not use YouTube Marquee are unaffected.

<a name="other-rollback-sidebar"></a>

### Restore the classic sidebar

Default: `Off` | Version: `v3.2.0 (2026-12-21)`

Restore the classic sidebar and its collapsed navigation rail in the rollback settings. With the old description or compact recommendations enabled, you can also set a fixed gap below the player, initially 92 pixels.

<a name="other-experiments"></a>

## Experiment flags

<a name="other-experiments-flags"></a>

### Compare and adjust experiment flags

Default: `Follow YouTube, filtered by “Possible experiments”` | Version: `v3.0.0 (2026-12-13)`

To investigate why the same video looks different across accounts, compare the current page with a guest visit. “Possible experiments” lists flags originally enabled on this page but disabled or absent in the guest sample. Other filters include “Guest only”, “All differences”, “All flags”, and “Modified only”. Flags missing from the current page are read-only. Sign-in status, membership benefits, and the guest’s own experiment assignments can all cause differences.

When you open this panel, the extension requests the same video’s watch page without cookies, or the home page if you are elsewhere. Guest settings are cached in this tab for 30 minutes and fetched again if the video, language, region, or client version changes. Click “Refresh comparison” to update the comparison immediately without reloading the video or discarding pending edits.

On YouTube, open “Other → Experiment flags” to search the on/off flags supplied by the current page, player, and player client. Filter by source or click a flag name to copy it. The list can vary by account or page.

Default follows the original YouTube value shown in parentheses. Choose ON or OFF to override it. Apply and reload saves your choices for this site and reloads the current tab. Other tabs pick up the changes on their next load. Choices do not sync across devices.

Change a few flags at a time. Use Modified only to revert individual changes or Reset this page to reset flags available here, then apply. Saved flags missing from the page or no longer boolean are skipped and kept. Some experiments are controlled by the server.

<a name="other-appearance"></a>

## Appearance

<a name="other-appearance-premium-logo"></a>

### Disguise Premium Logo

Default: `Off` | Version: `v1.2.0 (2026-07-18)`

After enabling this, the regular YouTube logo in the upper-left corner is displayed as the YouTube Premium logo.

Suitable use cases:

- You prefer the YouTube Premium logo style.
- You want the page header to look like a Premium account.

Notes:

- This only changes the logo appearance. It does not activate YouTube Premium, change your account membership, or unlock any Premium benefits.
- After enabling or disabling this feature, the page prompts you to reload; you can choose to refresh the current page or all YouTube pages.
- If YouTube changes its page data structure, the logo may temporarily remain unchanged.

<a name="other-appearance-logo-country-code"></a>

### Modify Logo Country/Region Label

Default: `Empty` | Version: `v1.2.1 (2026-07-21)`

After you enter text, the label next to the YouTube logo that originally displays the country or region is replaced with your text. Clearing the field restores YouTube's default display.

Suitable use cases:

- You want to customize the brand label in the upper-left corner of the page.
- You want to replace the default country or region abbreviation with personalized text.

Configurable options:

- Country/region label: enter custom text, such as `Pirates`; leave it blank to make no changes.

Notes:

- This feature only changes the text displayed next to the logo. It does not change your account region, content region, language, currency, recommendations, or actual location.
- After modifying or clearing the text, the page prompts you to reload; you can choose to refresh the current page or all YouTube pages.
- This option can be used independently and does not depend on "Disguise Premium Logo"; both can also take effect at the same time.
- If YouTube changes its page layout, this label may temporarily be unavailable.

<a name="other-enhancements"></a>

## Enhancements

<a name="other-multi-save"></a>

### Save to multiple playlists

Default: `On` | Version: `v3.2.0 (2026-12-21)`

Click Save and select several playlists in the same dialog. Close the dialog when you are done.

On mobile YouTube, the save sheet stays open after each selection. Tap each playlist you want, then dismiss the sheet.

<a name="other-auto-skip-warning"></a>

### Automatically skip video warnings

Default: `Off` | Version: `v3.3.0 (2026-12-28)`

When enabled, YouTweak automatically clicks YouTube’s continue button on sensitive-content or viewer-discretion warning screens so playback starts without manual confirmation or a full page reload. Prompts that require signing in or cannot be dismissed directly are left untouched.

<a name="other-force-desktop"></a>

### Force desktop YouTube

Default: `Off` | Version: `v3.3.0 (2026-12-28)`

This experimental setting is off by default. Turn it on under Other → Enhancements → Mobile devices.

When you open `m.youtube.com` directly or YouTube redirects you there, the extension switches to `www.youtube.com` as the mobile page starts loading. This adds one navigation and sets `app=desktop` while removing `persist_app`. Your browser’s user agent, YT Music, and embedded players are unaffected.

Turning this off leaves existing tabs unchanged. Open a link without `app=desktop` to return to YouTube’s usual behavior.

<a name="other-shortcuts"></a>

## Shortcuts

The shortcut editor is hidden when the settings window is 560 pixels wide or narrower. On mobile YouTube, shortcuts for volume boost, zoom, the mini player and theater mode are unavailable. Clearing visible shortcuts preserves hidden bindings.

<a name="other-shortcuts-custom"></a>

### Custom Keyboard Shortcuts

Default: `On; empty list` | Version: `v2.1.0 (2026-11-23)`

When enabled, you can use custom single keys or key combinations on YouTube pages to quickly control playback, volume, visual transforms, subtitles and quality, and common page actions. Triggering a shortcut briefly displays a status indicator centered at the bottom of the screen.

Suitable use cases:

- You want convenient keys to adjust playback speed, hold for temporary speed boost, or seek forward and backward by custom seconds.
- You do not want to crowd the player control bar with buttons, yet still want quick keyboard access to screenshots, mirroring, rotation, zooming, or in-page fullscreen.
- You want to copy a video link with the current timestamp, open the full-resolution thumbnail, or jump between the comments section and the top of the page with a single key.

Configurable options:

- Enable custom keyboard shortcuts: master switch controlling whether all configured shortcuts are active.
- Add shortcut: opens the editor modal where you click the recording area and press a single key or combination (supports `Ctrl`, `Alt`, `Shift`, `Meta` combined with another key), search or filter by category to choose an action, and configure optional parameters:
  - Speed step: set a custom step value (0.05× to 5×), or select "Follow speed buttons" to step through your currently enabled speed button presets.
  - Target speed: supports 0.1× to 16× with quick preset values.
  - Seek seconds: supports 1 to 3600 seconds with quick options such as 5s, 15s, 30s, and 85s.
  - Volume value: adjust in steps (1% to 100%) or set directly to a specific volume (0% to 100%).
  - Target quality: set to Auto or a specific resolution from 144p to 8K.
- Presets: three built-in preset packs that can be imported with one click (keys that already exist in your list are skipped automatically without overwriting existing bindings):
  - Speed controls: `D` speed up (+0.25×), `S` slow down (-0.25×), `R` toggle 1×, `A` toggle 2×.
  - View tools: `W` toggle in-page fullscreen, `P` toggle picture-in-picture, `Shift + S` take video screenshot, `Shift + M` toggle horizontal mirror.
  - Seek & loop: `[` seek backward 5 seconds, `]` seek forward 85 seconds, `Shift + L` toggle video loop.
- Manage the list: Use the switch in the Enabled column to toggle individual shortcuts. Click a row to edit it or a key badge to record a new key combination. Delete individual entries or confirm “Clear all” at the bottom of the list to remove them all.

Supported action categories:

- Playback speed: speed up, slow down, toggle target speed (press again to return to the previous speed), set fixed playback speed, and hold for temporary speed (automatically restores the original speed when you release the key, switch tabs, or leave the window).
- Playback controls: play / pause, seek forward, seek backward, next frame, previous frame (automatically pauses when stepping frames), restart video, toggle video loop, jump to live edge, previous video, and next video.
- Volume & booster: mute / unmute, volume up, volume down, set volume, toggle volume booster, increase or decrease volume boost, and restore preset volume boost.
- View & tools: toggle in-page fullscreen, toggle fullscreen, toggle theater mode, toggle picture-in-picture, toggle mini player (exits the extension's scrolling mini player first if active), rotate 90° clockwise, rotate 90° counterclockwise, toggle horizontal mirror, zoom in, zoom out, reset video zoom, reset all video transforms, take video screenshot, and hide / show player controls.
- Subtitles & quality: toggle subtitles, cycle subtitle language, set video quality, increase video quality, and decrease video quality.
- Page & tools: copy video URL at current time, copy video URL, scroll to comments / back to top, and open full-resolution thumbnail in a new tab.

Notes:

- Custom shortcuts are automatically skipped while typing in search boxes, comment inputs, or during IME composition, so normal typing is unaffected.
- Shortcuts invoke each capability directly and do not require turning on the corresponding speed buttons, rotate, mirror, screenshot, video zoom, in-page fullscreen, or volume booster buttons in the player control bar.
- Press `Esc` while recording to cancel; standalone `Esc` or modifier-only keys cannot be bound as shortcuts.
- If a recorded key duplicates an existing shortcut or overlaps with a common YouTube built-in shortcut, the editor displays a notice. When multiple enabled shortcuts share the same key, conflicting rows are highlighted in red and the earlier item in the list takes precedence. When overlapping a YouTube built-in shortcut, the custom shortcut takes precedence while enabled.
- Player-related actions only trigger when an active video player is present on the page. Changes to the master switch or shortcut list take effect immediately without reloading the page.
- Adjusting playback speed, subtitle state, or subtitle tracks via shortcuts respects your enabled memory settings; "Hold for temporary speed" is temporary only and does not overwrite saved speed memory.

<a name="other-widgets-settings"></a>

## Widgets

<a name="other-widgets"></a>

### Metronome and audio visualizer

Default: `Both off` | Version: `v3.2.0 (2026-12-21)`

Open a widget by name under Other → Widgets. You can limit either widget to music videos and add its button under Player → Function buttons.

- **Metronome** estimates the beat and follows playback speed. Drag it to reposition it and adjust the meter, subdivisions, beat multiplier and volume. Beat detection is experimental and can be inaccurate.
- **Audio visualizer** offers segments, bars, dots and waves. Adjust direction, choose a palette or invert the colors. Maximum height defaults to 40% and ranges from 5% to 100%. Toggle camera motion, background glow and spotlights separately. Pausing playback freezes the display.

On mobile YouTube, tap a widget in the list to configure it. Use the corresponding button below the video to toggle it during playback.

<a name="other-custom-css"></a>

## Custom CSS

<a name="other-custom-css-inject"></a>

### Inject Custom CSS into YouTube

Default: `Off; style content empty` | Version: `v1.1.8 (2026-07-03)`

After enabling this, you can apply CSS styles you write to YouTube pages to adjust colors, hide elements, or modify layout details.

Suitable use cases:

- You are familiar with CSS and want to fine-tune YouTube according to personal habits.
- You want to temporarily hide certain page elements.
- You want deeper personalized appearance adjustments.

Configurable options:

- Enable custom styles separately for YouTube and YouTube Music. Both sites share one stylesheet, so check which pages your selectors match.
- Enter your CSS in the text box. Saving applies it to enabled sites.

Notes:

- Click Save, press Ctrl+S or ⌘S, or leave the editor to apply your CSS to open YouTube pages.
- Large stylesheets are split into chunks for sync. If storage is full, the last saved stylesheet stays in place. Copy your draft before closing the popup.
- Incorrect CSS may cause abnormal YouTube page display.
- After turning off the switch, custom styles are removed from the page.

<a name="insights"></a>

# Insights

Open a video or a Short, then open Insights to check its details, formats, viewing restrictions and language versions.

Video and audio formats appear as cards when the settings window is 560 pixels wide or narrower. Choose a field above the list and use the arrow to reverse the sort order. Tap a format to see its details.

<a name="insights-info"></a>

## Overview

<a name="insights-info-view"></a>

### View Video Information

Default: `Read current video information when Insights opens` | Version: `v2.0.0 (2026-09-14)`

The top section shows the thumbnail, title, duration, channel, subscriber count, views, likes, and date. Click a figure in the overview to compare video qualities, audio, subtitles, or regions in detail. The highest specifications indicate what the video offers. Actual playback quality may differ.

Basic information includes the category, duration, video and audio codecs, display specifications, and sample rate. Click the video ID, channel ID, or an individual tag to copy it for comparison or search. You can also expand the description below.

A loading state is shown while information is being read. Information that could not be retrieved appears as "—" or unknown; it should not be interpreted as zero or as confirmation that there are no restrictions.

If a prompt requires confirmation on the page, return to YouTube and click "I understand and wish to proceed", then reopen Insights. Some information is only available after completing the confirmation on the page.

<a name="insights-restrictions"></a>

<a name="insights-restrictions-view"></a>

### View Playback Restrictions and Available Capabilities

Default: `Shown when you open Overview` | Version: `v2.0.0 (2026-09-14)`

To find out why a video won’t play, check the restriction notices at the top of the overview, then review the available features below. A check mark indicates availability, a dash indicates absence, a question mark means the status is unknown, and an ellipsis means loading is in progress.

Hover over an item to see a short explanation. The meanings of the items are as follows:

| Item | Meaning |
| --- | --- |
| No regional restrictions | Whether the video can be watched in every country and region covered. |
| Family friendly | Whether YouTube marks the video as suitable for family viewing. |
| Comments | Whether an available comments entry or comment information was retrieved; the comment count may also appear. |
| Premium quality | Whether Premium enhanced-bitrate quality is listed. |
| Transcript | Whether a transcript entry is available. |
| Clips allowed | Whether an entry for creating clips from the video is available. |
| Storyboard | Whether the progress bar provides preview thumbnails. |
| Sign-in restriction | Whether watching requires signing in independently of age verification. |
| Suicide warning | Whether reminders or support information related to self-harm, suicide, or other crisis content appear. |
| Copyright block | Whether playback is reported as unavailable for copyright reasons. |
| Community Guidelines block | Whether playback is reported as unavailable for violating the Community Guidelines. |
| Other playback restrictions | Whether playback restrictions exist that do not fall into the other recognized categories. |
| Age restriction | Whether viewers must meet the required age or complete age confirmation. |
| Unlisted video | Whether the video is marked as unlisted and usually requires a link to access. |
| Private video | Whether the video is marked as private and can only be accessed by its publisher and authorized viewers. |
| Members only | Whether paid channel membership is required. |
| Made for kids | Whether the video is identified as content for children; YouTube may limit related interactions and playback capabilities. |
| Embedding allowed | Whether playback can be embedded on other websites. |
| Ad serving | Whether the information currently retrieved includes ad-serving data; missing data does not confirm that the video cannot earn revenue. |
| Shorts allowed | Whether YouTube marks the video as usable for Shorts. |

These markers help explain the information currently available; they do not bypass sign-in, age, membership, regional, or other viewing restrictions. An unknown state also cannot establish whether a restriction exists or not.

<a name="insights-video-formats"></a>

## Video Quality

<a name="insights-video-formats-view"></a>

### View Video Formats and Playback Specifications

Default: `Load additional formats on opening, groups collapsed` | Version: `v2.0.0 (2026-09-14)`

Formats are grouped by resolution. Click a group to compare versions of the same quality. Shared values appear once and different values appear side by side. Click a column heading to sort and click again to reverse the order. Expand a format row for details. The small labels beneath the fields help you match them to the raw data.

Each format displays the following labels according to the information available:

| Label | Meaning |
| --- | --- |
| Codec name | The video compression format, such as H.264, VP9, or AV1. |
| FPS | The number of frames per second, also called the frame rate. |
| HDR / SDR | High dynamic range or standard dynamic range video, respectively. |
| kbps | The bitrate, or amount of data transferred per second; this value alone cannot determine image quality across different codecs. |
| KB / MB | The known media size, which may not include separately listed audio. |
| itag | The number YouTube uses to distinguish media formats. |
| A/V | This format contains both video and audio. |
| Premium | Premium enhanced-bitrate quality listed by YouTube. |

Opening Video qualities or Audio formats for the first time loads additional formats for both. If loading fails, switch tabs and return to retry. A listed Premium quality does not guarantee access for your account.

<a name="insights-audio-formats"></a>

## Audio Formats

<a name="insights-audio-formats-view"></a>

### View Audio Specifications

Default: `Load additional formats on opening, groups collapsed` | Version: `v2.0.0 (2026-09-14)`

Formats are grouped by audio codec. Click a column heading to sort. Expand groups and individual entries to compare bitrates, sizes, and audio specifications for the same codec.

In addition to the codec, bitrate, media size, and format number, entries may show the sample rate, channel count, quality level, and DRC label. kHz indicates the sample rate, and ch indicates the channel count; DRC means the audio has dynamic range compression, which reduces the volume difference between quiet and loud sounds. These details appear only when YouTube provides the relevant information.

<a name="insights-subtitles"></a>

## Subtitles

<a name="insights-subtitles-view"></a>

### View Subtitle Languages and Types

Default: `List available subtitles, translation target list collapsed` | Version: `v2.0.0 (2026-09-14)`

Click a column heading to sort or expand a subtitle row for details. Expand the translation targets below the table to search by language name or code. The table lists subtitle languages, their codes, whether they were generated from speech, and whether YouTube can translate them automatically.

"Translatable" means the subtitles can be translated into other languages; it does not mean the video already provides separate subtitles for every target language. This section shows subtitle information; enabling subtitles and selecting their language are still done in the player.

<a name="insights-subtitles-export"></a>

### Export subtitles

Default: `Manual export, SRT` | Version: `v3.1.0 (2026-12-14)`

Click the download button in the subtitle list. Choose original, translated or bilingual text, then copy it or download a file. The list retries automatically while the video loads. Target languages are available only for translatable tracks.

SRT and VTT include timing. TXT contains just the text. For a single language, ASS preserves some colors, positions and timed effects, while JSON3 saves the raw data. Try again later if the player returns no captions.

<a name="insights-audio-tracks"></a>

## Audio Tracks

<a name="insights-audio-tracks-view"></a>

### View Audio Tracks and the Default Audio Version

Default: `List available audio tracks, details collapsed` | Version: `v2.0.0 (2026-09-14)`

To distinguish original audio from dubs, sort by name, default status, codec, bitrate, format count, or subtitle count. Click an audio track to see linked and default subtitles, initial subtitle state, format IDs, sample rates, channel counts, and quality levels. Only available fields appear.

If complete track names cannot be retrieved, only a number, the default track, and related subtitle languages may be shown. This section displays the audio track information available; it does not switch the player's audio version.

<a name="insights-regions"></a>

## Region Availability

<a name="insights-regions-view"></a>

### View Available and Unavailable Regions

Default: `Grouped by available and unavailable regions` | Version: `v2.0.0 (2026-09-14)`

Search for a region by name or code to see whether the video is available there. “Available regions” and “Unavailable regions” each show matching entries and counts.

The lists show region names and codes. "No restrictions" appears when the video is available in every region covered; "—" appears when region information could not be retrieved, which is not treated as worldwide availability. This section displays region information and does not change YouTube's viewing restrictions.

<a name="insights-lyrics"></a>

## Lyrics

<a name="insights-lyrics-export"></a>

### Copy and download YouTube Music lyrics

Default: `Original lyrics` | Version: `v3.2.0 (2026-12-21)`

While a song is playing on YouTube Music, Insights shows Lyrics in place of Language versions. Choose original, translated or bilingual lyrics, then copy them or download a TXT file. This works independently of [on-page lyrics translation](#translate-watch-lyrics). You need an available lyrics track for the current song.

<a name="insights-language-versions"></a>

## Language Versions

<a name="insights-language-versions-query"></a>

### Select Languages and Query in Batches

Default: `Manual start; language selector collapsed; first 10 remaining languages selected by popularity; up to 10 languages initially; 10 per subsequent batch` | Version: `v2.0.0 (2026-09-14)`

To compare thumbnails, titles, and descriptions across regions, select the interface languages and click the load button. Opening this tab does not automatically start a new batch of queries.

- Languages to check: the single-line entry shows the selected count. Open the picker to search by language name or code. Click a language to toggle it or hold Shift to select a range in the filtered list. Select all and Clear selection apply to all available languages. Languages that have been loaded or restored from the cache are removed from the available options.
- Subsequent batches: choose up to 5, 10, 20, or 50 languages per batch. Changing this number selects that many remaining popular languages again without starting a query automatically.
- Loading button: processes selected, unloaded languages in list order. The initial loading limit applies when no results have been loaded; after restoring the cache, the "Continue loading" batch size is used. Once every currently selected language loads successfully, the next batch of remaining languages is selected, but requires another click to continue; completing only the current selection does not show "All languages have been loaded".
- Stop: stops subsequent queries in the current batch; a request already sent finishes first, so "Stopping" may appear briefly after clicking. Retrieved results are retained.

Queries run one at a time, with each language starting immediately after the previous one completes, without an additional pause. Language selection and batch size cannot be changed during a query. Closing the popup also stops subsequent queries, although a request already sent may still finish. If a language query fails, the current batch stops and can be retried later; if YouTube limits requests, a prompt appears and queries pause for 60 seconds. If the video changes or you leave the watch page, reopen Insights before querying again.

Avoid using this feature too quickly or frequently, as YouTube may block requests. If localized content is unavailable, YouTube may return the original version, so these results do not confirm which translations the creator supplied.

Languages are ordered by estimated internet users, with regional variants last. Ordering data is adapted from [OBDILCI V6 (July 2025)](https://www.obdilci.org/projects/main/), using the [original spreadsheet’s INTERNAUTES L1+L2 column](https://www.obdilci.org/wp-content/uploads/2025/07/ResultsV6.xlsx): estimated connected first- and second-language speakers, not a globally deduplicated headcount. For a few aggregated or missing languages, [CLDR 48 language populations](https://raw.githubusercontent.com/unicode-org/cldr/release-48/common/supplemental/supplementalData.xml) multiplied by [World Bank internet-use rates (IT.NET.USER.ZS)](https://data.worldbank.org/indicator/IT.NET.USER.ZS) are used to split totals proportionally or fill gaps. The adapted ordering data retains the [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/).

<a name="insights-language-versions-view"></a>

### View Thumbnails, Titles, and Descriptions

Default: `Show version cards with descriptions and language lists collapsed` | Version: `v2.0.0 (2026-09-14)`

Results with identical thumbnails, titles, and descriptions are combined into one version. Cards show the thumbnail, language and title. The number of cards per row adapts to the available width. Click a card to expand its full title and description below the row. Click it again to collapse it, or select another card to switch versions. Use the thumbnail link in the expanded view to open the full image in a new tab.

Expand the interface language list to see which languages returned this version and which other versions share its thumbnail or text. Interface languages only indicate the language used for each query. Automatic detection of the text language can also be inaccurate.

<a name="insights-language-versions-cache"></a>

### Reuse Local Query Results

Default: `Stored locally in this browser per video; valid for 60 minutes; checked and cleaned when the popup opens` | Version: `v2.0.0 (2026-09-14)`

Successful query results are cached automatically and can be restored directly when the popup reopens, reducing repeated queries. If the current video has valid cached results when the popup opens, all of its still-valid language results are renewed for the validity period stated above; entries for other videos are not renewed, and expired results are not restored to a valid state.

There is no timed cache cleanup while the popup stays open. After results are restored, their languages are removed from the available options, and the remaining popular languages are selected according to the query feature's preselection rules; if all languages already have valid cached results, no languages are preselected.

<a name="insights-raw"></a>

## Raw data

<a name="insights-raw-view"></a>

### View, search, and export JSON

Default: `Player data from the current page` | Version: `v3.0.0 (2026-12-13)`

To verify figures in Insights or investigate missing information, switch between “playerResponse” (player data) and “watchNextResponse” (watch page data), then choose “Current page” or “Anonymous”. Anonymous results may differ from those you see when signed in.

- Click “Find JSON” or press Ctrl+F (⌘F on Mac) to search. Use the up and down arrows to move between matches and Esc to close the search. Press Ctrl+A or ⌘A in the preview to select all.
- Click “Copy JSON” or “Download JSON” to get the full data for the current selection. If the formatted JSON exceeds 500,000 characters, preview and search are skipped. You can still copy or download the full JSON. Export is unavailable if no data was retrieved.
- Data may contain personal information and temporary links. Check it before sharing.

<a name="general"></a>

# General

These features are used for the extension's own language, settings, updates, about information, and installation prompts.

<a name="general-about"></a>

## About

<a name="general-about-info"></a>

### View Extension Information and Project Entries

Default: `Always shown` | Version: `v1.0.0 (2025-05-19)`

The General home page shows the extension name, version, build time, and corresponding project revision. You can open the project home page or report an issue. The changelog loads online and you can retry if loading fails. Click “Changelog” to browse earlier releases or open the full changelog from the popup.

Suitable use cases:

- You want to confirm the currently installed version.
- You want to view update content.
- You want to report an issue or view the project source code.

<a name="general-about-check-update"></a>

### Manually Check for Updates

Default: `Click “Check for updates”` | Version: `v1.0.9 (2025-11-22)`

To see whether a new version is available to your browser, click “Check for updates” on the General home page. If no update is available or checks are too frequent, the button is disabled for one minute. Reopening the window also re-enables it.

Notes:

- If the browser does not support manual update checks, the extension prompts you to check the extension store.
- If checks are too frequent, the browser may temporarily limit further checks.

When manual checks are unavailable in Safari or Firefox, the update notice compares your installed version with the latest changelog entry. Follow the store link to check availability. The store may still show the previous release.

<a name="general-language"></a>

## Preferences

<a name="general-language-switch"></a>

### Switch Extension Display Language

Default: `Follow browser language; use English when unsupported` | Version: `v1.0.1 (2025-06-09)`

Go to “General → Preferences” to change the language of the extension popup.

Suitable use cases:

- You want to view settings in a language you are familiar with.
- You want to help check whether a translation is accurate.

Notes:

- Language switching immediately affects the extension panel.
- The page provides an entry for translation contributors, making it convenient to view or participate in translation.

<a name="general-update-notice"></a>

<a name="general-update-notice-disable"></a>

### Disable Update Notifications

Default: `Off` | Version: `v1.2.1 (2026-07-21)`

Regular updates no longer show a `new` badge or open the changelog when you click the extension icon. Selected major releases still show the badge and open the changelog on click. Viewing or dismissing the changelog clears the reminder.

Suitable use cases:

- You want to hide badges for regular updates.
- You want to open your usual settings directly after regular updates.

Notes:

- When this option is disabled, reminders for unread new version notes are shown.
- The unread badge compares the first three parts of the version number; an update that changes only the fourth revision part does not display the `new` badge again.
- This option only disables new version note notifications. It does not prevent the browser from checking for, downloading, or installing extension updates.
- With notifications disabled, you can still view the changelog under “About” or click “Check for updates” to check manually.

<a name="general-update-notice-version"></a>

### Available Update Prompt

Default: `Shown automatically when a new version is detected` | Version: `v1.0.1 (2025-06-09)`

When the browser detects an installable new version of the extension, the General page displays an update prompt.

Available actions:

- View changelog.
- Update now.

Notes:

- Normally, after all YouTube tabs are closed, the browser automatically completes the extension update.
- Clicking "Update now" reloads the extension and refreshes opened YouTube tabs after the update completes.
- "Disable Update Notifications" only disables unread new version note notifications. It does not disable the prompt shown when the browser has detected an available update.

<a name="general-update-notice-reload-page"></a>

### YouTube Page Reload Required Prompt

Default: `Detected and shown automatically` | Version: `v1.0.1 (2025-06-09)`

After the extension updates, already opened YouTube pages may still be using the old state. A reload prompt also appears after changing settings that require reloading to take full effect. When the prompt appears, you can decide when to refresh.

Suitable use cases:

- The extension has just updated, but features on the YouTube page look abnormal.
- The page says the extension has been updated and needs to be reloaded.
- Apply changes to the Premium logo, the country label, the classic sidebar layout or the Safari app banner to open pages.

Available actions:

- Refresh current page: reloads only the YouTube page showing the prompt.
- Refresh all YouTube pages: appears in prompts caused by settings changes and reloads all open YouTube tabs in the browser at once.

Notes:

- There is no separate option in the settings panel.
- When an extension update invalidates the connection, the prompt only provides a button to refresh the current page.
- Refreshing reloads the page content, so you can wait until you have finished your current browsing activity before clicking.
- After reloading, the page uses the new extension state.

<a name="general-update-notice-compatibility"></a>

### Compatibility Warning

Default: `Shown when affected features are enabled` | Version: `v1.1.3 (2025-12-03)`

General lists the relevant features when you use subtitle styling or translation, volume balancing, the Premium logo or a custom country label. The warning also appears in advanced mode with secondary subtitles or an automatically translated primary track.

Reason:

- These features change how YouTube loads captions, audio or page data.
- This adjustment may cause page abnormalities because of YouTube redesigns, network issues, or browser restrictions.

Recommendation:

- If playback, captions, page loading or purchases fail, disable the listed features one at a time and reload to identify the cause.

<a name="general-telemetry"></a>

## Usage statistics

<a name="general-telemetry-sharing"></a>

### Choose what to share

Default: `Off` | Version: `v3.2.1 (2026-12-23)`

Open General → Usage statistics to preview the data. Participation is optional and all features work with it off. Basic sharing sends a random ID, extension version, browser, operating system and interface language. The additional option also shares selected settings with identifying details removed.

The statistics exclude viewing history, video IDs, accounts, playback memory, filter terms and custom CSS. Private windows send no statistics. Firefox also requires permission to share technical and interaction data. Revoking it pauses reporting.

Reset the ID to get a new random identifier. Choose **Delete ID and disable statistics** to remove it from this device and stop sending data.

<a name="general-config"></a>

## Manage settings

<a name="general-config-export"></a>

### Export Settings

Default: `Export regular settings only; memory excluded` | Version: `v1.0.1 (2025-06-09)`

Copy your current settings as text or download a JSON file to back them up, transfer them to another browser, or share them with others.

**Firefox for Android** does not sync extension data across devices, even when you sign in to your Mozilla account. To transfer saved speeds and subtitle preferences, select **Also export memory** and confirm the memory import on the other device.

Configurable options:

- Include memory to back up global and per-channel YouTube preferences for speed, captions and saved pitch choices, plus locally stored subtitle languages for individual videos.

Notes:

- Leave this unchecked for settings only. Site-local YouTube Music speed and volume, mobile volume and saved volume boost levels are excluded even when memory is included.
- When "Also export memory" is checked, if reading memory fails, the export dialog displays an error message and temporarily disables the copy button to prevent copying an incomplete backup.
- The exported content is copied to the clipboard; if copying fails, you can manually select and copy the text.
- The backup excludes usage statistics preferences and ID, experiment switches, collapsed previews, page positions and cached Insights results.

<a name="general-config-import"></a>

### Import Settings

Default: `Import regular settings only; memory requires separate confirmation` | Version: `v1.0.1 (2025-06-09)`

Paste the backup text or select a previously downloaded JSON file. Review the number of settings that will change, then confirm the import.

Notes:

- If the backup is unrecognized, saved preferences have an invalid format, or sync storage is full, follow the prompt to check the backup or free up space. If your general settings were saved but local memory could not be written, retry saving just the local memory.
- If the imported content includes cloud-synced or local per-video memory, the panel requires separate confirmation to import it. Without confirmation, only regular settings are imported.
- After confirmation, each memory category included in the backup replaces the corresponding current memory entirely rather than merging with it. If an included category is empty, its current memory is cleared.
- Memory categories absent from the backup remain unchanged. For example, importing an older backup without local memory does not clear existing per-video subtitle language memories.
- Imported per-video subtitle language memories remain local to the current browser and are not moved to cloud sync.

<a name="general-config-reset"></a>

### Reset Settings

Default: `Restore regular settings; retain existing memory` | Version: `v1.0.0 (2025-05-19)`

You can restore extension settings to their default values.

Notes:

- A confirmation prompt appears before reset.
- After reset, the panel returns to the "Player" page.
- Resetting regular settings does not clear cloud-synced or local per-video memory. To migrate or replace memory, use the memory options in import/export.

<a name="general-config-reset-experiments"></a>

### Reset experiment flags

Default: `Clear all overrides for the current site after manual confirmation` | Version: `v3.0.0 (2026-12-13)`

If the panel fails to load, keep the affected YouTube tab active. Open General → Manage settings → Reset experiment flags and confirm the site. This clears all saved flags on that site, including unavailable ones, and reloads the tab. Other settings stay intact.

<a name="general-installed"></a>

## Installation Welcome Page

<a name="general-installed-first-run"></a>

### First Installation Prompt

Default: `Open automatically after first installation` | Version: `v1.0.0 (2025-05-19)`

The welcome page opens after installation. **Open settings panel** takes you to the player's playback options. **Help improve** opens **General → Usage Statistics**, where you can preview the data before deciding whether to share it. Opening the invitation leaves your choice unchanged. You can always reopen settings from the extension icon in the browser toolbar.

Suitable use cases:

- You have just installed the extension and need to know where to open the settings panel.
- You want to confirm that the extension has been installed successfully.

Enabling the Safari version and accessing its settings:

- After installing YouTweak, open the companion app to view the setup instructions; installing the app alone does not mean the Safari extension is enabled.
- On macOS, clicking "Enable YouTweak Extension" or "Open YouTweak Extension Settings" opens Safari's extension settings, where you can enable and manage the extension.
- On iPhone or iPad, these two buttons open the [setup instructions](/docs/en/help/ios.md#safari-enable) and [settings access instructions](/docs/en/help/ios.md#safari-setting), respectively. Follow the instructions to complete the process.
- Then open YouTube in Safari, follow Safari's prompt to allow the extension access to the website, and open YouTweak settings through the browser's extension entry.
- The companion app also provides entries for the project home page, issue feedback, feature guide, changelog, and website to help you find assistance.
