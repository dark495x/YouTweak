import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-home-video-per-row";
export default {
	id,
	duration: 10,
	page: {
		topic: "White noise",
		excludeTitles: [
			"black screen",
			"pink noise",
			"brown noise",
			"fan noise",
			"pink screen",
			"asmr",
			"headphone",
			"chiropractor",
			"startup sounds",
			"pomodoro",
			"screen saver",
			"spongebob",
		],
		settings: { "shorts-blocker.enable.index": true },
	},
	popup: {
		tab: "other",
		panel: "other.index.title",
		setting: "index.videoPerRow.enable",
		label: "other.index.checkbox.videoPerRow",
		hint: captions[id].toggle,
	},
	slider: {
		setting: "index.videoPerRow.count",
		values: [4, 5, 6],
		preview: "#other-home .feed article .cover",
		hint: captions[id].drag,
	},
	before: { kind: "count", columns: 3 },
	after: { kind: "count", columns: 6 },
} satisfies Scene;
