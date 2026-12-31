[Feature index](README.md#other) · [中文](../zh-cn/other-experiments.md) · [日本語](../ja/other-experiments.md)

<a name="other-experiments"></a>
<a name="other-experiments-flags"></a>

# Experiment flags

If the same video looks different across accounts, compare the current page with an anonymous visit. Change one flag at a time to identify which one affects the layout.

| Settings path              | Default                                              | Introduced in | Release date |
| -------------------------- | ---------------------------------------------------- | ------------- | ------------ |
| `Other → Experiment flags` | `Follow YouTube, filtered by “Possible experiments”` | `v3.0.0`      | `2026-12-13` |

To investigate why the same video looks different across accounts, compare the current page with a guest visit. “Possible experiments” lists flags originally enabled on this page but disabled or absent in the guest sample. Other filters include “Guest only”, “All differences”, “All flags”, and “Modified only”. Flags missing from the current page are read-only. Sign-in status, membership benefits, and the guest’s own experiment assignments can all cause differences.

When you open this panel, the extension requests the same video’s watch page without cookies, or the home page if you are elsewhere. Guest settings are cached in this tab for 30 minutes and fetched again if the video, language, region, or client version changes. Click “Refresh comparison” to update the comparison immediately without reloading the video or discarding pending edits.

On YouTube, open “Other → Experiment flags” to search the on/off flags supplied by the current page, player, and player client. Filter by source or click a flag name to copy it. The list can vary by account or page.

Default follows the original YouTube value shown in parentheses. Choose ON or OFF to override it. Apply and reload saves your choices for this site and reloads the current tab. Other tabs pick up the changes on their next load. Choices do not sync across devices.

Change a few flags at a time. Use Modified only to revert individual changes or Reset this page to reset flags available here, then apply. Saved flags missing from the page or no longer boolean are skipped and kept. Some experiments are controlled by the server.

## Related features

- [Manage settings](general-config.md)
