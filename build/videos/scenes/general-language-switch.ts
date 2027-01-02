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
			...[
				{ "zh-CN": "en-US", "en-US": "ja-JP", "ja-JP": "en-US" },
				{ "zh-CN": "zh-CN", "en-US": "en-US", "ja-JP": "ja-JP" },
			].map((value) => ({
				selector: "#general-language select",
				ready: 'document.documentElement.lang === document.querySelector("#general-language select")?.value',
				value,
			})),
		],
	},
} satisfies Scene;
