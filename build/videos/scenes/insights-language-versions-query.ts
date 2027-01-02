import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-language-versions-query";
export default {
	id,
	duration: 11,
	page: { watch: "6C-xmYnZ_Rc" },
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.languageVersions",
		label: "insights.label.lists.languageVersions",
		hint: captions[id].toggle,
		steps: [
			{ selector: "[data-panel$=languageVersions]", ready: '!!document.querySelector(".language-controls select")' },
			{
				selector: ".language-controls .btn",
				ready: 'document.querySelectorAll(".version-card").length > 1 && !document.querySelector(".stop-button")',
			},
			{ selector: ".version-card", ready: '!!document.querySelector(".language-versions article")' },
			{ selector: ".version-card", index: 1, ready: '!!document.querySelector(".language-versions article")' },
		],
	},
} satisfies Scene;
