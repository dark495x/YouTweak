import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-subtitle-enable";
export default {
	id,
	duration: 10,
	page: {
		watch: "jNQXAC9IVRw",
		time: 7,
		reload: true,
		settings: {
			"player.settings.saveSubtitleStatus": false,
			"player.settings.saveSubtitleStatusByChannel": false,
			"player.settings.saveSubtitleLanguageByVideo": false,
			"player.settings.subtitleCustom": false,
			"player.settings.subtitleTarget": "ja",
			"player.settings.subtitleBilingual": true,
			"player.settings.subtitleStyle": false,
		},
	},
	popup: {
		tab: "player",
		panel: "player.subtitles.priority.title",
		setting: "player.settings.subtitleTranslation",
		label: "player.subtitles.priority.title",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: ".ytp-caption-segment", position: "union" },
	after: { kind: "box", selector: ".ytp-caption-segment", position: "union", japanese: true },
} satisfies Scene;
