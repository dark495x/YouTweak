import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-ui-time-tag";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		controls: false,
	},
	popup: {
		tab: "player",
		panel: "player.ui.title",
		setting: "player.ui.progress.enableTag",
		label: "player.ui.checkbox.progressEnableTag",
		section: 1,
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "#movie_player",
	},
	after: {
		kind: "box",
		selector: ".yttweak-player-progress-tag",
	},
} satisfies Scene;
