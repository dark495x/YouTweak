import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-speed-pitch";
export default {
	id,
	duration: 10,
	action: { kind: "pitch", hint: captions[id].action },
	page: {
		watch: "ns131YD46e4",
		time: 48,
		settings: {
			"player.ui.enableSpeedButtons": true,
		},
	},
	popup: {
		tab: "player",
		panel: "player.playbackSpeed.tips.controls",
		setting: "player.ui.showPitchButton",
		label: "player.playbackSpeed.checkbox.showPitchButton",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".yttweak-speed-buttons",
	},
	after: {
		kind: "box",
		selector: ".yttweak-pitch-toggle",
	},
} satisfies Scene;
