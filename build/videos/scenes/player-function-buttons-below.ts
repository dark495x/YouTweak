import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-function-buttons-below";
export default {
	id,
	duration: 10,
	action: { kind: "rotate", hint: captions[id].action },
	page: {
		watch: "ns131YD46e4",
		time: 48,
		settings: {
			"player.ui.functionButtons.enableRotateButton": true,
			"player.ui.functionButtons.enableMirrorButton": true,
			"player.ui.functionButtons.enableScreenshotButton": true,
			"player.ui.enableSpeedButtons": true,
			"player.ui.inPageFullscreen": true,
		},
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.buttonsBelowPlayer",
		label: "player.functionButtons.checkbox.belowPlayer",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".yttweak-player-function-buttons",
	},
	after: {
		kind: "box",
		selector: "#yttweak-button-bar .yttweak-function-button-rotate",
	},
} satisfies Scene;
