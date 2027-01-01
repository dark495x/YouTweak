import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-audio-tracks-view";
export default {
	id,
	duration: 12,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.audioTracks",
		label: "insights.label.lists.audioTracks",
		hint: captions[id].toggle,
	},
} satisfies Scene;
