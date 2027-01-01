import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-subtitles-export";
export default {
	id,
	duration: 15,
	page: {
		settings: {},
	},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.subtitles",
		label: "insights.label.export.title",
		open: {
			button: "button.export",
			result: "dialog[open]",
		},
		hint: captions[id].toggle,
	},
} satisfies Scene;
