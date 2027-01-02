import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-force-desktop";
export default {
	id,
	duration: 12,
	page: { search: "hiking trails 4k no talking", reload: true },
	before: { kind: "box", selector: "ytm-video-with-context-renderer" },
	after: { kind: "box", selector: "ytd-video-renderer #thumbnail" },
	popup: {
		tab: "other",
		panel: "other.enhancements.title",
		setting: "other.forceDesktop",
		label: "other.enhancements.forceDesktop",
		hint: captions[id].toggle,
	},
} satisfies Scene;
