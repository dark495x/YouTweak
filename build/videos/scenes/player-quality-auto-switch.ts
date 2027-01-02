import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-quality-auto-switch";
export default {
	id,
	duration: 10,
	page: { watch: "W5OVy4jppeU", time: 48, settings: { "player.settings.lockQuality.value": "hd1080" } },
	popup: {
		tab: "player",
		panel: "player.playbackOptions",
		label: "player.lockQuality.checkbox.enable",
		setting: "player.settings.lockQuality",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: "[data-record-quality]" },
	after: { kind: "box", selector: "[data-record-quality]" },
} satisfies Scene;
