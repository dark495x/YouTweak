import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-merch";
export default {
	id,
	duration: 10,
	highlightAfter: false,
	page: { watch: "p2eKBtLVDao", time: 30, scrollTo: "ytd-merch-shelf-renderer" },
	before: { kind: "box", selector: "ytd-merch-shelf-item-renderer", position: "union" },
	after: { kind: "box", selector: "ytd-watch-metadata #description-inline-expander a", absent: "ytd-merch-shelf-renderer" },
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enableMerch",
		label: "other.antiAD.checkbox.enableMerch",
		hint: captions[id].toggle,
	},
} satisfies Scene;
