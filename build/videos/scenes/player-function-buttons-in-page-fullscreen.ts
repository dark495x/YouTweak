import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-function-buttons-in-page-fullscreen";
export default {
	id,
	duration: 13,
	recording: {
		before: 2,
		after: 6,
		slowdown: 12,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			await timeline.click(".yttweak-in-page-fullscreen-button");
			await page.until(
				"document.querySelector('body.yttweak-player-in-page-fullscreen #movie_player')?.clientWidth>=innerWidth-20",
				"in-page fullscreen",
			);
			await timeline.move(1120, 690, 0.45);
			await timeline.until(1.85);
			await timeline.scroll(900, 1.28);
			if ((await page.evaluate<number>("scrollY")) < 700) throw Error("Cannot scroll in fullscreen");
			await timeline.until(4);
			await timeline.scroll(0, 1.25);
		},
	},
	page: {
		watch: "W5OVy4jppeU",
		time: 42,
	},
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.inPageFullscreen",
		label: "player.functionButtons.checkbox.inPageFullscreen",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: ".ytp-size-button",
	},
	after: {
		kind: "box",
		selector: ".yttweak-in-page-fullscreen-button",
	},
} satisfies Scene;
