import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-watch-video-summary";
export default {
	id,
	duration: 10,
	page: { watch: "0e3GPea1Tyg", time: 14, scrollTo: "ytd-watch-metadata .videoSummaryContentViewModelParagraphContainer" },
	before: { kind: "box", selector: ".videoSummaryContentViewModelParagraphContainer" },
	after: { kind: "box", selector: ".yttweak-video-summary-translate-expanded", japanese: true },
	popup: {
		tab: "translate",
		panel: "translate.watch.title",
		setting: "translate.enable.videoSummary",
		label: "translate.watch.checkbox.videoSummary",
		hint: captions[id].toggle,
	},
} satisfies Scene;
