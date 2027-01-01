import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-info-view";
export default {
	id,
	duration: 12,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.overview",
		label: "insights.label.lists.overview",
		hint: captions[id].toggle,
	},
} satisfies Scene;
