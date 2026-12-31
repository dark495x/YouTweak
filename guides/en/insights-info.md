[Feature index](README.md#insights) · [中文](../zh-cn/insights-info.md) · [日本語](../ja/insights-info.md)

<a name="insights-info"></a>

# Overview

Check the current video’s details, playback restrictions and available features.

<a name="insights-info-view"></a>

## View Video Information

Open a regular video or Short, then open Insights. Click a number for quality, audio, captions or regions in the overview to inspect that list.

| Settings path         | Default                                              | Introduced in | Release date |
| --------------------- | ---------------------------------------------------- | ------------- | ------------ |
| `Insights → Overview` | `Read current video information when Insights opens` | `v2.0.0`      | `2026-09-14` |

The top section shows the thumbnail, title, duration, channel, subscriber count, views, likes, and date. Click a figure in the overview to compare video qualities, audio, subtitles, or regions in detail. The highest specifications indicate what the video offers. Actual playback quality may differ.

Basic information includes the category, duration, video and audio codecs, display specifications, and sample rate. Click the video ID, channel ID, or an individual tag to copy it for comparison or search. You can also expand the description below.

A loading state is shown while information is being read. Information that could not be retrieved appears as "—" or unknown. It should not be interpreted as zero or as confirmation that there are no restrictions.

If a prompt requires confirmation on the page, return to YouTube and click "I understand and wish to proceed", then reopen Insights. Some information is only available after completing the confirmation on the page.

<a name="insights-restrictions"></a>
<a name="insights-restrictions-view"></a>

## View Playback Restrictions and Available Capabilities

If a video will not play, read the restriction at the top of Overview first. Then check the capabilities below it and let pending results finish loading.

| Settings path         | Default                        | Introduced in | Release date |
| --------------------- | ------------------------------ | ------------- | ------------ |
| `Insights → Overview` | `Shown when you open Overview` | `v2.0.0`      | `2026-09-14` |

To find out why a video won’t play, check the restriction notices at the top of the overview, then review the available features below. A check mark indicates availability, a dash indicates absence, a question mark means the status is unknown, and an ellipsis means loading is in progress.

### Reading the indicators

| Item                        | Meaning                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| No regional restrictions    | Whether the video can be watched in every country and region covered.                                                                   |
| Family friendly             | Whether YouTube marks the video as suitable for family viewing.                                                                         |
| Comments                    | Whether an available comments entry or comment information was retrieved. The comment count may also appear.                            |
| Premium quality             | Whether Premium enhanced-bitrate quality is listed.                                                                                     |
| Transcript                  | Whether a transcript entry is available.                                                                                                |
| Clips allowed               | Whether an entry for creating clips from the video is available.                                                                        |
| Storyboard                  | Whether the progress bar provides preview thumbnails.                                                                                   |
| Sign-in restriction         | Whether watching requires signing in independently of age verification.                                                                 |
| Suicide warning             | Whether reminders or support information related to self-harm, suicide, or other crisis content appear.                                 |
| Copyright block             | Whether playback is reported as unavailable for copyright reasons.                                                                      |
| Community Guidelines block  | Whether playback is reported as unavailable for violating the Community Guidelines.                                                     |
| Other playback restrictions | Whether playback restrictions exist that do not fall into the other recognized categories.                                              |
| Age restriction             | Whether viewers must meet the required age or complete age confirmation.                                                                |
| Unlisted video              | Whether the video is marked as unlisted and usually requires a link to access.                                                          |
| Private video               | Whether the video is marked as private and can only be accessed by its publisher and authorized viewers.                                |
| Members only                | Whether paid channel membership is required.                                                                                            |
| Made for kids               | Whether the video is identified as content for children, YouTube may limit related interactions and playback capabilities.              |
| Embedding allowed           | Whether playback can be embedded on other websites.                                                                                     |
| Ad serving                  | Whether the information currently retrieved includes ad-serving data. Missing data does not confirm that the video cannot earn revenue. |
| Shorts allowed              | Whether YouTube marks the video as usable for Shorts.                                                                                   |

These markers help explain the information currently available. They do not bypass sign-in, age, membership, regional, or other viewing restrictions. An unknown state also cannot establish whether a restriction exists or not.

## Related features

- [Region availability](insights-regions.md)
- [Video qualities](insights-video-formats.md)
- [Enhancements](other-enhancements.md)
