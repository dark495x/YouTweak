[Feature index](README.md#insights) · [中文](../zh-cn/insights-raw.md) · [日本語](../ja/insights-raw.md)

<a name="insights-raw"></a>
<a name="insights-raw-view"></a>

# Raw data

To trace a value, choose player or watch-page data. Search for the same field in the current and anonymous responses to compare them.

| Settings path         | Default                             | Introduced in | Release date |
| --------------------- | ----------------------------------- | ------------- | ------------ |
| `Insights → Raw data` | `Player data from the current page` | `v3.0.0`      | `2026-12-13` |

To verify figures in Insights or investigate missing information, switch between “playerResponse” (player data) and “watchNextResponse” (watch page data), then choose “Current page” or “Anonymous”. Anonymous results may differ from those you see when signed in.

- Click “Find JSON” or press Ctrl+F (⌘F on Mac) to search. Use the up and down arrows to move between matches and Esc to close the search. Press Ctrl+A or ⌘A in the preview to select all.
- Click “Copy JSON” or “Download JSON” to get the full data for the current selection. If the formatted JSON exceeds 500,000 characters, preview and search are skipped. You can still copy or download the full JSON. Export is unavailable if no data was retrieved.
- Data may contain personal information and temporary links. Check it before sharing.

## Related features

- [Overview](insights-info.md)
