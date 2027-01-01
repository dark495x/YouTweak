import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "widget-visualizer";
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
			await timeline.click(".yttweak-function-button-club");
			await timeline.move(1450, 310, 0.6);
			await page.until(
				"(()=>{const c=document.querySelector('canvas.yttweak-club');return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>100)})()",
				"rendered spectrum",
			);
		},
	},
	page: { watch: "W5OVy4jppeU", time: 49, settings: { "other.widgets.club": false, "other.widgets.club.musicOnly": false } },
	popup: {
		tab: "player",
		panel: "player.functionButtons.extension",
		setting: "player.ui.functionButtons.club",
		label: "other.widgets.club.name",
		hint: captions[id].toggle,
	},
	before: { kind: "box", selector: ".ytp-time-display" },
	after: { kind: "box", selector: ".yttweak-function-button-club" },
} satisfies Scene;
