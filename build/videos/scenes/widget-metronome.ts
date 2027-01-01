import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "widget-metronome";
export default {
	id,
	duration: 20,
	recording: {
		before: 2,
		after: 13,
		slowdown: 6,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			await timeline.click(".yttweak-function-button-metronome");
			await timeline.move(1450, 310, 0.6);
			await page.until("Number(document.querySelector('.yttweak-metronome strong')?.textContent)>0", "measured tempo", 57000);
			console.log("Measured tempo", await page.evaluate("document.querySelector('.yttweak-metronome strong').textContent"));
		},
	},
	page: { watch: "W5OVy4jppeU", time: 49, settings: { "other.widgets.metronome": false, "other.widgets.metronome.musicOnly": false } },
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.functionButtons.metronome",
		label: "other.widgets.metronome.name",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: ".ytp-time-display" },
	after: { kind: "box", selector: ".yttweak-function-button-metronome" },
} satisfies Scene;
