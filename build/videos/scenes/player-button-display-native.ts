import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-button-display-native";
export default {
	id,
	duration: 10,
	page: { watch: "W5OVy4jppeU", time: 48, settings: { "player.ui.hideButton.size": "show" } },
	applied: { "player.ui.hideButton.size": "hide" },
	popup: {
		tab: "player",
		panel: "player.hidePlayerButtons.title",
		label: "player.hidePlayerButtons.checkbox.size",
		open: {
			button: "#player-button-display .button-option:nth-child(6)",
			result: "#player-button-display .button-option[data-mode=hide]",
		},
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: ".ytp-size-button" },
	after: { kind: "box", selector: ".ytp-settings-button,.ytp-fullscreen-button", position: "union", absent: ".ytp-size-button" },
} satisfies Scene;
