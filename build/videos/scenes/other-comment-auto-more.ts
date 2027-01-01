import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-comment-auto-more";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "other-home-video-per-row",
	popup: {
		tab: "other",
		panel: "other.comment.title",
		setting: "comment.autoShowMore",
		label: "comment.context.checkbox.autoShowMore",
		hint: captions[id].toggle,
	},
} satisfies Scene;
