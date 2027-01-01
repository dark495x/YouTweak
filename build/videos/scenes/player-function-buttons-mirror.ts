import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-function-buttons-mirror";
export default {
	id,
	duration: 10,
	action: { kind: "mirror", hint: captions[id].action },
	page: {
		watch: "ns131YD46e4",
		time: 48,
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.functionButtons.enableMirrorButton",
		label: "player.functionButtons.checkbox.enableMirrorButton",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-time-display",
	},
	after: {
		kind: "box",
		selector: ".yttweak-function-button-mirror",
	},
} satisfies Scene;
