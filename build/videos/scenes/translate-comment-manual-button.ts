import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "translate-comment-manual-button";
export default {
	id,
	duration: 11,
	recording: {
		before: 2,
		after: 4,
		slowdown: 10,
		startScrolled: true,
		paused: true,
		async run(timeline, phase) {
			if (phase === "before") return;
			const { page } = timeline;
			const start =
				await page.evaluate<number>(`(()=>{const button=Array.from(document.querySelectorAll(".yttweak-comment-translate-button")).find(el=>{const r=el.getBoundingClientRect();return r.width&&r.top>=54&&r.bottom<=innerHeight});
button.closest("ytd-comment-thread-renderer").dataset.manual="true";return scrollY})()`);
			await timeline.click("[data-manual] .yttweak-comment-translate-button", 1);
			await page.until(
				"/[ぁ-んァ-ン]/.test(document.querySelector('[data-manual] .yttweak-comment-translate')?.innerText)",
				"manual translation",
			);
			await timeline.until(1.6);
			const [x, y, w, h] = await timeline.rect("[data-manual] .yttweak-comment-translate");
			if (y < 54 || y + h > 1080 || (await page.evaluate<number>("scrollY")) !== start)
				throw Error("Translated comment moved outside the original view");
			await timeline.move(x + Math.min(w, 420), y + h + 12, 0.95);
		},
	},
	page: {
		watch: "ns131YD46e4",
		time: 48,
		scroll: 920,
		settings: { "comment.autoTranslate": true, "comment.neverTranslateLanguages": ["en"] },
	},
	before: { kind: "box", selector: "ytd-comment-thread-renderer #content-text" },
	after: { kind: "box", selector: ".yttweak-comment-translate-button" },
	popup: {
		tab: "translate",
		panel: "translate.comment.title",
		setting: "comment.showManualTranslateButtonForSkippedLanguages",
		label: "comment.context.checkbox.showManualTranslateButtonForSkippedLanguages",
		hint: captions[id].toggle,
	},
} satisfies Scene;
