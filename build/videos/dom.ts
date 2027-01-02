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
export function youtubeOption() {
	const option = find("dialog[open] .results button:has(.platform-choice)");
	if (option.querySelector("bdi")?.textContent !== "YouTube" || option.getAttribute("aria-pressed") !== "false")
		throw Error("Expected an unchecked YouTube option");
	return rect(option);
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
	if (!scene.popup.setting) {
		const button = scene.popup.open ? find(scene.popup.open.button) : panel;
		button.scrollIntoView({ block: "nearest", behavior: "instant" });
		return {
			lang,
			width: innerWidth,
			height: innerHeight,
			path: [tab.innerText.trim(), (panel.querySelector("span") ?? panel).innerText.trim()],
			hint: scene.popup.hint[lang],
			tab: rect(tab),
			panel: rect(panel),
			row: rect(button),
			toggle: rect(button),
			preview: [],
		};
	}
	const row = Array.from(document.querySelectorAll("label.form-item,.form-item.platforms")).find(
		(e) => e.clientHeight > 0 && e.querySelector("span")?.textContent?.trim() === label,
	);
	row?.scrollIntoView({ block: "nearest", behavior: "instant" });
	const input = row?.querySelector<HTMLInputElement | HTMLButtonElement>('input[type="checkbox"],button.option-picker');
	if (!row || !input || input.disabled || (input instanceof HTMLInputElement && input.checked))
		throw Error("Expected an enabled, unchecked toggle for " + scene.popup.setting);
	const info: Popup = {
		lang,
		width: innerWidth,
		height: innerHeight,
		path: [
			tab.innerText.trim(),
			panel.innerText.trim(),
			...(scene.popup.section ? [find(".settings-tabs button[aria-pressed=true]").innerText.trim()] : []),
		],
		hint: scene.popup.hint[lang],
		tab: rect(tab),
		panel: rect(panel),
		row: rect(row),
		...(input instanceof HTMLButtonElement && { platform: rect(input) }),
		toggle: rect(row.matches(".button-option") ? row : input),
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
	if (!page.search && !page.watch) {
		const items = Array.from(document.querySelectorAll("ytd-rich-grid-renderer ytd-rich-item-renderer"));
		for (const item of items) {
			if (item.querySelector("ytd-ad-slot-renderer")) continue;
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

// Analyse the original track at normal speed, then sample it on the slowed video clock.
export async function musicSignal(data: string, metronome: boolean) {
	const buffer = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(Uint8Array.fromBase64(data).buffer);
	const context = new OfflineAudioContext(1, buffer.length, buffer.sampleRate);
	const source = context.createBufferSource();
	source.buffer = buffer;
	const analyser = context.createAnalyser();
	analyser.fftSize = metronome ? 2048 : 4096;
	analyser.smoothingTimeConstant = metronome ? 0 : 0.6;
	analyser.minDecibels = -85;
	analyser.maxDecibels = -15;
	source.connect(analyser);
	analyser.connect(context.destination);
	source.start();
	const frames: Float32Array<ArrayBuffer>[] = [];
	const hz = 100;
	// Schedule ahead of rendering so the audio thread cannot outrun the next suspension.
	const reads = [];
	for (let i = 1; i < Math.min(buffer.duration, metronome ? 18 : 10) * hz; i++) {
		reads.push(
			context.suspend(i / hz).then(() => {
				const bins = new Float32Array(metronome ? 300 : analyser.frequencyBinCount);
				analyser.getFloatFrequencyData(bins);
				frames.push(bins);
				return context.resume();
			}),
		);
	}
	await Promise.all([...reads, context.startRendering()]);
	const video = find("#movie_player video") as HTMLVideoElement;
	const from = video.currentTime;
	const current = () => frames[Math.max(0, Math.floor((video.currentTime - from) * hz)) % frames.length];
	const create = AudioContext.prototype.createAnalyser;
	const connect = AudioNode.prototype.connect;
	AudioNode.prototype.connect = function (this: AudioNode, destination: any, ...args: any[]) {
		if (destination instanceof AudioDestinationNode) return destination;
		return Reflect.apply(connect, this, [destination, ...args]);
	} as AudioNode["connect"];
	AudioContext.prototype.createAnalyser = function () {
		const node = create.call(this);
		node.getFloatFrequencyData = (target) => target.set(current().subarray(0, target.length));
		node.getByteFrequencyData = (target) => {
			const bins = current();
			for (let i = 0; i < target.length; i++) target[i] = Math.max(0, Math.min(255, Math.round(((bins[i] + 85) * 255) / 70)));
		};
		return node;
	};
	const cover = document.createElement("div");
	cover.style.cssText =
		"position:absolute;inset:0;z-index:5;pointer-events:none;display:flex;gap:28px;align-items:center;justify-content:center;color:white;background:linear-gradient(120deg,#071932ac,#182b4640);text-shadow:0 2px 14px #00173199";
	const disc = document.createElement("div");
	disc.style.cssText =
		"width:152px;height:152px;border-radius:50%;background:radial-gradient(circle,white 2%,#528eef 2.5% 25%,transparent 26%),repeating-radial-gradient(#fff2 0 1px,transparent 1px 4px),conic-gradient(#10101a,#56627a,#10101a 35% 50%,#56627a,#10101a 85%);box-shadow:0 12px 40px #0006";
	const label = document.createElement("div");
	label.textContent = "ORIGINAL TRACK";
	label.style.cssText = "font:600 17px Roboto;letter-spacing:4px";
	const title = document.createElement("div");
	title.textContent = "Ridgeline";
	title.style.cssText = "font:700 62px Roboto;letter-spacing:-1px;margin:4px 0";
	label.append(title);
	cover.append(disc, label);
	cover.style.width = video.offsetWidth + "px";
	cover.style.height = video.offsetHeight + "px";
	cover.style.top = video.offsetTop + "px";
	cover.style.left = video.offsetLeft + "px";
	video.after(cover);
	const bounds = cover.getBoundingClientRect();
	if (bounds.height < 400 || bounds.width < 800) throw Error("Track artwork does not cover the player");
	const spin = () => {
		disc.style.transform = "rotate(" + (video.currentTime - from) * 150 + "deg)";
		requestAnimationFrame(spin);
	};
	spin();
}
// Only the recording tab uses English player labels. The popup stays localized.
export function englishCaptions(messages: import("../injectMessages.ts").CoreMessages) {
	const player = find("#movie_player");
	const names = new Intl.DisplayNames("en-US", { type: "language" });
	new MutationObserver(() => {
		const panel = player.querySelector<HTMLElement>(".yttweak-caption-panel");
		if (!panel || !panel.querySelector(".caption-target")) return;
		panel.lang = "en-US";
		const order = panel.querySelector(".caption-order")?.firstChild;
		if (order?.nodeType === Node.TEXT_NODE && order.textContent !== messages.caption_order) order.textContent = messages.caption_order;
		const labels: Record<string, string> = {
			".caption-panel-header strong": messages.caption_panel,
			".caption-target span": names.of("ja")!,
			".caption-target small": messages.caption_priority,
			".caption-track button:first-child": messages.caption_bilingual,
		};
		const tracks = (
			player as HTMLElement & {
				getOption: (
					module: string,
					option: string,
					options: object,
				) => { languageCode: string; kind?: string; translationLanguage?: object }[];
			}
		)
			.getOption("captions", "tracklist", { includeAsr: true })
			.filter((t) => !t.translationLanguage);
		for (const [i, track] of tracks.entries()) {
			const row = ".caption-panel-list button:nth-child(" + (i + 1) + ")";
			labels[row + " span"] = names.of(track.languageCode) ?? track.languageCode;
			labels[row + " small"] = track.kind === "asr" ? messages.caption_asr : messages.caption_native;
		}
		for (const [selector, value] of Object.entries(labels)) {
			const el = panel.querySelector(selector);
			if (el && el.textContent !== value) el.textContent = value;
		}
	}).observe(player, { subtree: true, childList: true });
}
export async function prepareExample(id: string) {
	if (id === "other-anti-ad-survey") {
		const section = document.createElement("ytd-rich-section-renderer");
		const first = Array.from(document.querySelectorAll<HTMLElement>("ytd-rich-grid-renderer ytd-rich-item-renderer")).find(
			(item) => item.offsetWidth && item.querySelector("h3"),
		)!;
		first.dataset.surveySlot = "";
		first.style.position = "relative";
		section.style.cssText = "position:absolute;inset:0;width:100%;margin:0;padding:0";
		const slot = document.createElement("style");
		slot.textContent =
			"body:not(.yttweak-anti-ad-survey) [data-survey-slot]>:not(ytd-rich-section-renderer){visibility:hidden!important}";
		document.head.append(slot);
		first.append(section);
		await new Promise((resolve) => setTimeout(resolve, 400));
		const content = section.querySelector("#content")!;
		const survey = document.createElement("ytd-inline-survey-renderer");
		content.append(survey);
		await new Promise((resolve) => setTimeout(resolve, 350));
		survey.replaceChildren();
		survey.style.cssText =
			"display:flex;justify-content:center;flex-direction:column;box-sizing:border-box;width:100%;aspect-ratio:16/9;background:#f2f2f2;border-radius:16px;text-align:center;padding:22px;font:500 19px Roboto";
		for (const [text, css] of [
			["Example survey", "font-size:14px;color:#606060"],
			["How satisfied are you with your recommendations?", "margin:14px"],
			["☆ ☆ ☆ ☆ ☆", "font-size:34px;letter-spacing:4px"],
			["Very dissatisfied　　 Very satisfied", "font-size:14px;margin-top:8px"],
		]) {
			const line = document.createElement("div");
			line.textContent = text;
			line.style.cssText = css;
			survey.append(line);
		}
	}
	if (id === "other-filter-rules") {
		const thread = Array.from(document.querySelectorAll<HTMLElement>("ytd-comment-thread-renderer")).find(
			(el) => el.offsetHeight && el.querySelector("#author-text"),
		)!;
		const style = document.createElement("style");
		style.textContent =
			"ytd-comment-thread-renderer:not([data-example]),[data-example] #replies,[data-example] #creator-heart,[data-example] #hearted,[data-example] ytd-creator-heart-renderer,[data-example] #author-thumbnail img,[data-example] #author-badges,[data-example] #pinned-comment-badge{display:none!important}[data-example] #author-thumbnail{position:relative}[data-example] #author-thumbnail::after{content:'E';position:absolute;inset:0;width:40px;height:40px;background:#4484dc;border-radius:50%;color:white;font:500 23px/40px Roboto;text-align:center}";
		document.head.append(style);
		thread.dataset.example = "";

		const author = thread.querySelector<HTMLAnchorElement>("#author-text")!;
		author.href = "/@testuser";
		author.textContent = "@testuser · Example";
		const comment = thread.querySelector<HTMLElement>("#content-text")!;
		comment.textContent = "test";
		comment.dataset.filterExample = "";
		scrollBy(0, comment.getBoundingClientRect().top - 320);
	}
	if (id === "translate-comment-line-by-line") {
		const comment = Array.from(document.querySelectorAll<HTMLElement>("ytd-comment-thread-renderer #content-text")).find(
			(el) =>
				el.offsetHeight &&
				el.innerText.split("\n").filter((line) => /[a-z]{4}/i.test(line) && !/[ぁ-んァ-ン]/.test(line)).length > 1,
		);
		if (!comment) throw Error("No multiline comment");
		comment.dataset.lines = "";
		scrollBy(0, comment.getBoundingClientRect().top - 280);
	}
}
export async function musicWatch() {
	const player = find("#movie_player") as HTMLElement & {
		getPlayerResponse(): { videoDetails: { videoId: string; thumbnail: { thumbnails: { url: string }[] } } };
	};
	const details = player.getPlayerResponse().videoDetails;
	if (details.videoId !== "dQw4w9WgXcQ") throw Error("Unexpected Music track");
	const style = document.createElement("style");
	style.textContent =
		"ytmusic-settings-button,ytmusic-guide-section-renderer:not(:first-child),ytmusic-popup-container{visibility:hidden!important}ytmusic-guide-renderer{clip-path:inset(0 0 calc(100% - 210px) 0)}";
	document.head.append(style);
	const poster = new Image();
	poster.src = details.thumbnail.thumbnails.at(-1)!.url;
	await poster.decode();
	poster.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:black;z-index:1000";
	find("ytmusic-player").append(poster);
	const tab = Array.from(document.querySelectorAll<HTMLElement>("#side-panel tp-yt-paper-tab")).find(
		(el) => el.innerText.trim().toLowerCase() === "lyrics",
	);
	if (!tab) throw Error("Missing Music lyrics tab");
	tab.click();
}
export function cleanWatch() {
	for (const el of document.querySelectorAll<HTMLElement>(
		"ytd-watch-flexy #related yt-lockup-view-model, ytd-compact-video-renderer,ytd-comment-thread-renderer",
	)) {
		if (
			/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Hangul}]/u.test(
				el.querySelector<HTMLElement>("#content-text")?.innerText.replaceAll(/\n.*[\u3040-\u30ff].*/g, "") ?? el.innerText,
			)
		)
			el.classList.add("video-hidden");
	}
}
export function inspectPage(focus: Focus) {
	if (innerWidth !== 1920 || innerHeight !== 1080 || devicePixelRatio !== 1 || !/^en\b/.test(document.documentElement.lang))
		throw Error("Unexpected viewport size, pixel ratio or page language");
	const tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let n = tree.nextNode(); n; n = tree.nextNode()) {
		if (!/[\p{Script=Han}]/u.test(n.textContent ?? "")) continue;
		const el = n.parentElement!;
		if (el.closest("script,style,noscript,.yttweak-caption-panel,.yttweak-metronome,.ytp-caption-window-container") || !visible(el))
			continue;
		if (
			focus.kind === "box" &&
			(focus.japanese ||
				focus.selector.includes("data-lines") ||
				focus.selector.includes("translate-button") ||
				focus.selector.includes("#content-text") ||
				focus.selector.includes("author-text")) &&
			el.closest(
				".yttweak-video-list-title-translate,.yttweak-video-title-translate,.yttweak-video-description-translate,.yttweak-comment-translate,.yttweak-video-summary-translate-expanded",
			)
		)
			continue;
		const range = document.createRange();
		range.selectNode(n);
		const b = range.getBoundingClientRect();
		if (b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.left < innerWidth && b.right > 0)
			throw Error("Unexpected Han characters in the English page. Check the visible " + el.tagName + "." + el.className);
	}
	if (focus.kind === "box" && focus.absent && Array.from(document.querySelectorAll(focus.absent)).some(visible))
		throw Error("The target is still visible after enabling the setting");
	const selector = focus.kind === "count" ? "ytd-rich-grid-renderer ytd-rich-item-renderer" : focus.selector;
	const elements = Array.from(document.querySelectorAll(selector)).filter((el) => {
		const b = el.getBoundingClientRect();
		return (
			visible(el) &&
			b.top >= (el.closest("ytd-masthead,body.yttweak-player-in-page-fullscreen #movie_player") ? 0 : 54) &&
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
	if (focus.position === "union") {
		const boxes = elements.map((el) => el.getBoundingClientRect());
		const x = Math.min(...boxes.map((b) => b.x)),
			y = Math.min(...boxes.map((b) => b.y));
		return [[x, y, Math.max(...boxes.map((b) => b.right)) - x, Math.max(...boxes.map((b) => b.bottom)) - y] as Rect];
	}
	return (focus.position === "all" ? elements : row.slice(0, 1)).map(rect);
}
export function recordCursor(slowdown: number) {
	const canvas = document.createElement("canvas");
	canvas.id = "recording-pointer";
	canvas.width = canvas.height = 64;
	canvas.style.cssText = "position:fixed;top:0;left:0;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 3px #0005)";
	document.body.append(canvas);
	const ctx = canvas.getContext("2d")!;
	let last = "";
	function draw(x: number, y: number, pressed: boolean, wheel = 0) {
		const target = document.elementFromPoint(x, y);
		const mode =
			wheel < 0
				? "up"
				: wheel > 0
					? "down"
					: target?.closest(".yttweak-video-zoom-zoomed")
						? pressed
							? "move"
							: "grab"
						: target?.closest(".yttweak-video-zoom-trigger-ready")
							? "zoom"
							: target?.closest(".yttweak-mini-player-resize")
								? "resize"
								: target?.closest(".yttweak-mini-player-button")
									? "hand"
									: target?.closest(".yttweak-mini-player-active")
										? pressed
											? "move"
											: "grab"
										: "pointer";
		canvas.style.transform = "translate(" + (x - 32) + "px," + (y - 32) + "px)";
		const state = mode + pressed;
		if (last === state) return;
		last = state;
		ctx.clearRect(0, 0, 64, 64);
		ctx.save();
		ctx.translate(32, 32);
		if (pressed) {
			ctx.fillStyle = "#8655ff55";
			ctx.beginPath();
			ctx.arc(0, 0, 28, 0, Math.PI * 2);
			ctx.fill();
		}
		const path = new Path2D(
			mode === "up"
				? "M0 -18L14 -2H5V15H-5V-2H-14Z"
				: mode === "down"
					? "M0 18L14 2H5V-15H-5V2H-14Z"
					: mode === "hand"
						? "M-2 1V-1Q0 -5 4 -1L4 12Q7 9 10 13Q14 10 17 15Q22 13 23 19L21 26L17 29H1L-12 20Q-12 14 -7 16L-2 20Z"
						: mode === "grab"
							? "M-10 16L-20 -5Q-20 -12 -14 -9L-9 -3V-16Q-7 -21 -3 -16V-6V-20Q0 -24 3 -20V-6V-17Q7 -21 10 -17V-5V-12Q14 -16 16 -12V6L10 16Z"
							: mode === "zoom"
								? "M-2 -14A12 12 0 1 0 6 7L17 19L21 15L10 4A12 12 0 0 0 -2 -14ZM-8 -4H-4V-8H0V-4H4V0H0V4H-4V0H-8Z"
								: mode === "pointer"
									? "M0 0L1 24L7 19L12 29L17 27L12 16L22 17Z"
									: mode === "resize"
										? "M-15 -15H-1L-6 -10L10 6L15 1V15H1L6 10L-10 -6L-15 -1Z"
										: "M0 -18L8 -9H3V-3H9V-8L18 0L9 8V3H3V9H8L0 18L-8 9H-3V3H-9V8L-18 0L-9 -8V-3H-3V-9H-8Z",
		);
		ctx.strokeStyle = "white";
		ctx.lineJoin = "round";
		ctx.lineWidth = 4;
		ctx.stroke(path);
		ctx.fillStyle = "#19182b";
		ctx.fill(path);
		ctx.restore();
	}
	draw(745, 525, false);
	const abort = new AbortController();
	let timer = 0;
	canvas.addEventListener(
		"recording-wheel",
		(event) => {
			const { x, y, deltaY } = (event as CustomEvent).detail;
			clearTimeout(timer);
			draw(x, y, false, deltaY);
			timer = window.setTimeout(() => {
				timer = 0;
				draw(x, y, false);
			}, slowdown * 220);
		},
		{ capture: true, passive: true, signal: abort.signal },
	);
	for (const type of ["pointermove", "pointerdown", "pointerup"] as const)
		window.addEventListener(
			type,
			(event) => {
				if (timer && type === "pointermove") return;
				clearTimeout(timer);
				timer = 0;
				if (!canvas.isConnected) abort.abort();
				else draw(event.clientX, event.clientY, Boolean(event.buttons));
			},
			{ capture: true, signal: abort.signal },
		);
}
