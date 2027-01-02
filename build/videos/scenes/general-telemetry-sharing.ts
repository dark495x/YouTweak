import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "general-telemetry-sharing";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "general",
		panel: "general.telemetry.title",
		label: "general.telemetry.title",
		hint: captions[id].toggle,
		steps: [
			{ selector: ".home .menu button", ready: '!!document.querySelector(".preview-toggle")', index: 2 },
			{ selector: ".preview-toggle", ready: '!!document.querySelector(".preview-card pre")', index: 1 },
			{ selector: ".preview-card select", ready: '!!document.querySelector(".preview-card pre")', value: "heartbeat" },
		],
	},
} satisfies Scene;
