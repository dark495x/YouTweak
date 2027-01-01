import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-volume-booster-gain";
export default {
	id,
	duration: 11,
	recording: {
		before: 2,
		after: 4,
		slowdown: 12,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			await timeline.click(".yttweak-function-button-volume-booster");
			await page.until("!!document.querySelector('.yttweak-volume-booster-active[aria-pressed=true][text=\"2x\"]')", "gain");
			await timeline.until(1.35);
			await timeline.wheel(-100, 4, 0.25);
			await timeline.until(2.7);
			await timeline.wheel(100, 2, 0.25);
			await page.until("!!document.querySelector('.yttweak-volume-booster-active:not([text=\"2x\"])')", "adjusted gain");
		},
	},
	page: {
		settings: { "player.settings.volumeBooster": false, "player.settings.volumeBoosterMultiplier": 2 },
		watch: "W5OVy4jppeU",
		time: 42,
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.enableVolumeBooster",
		label: "player.volumeBooster.checkbox.showControl",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-mute-button",
	},
	after: {
		kind: "box",
		selector: ".yttweak-function-button-volume-booster",
	},
} satisfies Scene;
