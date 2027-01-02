import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-multi-save";
const save = 'ytd-watch-metadata button[aria-label="Save to playlist"]';
const row = "tp-yt-iron-dropdown toggleable-list-item-view-model";
export default {
	id,
	duration: 16,
	page: { watch: "arj7oStGLkU", time: 92, scroll: 225, reload: true },
	before: { kind: "box", selector: save },
	after: { kind: "box", selector: save },
	popup: {
		tab: "other",
		panel: "other.enhancements.title",
		setting: "other.multiSave",
		label: "other.enhancements.multiSave",
		hint: captions[id].toggle,
	},
	recording: {
		before: 4.5,
		after: 6,
		slowdown: 6,
		paused: true,
		startScrolled: true,
		async run(timeline, phase) {
			const { page } = timeline;
			const visibleRows = `Array.from(document.querySelectorAll('${row}')).filter(e=>e.offsetWidth)`;
			const count = phase === "before" ? 1 : 2;
			await timeline.until(phase === "before" ? 1.32 : 0.35);
			await timeline.click(save, phase === "before" ? 0.15 : 0.65);
			await page.until(visibleRows + ".length>=2", "playlist menu");
			const labels = await page.evaluate<string[]>(
				`${visibleRows}.filter(e=>e.data?.initialState?.isToggled===false && e.innerText.split("\\n").at(-1)==="Private").map(e=>e.innerText.split("\\n")[0])`,
			);
			if (new Set(labels).size < 2 || labels.length !== new Set(labels).size)
				throw Error("Two distinct unchecked private playlists are required");
			const clicked: string[] = [];
			const open = async () => {
				await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
				await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
				await page.until(visibleRows + ".length===0", "dismissed playlist menu");
				await page.evaluate(`document.querySelector('${save}').click()`);
				await page.until(visibleRows + ".length>=2", "refreshed playlist menu");
			};
			const find = (name: string) => `${visibleRows}.find(e=>e.innerText===${JSON.stringify(name + "\nPrivate")})`;
			try {
				for (let i = 0; i < count; i++) {
					await timeline.until(i ? 3.05 : phase === "before" ? 2.12 : 1.64);
					const label = labels[i];
					const bounds = await page.evaluate<number[]>(
						`(()=>{const r=${find(label)};if(!r||r.data.initialState.isToggled!==false)throw Error("Unexpected playlist state");const b=r.getBoundingClientRect();return [b.right-26,b.y+b.height/2]})()`,
					);
					await timeline.move(bounds[0], bounds[1], 0.53);
					clicked.push(label);
					await page.pointer(bounds[0], bounds[1], "down");
					await page.pointer(bounds[0], bounds[1], "up");
					await page.until(
						phase === "before" ? visibleRows + ".length===0" : find(label) + "?.dataset.yttweakSaved==='true'",
						"playlist selection",
					);
				}
				await timeline.until(phase === "before" ? 3.4 : 4.18);
				await timeline.move(1160, 680, 0.48);
				await timeline.until(phase === "before" ? 4.8 : 6.3);
			} finally {
				for (const label of clicked.reverse()) {
					await open();
					const target = find(label);
					const selected = await page.evaluate(`${target}?.data.initialState.isToggled`);
					if (selected !== true) {
						console.warn("Playlist was not selected");
						continue;
					}
					await page.evaluate(`${target}.querySelector('button').click()`);
					await new Promise((resolve) => setTimeout(resolve, 1600));
				}
				await open();
				for (const label of clicked)
					await page.until(find(label) + "?.data.initialState.isToggled===false", "restored private playlist");
				console.log("Verified playlist restoration", phase);
			}
		},
	},
} satisfies Scene;
