import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-watch-video-description";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 600,
	},
	popup: {
		tab: "translate",
		panel: "translate.watch.title",
		setting: "translate.enable.videoDescription",
		label: "translate.watch.checkbox.videoDescription",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-watch-metadata #description",
	},
	after: {
		kind: "box",
		selector: ".yttweak-video-description-translate",
		japanese: true,
	},
} satisfies Scene;
