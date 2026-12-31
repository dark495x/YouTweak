import type { Focus, Rect, Scene, Locale, Popup } from "./config.ts";

function rect(el: Element): Rect {
	const { x, y, width, height } = el.getBoundingClientRect();
	return [x, y, width, height];
}
function visible(el: Element) {
	const { top, bottom, left, right, width, height } = el.getBoundingClientRect();
	return (
		width > 0 &&
		height > 0 &&
		bottom > 0 &&
		top < innerHeight &&
		left < innerWidth &&
		right > 0 &&
		getComputedStyle(el).visibility !== "hidden"
	);
}
function find(selector: string) {
	const el = Array.from(document.querySelectorAll(selector)).find(visible);
	if (!el) throw Error("No visible control matches " + selector);
	return el as HTMLElement;
}
export function freezeSwitch(x: number, y: number) {
	const input = document.elementFromPoint(x, y);
	if (!(input instanceof HTMLInputElement)) throw Error("The toggle is obscured");
	input.addEventListener(
		"change",
		() =>
			requestAnimationFrame(() => {
				const slide = input
					.getAnimations({ subtree: true })
					.find((a) => a instanceof CSSTransition && a.transitionProperty === "transform");
				if (!slide) return;
				slide.pause();
				slide.currentTime = 0;
				Object.assign(window, { shotTransition: slide });
			}),
		{ once: true },
	);
}

export function popupInfo(scene: Scene, lang: Locale, label: string): Popup {
	if (document.documentElement.lang !== lang) throw Error("Unexpected popup language");
	const tab = find(".tabs .item.active");
	const panel = document.querySelector<HTMLElement>('[data-panel="' + scene.popup.panel + '"]');
	if (!panel) throw Error("Missing settings panel " + scene.popup.panel);
	panel.scrollIntoView({ block: "nearest", behavior: "instant" });
	const row = Array.from(document.querySelectorAll("label.form-item")).find(
		(e) => e.clientHeight > 0 && e.querySelector("span")?.textContent?.trim() === label,
	);
	row?.scrollIntoView({ block: "nearest", behavior: "instant" });
	const input = row?.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (!row || !input || input.disabled || input.checked) throw Error("Expected an enabled, unchecked toggle for " + scene.popup.setting);
	const info: Popup = {
		lang,
		width: innerWidth,
		height: innerHeight,
		path: [tab.innerText.trim(), panel.innerText.trim()],
		hint: scene.popup.hint[lang],
		tab: rect(tab),
		panel: rect(panel),
		row: rect(row),
		toggle: rect(input),
		preview: [],
	};
	if (scene.slider) {
		const slider = find('input[type="range"][aria-labelledby="' + scene.slider.setting + '"]') as HTMLInputElement;
		const tabs = find(".settings-tabs");
		info.path.push(tabs.innerText.split("\n")[0].trim());
		info.pc = rect(tabs);
		info.dragHint = scene.slider.hint[lang];
		info.range = rect(slider);
		info.num = rect(find('input[type="number"][aria-labelledby="' + scene.slider.setting + '"]'));
		info.minimum = Number(slider.min);
		info.maximum = Number(slider.max);
		info.sliderRow = rect(slider.closest(".form-item")!);
		if (Number(slider.value) !== scene.slider.values[0]) throw Error("Initial slider value does not match the scene");
	}
	for (const [x, y, w, h] of [info.tab, info.panel, info.row, info.toggle, ...(info.sliderRow ? [info.sliderRow] : [])]) {
		if (x < 0 || y < 0 || x + w > innerWidth + 0.5 || y + h > innerHeight + 0.5 || !w || !h)
			throw Error("Control outside the viewport at " + [x, y, w, h]);
	}
	return info;
}
export function previewRow(selector: string, value: number) {
	const tiles = Array.from(document.querySelectorAll(selector), rect);
	const first = tiles.filter(([, y, w]) => w && Math.abs(y - tiles[0][1]) < 1);
	if (first.length !== value) throw Error("Expected " + value + " preview columns, got " + first.length);
	return first;
}

export function preparePage(page: Scene["page"], css: string) {
	if (!/^en\b/.test(document.documentElement.lang)) throw Error("Set the YouTube interface language to English");
	const style = document.createElement("style");
	style.textContent = css;
	document.head.append(style);
	if (!page.search) {
		const items = Array.from(document.querySelectorAll("ytd-rich-grid-renderer ytd-rich-item-renderer"));
		for (const item of items) {
			const text = (item as HTMLElement).innerText;
			const title = item.querySelector("h3")?.textContent ?? "";
			if (
				!/[a-z]{3}/i.test(title) ||
				/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Hangul}]/u.test(text) ||
				page.excludeTitles?.some((word) => title.toLowerCase().includes(word))
			)
				item.classList.add("video-hidden");
		}
	}
	window.scrollTo(0, 0);
}

export function inspectPage(focus: Focus) {
	if (innerWidth !== 1920 || innerHeight !== 1080 || devicePixelRatio !== 1 || !/^en\b/.test(document.documentElement.lang))
		throw Error("Unexpected viewport size, pixel ratio or page language");
	const tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let n = tree.nextNode(); n; n = tree.nextNode()) {
		if (!/[\p{Script=Han}]/u.test(n.textContent ?? "")) continue;
		const el = n.parentElement!;
		if (el.closest("script,style,noscript") || !visible(el)) continue;
		if (focus.kind === "box" && focus.japanese && el.closest(".yttweak-video-list-title-translate")) continue;
		const range = document.createRange();
		range.selectNode(n);
		const b = range.getBoundingClientRect();
		if (b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.left < innerWidth && b.right > 0)
			throw Error("Unexpected Han characters in the English page. Check the visible " + el.tagName);
	}
	if (focus.kind === "box" && focus.absent && Array.from(document.querySelectorAll(focus.absent)).some(visible))
		throw Error("The target is still visible after enabling the setting");
	const selector = focus.kind === "count" ? "ytd-rich-grid-renderer ytd-rich-item-renderer" : focus.selector;
	const elements = Array.from(document.querySelectorAll(selector)).filter((el) => {
		const b = el.getBoundingClientRect();
		return (
			visible(el) &&
			b.top >= 54 &&
			b.top + (focus.kind === "count" ? 0 : b.height) <= innerHeight &&
			b.left >= 0 &&
			b.right <= innerWidth
		);
	});
	if (!elements.length) throw Error("No fully visible target matches " + selector);
	const first = elements[0].getBoundingClientRect().top;
	const row = elements.filter((el) => Math.abs(el.getBoundingClientRect().top - first) < 50);
	if (focus.kind === "count") {
		if (row.length !== focus.columns)
			throw Error("Unexpected Home column count, actual / expected = " + row.length + " / " + focus.columns);
		return row.map((el) => {
			const image = el.querySelector<HTMLImageElement>("img.yt-core-image,yt-thumbnail-view-model img");
			if (!image?.naturalWidth) throw Error("A video thumbnail has not loaded");
			return rect(image);
		});
	}
	if (focus.japanese && !row.some((el) => /[\u3040-\u30ff]/.test(el.textContent ?? ""))) throw Error("No Japanese translation detected");
	return (focus.position === "all" ? elements : row.slice(0, 1)).map(rect);
}
