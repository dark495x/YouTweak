import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-shorts-home-search";
const shelf = "ytd-search grid-shelf-view-model:has(ytm-shorts-lockup-view-model)";
export default {
	id,
	duration: 10,
	page: { search: "beautiful waterfalls in 4k", scrollTo: shelf },
	popup: {
		tab: "other",
		panel: "other.shorts.title",
		setting: "shorts-blocker.enable.index",
		label: "other.shorts.checkbox.enableIndex",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: shelf },
	after: { kind: "box", selector: "ytd-search ytd-video-renderer", absent: shelf },
} satisfies Scene;
