import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-ui-progress-bar";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 3928,
		controls: false,
		settings: {
			"player.ui.progress.height": 6,
		},
	},
	popup: {
		tab: "player",
		panel: "player.ui.title",
		setting: "player.ui.progress.enable",
		label: "player.ui.checkbox.progressEnable",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "#movie_player",
	},
	after: {
		kind: "box",
		selector: ".yttweak-player-progress",
	},
} satisfies Scene;
