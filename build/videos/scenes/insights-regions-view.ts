import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-regions-view";
export default {
	id,
	duration: 14,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.regions",
		label: "insights.label.lists.regions",
		hint: captions[id].toggle,
	},
} satisfies Scene;
