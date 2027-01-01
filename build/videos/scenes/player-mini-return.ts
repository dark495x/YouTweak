import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-mini-return";
export default {
	id,
	duration: 11,
	recording: {
		before: 2,
		after: 4,
		slowdown: 12,
		startScrolled: true,
		async run(t, phase) {
			const { page } = t;
			const [left, top, w] = await t.rect(".yttweak-mini-player-active");
			await t.move(left + w * 0.75, top + 64, 0.65);
			if (phase === "before") return;
			const [x, y, width, height] = await t.rect(".yttweak-mini-player-return");
			await t.move(x + width / 2, y + height / 2, 0.55);
			await t.until(1.55);
			await page.evaluate(
				"window.nativeScroll=window.scrollTo.bind(window);window.scrollTo=(...args)=>{if(args[0]?.top===0&&args[0].behavior){window.requestedReturn=true;return}window.nativeScroll(...args)}",
			);
			await page.pointer(x + width / 2, y + height / 2, "down");
			await t.until(1.65);
			await page.pointer(x + width / 2, y + height / 2, "up");
			await page.until("window.requestedReturn&&!document.querySelector('.yttweak-mini-player-active')", "return requested");
			await page.evaluate("window.scrollTo=window.nativeScroll");
			await page.pointer(x + width / 2 - 1, y + height / 2);
			await t.scroll(0, 1.15);
			await page.until("scrollY===0", "returned to player");
		},
	},
	before: { kind: "box", selector: ".yttweak-mini-player-active" },
	after: { kind: "box", selector: ".yttweak-mini-player-return" },
	page: {
		watch: "W5OVy4jppeU",
		time: 48,
		scroll: 1590,
		settings: {
			"player.miniPlayer.enable": true,
			"player.miniPlayer.position": "bottom-right",
			"player.miniPlayer.offset": 16,
			"player.miniPlayer.size": "480x270",
			"player.settings.saveSpeed": false,
			"player.settings.saveSpeedByChannel": false,
		},
	},
	popup: {
		tab: "player",
		panel: "player.miniPlayer.title",
		setting: "player.miniPlayer.showReturnButton",
		label: "player.miniPlayer.checkbox.showReturnButton",
		hint: captions[id].toggle,
	},
} satisfies Scene;
