# Feature videos

Each file in [scenes](scenes) describes one feature. The file name and scene ID match the help anchor so the website can use the same ID. All locales share the YouTube footage. A temporary build of the popup demo supplies each localized navigation path, control, and live preview.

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

## Add a scene

1. Copy [Hide Shorts](scenes/other-shorts-home-search.ts) for a toggle, [Translate video list titles](scenes/translate-global-video-list-title.ts) for a translation example, or [Videos per row](scenes/other-home-video-per-row.ts) for a three-step column slider. The CLI discovers scene files automatically.
2. Set `id` and `duration` (1 to 60 whole seconds). Use `page.search` for search results or omit it for Home. Set `page.scrollTo` for the opening position and `page.settings` for additional initial values.
3. Set `popup.tab` and `popup.panel` to the demo navigation keys, `popup.setting` to the boolean setting, and `popup.label` to its translation key. Add the localized toggle and optional drag captions to [captions.json](captions.json) under the scene ID. Slider scenes also specify the numeric setting, three consecutive values, and a selector for the preview tiles. The script verifies the live preview before each release.
4. Set `before` and `after` to `box` for an element highlight or `count` for a Home grid. Use `absent` to verify that a hidden element disappears. Capture the scene, check it with `--preview`, then render the video.

For motion footage, place a local 1920 x 1080 clip in the asset directory with the same framing as the original screenshot. For example, save `after.webm` and add `"clip": "webm"` to the `after` shot in `capture.json`. MP4 works the same way. Keep the marker coordinates. The renderer seeks by frame time, holds the last frame of short clips, and ignores audio.

[config.ts](config.ts) controls the border, corner radius, popup scale, dimming and output formats. [renderer.ts](renderer.ts) controls timing, cursor motion, highlights and captions. New interaction types may need a new popup action and animation.
