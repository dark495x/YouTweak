import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-auto-skip-warning";
export default {
	id,
	duration: 11,
	page: { watch: "BKl4gZDWP34" },
	before: { kind: "box", selector: "yt-interstitial-view-model a[href*=rco]" },
	after: { kind: "box", selector: "#movie_player" },
	popup: {
		tab: "other",
		panel: "other.enhancements.title",
		setting: "other.autoSkipWarning",
		label: "other.enhancements.autoSkipWarning",
		hint: captions[id].toggle,
	},
} satisfies Scene;
