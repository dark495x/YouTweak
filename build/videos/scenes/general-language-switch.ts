import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "general-language-switch";
export default {
	id,
	duration: 10,
	page: {},
	backdrop: "player-function-buttons-rotate",
	popup: {
		tab: "general",
		panel: "general.preferences",
		label: "general.preferences",
		hint: captions[id].toggle,
		steps: [
			{ selector: ".home .menu button", ready: '!!document.querySelector("#general-language select")' },
			{ selector: "#general-language select", ready: '!!document.querySelector("html[lang=en-US]")', value: "en-US" },
			{ selector: "#general-language select", ready: '!!document.querySelector("html[lang=zh-CN]")', value: "zh-CN" },
		],
	},
} satisfies Scene;
