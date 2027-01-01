import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-rollback-title-font";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 350,
	},
	popup: {
		tab: "other",
		panel: "other.rollback.title",
		setting: "rollback.titleFont",
		label: "other.rollback.checkbox.titleFont",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-watch-metadata h1",
	},
	after: {
		kind: "box",
		selector: "ytd-watch-metadata h1",
	},
} satisfies Scene;
