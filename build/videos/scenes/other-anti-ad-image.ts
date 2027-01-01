import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-image";
export default {
	id,
	duration: 10,
	page: {},
	highlightAfter: false,
	before: { kind: "box", selector: "ytd-ad-slot-renderer" },
	after: { kind: "box", selector: "ytd-rich-grid-renderer ytd-rich-item-renderer h3", absent: "ytd-ad-slot-renderer" },
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enable",
		label: "other.antiAD.checkbox.enable",
		hint: captions[id].toggle,
	},
} satisfies Scene;
