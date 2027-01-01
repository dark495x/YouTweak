import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-rollback-description";
export default {
	id,
	duration: 14,
	recording: {
		before: 3.5,
		after: 5.5,
		slowdown: 6,
		paused: true,
		async run(timeline, phase) {
			const { page } = timeline;
			if (phase === "before") {
				await timeline.click('#fixed-side-menu button[aria-label="Description"]', 0.12);
				await page.until(
					`document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]')?.offsetWidth>0`,
					"open description panel",
				);
				await timeline.until(1.85);
				await timeline.move(1570, 445, 0.78);
				return;
			}
			const [left, , width] = await timeline.rect("#movie_player");
			const [right, y, w, h] = await timeline.rect("#secondary-inner #related yt-lockup-view-model:not(.video-hidden)");
			if (right < left + width || y >= 540 || !w || !h) throw Error("Expected visible recommendations beside the player");
			await timeline.until(0.75);
			const [, top, , height] = await timeline.rect("ytd-watch-metadata #description");
			await timeline.scroll(Math.round(top - 535), 1.3);
			await timeline.until(2);
			await page.dom("inspectPage", { kind: "box", selector: "ytd-watch-metadata #description #expand" });
			await timeline.click("ytd-watch-metadata #description #expand", 0.78);
			await page.until("document.querySelector('ytd-watch-metadata #description').offsetHeight>" + height, "expanded description");
			await timeline.until(3.4);
			await timeline.move(1000, 685, 0.48);
			await timeline.scroll(Math.round(top - 210), 0.85);
		},
	},
	page: { watch: "6BPuGeS6O4w", time: 320 },
	before: { kind: "box", selector: '#fixed-side-menu button[aria-label="Description"]' },
	after: {
		kind: "box",
		selector: "ytd-watch-metadata #description",
		absent: 'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]',
	},
	popup: {
		tab: "other",
		panel: "other.rollback.title",
		setting: "rollback.description",
		label: "other.rollback.checkbox.description",
		hint: captions[id].toggle,
	},
} satisfies Scene;
