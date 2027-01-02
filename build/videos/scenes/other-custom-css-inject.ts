import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-custom-css-inject";
export default {
	id,
	duration: 10,
	page: {
		watch: "W5OVy4jppeU",
		time: 48,
		settings: {
			"other.customCss.value":
				"ytd-watch-metadata h1 yt-formatted-string {\n  color: #8b36dc !important;\n  background: #f2e9ff;\n  padding: 4px 10px;\n  border-radius: 8px;\n}",
		},
	},
	popup: {
		tab: "other",
		panel: "other.customCss.title",
		setting: "other.customCss.enable",
		label: "other.customCss.checkbox.enable",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: "ytd-watch-metadata h1 yt-formatted-string" },
	after: { kind: "box", selector: "ytd-watch-metadata h1 yt-formatted-string" },
} satisfies Scene;
