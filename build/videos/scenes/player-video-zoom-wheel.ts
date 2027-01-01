import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-video-zoom-wheel";
export default {
	id,
	duration: 13,
	recording: {
		before: 2,
		after: 6,
		slowdown: 12,
		paused: true,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			const [x, y, w, h] = await timeline.rect("#movie_player video");
			const cx = x + w / 2 - 75,
				cy = y + h / 2;
			await timeline.move(cx, cy, 0.65);
			await page.until("!!document.querySelector('.yttweak-video-zoom-trigger-ready')", "zoom hover");
			await timeline.move(cx + 36, cy, 0.88);
			await page.until(
				"Number(getComputedStyle(document.querySelector('.yttweak-video-zoom-trigger-area')).opacity)>.95 && !document.querySelector('#movie_player.ytp-autohide')",
				"visible wheel hint",
				800,
			);
			await timeline.wheel(-110, 7, 0.15);
			await page.until("!!document.querySelector('.yttweak-video-zoom-zoomed')", "wheel zoom");
			const transform = "getComputedStyle(document.querySelector('#movie_player .html5-video-container')).transform";
			const start = await page.evaluate(transform);
			await timeline.until(3);
			await timeline.move(cx + 342, cy + 126, 1.15, true);
			if ((await page.evaluate(transform)) === start) throw Error("Drag did not pan video");
			await timeline.until(4.6);
			await timeline.wheel(110, 5, 0.15);
		},
	},
	page: {
		watch: "W5OVy4jppeU",
		time: 69,
	},
	popup: {
		tab: "player",
		panel: "player.ui.title",
		setting: "player.ui.enableVideoZoom",
		label: "player.videoZoom.checkbox.enable",
		section: 4,
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "#movie_player",
	},
	after: {
		kind: "box",
		selector: "#movie_player",
	},
} satisfies Scene;
