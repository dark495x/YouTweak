import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-crisis-panel";
const card = "ytd-watch-flexy ytd-emergency-onebox-renderer";
export default {
	id,
	duration: 11,
	highlightAfter: false,
	page: { watch: "BKl4gZDWP34", settings: { "other.autoSkipWarning": false } },
	before: { kind: "box", selector: card },
	after: { kind: "box", selector: "ytd-watch-metadata h1", absent: card },
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enableCrisisPanel",
		label: "other.antiAD.checkbox.enableCrisisPanel",
		hint: captions[id].toggle,
	},
} satisfies Scene;
