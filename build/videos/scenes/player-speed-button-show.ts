import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-speed-button-show";
export default {
	id,
	duration: 10,
	action: { kind: "speed", hint: captions[id].action },
	page: {
		watch: "ns131YD46e4",
		time: 48,
		settings: {
			"player.ui.showPitchButton": false,
		},
	},
	popup: {
		tab: "player",
		panel: "player.playbackSpeed.tips.controls",
		setting: "player.ui.enableSpeedButtons",
		label: "player.playbackSpeed.checkbox.enable",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-time-display",
	},
	after: {
		kind: "box",
		selector: ".yttweak-speed-button[speed='2']",
	},
} satisfies Scene;
