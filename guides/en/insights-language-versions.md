[Feature index](README.md#insights) · [中文](../zh-cn/insights-language-versions.md) · [日本語](../ja/insights-language-versions.md)

<a name="insights-language-versions"></a>

# Language versions

Compare titles, descriptions and thumbnails across interface languages. Reopen the same video to continue from cached results.

<a name="insights-language-versions-query"></a>

## Select Languages and Query in Batches

Select the interface languages you want to compare and click Load. Start with a few languages and add more in batches. Opening this page alone makes no new query.

| Settings path                  | Default                                                                                                                                                 | Introduced in | Release date |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------ |
| `Insights → Language versions` | `Manual start. Language selector collapsed. First 10 remaining languages selected by popularity. Up to 10 languages initially, 10 per subsequent batch` | `v2.0.0`      | `2026-09-14` |

- **Languages to check** the single-line entry shows the selected count. Open the picker to search by language name or code. Click a language to toggle it or hold Shift to select a range in the filtered list. Select all and Clear selection apply to all available languages. Languages that have been loaded or restored from the cache are removed from the available options.
- **Subsequent batches** choose up to 5, 10, 20, or 50 languages per batch. Changing this number selects that many remaining popular languages again without starting a query automatically.
- **Loading button** processes selected, unloaded languages in list order. The initial loading limit applies when no results have been loaded. After restoring the cache, the "Continue loading" batch size is used. Once every currently selected language loads successfully, the next batch of remaining languages is selected, but requires another click to continue. Completing only the current selection does not show "All languages have been loaded".
- **Stop** stops subsequent queries in the current batch. A request already sent finishes first, so "Stopping" may appear briefly after clicking. Retrieved results are retained.

Queries run one at a time, with each language starting immediately after the previous one completes, without an additional pause. Language selection and batch size cannot be changed during a query. Closing the popup also stops subsequent queries, although a request already sent may still finish. If a language query fails, the current batch stops and can be retried later. If YouTube limits requests, a prompt appears and queries pause for 60 seconds. If the video changes or you leave the watch page, reopen Insights before querying again.

Avoid using this feature too quickly or frequently, as YouTube may block requests. If localized content is unavailable, YouTube may return the original version, so these results do not confirm which translations the creator supplied.

Languages are ordered by estimated internet users, with regional variants last. Ordering data is adapted from [OBDILCI V6 (July 2025)](https://www.obdilci.org/projects/main/), using the [original spreadsheet’s INTERNAUTES L1+L2 column](https://www.obdilci.org/wp-content/uploads/2025/07/ResultsV6.xlsx): estimated connected first- and second-language speakers, not a globally deduplicated headcount. For a few aggregated or missing languages, [CLDR 48 language populations](https://raw.githubusercontent.com/unicode-org/cldr/release-48/common/supplemental/supplementalData.xml) multiplied by [World Bank internet-use rates (IT.NET.USER.ZS)](https://data.worldbank.org/indicator/IT.NET.USER.ZS) are used to split totals proportionally or fill gaps. The adapted ordering data retains the [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/).

<a name="insights-language-versions-view"></a>

## View Thumbnails, Titles, and Descriptions

After loading the languages, open a version card to read the full title and description. Select another card to compare wording and thumbnails.

| Settings path                  | Default                                                             | Introduced in | Release date |
| ------------------------------ | ------------------------------------------------------------------- | ------------- | ------------ |
| `Insights → Language versions` | `Show version cards with descriptions and language lists collapsed` | `v2.0.0`      | `2026-09-14` |

Results with identical thumbnails, titles, and descriptions are combined into one version. Cards show the thumbnail, language and title. The number of cards per row adapts to the available width. Click a card to expand its full title and description below the row. Click it again to collapse it, or select another card to switch versions. Use the thumbnail link in the expanded view to open the full image in a new tab.

Expand the interface language list to see which languages returned this version and which other versions share its thumbnail or text. Interface languages only indicate the language used for each query. Automatic detection of the text language can also be inaccurate.

<a name="insights-language-versions-cache"></a>

## Reuse Local Query Results

Reopen the panel on the same video to reuse the language versions stored in this browser. Run the query again on a different browser or device.

| Settings path                  | Default                                                                                                    | Introduced in | Release date |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------- | ------------ |
| `Insights → Language versions` | `Stored locally in this browser per video. Valid for 60 minutes. Checked and cleaned when the popup opens` | `v2.0.0`      | `2026-09-14` |

Successful query results are cached automatically and can be restored directly when the popup reopens, reducing repeated queries. If the current video has valid cached results when the popup opens, all of its still-valid language results are renewed for the validity period stated above. Entries for other videos are not renewed, and expired results are not restored to a valid state.

There is no timed cache cleanup while the popup stays open. After results are restored, their languages are removed from the available options, and the remaining popular languages are selected according to the query feature's preselection rules. If all languages already have valid cached results, no languages are preselected.
