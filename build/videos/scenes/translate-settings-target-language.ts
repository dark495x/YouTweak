import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-settings-target-language";
export default {
	id,
	duration: 13,
	page: {
		watch: "arj7oStGLkU",
		time: 92,
		scroll: 380,
		settings: { "translate.enable.videoTitle": true, "comment.targetLanguage": "auto", "comment.neverTranslateLanguages": [] },
	},
	applied: { "comment.targetLanguage": "ja" },
	before: { kind: "box", selector: "ytd-watch-metadata h1", absent: ".yttweak-video-title-translate" },
	after: { kind: "box", selector: ".yttweak-video-title-translate", japanese: true },
	popup: {
		tab: "translate",
		panel: "translate.common.preferences",
		label: "translate.common.preferences",
		hint: captions[id].toggle,
		steps: [
			{
				selector: "#translate-settings .target button.option-picker",
				ready: '!!document.querySelector("dialog[open] .results button")',
			},
			{
				selector: "dialog[open] .results button",
				ready: '!document.querySelector("dialog[open]") && document.querySelector("#translate-settings .target").innerText.includes(new Intl.DisplayNames([document.documentElement.lang],{type:"language"}).of("ja"))',
				text: "日本語",
			},
		],
	},
} satisfies Scene;
