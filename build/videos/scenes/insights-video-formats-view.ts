import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-video-formats-view";
export default {
	id,
	duration: 12,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.videoFormats",
		label: "insights.label.lists.videoFormats",
		hint: captions[id].toggle,
	},
} satisfies Scene;
