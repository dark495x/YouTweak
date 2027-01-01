import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-function-buttons-rotate";
export default {
	id,
	duration: 10,
	action: { kind: "rotate", hint: captions[id].action },
	page: {
		watch: "ns131YD46e4",
		time: 48,
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.functionButtons.enableRotateButton",
		label: "player.functionButtons.checkbox.enableRotateButton",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-time-display",
	},
	after: {
		kind: "box",
		selector: ".yttweak-function-button-rotate",
	},
} satisfies Scene;
