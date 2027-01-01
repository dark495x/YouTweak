import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-comment-nickname";
export default {
	id,
	duration: 10,
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 1050,
	},
	popup: {
		tab: "other",
		panel: "other.comment.title",
		setting: "comment.nickname",
		label: "other.comment.checkbox.showNickname",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-comments #author-text",
	},
	after: {
		kind: "box",
		selector: ".yttweak-comment-nickname",
	},
} satisfies Scene;
