import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-global-video-list-title";
export default {
	id,
	duration: 10,
	page: { search: "forest waterfall 4k relaxation", settings: { "shorts-blocker.enable.index": true } },
	popup: {
		tab: "translate",
		panel: "translate.global.title",
		setting: "translate.enable.videoListTitle",
		label: "translate.global.checkbox.videoListTitle",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: "ytd-search ytd-video-renderer h3" },
	after: { kind: "box", selector: "ytd-search ytd-video-renderer .yttweak-video-list-title-translate", japanese: true },
} satisfies Scene;
