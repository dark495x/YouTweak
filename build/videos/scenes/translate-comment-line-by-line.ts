import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-comment-line-by-line";
export default {
	id,
	duration: 11,
	page: {
		watch: "arj7oStGLkU",
		time: 48,
		scroll: 1100,
		settings: { "comment.autoTranslate": true, "comment.neverTranslateLanguages": [] },
	},
	before: { kind: "box", selector: "[data-lines]:has(.yttweak-comment-translate)" },
	after: { kind: "box", selector: "[data-lines]:has(.yttweak-comment-translate-line)", japanese: true },
	popup: {
		tab: "translate",
		panel: "translate.comment.title",
		setting: "comment.lineByLineTranslate",
		label: "comment.context.checkbox.lineByLineTranslate",
		hint: captions[id].toggle,
	},
} satisfies Scene;
