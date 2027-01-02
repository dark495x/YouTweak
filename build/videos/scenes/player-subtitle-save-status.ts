import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-subtitle-save-status";
export default {
	id,
	duration: 10,
	page: {
		watch: "6BPuGeS6O4w",
		time: 79,
		reload: true,
		settings: {
			"player.settings.saveSubtitleStatusByChannel": false,
			"player.settings.saveSubtitleLanguageByVideo": false,
			"player.settings.subtitleCustom": false,
			"player.settings.subtitleTarget": "ja",
			"player.settings.subtitleBilingual": true,
			"player.settings.subtitleStyle": false,
			"player.settings.subtitleTranslation": false,
		},
	},
	before: { kind: "box", selector: ".ytp-subtitles-button" },
	after: { kind: "box", selector: ".ytp-caption-segment", position: "union" },
	popup: {
		tab: "player",
		panel: "tabs.subtitle.settings",
		setting: "player.settings.saveSubtitleStatus",
		label: "player.subtitles.checkbox.save",
		hint: captions[id].toggle,
	},
} satisfies Scene;
