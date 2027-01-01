import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-comment-content";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 1050,
		settings: {
			"comment.nickname": false,
		},
	},
	popup: {
		tab: "translate",
		panel: "translate.comment.title",
		setting: "comment.autoTranslate",
		label: "comment.context.checkbox.autoTranslate",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-comment-thread-renderer #content-text",
	},
	after: {
		kind: "box",
		selector: ".yttweak-comment-translate",
		japanese: true,
	},
} satisfies Scene;
