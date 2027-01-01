import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-survey";
export default {
	id,
	duration: 9,
	highlightAfter: false,
	page: { topic: "All", settings: { "shorts-blocker.enable.index": true, "other.antiAD.enable": true } },
	before: { kind: "box", selector: "ytd-inline-survey-renderer" },
	after: { kind: "box", selector: "ytd-rich-item-renderer h3", absent: "ytd-inline-survey-renderer" },
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enableSurvey",
		label: "other.antiAD.checkbox.enableSurvey",
		hint: captions[id].toggle,
	},
} satisfies Scene;
