[Feature index](README.md#general) · [中文](../zh-cn/general-preferences.md) · [日本語](../ja/general-preferences.md)

<a name="general-language"></a>
<a name="general-preferences"></a>

# Preferences

Change the panel language and learn when update, reload and compatibility notices appear.

<a name="general-language-switch"></a>

## Display language

Choose the language for the extension panel. You can keep the controls in English and translate video titles into Japanese by selecting the translation language separately.

| Settings path           | Default                                                 | Introduced in | Release date |
| ----------------------- | ------------------------------------------------------- | ------------- | ------------ |
| `General → Preferences` | `Follow browser language. Use English when unsupported` | `v1.0.1`      | `2025-06-09` |

- Language switching immediately affects the extension panel.
- The page provides an entry for translation contributors, making it convenient to view or participate in translation.

<a name="general-update-notice"></a>
<a name="general-update-notice-disable"></a>

## Update and compatibility notices

Turn on “Disable update notices” to skip badges and automatic release notes for regular updates. Major announcements may still appear once.

| Settings path           | Default | Introduced in | Release date |
| ----------------------- | ------- | ------------- | ------------ |
| `General → Preferences` | `Off`   | `v1.2.1`      | `2026-07-21` |

- When this option is disabled, reminders for unread new version notes are shown.
- The unread badge compares the first three parts of the version number. An update that changes only the fourth revision part does not display the `new` badge again.
- This option only disables new version note notifications. It does not prevent the browser from checking for, downloading, or installing extension updates.
- With notifications disabled, you can still view the changelog under “About” or click “Check for updates” to check manually.

<a name="general-update-notice-version"></a>

### Available Update Prompt

When General shows an available update, read the changelog before deciding whether to finish watching or update now.

| Settings path           | Default                                              | Introduced in | Release date |
| ----------------------- | ---------------------------------------------------- | ------------- | ------------ |
| `General → Preferences` | `Shown automatically when a new version is detected` | `v1.0.1`      | `2025-06-09` |

#### Available actions

- View changelog.
- Update now.

- Normally, after all YouTube tabs are closed, the browser automatically completes the extension update.
- Clicking "Update now" reloads the extension and refreshes opened YouTube tabs after the update completes.
- "Disable Update Notifications" only disables unread new version note notifications. It does not disable the prompt shown when the browser has detected an available update.

<a name="general-update-notice-reload-page"></a>

### YouTube Page Reload Required Prompt

An open video tab may need a reload after an extension update or a settings change. Finish the current section before using the reload prompt.

| Settings path           | Default                            | Introduced in | Release date |
| ----------------------- | ---------------------------------- | ------------- | ------------ |
| `General → Preferences` | `Detected and shown automatically` | `v1.0.1`      | `2025-06-09` |

#### Available actions

- **Refresh current page** reloads only the YouTube page showing the prompt.
- **Refresh all YouTube pages** appears in prompts caused by settings changes and reloads all open YouTube tabs in the browser at once.

- There is no separate option in the settings panel.
- When an extension update invalidates the connection, the prompt only provides a button to refresh the current page.
- Refreshing reloads the page content, so you can wait until you have finished your current browsing activity before clicking.
- After reloading, the page uses the new extension state.

<a name="general-update-notice-compatibility"></a>

### Compatibility Warning

If two extensions modify the same subtitles or audio, review the listed features in General. Disable overlapping options one at a time and reload the video to compare.

| Settings path           | Default                                    | Introduced in | Release date |
| ----------------------- | ------------------------------------------ | ------------- | ------------ |
| `General → Preferences` | `Shown when affected features are enabled` | `v1.1.3`      | `2025-12-03` |

General lists the relevant features when you use subtitle styling or translation, volume balancing, the Premium logo or a custom country label. The warning also appears in advanced mode with secondary subtitles or an automatically translated primary track.

#### Why a reload helps

- These features change how YouTube loads captions, audio or page data.
- This adjustment may cause page abnormalities because of YouTube redesigns, network issues, or browser restrictions.

#### Troubleshooting

- If playback, captions, page loading or purchases fail, disable the listed features one at a time and reload to identify the cause.

## Related features

- [Languages](translate-settings.md)
- [General overview](general-about.md)
