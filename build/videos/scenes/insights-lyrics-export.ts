import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "insights-lyrics-export";
export default {
	id,
	duration: 12,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "insights",
		panel: "insights.label.lists.lyrics",
		label: "insights.label.lists.lyrics",
		hint: captions[id].toggle,
		steps: [
			{ selector: "[data-panel$=lyrics]", ready: '!!document.querySelector(".lyrics .lines")' },
			{
				selector: ".lyrics select",
				ready: "/[ぁ-ゟァ-ヿ]/.test(document.querySelector('.lyrics .lines')?.innerText)",
				value: "bilingual",
			},
			{
				selector: ".lyrics button",
				ready: "!!window.recordedText && window.recordedText===document.querySelector('.lyrics .lines').textContent",
			},
		],
	},
} satisfies Scene;
