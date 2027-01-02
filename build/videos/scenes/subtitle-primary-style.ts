import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "subtitle-primary-style";
export default {
	id,
	duration: 20,
	page: {
		watch: "jNQXAC9IVRw",
		time: 7,
		settings: {
			"player.settings.saveSubtitleStatus": false,
			"player.settings.saveSubtitleStatusByChannel": false,
			"player.settings.saveSubtitleLanguageByVideo": false,
			"player.settings.subtitleCustom": false,
			"player.settings.subtitleTarget": "ja",
			"player.settings.subtitleBilingual": true,
			"player.settings.subtitleTranslation": false,
			"player.settings.subtitleAppearance": {
				color: "#ffdf55",
				background: "#081c32",
				outlineColor: "#081c32",
				opacity: 45,
				outline: 10,
				scale: 140,
			},
		},
	},
	popup: {
		tab: "player",
		panel: "player.subtitles.style.title",
		setting: "player.settings.subtitleStyle",
		label: "player.subtitles.style.enable",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: ".ytp-caption-segment", position: "union" },
	after: { kind: "box", selector: ".ytp-caption-segment", position: "union" },
} satisfies Scene;
