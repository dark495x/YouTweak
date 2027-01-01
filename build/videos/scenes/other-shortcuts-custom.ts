import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-shortcuts-custom";
export default {
	id,
	duration: 13,
	applied: { "other.shortcuts.items": [{ id: "demo", enabled: true, key: "Shift+KeyM", action: "view.toggleMirror" }] },
	recording: {
		before: 2,
		after: 4,
		slowdown: 12,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			for (const [time, sign] of [
				[0.65, -1],
				[2.65, 1],
			]) {
				await timeline.until(time);
				await page.evaluate(
					`(()=>{const badge=document.createElement("div");badge.textContent="Shift + M";badge.id="recording-key";badge.style.cssText="position:fixed;top:68%;left:40%;transform:translateX(-50%);background:#19182bec;color:white;border:2px solid white;padding:12px 24px;border-radius:12px;font:600 32px Roboto;z-index:9999999";document.body.append(badge)})()`,
				);
				for (const type of ["keyDown", "keyUp"])
					await page.send("Input.dispatchKeyEvent", { type, key: "M", code: "KeyM", modifiers: 8, windowsVirtualKeyCode: 77 });
				await page.until(
					"new DOMMatrix(getComputedStyle(document.querySelector('#movie_player video')).transform).a*" + sign + ">0",
					"mirror shortcut",
				);
				await timeline.until(time + 0.75);
				await page.evaluate("document.querySelector('#recording-key')?.remove()");
			}
		},
	},
	page: { watch: "W5OVy4jppeU", time: 42, settings: { "other.shortcuts.enable": true, "other.shortcuts.items": [] } },
	before: { kind: "box", selector: "#movie_player" },
	after: { kind: "box", selector: "#movie_player" },
	popup: {
		tab: "other",
		panel: "other.shortcuts.title",
		label: "other.shortcuts.button.add",
		open: {
			button: "#other-shortcuts .add.primary",
			result: "dialog[open]",
		},
		hint: captions[id].toggle,
	},
} satisfies Scene;
