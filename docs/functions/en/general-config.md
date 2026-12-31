[Feature index](README.md#general) · [中文](../zh-cn/general-config.md) · [日本語](../ja/general-config.md)

<a name="general-config"></a>

# Manage settings

Back up settings before switching devices. Regular settings and experiment flags have separate reset controls.

<a name="general-config-export"></a>

## Export Settings

Before switching browsers, download a JSON backup or copy the settings as text. Select the playback memories you want to take with you before exporting.

| Settings path               | Default                                         | Introduced in | Release date |
| --------------------------- | ----------------------------------------------- | ------------- | ------------ |
| `General → Manage settings` | `Export regular settings only. Memory excluded` | `v1.0.1`      | `2025-06-09` |

**Firefox for Android** does not sync extension data across devices, even when you sign in to your Mozilla account. To transfer saved speeds and subtitle preferences, select **Also export memory** and confirm the memory import on the other device.

- Include memory to back up global and per-channel YouTube preferences for speed, captions and saved pitch choices, plus locally stored subtitle languages for individual videos.

- Leave this unchecked for settings only. Site-local YouTube Music speed and volume, mobile volume and saved volume boost levels are excluded even when memory is included.
- When "Also export memory" is checked, if reading memory fails, the export dialog displays an error message and temporarily disables the copy button to prevent copying an incomplete backup.
- The exported content is copied to the clipboard. If copying fails, you can manually select and copy the text.
- The backup excludes usage statistics preferences and ID, experiment switches, collapsed previews, page positions and cached Insights results.

<a name="general-config-import"></a>

## Import Settings

Select the backup file or paste its text. Review how many settings will change before confirming. Approve any playback memories separately.

| Settings path               | Default                                                               | Introduced in | Release date |
| --------------------------- | --------------------------------------------------------------------- | ------------- | ------------ |
| `General → Manage settings` | `Import regular settings only. Memory requires separate confirmation` | `v1.0.1`      | `2025-06-09` |

- If the backup is unrecognized, saved preferences have an invalid format, or sync storage is full, follow the prompt to check the backup or free up space. If your general settings were saved but local memory could not be written, retry saving just the local memory.
- If the imported content includes cloud-synced or local per-video memory, the panel requires separate confirmation to import it. Without confirmation, only regular settings are imported.
- After confirmation, each memory category included in the backup replaces the corresponding current memory entirely rather than merging with it. If an included category is empty, its current memory is cleared.
- Memory categories absent from the backup remain unchanged. For example, importing an older backup without local memory does not clear existing per-video subtitle language memories.
- Imported per-video subtitle language memories remain local to the current browser and are not moved to cloud sync.

<a name="general-config-reset"></a>

## Reset Settings

To start over, back up your configuration and confirm the reset. Regular settings return to their defaults while saved playback preferences remain.

| Settings path               | Default                                            | Introduced in | Release date |
| --------------------------- | -------------------------------------------------- | ------------- | ------------ |
| `General → Manage settings` | `Restore regular settings. Retain existing memory` | `v1.0.0`      | `2025-05-19` |

- A confirmation prompt appears before reset.
- After reset, the panel returns to the "Player" page.
- Resetting regular settings does not clear cloud-synced or local per-video memory. To migrate or replace memory, use the memory options in import/export.

<a name="general-config-reset-experiments"></a>

## Reset experiment flags

If the experiments panel cannot load, select the affected YouTube tab. Choose the experiment reset in settings management and confirm the site. This clears every override for that site, including unavailable flags, then reloads the tab. Other settings remain intact.

| Settings path               | Default                                                              | Introduced in | Release date |
| --------------------------- | -------------------------------------------------------------------- | ------------- | ------------ |
| `General → Manage settings` | `Clear all overrides for the current site after manual confirmation` | `v3.0.0`      | `2026-12-13` |

## Related features

- [Experiment flags](other-experiments.md)
