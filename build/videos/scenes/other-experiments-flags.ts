import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-experiments-flags";
export default {
	id,
	duration: 10,
	page: { watch: "W5OVy4jppeU" },
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "other",
		panel: "other.experiments.title",
		label: "other.experiments.title",
		hint: captions[id].toggle,
		steps: [
			{
				selector: "[data-panel='other.experiments.title']",
				ready: '!!document.querySelector("#other-experiments[aria-busy=false] .filters select")',
			},
			{ selector: ".filters select", ready: '!!document.querySelector(".data-table tbody tr")', value: "differences", index: 1 },
			{ selector: ".experiments .info", ready: '!!document.querySelector(".experiments .info[aria-expanded=true]")' },
		],
	},
} satisfies Scene;
