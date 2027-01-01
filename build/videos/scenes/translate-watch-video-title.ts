import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-watch-video-title";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 380,
	},
	popup: {
		tab: "translate",
		panel: "translate.watch.title",
		setting: "translate.enable.videoTitle",
		label: "translate.watch.checkbox.videoTitle",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-watch-metadata h1",
	},
	after: {
		kind: "box",
		selector: ".yttweak-video-title-translate",
		japanese: true,
	},
} satisfies Scene;
