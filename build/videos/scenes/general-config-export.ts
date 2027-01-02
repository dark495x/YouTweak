import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "general-config-export";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "general",
		panel: "general.manage",
		label: "general.manage",
		hint: captions[id].toggle,
		steps: [
			{ selector: ".home .menu button", ready: '!!document.querySelector("#general-config")', index: 1 },
			{ selector: "#general-config .config button", ready: '!!document.querySelector("dialog[open] textarea")' },
			{ selector: "dialog[open] .action.primary", ready: "window.recordedText?.includes('player.')" },
		],
	},
} satisfies Scene;
