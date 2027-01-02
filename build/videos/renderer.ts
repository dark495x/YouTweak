import type { Video, Shot, Rect } from "./config.ts";

export function create({ box, scene, style, footage }: Video) {
	const navigationOnly = !scene.popup.setting && !scene.popup.open;
	const sequences: Record<string, File[]> = {};
	const displayed: Record<string, number> = {};
	function sequence(name: string, files: File[]) {
		const samples = footage.shots.find((s) => s.name === name)?.samples;
		if (!samples) throw Error("Missing samples for " + name);
		const byName = new Map(files.map((file) => [file.name, file]));
		sequences[name] = samples.map((index) => {
			const file = byName.get(index + ".jpg");
			if (!file) throw Error("Missing frame " + index + " for " + name);
			return file;
		});
	}
	const shots: Record<string, ImageBitmap | HTMLVideoElement> = {};
	async function load(name: string, type: "png" | "jpg" | "mp4" | "webm", data: string) {
		if (type === "png" || type === "jpg") {
			const image = await createImageBitmap(
				new Blob([Uint8Array.fromBase64(data)], { type: type === "png" ? "image/png" : "image/jpeg" }),
			);
			if (footage.shots.some((shot) => shot.name === name) && (image.width !== footage.width || image.height !== footage.height))
				throw Error("Unexpected image dimensions for " + name);
			shots[name] = image;
			return;
		}
		const video = document.createElement("video");
		video.muted = true;
		await new Promise<void>((resolve, reject) => {
			video.onloadeddata = () => resolve();
			video.onerror = () => reject(Error("Could not load video clip " + name));
			video.src = data;
		});
		if (
			!Number.isFinite(video.duration) ||
			video.duration < 0.1 ||
			video.videoWidth !== footage.width ||
			video.videoHeight !== footage.height
		)
			throw Error("Invalid clip dimensions or duration for " + name);
		shots[name] = video;
	}

	const { border, width, height } = style;
	const widthInner = width - 2 * border,
		heightInner = height - 2 * border;
	const screen = document.querySelector("canvas")!,
		main = screen.getContext("2d", { alpha: false })!;
	const pop = document.createElement("canvas");
	pop.width = width * style.popup;
	pop.height = height * style.popup;
	const popupLayer = pop.getContext("2d")!;
	let gx = main;

	const clamp = (x: number) => Math.max(0, Math.min(1, x)),
		mix = (a: number, b: number, f: number) => a + (b - a) * f,
		sm = (x: number) => x * x * (3 - 2 * x);
	const curves = (x: number, a: number, b: number) => sm(clamp((x - a) / (b - a)));
	const rise = (x: number, a: number, b: number) => 1 - Math.pow(1 - clamp((x - a) / (b - a)), 3);
	const windowed = (t: number, a: number, b: number, c: number, d: number) => curves(t, a, b) * (1 - curves(t, c, d));
	function rounded(x: number, y: number, width: number, height: number, r: number) {
		gx.beginPath();
		gx.roundRect(x, y, width, height, r);
	}
	function layer(op: number, fn: () => void) {
		if (op <= 0) return;
		gx.save();
		gx.globalAlpha *= op;
		fn();
		gx.restore();
	}
	function text(str: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left") {
		gx.font = weight + " " + size + 'px "HarmonyOS Sans SC","Microsoft YaHei UI",sans-serif';
		gx.fillStyle = color;
		gx.textBaseline = "middle";
		gx.textAlign = align;
		gx.fillText(str, x, y);
	}
	function panel(x: number, y: number, width: number, height: number, r: number, depth: number) {
		gx.save();
		gx.shadowColor = "rgba(0,0,12," + depth + ")";
		gx.shadowBlur = 65;
		gx.shadowOffsetY = 20;
		gx.fillStyle = "#fff";
		rounded(x, y, width, height, r);
		gx.fill();
		gx.restore();
		rounded(x, y, width, height, r);
		gx.clip();
	}
	function highlight(rect: Rect, opacity: number, r = 8, pad = 2, color = "#9b35ff") {
		const [x, y, a, b] = rect;
		layer(opacity, () => {
			gx.shadowColor = color + "60";
			gx.shadowBlur = 14;
			rounded(x - pad, y - pad, a + 2 * pad, b + 2 * pad, r);
			gx.strokeStyle = color;
			gx.lineWidth = 2.1;
			gx.stroke();
		});
	}
	function dots(t: number, view: Shot) {
		const initial = view.name === "before";
		const count = view.marks.length;
		const start = initial ? 0.38 : 13.83;
		const active = windowed(t, start, start + 0.2, initial ? 2.46 : 16.93, initial ? 2.84 : 17.27);
		const wait = initial ? 0.25 : 0.155;
		for (let i = 0; i < count; i++) {
			const f = clamp((t - start - i * wait) / 0.3);
			if (!f || active <= 0) continue;
			const [x, y, v, b] = view.marks[i];
			layer(clamp(f * 2) * active, () => {
				const scale = 1 + 2.1 * (f - 1) ** 3 + 1.1 * (f - 1) ** 2;
				const cx = x + v / 2,
					cy = y + b / 2;
				gx.translate(cx, cy);
				gx.scale(scale, scale);
				gx.shadowColor = "#12072960";
				gx.shadowBlur = 18;
				gx.shadowOffsetY = 4;
				gx.beginPath();
				gx.arc(0, 0, initial ? 34 : 30, 0, Math.PI * 2);
				gx.fillStyle = "#ffffff";
				gx.fill();
				gx.shadowColor = "transparent";
				text("" + (i + 1), 0, 1.2, initial ? 41 : 35, 750, "#512290", "center");
			});
		}
	}
	const ww = 1280,
		hh = 720;
	const [ax, ay, aw, ah] = box.toggle,
		[rx, ry, rw, rh] = box.range ?? box.row;
	const [nx, , nw] = box.num ?? box.row,
		[bx, by, bw, bh] = box.row;
	const buttonX = ax + aw / 2,
		buttonY = ay + ah / 2;

	function web(t: number, fade: number, view: Shot) {
		gx.save();
		gx.setTransform(1, 0, 0, 1, 0, 0);
		gx.fillStyle = "#fff";
		gx.fillRect(border, border, widthInner, heightInner);
		const beginning = view.name === "before";
		const address = scene.id === "other-force-desktop";
		const result = view.name === "result";
		const snapshot = result && scene.action?.kind === "screenshot";
		const button = scene.action && !beginning ? footage.shots[1].marks[0] : undefined;
		const wide = button && ["rotate", "mirror", "screenshot"].includes(scene.action!.kind);
		const active = scene.recording
			? 0
			: scene.backdrop
				? 0
				: beginning
					? windowed(t, 0.16, 0.64, 2.3, 2.83)
					: windowed(t, 13.41, 14.1, 17.53, 17.94);
		// Crop the scrollbar and zoom toward small targets such as translated titles.
		const pageWidth = footage.width - 16;
		// Frame both Ask buttons from the same search bar position before and after hiding them.
		const [leftEdge, topEdge, w, h] = scene.id === "other-anti-ad-ask-youtube" ? footage.shots[0].marks[0] : (button ?? view.marks[0]);
		// Keep both the Save button and the open playlist picker inside the frame.
		const picker = scene.id === "other-multi-save";
		const x = leftEdge + (picker ? 145 : 0);
		const y = topEdge + (picker ? 110 : 0);
		let zoom = address
			? 1
			: scene.id === "player-volume-booster-gain" && !beginning
				? 1 + 1.08 * windowed(t, 13.34, 14.28, 17.49, 17.97)
				: view.kind === "box"
					? 1 + (Math.max(1, Math.min(1.86, 1490 / w, 940 / h)) - 1) * active
					: 1;
		if (picker) zoom = 1 + 1.1 * (beginning ? windowed(t, 0.12, 0.86, 2.62, 3.12) : curves(t, 13.31, 14.11));
		if (scene.id === "other-auto-skip-warning" && !beginning) zoom = 1 + 0.32 * curves(t, 13.25, 14.32);
		// Match the framing when the title moves into the space previously occupied by the card.
		if (scene.id === "other-anti-ad-crisis-panel") zoom = 1 + 0.34 * active;
		const pullBack = wide ? curves(t, 14.48, 15.16) : 0;
		const scale = Math.max(widthInner / pageWidth, heightInner / footage.height) * mix(zoom, 1, pullBack);
		const pan = result && !wide ? curves(t, 15.23, 15.97) : 0;
		const [left, top, mw, mh] = view.marks[0];
		const dx = Math.max(
			Math.min(0, widthInner - pageWidth * scale),
			Math.min(widthInner / 2 - mix(x + w / 2, left + mw / 2, pan) * scale, 0),
		);
		const dy = Math.max(heightInner - footage.height * scale, Math.min(heightInner / 2 - mix(y + h / 2, top + mh / 2, pan) * scale, 0));
		const musicWatch = scene.id === "insights-lyrics-export";
		gx.setTransform(
			scale,
			0,
			0,
			musicWatch ? heightInner / footage.height : scale,
			border + (pageWidth * scale < widthInner ? (widthInner - pageWidth * scale) / 2 : dx),
			border + (musicWatch ? 0 : dy),
		);
		if (address) {
			const progress = curves(t, 13.35, 15.18);
			const desktop = !beginning && progress >= 0.65;
			gx.drawImage(shots[desktop ? "after" : "before"], 0, 0, pageWidth, footage.height, 0, 98, pageWidth, footage.height);
			gx.fillStyle = "#edf1f7";
			gx.fillRect(0, 0, pageWidth, 98);
			gx.fillStyle = "#fff";
			rounded(180, 14, pageWidth - 260, 68, 34);
			gx.fill();
			text("←", 50, 48, 40, 500, "#42506a", "center");
			text("↻", 124, 48, 41, 500, "#42506a", "center");
			text("⋮", pageWidth - 40, 49, 40, 600, "#42506a", "center");
			const domain = desktop ? "www.youtube.com" : "m.youtube.com";
			text("https://", 212, 49, 33, 500, "#69778d");
			const start = 212 + gx.measureText("https://").width;
			gx.font = '700 33px "HarmonyOS Sans SC","Microsoft YaHei UI",sans-serif';
			const size = gx.measureText(domain).width;
			gx.fillStyle = desktop ? "#cdf3e6" : "#eee1ff";
			rounded(start - 2, 24, size + 6, 50, 10);
			gx.fill();
			text(domain, start, 49, 33, 700, desktop ? "#087052" : "#7427bd");
			text("/results?" + new URLSearchParams({ search_query: scene.page.search! }), start + 5 + size, 49, 33, 500, "#596780");
			if (!beginning)
				layer(windowed(t, 13.3, 13.5, 15.21, 15.58), () => {
					gx.fillStyle = "#8c43ea";
					gx.fillRect(0, 93, pageWidth * progress, 5);
				});
		} else gx.drawImage(shots[snapshot ? "after" : view.name], 0, 0, pageWidth, footage.height, 0, 0, pageWidth, footage.height);
		if (snapshot) {
			const amount = rise(t, 15.2, 15.65);
			layer(amount, () => {
				gx.fillStyle = "rgba(0,0,0,.6)";
				gx.fillRect(0, 0, footage.width, footage.height);
				const width = 1430 * mix(0.93, 1, amount);
				const height = (width * 9) / 16;
				const left = (pageWidth - width) / 2,
					top = (footage.height - height) / 2 + 36;
				gx.save();
				rounded(left, top, width, height, 14);
				gx.clip();
				gx.drawImage(shots.result, left, top, width, height);
				gx.restore();
				gx.lineWidth = 2;
				gx.strokeStyle = "#ffffffaa";
				gx.stroke();
			});
		}
		if (scene.recording && !beginning && w < 120 && h < 120) highlight(view.marks[0], windowed(t, 13.34, 13.55, 13.92, 14.11), 10, 6);
		if (!address && view.kind === "count") {
			if (beginning || view.name === "after") dots(t, view);
		} else if (!address) {
			if ((beginning || scene.highlightAfter !== false) && (!wide || !result))
				for (const mark of view.marks) highlight(mark, result ? windowed(t, 15.35, 15.68, 17.53, 17.94) : active, 12, 7);
			if (button) {
				const progress = curves(t, 13.57, 14.74);
				const cx = x + w / 2,
					cy = y + h / 2;
				layer(windowed(t, 13.47, 13.74, 15.48, 15.81), () =>
					pointer(t, [mix(cx + (cx > 960 ? -180 : 180), cx, progress), mix(cy - 134, cy, progress)], scale / 1.5),
				);
			}
		}
		if (fade)
			layer(style.dim * fade, () => {
				gx.setTransform(1, 0, 0, 1, 0, 0);
				gx.fillStyle = "#000";
				gx.fillRect(border, border, widthInner, heightInner);
			});
		gx.restore();
	}
	screen.lang = box.lang;
	const captions = [box.hint, box.dragHint ?? "", scene.action?.hint[box.lang] ?? ""];
	const captionFont =
		box.lang === "zh-CN"
			? '700 28px "HarmonyOS Sans SC","Microsoft YaHei UI",sans-serif'
			: box.lang === "ja-JP"
				? '700 27px "Yu Gothic","Yu Gothic UI",sans-serif'
				: '700 28px "Segoe UI",sans-serif';
	const guides = [box.path, ...captions.map((caption) => [caption])].map((words) => {
		main.save();
		main.font = captionFont;
		const widths = words.map((word) => main.measureText(word).width);
		main.restore();
		const width = widths.reduce((a, b) => a + b, 0) + 42 * (words.length - 1);
		if (width > 1080) throw Error("Caption exceeds the available width");
		let x = -width / 2;
		const centers = widths.map((w) => {
			const mid = x + w / 2;
			x += w + 42;
			return mid;
		});
		return { words, widths, centers, length: 2 * Math.ceil(width / 2 + 25) };
	});
	function guide(t: number) {
		const step = scene.action && t >= 13.34 ? 4 : t < 2.98 || t >= 12.98 ? 0 : t < 6.18 ? 1 : t < 9.03 || !scene.slider ? 2 : 3;
		if (!step) return;
		const start = [0, 3.19, 6.6, 9.03, 13.4][step];
		const fade = rise(t, start, start + 0.24);
		const stop = [0, 5.9, scene.slider ? 9.03 : 10.92, 11.97, 17.96][step];
		const out = curves(t, stop - 0.19, stop);
		layer(fade * (1 - out), () => {
			gx.translate(640, 55 + 5 * (1 - fade) - 3 * out);
			const { words, widths, centers, length } = guides[step - 1];
			gx.save();
			gx.shadowColor = "#0b091b44";
			gx.shadowBlur = 26;
			gx.shadowOffsetY = 6;
			gx.fillStyle = "rgba(24,21,39,.94)";
			rounded(-length / 2, -27, length, 54, 15);
			gx.fill();
			gx.shadowColor = "transparent";
			gx.strokeStyle = "#ffffff38";
			gx.lineWidth = 1;
			gx.stroke();
			gx.restore();
			gx.font = captionFont;
			gx.textAlign = "center";
			gx.textBaseline = "alphabetic";
			const selected = t < 4.1 ? 0 : t < 5.2 || words.length < 3 ? 1 : 2;
			for (const [i, word] of words.entries()) {
				gx.fillStyle = step === 1 && i === selected ? "#e4b7ff" : "#fff";
				gx.fillText(word, centers[i], box.lang === "ja-JP" ? 10 : 9);
				if (i + 1 < words.length) {
					const x = centers[i] + widths[i] / 2 + 21;
					gx.lineCap = "round";
					gx.lineJoin = "round";
					gx.lineWidth = 2.4;
					gx.strokeStyle = "#aca0bd";
					gx.beginPath();
					gx.moveTo(x - 3, -6);
					gx.lineTo(x + 3, 0);
					gx.lineTo(x - 3, 6);
					gx.stroke();
				}
			}
		});
	}
	const clicks = [3.91, 4.99];
	if (!navigationOnly || box.detail) clicks.push(7.82);
	if (box.exportSteps) clicks.push(9.2, 10.55);
	if (scene.action) clicks.push(15.2);
	if (box.platform) clicks.push(9.4);
	if (scene.slider) clicks.push(10.08, 10.84);
	if (box.styleSteps) clicks.push(...box.styleSteps.map((step) => step.at));
	if (box.walkthrough) clicks.splice(0, clicks.length, ...box.walkthrough.map((_, i) => 5.25 + (i * 5) / (box.walkthrough!.length - 1)));
	function pointer(t: number, point: number[], scale: number) {
		const [x, y] = point;
		let size = 1;
		for (const at of clicks) {
			const dt = (t - at) * (box.styleSteps && at > 8 ? 4 : 1);
			if (dt < -0.09 || dt > 0.48) continue;
			const f = clamp(dt / 0.45);
			if (f > 0) {
				gx.beginPath();
				gx.arc(x, y, (6 + 29 * (1 - (1 - f) ** 2)) / scale, 0, 2 * Math.PI);
				gx.strokeStyle = "rgba(148,57,243," + (1 - f) ** 1.4 + ")";
				gx.lineWidth = 3 / scale;
				gx.stroke();
			}
			size = 1 - 0.2 * windowed(dt, -0.09, 0, 0.055, 0.18);
		}
		gx.save();
		gx.translate(x, y);
		const s = (size * 1.18) / scale;
		gx.scale(s, s);
		gx.shadowColor = "#13063880";
		gx.shadowOffsetY = 3;
		gx.shadowBlur = 7;
		const shape = new Path2D(
			"M0 0 L1 24.8 L7.2 19.1 L11.6 29.1 Q12.1 30.6 13.6 30 L17.1 28.4 Q18.2 27.8 17.6 26.6 L13.1 16.9 L22 16.8 Z",
		);
		gx.lineJoin = "round";
		gx.strokeStyle = "#fff";
		gx.lineWidth = 2.7;
		gx.stroke(shape);
		gx.shadowColor = "transparent";
		gx.fillStyle = "#19182b";
		gx.fill(shape);
		gx.restore();
	}
	function popup(t: number) {
		if (box.walkthrough) {
			gx.save();
			gx.clearRect(0, 0, ww, hh);
			rounded(0, 0, ww, hh, 16);
			gx.clip();
			const scale = ww / box.width;
			gx.scale(scale, scale);
			const frame = clicks.filter((at) => t >= at).length;
			if (scene.id === "insights-language-versions-query") {
				const [x, y, , h] = box.walkthrough.at(-2)!;
				const [lastX, , lastWidth] = box.walkthrough.at(-1)!;
				const right = lastX + lastWidth;
				const zoom = mix(1, Math.min(1.8, box.width / (right - x + 22)), curves(t, 10.65, 11.24));
				gx.scale(zoom, zoom);
				gx.translate(
					-Math.max(0, Math.min(box.width - box.width / zoom, (x + right) / 2 - box.width / zoom / 2)),
					-Math.max(0, Math.min(box.height - box.height / zoom, y + h / 2 - box.height / zoom / 2)),
				);
			}
			gx.drawImage(shots["pc-step-" + frame], 0, 0, box.width, box.height);
			let px = box.width * 0.6,
				py = box.height * 0.55;
			for (const [i, bounds] of box.walkthrough.entries()) {
				const [x, y, w, h] = bounds,
					at = clicks[i];
				// Keep cursor travel independent of how long a result stays on screen.
				const unitsPerSecond = (scene.id === "insights-lyrics-export" ? 11 : scene.backdrop ? 9.69 : 19.24) / scene.duration;
				const travel = Math.min(0.45, 0.2 + Math.hypot(x + w / 2 - px, y + h / 2 - py) / 1600);
				const progress = curves(t, at - (travel + 0.09) * unitsPerSecond, at - 0.09 * unitsPerSecond);
				px = mix(px, x + w / 2, progress);
				py = mix(py, y + h / 2, progress);
				highlight(bounds, windowed(t, at - 0.51 * unitsPerSecond, at - 0.3 * unitsPerSecond, at - 0.09 * unitsPerSecond, at), 7, 2);
			}
			layer(windowed(t, 3.48, 3.9, 10.38, 10.67), () => pointer(t, [px, py], scale));
			gx.restore();
			return;
		}
		const zoom = box.styleSteps
			? 0.44 * windowed(t, 5.8, 6.82, 11.84, 12.65)
			: box.platform || !scene.popup.setting
				? 0
				: scene.backdrop
					? windowed(t, 5.8, 6.82, 8.75, 9.48)
					: windowed(t, 5.8, 6.82, 11.84, 12.65);
		const close = scene.slider ? windowed(t, 9.35, 10.03, 11.61, 12.36) : 0;
		const store = windowed(t, 11.18, 11.44, 12.3, 12.69);
		const span = box.width - 172 * zoom,
			scale = ww / span;
		const top = box.styleSteps
				? 94 * zoom
				: Math.max(0, Math.min(by - 8, Math.max(84, by + bh + 8 - ((box.width - 172) * 9) / 16))) * zoom,
			left = 172 * zoom;
		gx.save();
		gx.clearRect(0, 0, ww, hh);
		rounded(0, 0, ww, hh, 16);
		gx.clip();
		gx.scale(scale, scale);
		gx.translate(-left, -top);
		const index = t < 10.335 ? 0 : t < 11.085 ? 1 : 2;
		const num = scene.slider?.values[index];
		let name: string | number = "end";
		if (t < 3.78) name = "off";
		else if (t < 4.32) name = "nav";
		else if (t < (navigationOnly ? 4.99 : 5.31)) name = "menu";
		else if (!navigationOnly) {
			if (t < 7.4) name = "off";
			else if (t < 7.82) name = "hover";
			else if (box.platform && t < 10.44) name = t < 9.4 ? "picker" : "selected";
			else if (t < 9.29) name = "on";
			else if (t < 11.79 && num !== undefined) name = num;
		}
		if (box.preference && t < 4.45) name = "preferences";
		if (box.detail && t >= 4.99 && t < 7.82) name = "list";
		if (shots["pc-record"] && t >= 7.82) name = t < 8.55 ? "record" : t < 9.25 ? "key" : t < 10.6 ? "on" : "end";
		if (box.exportSteps && t >= 9.2) name = t < 10.55 ? "txt" : "copied";
		box.styleSteps?.forEach(({ at, end, frames }, i) => {
			if (t >= at) name = "style-" + i + "-" + Math.max(1, Math.round(frames * (at === end ? 1 : curves(t, at, end))));
		});
		gx.drawImage(shots["pc-" + name], 0, 0, box.width, box.height);
		if (box.scroll && name === "end") {
			const {
				offsets,
				area: [x, y, w, h],
			} = box.scroll;
			const end = offsets.at(-1)!;
			const distance = curves(t, box.detail ? 8.35 : 6, 11.65) * end;
			gx.save();
			gx.beginPath();
			gx.rect(x, y, w, h);
			gx.clip();
			let tail = 0;
			for (let i = 0; i < offsets.length; i++) {
				const offset = offsets[i];
				const span = offset + h - tail;
				const image = shots[i ? "pc-scroll-" + i : "pc-end"];
				const ratio = image.width / box.width;
				if (tail < distance + h && tail + span > distance)
					gx.drawImage(
						image,
						x * ratio,
						(y + tail - offset) * ratio,
						w * ratio,
						span * ratio,
						x,
						y + tail - distance,
						w,
						span + 0.4,
					);
				tail = offset + h;
			}
			gx.restore();
			// These two panels scroll from top to bottom. Move the original thumb with the content.
			if ((scene.id === "insights-info-view" || scene.id === "insights-raw-view") && distance > 0) {
				const track = shots["pc-end"];
				const ratio = track.width / box.width;
				const right = x + w,
					width = box.width - right;
				const shift = (distance * h) / (end + h);
				if (width > 0) {
					gx.drawImage(track, right * ratio, (y + h - 3) * ratio, width * ratio, ratio, right, y, width, shift);
					gx.drawImage(track, right * ratio, y * ratio, width * ratio, (h - shift) * ratio, right, y + shift, width, h - shift);
				}
			}
		}
		const tick = Math.floor((t - 7.82) * 34);
		if (tick >= 0 && shots["switch-" + tick])
			gx.drawImage(shots["switch-" + tick], Math.floor(ax) - 2, Math.floor(ay) - 2, aw + 4, ah + 5);
		const focused: [Rect, number, number, number][] = [
			[[box.tab[0] - 2, 5, box.tab[2] + 4, 33], windowed(t, 3.23, 3.48, 4.07, 4.3), 8, 0],
			[box.panel, windowed(t, 4.22, 4.55, 5.04, 5.41), 7, 0],
			[
				[bx + 5, by + 5, bw - 10, bh - 10],
				box.platform || scene.popup.open
					? windowed(t, 6.64, 6.99, 7.62, 7.81)
					: navigationOnly
						? 0
						: windowed(t, 6.64, 6.99, 8.65, 9.06),
				7,
				2,
			],
		];
		if (box.preference) focused.push([box.preference, windowed(t, 3.15, 3.37, 4.17, 4.4), 8, 0]);
		const tabX = box.tab[0] + box.tab[2] / 2;
		const menuX = box.panel[0] + 22,
			menuY = box.panel[1] + 24;
		const keys = [
			[3.13, 510, 158],
			[3.84, tabX, 28],
			[4.03, tabX, 28],
			[4.83, menuX, menuY],
			[5.13, menuX, menuY],
		];
		const cy = ry + rh / 2;
		if (scene.slider) {
			const [px, py, pw, ph] = box.pc!;
			const [sx, sy, sw, sh] = box.sliderRow!;
			focused.push(
				[[px + 3, py + 3, pw / 2 - 3, ph - 6], windowed(t, 5.2, 5.59, 6.02, 6.37), 6, 1],
				[[sx + 4, sy + 5, sw - 9, sh - 10], windowed(t, 8.83, 9.09, 9.3, 9.59), 7, 1],
			);
			if (store) highlight(box.num!, store, 7, 2);
			const [a, b, c] = scene.slider.values.map((i) => rx + 8 + ((rw - 16) * (i - box.minimum!)) / (box.maximum! - box.minimum!));
			const pc = px + pw / 4 + 23;
			keys.push(
				[5.85, pc, py + ph / 2],
				[6.42, pc, py + ph / 2],
				[7.57, buttonX, buttonY],
				[8.44, buttonX, buttonY],
				[9.23, a, cy],
				[10.13, a, cy],
				[10.54, b, cy],
				[10.88, b, cy],
				[11.29, c, cy],
				[11.84, c, cy],
				[12.12, 641, 490],
			);
		} else if (box.platform) {
			const [x, y, w, h] = box.platform;
			focused.push([box.platform, windowed(t, 8.38, 8.75, 9.75, 10.22), 7, 0]);
			keys.push(
				[7.57, buttonX, buttonY],
				[8, buttonX, buttonY],
				[9.15, x + w / 2, y + h / 2],
				[9.85, x + w / 2, y + h / 2],
				[10.55, buttonX, buttonY],
			);
		} else if (box.exportSteps) {
			keys.push([6.68, menuX, menuY], [7.59, buttonX, buttonY], [8, buttonX, buttonY]);
			box.exportSteps.forEach(([x, y, w, h], i) => {
				const at = i ? 10.55 : 9.2;
				keys.push([at - 0.25, x + w / 2, y + h / 2], [at + 0.18, x + w / 2, y + h / 2]);
				focused.push([[x, y, w, h], windowed(t, at - 0.6, at - 0.32, at - 0.04, at + 0.02), 6, 1]);
			});
		} else if (box.detail) {
			const [x, y, w, h] = box.detail;
			focused.push([box.detail, windowed(t, 6.3, 6.66, 7.55, 7.82), 6, 0]);
			keys.push([6.55, menuX, menuY], [7.53, x + Math.min(70, w / 2), y + h / 2], [8.5, x + Math.min(70, w / 2), y + h / 2]);
		} else if (box.styleSteps) {
			keys.push([6.68, menuX, menuY], [7.59, buttonX, buttonY], [8.14, buttonX, buttonY]);
			for (const { at, end, bounds, from, to } of box.styleSteps) {
				const [, y, , height] = bounds;
				keys.push([at - 0.06, from, y + height / 2], [at, from, y + height / 2]);
				if (end > at) keys.push([end, to, y + height / 2]);
				keys.push([end + 0.13, to, y + height / 2]);
				highlight(bounds, windowed(t, at - 0.16, at - 0.04, end + 0.09, end + 0.2), 6, 3);
			}
		} else if (navigationOnly) {
			keys.push([5.87, 12, menuY + 48]);
		} else {
			keys.push([6.68, menuX, menuY], [7.59, buttonX, buttonY], [8.25, buttonX, buttonY], [8.78, buttonX - 98, buttonY + 43]);
		}
		for (const [r, o, rad, pad] of focused) {
			if (o <= 0) continue;
			layer(0.17 * o, () => {
				const [x, y, a, b] = r;
				gx.fillStyle = "#100e2b";
				gx.beginPath();
				gx.rect(-1, -1, box.width + 2, box.height + 2);
				gx.roundRect(x - pad, y - pad, a + 2 * pad, b + 2 * pad, rad);
				gx.fill("evenodd");
			});
			highlight(r, o, rad, pad);
		}
		let cur = keys[0].slice(1);
		for (let j = 1; j < keys.length; j++) {
			const [at, x1, y1] = keys[j - 1],
				[until, x2, y2] = keys[j];
			if (t < at) break;
			const k = curves(t, at, until);
			const bend = box.styleSteps
				? 0
				: j >= 10 && j <= 14
					? 0
					: Math.min(Math.hypot(x2 - x1, y2 - y1) * 0.1, 22) * Math.sin(Math.PI * k);
			cur = [mix(x1, x2, k), mix(y1, y2, k) - bend];
		}
		if (close > 0) {
			layer(close, () => {
				gx.fillStyle = "#f8f7fc";
				gx.fillRect(0, 322, box.width, box.height - 322);
			});
			const crop: Rect = [Math.floor(rx) - 11, cy - 21, nx + nw + 11 - (Math.floor(rx) - 11), 42];
			const ox = crop[0] + crop[2] / 2;
			const lens = 1 + ((0.863 * span) / crop[2] - 1) * close;
			const mx = mix(ox, left + span / 2, close),
				my = mix(cy, (322 + top + (span * 9) / 16) / 2, close);
			gx.save();
			gx.translate(mx, my);
			gx.scale(lens, lens);
			gx.translate(-ox, -cy);
			gx.save();
			panel(...crop, 8, 0.19);
			gx.drawImage(shots["pc-" + num], 0, 0, box.width, box.height);
			gx.restore();
			highlight(crop, close, 8, 0);
			gx.restore();
			cur = [mx + (cur[0] - ox) * lens, my + (cur[1] - cy) * lens];
		}
		if (scene.slider)
			layer(windowed(t, 7.88, 8.19, 11.98, 12.32), () => {
				for (const [i, [x, y, width, height]] of box.preview[index].entries()) {
					gx.save();
					gx.translate(x + width / 2, y + height / 2);
					gx.shadowColor = "#1d122f70";
					gx.shadowBlur = 8;
					gx.shadowOffsetY = 2;
					gx.beginPath();
					gx.arc(0, 0, 12.4, 0, Math.PI * 2);
					gx.fillStyle = "#fff";
					gx.fill();
					gx.shadowColor = "transparent";
					text(String(i + 1), 0, 0.5, 15.3, 750, "#512290", "center");
					gx.restore();
				}
			});
		layer(
			windowed(
				t,
				3.18,
				3.46,
				box.exportSteps ? 10.6 : box.detail ? 8.1 : navigationOnly ? 5.56 : scene.popup.open ? 7.91 : 11.51,
				box.exportSteps ? 10.85 : box.detail ? 8.42 : navigationOnly ? 5.88 : scene.popup.open ? 8.23 : 11.78,
			),
			() => pointer(t, cur, scale),
		);
		gx.restore();
	}
	// Both ten-second timelines share the same camera, cursor and click keyframes.
	const cuts =
		box.walkthrough && !scene.backdrop
			? [
					[0, 0],
					[1.8, 2.76],
					[7.3, 13.34],
					[10, 18],
				]
			: box.styleSteps
				? [
						[0, 0],
						[1, 2.76],
						[2.1, 6.18],
						[3.1, 8.1],
						[8, 11.7],
						[8.6, 13.34],
						[10, 18],
					]
				: box.preference
					? [
							[0, 0],
							[1.45, 2.76],
							[1.85, 3.2],
							[3.6, 4.3],
							[4.85, 6.18],
							[6.24, 9.03],
							[7.32, 13.34],
							[10, 18],
						]
					: scene.id === "other-shortcuts-custom"
						? [
								[0, 0],
								[2.05, 2.76],
								[4.1, 7.82],
								[6.65, 10.65],
								[7.32, 13.34],
								[10, 18],
							]
						: scene.applied
							? [
									[0, 0],
									[1.5, 2.76],
									[3.3, 6.18],
									[4.7, 7.82],
									[6.3, 9.29],
									[7.32, 13.34],
									[10, 18],
								]
							: scene.action
								? box.platform
									? [
											[0, 0],
											[1.25, 2.76],
											[3.7, 7.82],
											[4.63, 9.4],
											[5.15, 10.44],
											[6.05, 13.34],
											[7.55, 15.2],
											[10, 18],
										]
									: [
											[0, 0],
											[1.4, 2.76],
											[3.24, 6.18],
											[4.95, 9.03],
											[5.95, 13.34],
											[7.55, 15.2],
											[10, 18],
										]
								: box.platform
									? [
											[0, 0],
											[1.8, 2.76],
											[4.62, 7.82],
											[5.96, 9.4],
											[6.6, 10.44],
											[7.8, 13.34],
											[10, 18],
										]
									: scene.slider
										? [
												[0, 0],
												[1.28, 2.76],
												[3.38, 6.18],
												[5, 9.03],
												[5.68, 10.03],
												[5.88, 10.13],
												[6.26, 10.54],
												[6.68, 10.88],
												[7.06, 11.29],
												[7.39, 11.61],
												[8.18, 13.34],
												[10, 18],
											]
										: [
												[0, 0],
												[2.05, 2.76],
												[4.16, 6.18],
												[6.45, 9.03],
												[7.32, 13.34],
												[10, 18],
											];
	async function render(time: number) {
		const recording = scene.recording;
		const exit = scene.duration - (recording?.after ?? 0);
		const seconds = recording
			? time < recording.before
				? mix(0, 2.05, time / recording.before)
				: time < exit
					? mix(2.05, 7.32, (time - recording.before) / (exit - recording.before))
					: mix(7.32, 10, (time - exit) / recording.after)
			: (time * 10) / scene.duration;
		let i = 1;
		while (i < cuts.length - 1 && seconds > cuts[i][0]) i++;
		const [a, start] = cuts[i - 1],
			[b, end] = cuts[i];
		const t =
			scene.id === "insights-lyrics-export"
				? mix(1.45, 12.45, seconds / 10)
				: scene.backdrop
					? mix(2.76, 12.45, seconds / 10)
					: mix(start, end, clamp((seconds - a) / (b - a)));
		const view =
			footage.shots[
				scene.action && t >= 15.2 ? 2 : scene.backdrop || t < 7.85 ? 0 : !scene.slider || t < 10.55 ? 1 : t < 11.3 ? 2 : 3
			];
		const files = sequences[view.name];
		if (files) {
			const index = Math.max(
				0,
				Math.min(
					files.length - 1,
					Math.round(
						((time - (view.name === "before" ? 0 : exit)) * files.length) /
							(view.name === "before" ? recording!.before : recording!.after),
					),
				),
			);
			if (files[displayed[view.name]] !== files[index]) {
				const bitmap = await createImageBitmap(files[index]);
				if (bitmap.width * footage.height !== bitmap.height * footage.width) throw Error("Unexpected frame aspect ratio");
				const previous = shots[view.name];
				if (previous instanceof ImageBitmap) previous.close();
				shots[view.name] = bitmap;
				displayed[view.name] = index;
			}
		}
		const source = shots[view.name];
		if (source instanceof HTMLVideoElement) {
			const start =
				view.name === "before" ? 0 : !scene.slider ? 5.49 : view.name === "step-0" ? 4.34 : view.name === "step-1" ? 6.26 : 7.06;
			const position = Math.min(source.duration - 1 / 60, (Math.max(0, seconds - start) * scene.duration) / 10);
			if (Math.abs(position - source.currentTime) > 0.00001) {
				await new Promise<void>((resolve, reject) => {
					source.onseeked = () => resolve();
					source.onerror = () => reject(Error("Could not seek in the video clip"));
					source.currentTime = position;
				});
			}
		}
		gx.save();
		gx.setTransform(1, 0, 0, 1, 0, 0);
		gx.fillStyle = style.color;
		gx.fillRect(0, 0, width, height);
		rounded(border, border, widthInner, heightInner, style.radius);
		gx.clip();
		gx.setTransform(1.5, 0, 0, 1.5, 0, 0);
		gx.imageSmoothingEnabled = true;
		gx.imageSmoothingQuality = "high";
		const f = windowed(t, 2.76, 3.24, 12.79, 13.34);
		web(t, f, view);
		if (f > 0) {
			gx = popupLayer;
			gx.setTransform(pop.width / ww, 0, 0, pop.height / hh, 0, 0);
			gx.imageSmoothingQuality = "high";
			popup(t);
			gx = main;
			const motion = 1 - rise(t, 2.76, 3.32) + curves(t, 12.78, 13.31);
			const scale = 1 - 0.075 * motion;
			layer(f, () => {
				const music = scene.id === "insights-lyrics-export";
				gx.translate(ww * (music ? 0.642 : 0.5), hh / 2 + motion * 14);
				if (music) gx.scale(0.82, 0.82);
				gx.scale(scale, scale);
				gx.shadowColor = "rgba(0,0,0,.52)";
				gx.shadowOffsetY = 18;
				gx.shadowBlur = 50;
				gx.drawImage(pop, (-ww * style.popup) / 2, (-hh * style.popup) / 2, ww * style.popup, hh * style.popup);
			});
		}
		guide(t);
		gx.restore();
	}

	async function preview() {
		const grid = document.createElement("canvas");
		grid.width = 1440;
		grid.height = 1215;
		const g = grid.getContext("2d")!;
		g.imageSmoothingQuality = "high";
		const times =
			scene.id === "insights-language-versions-query"
				? [1.1, 3.6, 5.65, 6.9, 8.15, 9.55]
				: box.styleSteps
					? [0.65, 3.7, 5.3, 6.86, 7.85, 9.5]
					: scene.recording
						? [1.2, 3.45, 5.03, 6.75, 8.23, 9.62]
						: scene.action
							? [0.75, 2.45, 4.3, 6.8, 7.9, 9.45]
							: scene.slider
								? [0.91, 2.61, 4.14, 6.18, 7.08, 9.3]
								: [1.2, 3.1, 4.91, 5.95, 7, 8.92];
		for (const [i, when] of times.entries()) {
			await render((when * scene.duration) / 10);
			g.drawImage(screen, (i % 2) * 720, Math.floor(i / 2) * 405, 720, 405);
		}
		return grid.toDataURL("image/png").split(",")[1];
	}

	// Explicit timestamps keep playback independent of tab refresh rate and encoder speed.
	async function encode(fps: number) {
		const cfg: VideoEncoderConfig = {
			codec: "avc1.64002a",
			width,
			height,
			framerate: fps,
			bitrate: 22_000_000,
			bitrateMode: "variable",
			latencyMode: "realtime",
			hardwareAcceleration: "prefer-hardware",
			avc: { format: "annexb" },
		};
		if (!(await VideoEncoder.isConfigSupported(cfg)).supported) cfg.hardwareAcceleration = "no-preference";
		let frames = 0,
			failed: Error | undefined;
		const bytes: Uint8Array[] = [];
		const encoder = new VideoEncoder({
			output(chunk) {
				if (Math.abs(chunk.timestamp - (frames * 1e6) / fps) > 10)
					failed = Error("Missing or out-of-order frame at index " + frames);
				const buffer = new Uint8Array(chunk.byteLength);
				chunk.copyTo(buffer);
				bytes.push(buffer);
				frames++;
			},
			error(e) {
				failed = e;
			},
		});
		encoder.configure(cfg);
		return async (count: number) => {
			const end = frames + count;
			for (let i = frames; i < end; i++) {
				await render(i / fps);
				const frame = new VideoFrame(screen, {
					timestamp: Math.round((i * 1e6) / fps),
					duration: Math.round(((i + 1) * 1e6) / fps) - Math.round((i * 1e6) / fps),
				});
				try {
					encoder.encode(frame, { keyFrame: i % (2 * fps) === 0 });
				} finally {
					frame.close();
				}
				while (encoder.encodeQueueSize >= 6 && !failed)
					await new Promise<void>((r) => encoder.addEventListener("dequeue", () => r(), { once: true }));
				if (failed) throw failed;
			}
			await encoder.flush();
			if (failed || frames !== end) throw failed ?? Error("Unexpected number of encoded frames");
			if (frames === Math.round(scene.duration * fps)) encoder.close();
			let binary = "";
			for (const b of bytes) for (let j = 0; j < b.length; j += 24576) binary += String.fromCharCode(...b.subarray(j, j + 24576));
			bytes.length = 0;
			return btoa(binary);
		};
	}
	return { load, sequence, preview, encode };
}
