import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-function-buttons-subtitle-panel";
export default {
	id,
	duration: 12,
	recording: {
		before: 2,
		after: 5,
		slowdown: 12,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			await timeline.click(".yttweak-function-button-subtitle-panel");
			await page.until("document.querySelector('.yttweak-caption-panel')?.offsetHeight>0", "subtitle panel");
			await page.until(
				"document.querySelector('.yttweak-caption-panel')?.lang==='en-US'&&!/[\\u3400-\\u9fff]/.test(document.querySelector('.yttweak-caption-panel').innerText)",
				"English subtitle panel",
				1300,
			);
			await timeline.until(1.48);
			await timeline.click(".yttweak-caption-panel [role=switch]");
			await timeline.until(2.97);
			await timeline.move(340, 245, 0.45);
			await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
			await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
			await page.until(
				"/[ぁ-んァ-ン]/.test(document.querySelector('.ytp-caption-window-container')?.innerText)&&/[a-zA-Z]/.test(document.querySelector('.ytp-caption-window-container')?.innerText)",
				"bilingual captions",
				12000,
			);
		},
	},
	page: {
		watch: "6BPuGeS6O4w",
		time: 79,
		settings: {
			"player.settings.subtitleTranslation": true,
			"player.settings.subtitleBilingual": false,
			"player.settings.subtitleTarget": "global",
			"player.settings.subtitleCustom": false,
		},
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.functionButtons.subtitlePanel",
		label: "tabs.subtitle.settings",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-time-display",
	},
	after: {
		kind: "box",
		selector: ".yttweak-function-button-subtitle-panel",
	},
} satisfies Scene;
