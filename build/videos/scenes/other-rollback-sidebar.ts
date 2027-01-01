import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-rollback-sidebar";
export default {
	id,
	duration: 10,
	page: {
		reload: true,
		settings: {
			"shorts-blocker.enable.index": true,
			"shorts-blocker.enable.menu": false,
		},
	},
	popup: {
		tab: "other",
		panel: "other.rollback.title",
		setting: "rollback.sidebar",
		label: "other.rollback.checkbox.sidebar",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-guide-renderer #sections > ytd-guide-section-renderer:first-child, ytd-mini-guide-entry-renderer",
	},
	after: {
		kind: "box",
		selector: "ytd-guide-renderer #sections > ytd-guide-section-renderer:first-child, ytd-mini-guide-entry-renderer",
	},
} satisfies Scene;
