import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-playables";
export default {
	id,
	duration: 9,
	highlightAfter: false,
	page: {
		settings: { "shorts-blocker.enable.index": true },
		scrollTo: "ytd-rich-section-renderer:has(ytd-mini-game-card-view-model,mini-game-card-view-model)",
	},
	before: { kind: "box", selector: "ytd-rich-section-renderer:has(ytd-mini-game-card-view-model,mini-game-card-view-model)" },
	after: {
		kind: "box",
		selector: "ytd-rich-grid-renderer ytd-rich-item-renderer",
		absent: "ytd-rich-section-renderer:has(ytd-mini-game-card-view-model,mini-game-card-view-model)",
	},
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enablePlayables",
		label: "other.antiAD.checkbox.enablePlayables",
		hint: captions[id].toggle,
	},
} satisfies Scene;
