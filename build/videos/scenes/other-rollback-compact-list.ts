import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-rollback-compact-list";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
	},
	popup: {
		tab: "other",
		panel: "other.rollback.title",
		setting: "rollback.compactList",
		label: "other.rollback.checkbox.compactList",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "#related yt-lockup-view-model",
	},
	after: {
		kind: "box",
		selector: "#related yt-lockup-view-model",
	},
} satisfies Scene;
