import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-shorts-watch";
export default {
	id,
	duration: 10,
	page: { watch: "ns131YD46e4", time: 30, scrollTo: "#related ytd-reel-shelf-renderer" },
	before: { kind: "box", selector: "#related ytd-reel-shelf-renderer" },
	after: { kind: "box", selector: "#related yt-lockup-view-model", absent: "#related ytd-reel-shelf-renderer" },
	popup: {
		tab: "other",
		panel: "other.shorts.title",
		setting: "shorts-blocker.enable.watch",
		label: "other.shorts.checkbox.enableWatch",
		hint: captions[id].toggle,
	},
} satisfies Scene;
