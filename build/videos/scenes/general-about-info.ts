import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "general-about-info";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "general",
		panel: "general.about.link.changelog",
		label: "general.about.link.changelog",
		hint: captions[id].toggle,
		steps: [
			{ selector: ".news .heading button", ready: '!!document.querySelector("details.release[open]")' },
			{ selector: "details.release[open] summary", ready: '!!document.querySelector("details.release:not([open])")' },
			{ selector: "details.release:not([open]) summary", ready: '!!document.querySelector("details.release[open]")', index: 1 },
		],
	},
} satisfies Scene;
