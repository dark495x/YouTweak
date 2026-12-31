<h1 align="center">
  <a href="https://youtweak.org/"><img src="docs/en/images/banner.svg" width="100%" alt="YouTweak" /></a>
</h1>

<p align="center">
  <strong>English</strong> · <a href="docs/zh-cn/README.md">简体中文</a> · <a href="docs/ja/README.md">日本語</a>
</p>

<p align="center">
  <strong>An open-source browser extension for YouTube and YouTube Music</strong><br />
  Bring back the classic layout, set playback speed by channel, and watch with bilingual subtitles.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/malfbchbmmlhkjjbepjodfkmnbngckoi"><img src="docs/en/images/install-chrome.svg" width="23%" alt="Get YouTweak from the Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/eebgfpfoggpnfolkknkdkbjkbejdoedg"><img src="docs/en/images/install-edge.svg" width="23%" alt="Get YouTweak from Microsoft Edge Add-ons" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/youtube-tweak/"><img src="docs/en/images/install-firefox.svg" width="23%" alt="Get YouTweak for Firefox on desktop and Android" /></a>
  <a href="https://apps.apple.com/us/app/youtweak/id6788401713"><img src="docs/en/images/install-safari.svg" width="23%" alt="Get YouTweak for Safari on Mac, iPhone and iPad from the App Store" /></a>
</p>

<p align="center">
  <strong><a href="https://youtweak.org/demo/?lang=en-US">Try the interactive demo</a></strong> ·
  <a href="https://youtweak.org/functions/">Feature guide</a> ·
  <a href="https://youtweak.org/changelog/">Changelog</a> ·
  <a href="https://youtweak.org/privacy/">Privacy</a> ·
  <a href="https://github.com/dark495x/YouTweak/issues">Feedback</a>
</p>

Choose your browser above, install the extension, and reload any open YouTube tabs. On desktop, open YouTweak from the browser toolbar. To change the [interface language](https://youtweak.org/functions/#general-language-switch), go to **General → Preferences**.

The interactive demo uses sample data. **Changes only apply inside the demo.**

**Mobile support in YouTweak 3.3.0** · Use Safari on iPhone or iPad, or Firefox on Android. Open [YouTube](https://m.youtube.com/) in the browser. The extension only affects the website.

<details>
<summary><strong>Firefox on Android 142+ and desktop 140+</strong></summary>

Android requires YouTweak 3.3.0 or later. If the store still lists an older version, check back after the update.

Firefox for Android stores YouTweak settings and playback preferences on this device only. To move them to another device, [export your settings](https://youtweak.org/functions/#general-config-export) and import them there.

1. In Firefox for Android, open [YouTweak on Firefox Add-ons](https://addons.mozilla.org/android/addon/youtube-tweak/). Tap **Add to Firefox**, review the permissions and tap **Add**.
2. Open or reload [YouTube](https://m.youtube.com/) in Firefox. Tap **⋮ → Extensions → YouTweak** to open settings.

On desktop, use the Firefox button above and reload any open YouTube tabs.

</details>

<details>
<summary><strong>Safari on Mac, iPhone and iPad</strong> · Installation and setup</summary>

Look for the clapperboard icon on the App Store to find the Safari edition.

**YouTweak is only available in App Store regions outside mainland China.**

1. Install [YouTweak from the App Store](https://apps.apple.com/us/app/youtweak/id6788401713) and open the app.
2. Follow the prompts to enable the extension in Safari and allow access to YouTube. On iPhone or iPad, see the [illustrated setup guide](docs/en/help/ios.md#safari-enable).
3. Open YouTube in Safari. The extension works on the website only. It can’t change playback in the YouTube app.

App Store updates may arrive later than updates for other browsers.

</details>

## What can you change?

**Miss the old watch page?** Move the description back below the player and shrink the thumbnails in the recommendations column. [Try Rollback](https://youtweak.org/demo/?lang=en-US&tab=other&panel=other.rollback.title) to see each change independently. You can keep the new title font and still bring back the classic sidebar.

**Catching up on a series?** [Hide videos and comments](https://youtweak.org/demo/?lang=en-US&tab=other&panel=other.filters.name) that mention the show until you’ve seen the finale. You can also hide Shorts on Home and in search while keeping the Shorts shortcut in the sidebar.

**Switching between lectures, podcasts, and music?** Watch one channel at 1.5×, another at 2×, and start music videos at normal speed. To try it, open [Speed controls](https://youtweak.org/demo/?lang=en-US&tab=player&panel=player.playbackSpeed.tips.controls), turn on **Show speed buttons/speed slider**, and choose **Add → 1.25×**.

Open a section for instructions. Each screenshot links to the corresponding demo panel, where you can try the settings shown.

<details>
<summary><strong>Layout and navigation</strong> · Restore the old watch page and fit more videos on Home</summary>

Open **Other → Rollback**. If the description has moved to the side, turn on **Restore the old video description**. For a denser list beside the player, turn on **Restore compact recommendations (small thumbnails)**.

[![Rollback preview with the description below the player, compact recommendations and the classic sidebar enabled](docs/en/images/rollback.webp)](https://youtweak.org/demo/?lang=en-US&tab=other&panel=other.rollback.title)

The [four layout switches](https://youtweak.org/functions/#other-rollback) work independently. The dates next to the switches identify the YouTube redesigns they address. The result can vary with your window size and the layout YouTube serves to your account.

On **Home**, open **Other → Videos per row**, turn on **Lock number of videos per row**, and drag the slider. Try six on a wide screen or three for larger thumbnails. You can [choose from 1 to 15](https://youtweak.org/functions/#other-home-video-per-row), subject to the available width.

[![Home page preview showing six video thumbnails per row and the slider set to 6](docs/en/images/home.webp)](https://youtweak.org/demo/?lang=en-US&tab=other&panel=other.index.title)

You can also [save a video to several playlists](https://youtweak.org/functions/#other-multi-save) in one visit to the Save dialog.

</details>

<details>
<summary><strong>Feeds, comments, and Shorts</strong> · Filter spoilers, hide channels, and choose where Shorts appear</summary>

Open **Other → [Content filters](https://youtweak.org/functions/#other-filter-rules)** and select **Add rule**. Enter the show’s name under **Video · Title keyword**, then add it under **Comment · Keyword**. Matching ignores case and checks the original text before translation. Pause the rules when you catch up.

- **Channels and commenters.** Hide a channel or an author from a video or comment menu. Choose **Undo** if you change your mind. Filters affect your view only. You can reveal a hidden comment temporarily.
- **Long threads.** [Show channel names](https://youtweak.org/functions/#other-comment-nickname) beside handles and [expand long comments](https://youtweak.org/functions/#other-comment-auto-more) automatically.
- **Shorts.** [Control three placements independently](https://youtweak.org/functions/#other-shorts) — Home and search results, recommendations beside the player, and the sidebar shortcut. If you watch [desktop Shorts](https://youtweak.org/functions/#other-shorts-controls), you can move captions to the bottom and use speed controls, screenshots, rotation, mirroring, and volume boost.
- **Other distractions.** [Hide product recommendations and rating surveys](https://youtweak.org/functions/#other-anti-ad) without changing your content filters.

</details>

<details>
<summary><strong>Playback and shortcuts</strong> · Remember speeds, prefer 4K, and keep watching as you scroll</summary>

1. In **Player → Speed controls**, turn on **Show speed buttons/speed slider**. Pick your presets. Enable **Start music videos at 1× speed** to override saved speeds for videos YouTube classifies as music.
2. In **Player → Playback**, check that **Remember playback speed** and **Remember playback speed per channel** are both on.
3. Open a video and use the extension’s buttons or slider to set the speed. The next time it recognizes that channel, the extension [restores your choice](https://youtweak.org/functions/#player-speed-button-save).

[![Speed controls with four presets, the music video override and the speed slider enabled](docs/en/images/player.webp)](https://youtweak.org/demo/?lang=en-US&tab=player&panel=player.playbackSpeed.tips.controls)

YouTube’s speed menu and keyboard shortcuts also update your saved speed, even when the extension’s speed buttons are hidden.

| To do this                           | Try this                                                                                                                                                                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start in 4K                          | Set [preferred quality](https://youtweak.org/functions/#player-quality-auto-switch) to **4K (2160p)** and enable automatic switching. If 4K is unavailable, the extension picks the highest lower quality.                                                  |
| Fine-tune speed                      | Choose [presets from 0.25× to 10×](https://youtweak.org/functions/#player-speed-button-show). With at least two selected, drag the slider between them or adjust the wheel step.                                                                            |
| Read small code or diagrams          | Enable [mouse wheel zoom](https://youtweak.org/functions/#player-video-zoom-wheel) to magnify the video up to 4×. Drag to pan. [Capture a frame](https://youtweak.org/functions/#player-function-buttons-screenshot) for your notes.                                           |
| Keep watching while reading comments | Scroll past the video to open the [floating mini-player](https://youtweak.org/functions/#player-mini-player-scroll). It’s on by default. Drag it to move it or resize it from a corner.                                                                     |
| Make quiet videos audible            | Use [volume boost](https://youtweak.org/functions/#player-volume-booster-gain) for up to 5× gain. [Normalization](https://youtweak.org/functions/#player-volume-balance) can reduce jumps between videos. It may fetch the full audio track if loudness data is missing.       |
| Simplify the controls                | [Hide built-in buttons](https://youtweak.org/functions/#player-button-display-native), add [rotate, mirror, or in-page fullscreen](https://youtweak.org/functions/#player-function-buttons), and keep a [progress bar](https://youtweak.org/functions/#player-ui) visible when the controls fade. |

Under **Other → [Shortcuts](https://youtweak.org/functions/#other-shortcuts-custom)**, assign keys to hold for a temporary speed boost, step through frames, skip a set number of seconds, or copy a timestamped link. The recorder flags conflicts and single-key shortcuts stay out of the way while you type in search or comments.

</details>

<details>
<summary><strong>Subtitles and translation</strong> · Follow two languages at once and read comments in context</summary>

**Learning Spanish from cooking videos?** Keep the Spanish captions on screen and add an English line for unfamiliar words.

1. Open **Player → [Subtitle translation](https://youtweak.org/demo/?lang=en-US&tab=player&panel=player.subtitles.priority.title)**. In **Simple mode**, enable subtitle translation and choose **Bilingual translation**.
2. Set **Target language** to English. Turn on **Prefer subtitles provided with the video** to use an existing English track when available.
3. Turn on Spanish captions in the player. The video needs at least one caption track. Auto-generated captions work too.

With bilingual translation on, open **Player → [Subtitle style](https://youtweak.org/functions/#player-subtitle-style)** and enable styling. To make the translation easier to distinguish, open **Secondary subtitles**, turn off **Match primary style**, and change the size or color. Captions with custom layouts keep their original styling.

[![Subtitle style preview with two lines of captions, separate primary and secondary tabs, and style presets](docs/en/images/translation.webp)](https://youtweak.org/demo/?lang=en-US&tab=player&panel=player.subtitles.style.title)

- **Watch in several languages.** In [Advanced mode](https://youtweak.org/functions/#player-subtitle-mode), rank languages separately for each line. Use the optional subtitle panel in the player to switch sources or swap the rows.
- **Pick up where you left off.** Remember [whether captions are on by channel](https://youtweak.org/functions/#player-subtitle-save-status) and [which language you picked for a specific video](https://youtweak.org/functions/#player-subtitle-save-language).
- **Read the discussion.** Show [translated comments line by line](https://youtweak.org/functions/#translate-comment-line-by-line) beneath the original. Translate [titles, descriptions, and summaries](https://youtweak.org/functions/#translate) separately and [skip languages you already read](https://youtweak.org/functions/#translate-settings-never-translate).

</details>

<details>
<summary><strong>Insights and subtitle export</strong> · Save a transcript, compare codecs, and check audio tracks</summary>

**Need a transcript for your notes?** Open a video, go to **Insights → [Subtitles](https://youtweak.org/functions/#insights-subtitles-export)**, and click the download icon beside a track. Choose **Copy text** for plain text without timestamps. To keep the timing, select **SRT** or **VTT** and choose **Download**.

[![Export subtitles dialog for an English track, with Original only and SRT selected, plus Copy text and Download buttons](docs/en/images/export.webp)](https://youtweak.org/demo/?lang=en-US&tab=insights&panel=subtitles)

| What you need                                                                | Format             |
| ---------------------------------------------------------------------------- | ------------------ |
| Timed captions for a player or video editor                                  | **SRT** or **VTT** |
| Searchable text without timestamps                                           | **TXT**            |
| A single language with some positioning, color, and timing effects preserved | **ASS**            |
| YouTube’s raw caption data for one language                                  | **JSON3**          |

Translation options appear when the track supports translation and there’s a target language available. All five formats support a single language, either the original or the translation. Choose **SRT**, **VTT**, or **TXT** for both languages in one file.

**Curious why two quality options look different?** In **Insights → [Video qualities](https://youtweak.org/functions/#insights-video-formats)**, compare resolution, codec, frame rate, HDR, and bitrate. In the sample below, 2160p uses VP9 at 60 fps and 1080p uses H.264 at 30 fps.

[![Video qualities for the demo clip, comparing 2160p, 1080p and 720p with the playing format expanded](docs/en/images/insights.webp)](https://youtweak.org/demo/?lang=en-US&tab=insights&panel=videoFormats)

- Compare [audio formats](https://youtweak.org/functions/#insights-audio-formats) and see which [audio tracks](https://youtweak.org/functions/#insights-audio-tracks) are available in other languages.
- Check [regional availability](https://youtweak.org/functions/#insights-regions) and [playback restrictions](https://youtweak.org/functions/#insights-restrictions). These views leave access restrictions in place.
- Compare [localized thumbnails, titles, and descriptions](https://youtweak.org/functions/#insights-language-versions) across interface languages. For debugging, inspect [raw player and watch page data](https://youtweak.org/functions/#insights-raw). Remove personal details and temporary URLs before sharing.

</details>

<details>
<summary><strong>YouTube Music</strong> · Practice at a slower tempo and follow translated lyrics</summary>

In **Player → Playback**, scroll down to [YouTube Music](https://youtweak.org/functions/#player-music-controls). These options are off by default. Turn on **Show playback speed**. The speed control appears in the playback bar on [YouTube Music](https://music.youtube.com/).

[![YouTube Music settings with speed controls, volume adjustment by mouse wheel, and separate speed and volume memory](docs/en/images/music.webp)](https://youtweak.org/demo/?lang=en-US&tab=player&panel=player.playbackOptions&target=music-playback)

- **Practice a tricky passage.** Enable **Show “Pitch follows playback speed” button** to add the [pitch toggle](https://youtweak.org/functions/#player-speed-pitch) to the playback bar. Leave the toggle off to slow down a song in its original key.
- **Keep your listening settings.** Enable **Adjust volume with the mouse wheel** for fine control. You can save speed, volume, and gain independently. These values stay in YouTube Music’s local site storage in this browser.
- **Follow the lyrics.** Enable **Translate → Watch page → Translate lyrics**. When lyrics are available, read the translation alongside the original or copy and export lyrics from Insights.

</details>

<details>
<summary><strong>Appearance, widgets, and backups</strong> · Customize each site and take your settings to another browser</summary>

In **Other → [Widgets](https://youtweak.org/functions/#other-widgets)**, open **Audio Visualizer** and pick a spectrum style, palette, and direction. You can limit it to music videos. An experimental metronome can also mark the beat as you listen.

[![Audio Visualizer with four spectrum styles, color palettes, direction and maximum height controls](docs/en/images/spectrum.webp)](https://youtweak.org/demo/?lang=en-US&tab=other&panel=other.widgets.title&target=other.widgets.club)

- **Long playlists.** Let the extension handle the [“Video paused. Continue watching?” prompt](https://youtweak.org/functions/#player-other-nonstop).
- **Appearance.** Change the [region label beside the logo](https://youtweak.org/functions/#other-appearance-logo-country-code) or enable [custom CSS](https://youtweak.org/functions/#other-custom-css-inject) separately for YouTube and YouTube Music.
- **Layout experiments.** Compare [experiment flags](https://youtweak.org/functions/#other-experiments-flags) for your page and a signed-out visitor. If a change breaks the layout, [reset the experiment settings](https://youtweak.org/functions/#general-config-reset-experiments) for that site.
- **Moving browsers.** Go to **General → Manage settings → [Export settings](https://youtweak.org/functions/#general-config-export)** and save a JSON file. Select **Include cloud and local memory** to take channel speeds and subtitle choices with you. [Review the import](https://youtweak.org/functions/#general-config-import) before replacing saved preferences.

</details>

## Privacy

- **Settings and playback preferences** use your browser’s local or synced storage. Subtitle language choices for individual videos stay local.
- **Online translation** sends text from enabled features directly to Google Translate. This can include titles, descriptions, comments, captions, and lyrics. Detecting a language may require sending text before the extension can decide whether to skip it. Turn off translation for any content you want to keep out of those requests.
- **Usage statistics are off by default.** Where available, **General → Usage Statistics** lets you preview the data, share basic information, optionally include filtered feature settings, or opt out. Basic information includes a random identifier, extension version, browser, operating system, and interface language.
- Statistics exclude watch history, video IDs, accounts, saved playback preferences, filter keywords, and custom CSS text. The extension sends no statistics during private browsing. You can block `analytics.youtweak.org` without affecting other features.

[Read the privacy policy, including permission use and network requests](https://youtweak.org/privacy/)

## Feedback and contributions

YouTube rolls out changes gradually, so two people can see different layouts on the same video. [Search existing issues](https://github.com/dark495x/YouTweak/issues) or [report a bug or suggest a feature](https://github.com/dark495x/YouTweak/issues/new/choose). Include your browser and extension versions, the site you’re using, relevant settings, and steps to reproduce the problem. Redact personal details from screenshots.

- **Releases.** See [what changed](https://youtweak.org/changelog/) and [download release packages](https://github.com/dark495x/YouTweak/releases/latest). Store updates can arrive at different times.
- **Community.** Ask questions in the [Telegram group](https://t.me/YouTubeTweak) or follow the [announcement channel](https://t.me/YTTweak).
- **Translations.** If a label sounds unnatural in your language, [find your locale](src/assets/i18n) and suggest a change. A screenshot and the menu path help reviewers see the phrase in context.

### Local development

With Node.js 24 and npm, run these commands from the repository root.

```sh
npm i
npm run dev
```

For Chrome, load `.output/chrome-mv3-dev` as an unpacked extension. On Windows, `npm run dev:chrome` opens a dedicated Chrome profile on debug port `9336` and loads YouTweak if missing. Each launch reloads the development extension and waits for both content scripts to register before opening the test video. If Chrome lacks the required DevTools commands, use **Load unpacked** in `chrome://extensions`. Keep the terminal open while you edit.

For Firefox, run `npm run dev:firefox`. This opens a dedicated Firefox profile, temporarily installs the extension and starts the Firefox DevTools Remote Debugging Protocol (RDP) server on loopback TCP `127.0.0.1:9337`. To load it manually, run `npm run dev:firefox -- --no-open` and select `.output/firefox-mv2-dev/manifest.json` in `about:debugging`.

For Firefox on Android, start the emulators, enable **Remote debugging via USB** in Firefox and run `npm run dev:firefox:android` with Android SDK Platform-Tools installed. The launcher checks `PATH`, `ANDROID_HOME`, `ANDROID_SDK_ROOT` and the default SDK location. Set `ADB_PATH` in `.env` to select a specific executable. By default this targets all online emulators. Set `YTT_ANDROID_DEVICES` to one serial or a comma-separated list from `adb devices` to select specific devices. If unset, `ANDROID_SERIAL` is honored. Set `YTT_FIREFOX_APK` to override `org.mozilla.firefox`.

The Android command uses `.output/firefox-android-mv2-dev` and forwards the selected Vite port over ADB. Keep the command running for popup HMR and automatic extension uploads. Accept the debugging prompt if shown. Starting or stopping the session restarts or closes Firefox on the selected devices.

Run the Chrome and Firefox commands in separate terminals to debug both browsers at once. Vite takes the first free port starting at `3000` or `YTT_DEV_PORT`. Changes to build configuration restart Vite and keep the browser open.

Pass `--host` and `--port` to `dev`, `dev:firefox` or `dev:safari` to set the Vite bind address and starting port, for example `npm run dev:firefox -- --host localhost --port 3100`. For `dev:chrome`, `--port` selects the Chrome debugging port. Use `YTT_DEV_PORT` to set the Vite port for that command.

<details>
<summary><strong>Build and load a local copy</strong> · Chrome, Edge, Firefox, and Safari</summary>

After installing dependencies, run the command for your browser. You can load the build without running the development server.

- **Chrome** — Run `npm run build`. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `.output/chrome-mv3`.
- **Edge** — Run `npm run build:edge`. Open `edge://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `.output/edge-mv3`.
- **Firefox on desktop** — Run `npm run build:firefox`. In `about:debugging`, select **This Firefox → [Load Temporary Add-on](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/)** and open `.output/firefox-mv2/manifest.json`. Reload it after restarting Firefox.
- **Safari on Mac** — Run `npm run build:safari`. In **Safari → Settings → Developer**, choose [Add Temporary Extension](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) and select `.output/safari-mv2`. This works without Xcode. Load it again after quitting Safari or after 24 hours. Temporary loading is unavailable on iPhone and iPad.

Chrome can load the unpacked extension without a signing key. If the key is missing, `npm run build` skips CRX signing and keeps the unpacked extension. With a valid key, it also produces a signed CRX file.

</details>

### Contributors and star history

Thank you to everyone who reports bugs, tests fixes, contributes code, and [translates YouTweak](docs/TRANSLATORS.md).

<a href="https://github.com/dark495x/YouTweak/graphs/contributors"><img src="https://contrib.rocks/image?repo=dark495x/YouTweak" alt="YouTweak contributors" /></a>

<a href="https://star-history.com/#dark495x/YouTweak&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=dark495x/YouTweak&amp;type=Date&amp;theme=dark" />
    <img width="100%" src="https://api.star-history.com/svg?repos=dark495x/YouTweak&amp;type=Date" alt="GitHub stars for YouTweak over time" />
  </picture>
</a>

---

<p align="center">
  <a href="https://youtweak.org/">Website</a> · <a href="LICENSE">GPL-3.0-only</a> · <a href="docs/THIRD_PARTY_NOTICES">Third-party notices</a><br />
  YouTweak is an independent open-source project with no affiliation with YouTube or Google.
</p>
