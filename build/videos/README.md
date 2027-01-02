# Feature videos

Each file in [scenes](scenes) describes one feature. The file name and scene ID match the help anchor so the website can use the same ID. YouTube footage uses the English interface with Japanese translation targets. The capture tab loads English labels for the injected player controls. A temporary build of the popup demo supplies each localized navigation path, control, and live preview.

## Render a video

Run commands at the repository root. The pipeline needs the project's existing dependencies, the project test Chrome instance on port `9336` with WebCodecs support, and `ffmpeg` and `ffprobe` on PATH. WebM output requires the `libvpx-vp9` encoder. Reuse the running test browser. If it is closed, the usual project command is `npm run dev:chrome`. The scripts open and close only their own tabs.

```sh
npm run video -- --list
npm run video:capture -- other-home-video-per-row
npm run video -- other-home-video-per-row
```

Capture once, then rerun the last command whenever the popup, captions, or timing change. With `video-assets/<id>/capture.json` and its source frames in place, rendering uses local files and can run without opening YouTube. Each video comes with a six-frame preview sheet.

| Task                                            | Command                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| Render all scenes in all three locales          | `npm run video -- --all`                                                   |
| Check the Chinese layout without encoding video | `npm run video -- other-home-video-per-row --preview --lang zh-CN`         |
| Render only the English version                 | `npm run video -- other-shorts-home-search --lang en-US`                   |
| Render a Japanese MP4 master                    | `npm run video -- translate-global-video-list-title --master --lang ja-JP` |

Outputs go directly to `.output/videos/<id>/`, named by locale (`zh-CN`, `en-US`, `ja-JP`). The default is silent 1600 x 900 VP9 WebM at 60 fps. Masters are silent 1920 x 1080 H.264 MP4 files at 60 fps. The script checks decoded frame count, resolution, frame rate, duration, codec, and stream count before replacing an existing video. It does not upload files.

## Capture and review

- Capture one scene at a time. Capture temporarily changes the relevant settings of the test extension, restores them on success or failure, and checks the restored values. Avoid changing settings or interrupting the process during capture.
- The YouTube viewport is 1920 x 1080 at device pixel ratio 1. The interface uses English and the translation target is Japanese. Capture masks the avatar, notification count, and subscriptions. It checks visible page text for Han characters outside Japanese translations. Check thumbnails and preview sheets manually for text embedded in images.
- YouTube recommendations and search results vary. If a requested topic is unavailable, the script warns and uses the default English Home feed. If a shelf, translation, column count, or control is missing, inspect the page and scene selectors. A successful recapture keeps the previous folder at `video-assets/<id>-<timestamp>/`.
- Publish reviewed WebM files from `.output/videos/<id>/` to `functions/<id>/` on the main branch of [YouTweak-Media](https://github.com/dark495x/YouTweak-Media). The extension repository ignores the entire local video directory. Raw footage, temporary files, PNG contact sheets and MP4 masters stay local. To render on another machine, copy the corresponding `video-assets/<id>/` directory.

## Publish reviewed videos

Use the GitHub CLI signed in to github.com with write access to YouTweak-Media. Publishing reads the local WebM files directly. It does not need Chrome, a checkout of the media repository or a separate token.

```sh
npm run video:publish -- --all --dry-run
npm run video:publish -- other-home-video-per-row --lang ja-JP --dry-run
npm run video:publish -- other-home-video-per-row --lang ja-JP
npm run video:publish -- other-home-video-per-row
npm run video:publish -- --all
```

Choose one scene or all registered scenes. Omit `--lang` to include all three languages. Every selected WebM must exist locally. Review the dry run before publishing. The script compares Git blob IDs and uploads only changed videos. It updates the README table and videos in a single commit on the media repository's main branch. Unselected videos remain in place. If the remote branch advances, rerun the dry run before retrying. An unchanged selection creates no commit.

## Embed the demo in a guide

Each language has its own index at `docs/functions/<language>/README.md`. Link each panel once and mark it with ▶ when any section has a demo. Link back to `README.md#<group>`. A panel can contain multiple demos. Keep each scene ID on the corresponding heading as `<a name="<scene-id>"></a>` and use that ID in both video URLs. The publisher uses the English video label for new media index entries.

Embed the WebM in a video element for the website. Put a plain Markdown link to the same file on a separate line so it remains available on GitHub. Localize the accessible label and the link text.

```markdown
<video src="https://raw.githubusercontent.com/dark495x/YouTweak-Media/main/functions/other-home-video-per-row/en-US.webm" width="100%" controls playsinline preload="metadata" aria-label="Videos per row"></video>

[Watch the 10-second demo](https://raw.githubusercontent.com/dark495x/YouTweak-Media/main/functions/other-home-video-per-row/en-US.webm)
```

## Capture modes

For watch pages, use `page.watch` with the YouTube video ID. Set `page.time` in seconds, `page.scroll` in pixels or `page.controls` to false to wait for controls to disappear. Use `page.reload` for preferences applied on navigation. The capture tab mutes playback before seeking. Check the source thumbnails for unrelated recommendations before rendering.

For player buttons, use an `action` and point `after.selector` at the actual clickable control. Capture records a third frame after the click and checks the resulting player state, for example rotation, playback speed or a newly opened screenshot window. An older two-frame capture must be refreshed. The cursor, highlight and localized action hint come from the measured control and [captions.json](captions.json). Interactive player controls use a continuous timeline when the video or cursor must keep moving. Set `$env:YTT_VIDEO_TRACK` to the absolute path of a local original WAV recording before capturing the visualizer or metronome. The recording tab analyses the track offline at 100 Hz, feeds its spectrum to the widget by media timestamp, and waits for a visible spectrum or measured tempo. The metronome reads the final 1× timebase during slow capture. The rotating disc labels this original track. The encoded video has no audio. See [rotation](scenes/player-function-buttons-rotate.ts) and [the visualizer](scenes/widget-visualizer.ts).

For an in-panel walkthrough, set `backdrop` to the source scene ID and omit `before` and `after`. Capture the source once. Rendering uses its opening frame behind the localized popup. Insights requires a live capture for each locale. Run `npm run video:capture -- insights-video-formats-view` with the test extension set to the target language. The recording uses the active stream of a public video and shows only public video metadata in the raw viewer. A panel can present its own switch preview or open a dialog with `popup.open.button` and verify `popup.open.result`. Set `popup.section` to the zero-based settings tab if needed. See [ad blocking](scenes/other-anti-ad-image.ts), [subtitle export](scenes/insights-subtitles-export.ts) and [video formats](scenes/insights-video-formats-view.ts).

To keep the machine responsive, run a single renderer. Set `$env:YTT_VIDEO_QUIET = "1"` in PowerShell to pace browser rendering and limit FFmpeg to two codec threads and one filter thread. Quiet mode uses the realtime VP9 preset. The browser runs separately. Use `Remove-Item Env:YTT_VIDEO_QUIET` to restore the default in that shell.

Keep unpublished scenes local until the corresponding media is available. Check that all three manuals have the target anchor before adding localized video links.

## Add a scene

For a sequence of actions inside the extension, use `backdrop` and `popup.steps` as in [configuration export](scenes/general-config-export.ts). The renderer captures these steps directly from the test popup on port 9336. Run `npm run video -- general-config-export --lang zh-CN --preview` to inspect the sequence. Skip the separate capture command for these scenes.

For a walkthrough that changes the watch page, replace `backdrop` with `before`, `after` and `applied`. Capture the watch page first and then render the popup steps, as in [translation preferences](scenes/translate-settings-target-language.ts).

Each step identifies a visible, enabled control by CSS selector. Use `index` for a zero-based match or `text` to filter by visible text. A `value` selects a native menu option. The recording draws the option list from the live control because browser screenshots omit native menus. The `ready` expression must confirm the action succeeded before recording the next frame.

The recording tab uses isolated settings and a clipboard stub. The lyrics walkthrough connects the extension to the YouTube Music watch tab, blocks media playback and displays the track's thumbnail. Set the test browser translation target to Japanese before recording. Set `page.watch` when another panel needs data from a live YouTube video.

1. Copy [Hide Shorts](scenes/other-shorts-home-search.ts) for a toggle, [Translate video list titles](scenes/translate-global-video-list-title.ts) for a translation example, or [Videos per row](scenes/other-home-video-per-row.ts) for a three-step column slider. The CLI discovers scene files automatically.
2. Set `id` and `duration` (1 to 60 whole seconds). Use `page.search` for search results or omit it for Home. Set `page.scrollTo` for the opening position and `page.settings` for additional initial values.
3. Set `popup.tab` and `popup.panel` to the demo navigation keys, `popup.setting` to the boolean setting, and `popup.label` to its translation key. Add the localized toggle and optional drag captions to [captions.json](captions.json) under the scene ID. Slider scenes also specify the numeric setting, three consecutive values, and a selector for the preview tiles. The script verifies the live preview before each release.
4. Set `before` and `after` to `box` for an element highlight or `count` for a Home grid. Set `position: "union"` for a single outline around several cards. Use `absent` to verify that a hidden element disappears. Capture the scene, check it with `--preview`, then render the video.

For continuous playback, use the [mini player scene](scenes/player-mini-player-scroll.ts) as a template. Set `recording.before` and `recording.after` in output seconds. The remaining duration belongs to the popup. In `recording.run`, use `timeline.until` for absolute cues and `timeline.scroll` or `timeline.move` for timed gestures. Declare all settings touched by gestures in `page.settings`. Verify the resulting DOM geometry before accepting a take.

[record.ts](record.ts) captures timestamped Chrome screencast frames. A slowdown of 12 gives the browser 200 ms to supply each output frame while the muted player runs at 1/12 speed. The renderer selects timestamped frames at 60 Hz and reads the JPEG files directly. It holds the latest image when Chrome stops delivering frames on a stationary page and rejects out-of-order or incomplete sequences. This avoids repeated seeks into a compressed video and adds no audio. Inspect the rendered motion as well as the capture counts, since the browser may still supply identical images.

Use `timeline.click`, `timeline.move`, `timeline.wheel`, `timeline.scroll` and `timeline.until` for player actions. Set `recording.paused` to keep the same video frame throughout both clips. Combine it with `startScrolled` for in-place comment interactions. Use `applied` for settings saved by a dialog. Every applied key must have a matching initial value in `page.settings` so capture can restore it. The survey occupies one Home grid cell and the filter example uses a fictional comment. The description rollback activates YouTube's existing layout properties only in the recording tab.

For motion footage, place a local 1920 x 1080 clip in the asset directory with the same framing as the original screenshot. For example, save `after.webm` and add `"clip": "webm"` to the `after` shot in `capture.json`. MP4 works the same way. Keep the marker coordinates. The renderer seeks by frame time, holds the last frame of short clips, and ignores audio.

[config.ts](config.ts) controls the border, corner radius, popup scale, dimming and output formats. [renderer.ts](renderer.ts) controls timing, cursor motion, highlights and captions. New interaction types may need a new popup action and animation.
