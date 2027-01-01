import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-shorts-menu";
export default {
	id,
	duration: 10,
	page: {
		search: "forest waterfall 4k relaxation",
		settings: {
			"shorts-blocker.enable.index": true,
			"other.premiumLogo.enable": false,
		},
	},
	popup: {
		tab: "other",
		panel: "other.shorts.title",
		setting: "shorts-blocker.enable.menu",
		label: "other.shorts.checkbox.enableMenu",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: 'ytd-guide-entry-renderer a[title="Shorts"]',
	},
	after: {
		kind: "box",
		selector: 'ytd-guide-entry-renderer a[title="You"]',
		absent: 'ytd-guide-entry-renderer a[title="Shorts"]',
	},
} satisfies Scene;
