import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-mini-player-scroll";
export default {
	id,
	duration: 17,
	recording: {
		before: 4.5,
		after: 7.5,
		slowdown: 12,
		async run(timeline, phase) {
			const { page } = timeline;
			await timeline.until(0.65);
			await timeline.scroll(1590, 1.2);
			await timeline.until(2.35);
			const mini = ".yttweak-mini-player-active";
			if (phase === "before") {
				if (await page.evaluate("!!document.querySelector('.yttweak-mini-player-active')")) throw Error("Unexpected mini player");
				await timeline.until(2.65);
				await timeline.scroll(0, 1.15);
				return;
			}
			await page.until("!!document.querySelector('.yttweak-mini-player-active')", "floating player");
			const [x, y, w] = await timeline.rect(mini);
			await timeline.move(x + 8, y + 8, 0.65);
			await timeline.until(3.25);
			await timeline.move(x - 220, y - 120, 0.92, true);
			await timeline.until(4.48);
			const [left, top, width, height] = await timeline.rect(mini);
			if (width < w + 100) throw Error("Resize failed: " + width);
			const cx = left + width * 0.47,
				cy = top + height * 0.4;
			await timeline.move(cx, cy, 0.57);
			await timeline.until(5.32);
			await timeline.move(cx - 530, cy - 285, 1.05, true);
			await timeline.until(6.65);
			const [endX, endY] = await timeline.rect(mini);
			if (endX > left - 400 || endY > top - 200) throw Error("Drag failed");
			await timeline.move(535, 680, 0.48);
			console.log("Verified mini player", w, width, endX, endY);
		},
	},
	page: {
		watch: "W5OVy4jppeU",
		time: 42,
		scroll: 1590,
		settings: {
			"player.miniPlayer.size": "480x270",
			"player.miniPlayer.offset": 16,
			"player.miniPlayer.position": "bottom-right",
			"player.miniPlayer.triggerOffset": 48,
			"player.settings.saveSpeed": false,
			"player.settings.saveSpeedByChannel": false,
			"player.settings.subtitleTranslation": false,
		},
	},
	popup: {
		tab: "player",
		panel: "player.miniPlayer.title",
		setting: "player.miniPlayer.enable",
		label: "player.miniPlayer.checkbox.enable",
		hint: captions[id].toggle,
	},
	before: {
		kind: "box",
		selector: "ytd-comments #author-text",
	},
	after: {
		kind: "box",
		selector: ".yttweak-mini-player-active",
	},
} satisfies Scene;
