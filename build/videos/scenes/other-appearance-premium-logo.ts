import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-appearance-premium-logo";
export default {
	id,
	duration: 10,
	page: {
		reload: true,
		search: "forest waterfall 4k relaxation",
		settings: {
			"shorts-blocker.enable.index": true,
			"other.premiumLogo.enable": false,
		},
	},
	popup: {
		tab: "other",
		panel: "other.appearance.title",
		setting: "other.premiumLogo.enable",
		label: "other.appearance.checkbox.premiumLogo",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-masthead #logo",
	},
	after: {
		kind: "box",
		selector: "ytd-masthead #logo",
	},
} satisfies Scene;
