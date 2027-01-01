import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-raw-view";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.rawData",
		label: "insights.label.lists.rawData",
		hint: captions[id].toggle,
	},
} satisfies Scene;
