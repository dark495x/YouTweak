import type { Video, Shot, Rect } from "./config.ts";

export function create({ box, scene, style, footage }: Video) {
	const shots: Record<string, ImageBitmap | HTMLVideoElement> = {};
	async function load(name: string, type: "png" | "mp4" | "webm", data: string) {
		if (type === "png") {
			const image = await createImageBitmap(new Blob([Uint8Array.fromBase64(data)], { type: "image/png" }));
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
			video.src = "data:video/" + type + ";base64," + data;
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
		const active = beginning ? windowed(t, 0.16, 0.64, 2.3, 2.83) : windowed(t, 13.41, 14.1, 17.53, 17.94);
		// Crop the scrollbar and zoom toward small targets such as translated titles.
		const pageWidth = footage.width - 16;
		const [x, y, w, h] = view.marks[0];
		const zoom = view.kind === "box" ? 1 + (Math.min(1.86, Math.max(1, 1490 / w)) - 1) * active : 1;
		const scale = (heightInner / footage.height) * zoom;
		const dx = Math.max(Math.min(0, widthInner - pageWidth * scale), Math.min(widthInner / 2 - (x + w / 2) * scale, 0));
		const dy = Math.max(heightInner - footage.height * scale, Math.min(heightInner / 2 - (y + h / 2) * scale, 0));
		gx.setTransform(
			scale,
			0,
			0,
			scale,
			border + (pageWidth * scale < widthInner ? (widthInner - pageWidth * scale) / 2 : dx),
			border + dy,
		);
		gx.drawImage(shots[view.name], 0, 0, pageWidth, footage.height, 0, 0, pageWidth, footage.height);
		if (view.kind === "count") {
			if (beginning || view.name === "after") dots(t, view);
		} else {
			for (const mark of view.marks) highlight(mark, active, 12, 7);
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
	const captions = [box.hint, box.dragHint ?? ""];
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
		const step = t < 2.98 || t >= 12.98 ? 0 : t < 6.18 ? 1 : t < 9.03 || !scene.slider ? 2 : 3;
		if (!step) return;
		const start = [0, 3.19, 6.6, 9.03][step];
		const fade = rise(t, start, start + 0.24);
		const stop = [0, 5.9, scene.slider ? 9.03 : 10.92, 11.97][step];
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
	function pointer(t: number, point: number[], scale: number) {
		const [x, y] = point;
		let size = 1;
		for (const at of scene.slider ? [3.91, 4.99, 7.82, 10.08, 10.84] : [3.91, 4.99, 7.82]) {
			const dt = t - at;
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
		const zoom = windowed(t, 5.8, 6.82, 11.84, 12.65);
		const close = scene.slider ? windowed(t, 9.35, 10.03, 11.61, 12.36) : 0;
		const store = windowed(t, 11.18, 11.44, 12.3, 12.69);
		const span = box.width - 172 * zoom,
			scale = ww / span;
		const top = Math.max(0, Math.min(by - 8, Math.max(84, by + bh + 8 - ((box.width - 172) * 9) / 16))) * zoom,
			left = 172 * zoom;
		gx.save();
		gx.clearRect(0, 0, ww, hh);
		rounded(0, 0, ww, hh, 16);
		gx.clip();
		gx.scale(scale, scale);
		gx.translate(-left, -top);
		const index = t < 10.335 ? 0 : t < 11.085 ? 1 : 2;
		const num = scene.slider?.values[index];
		const name =
			t < 3.78
				? "off"
				: t < 4.32
					? "nav"
					: t < 5.31
						? "menu"
						: t < 7.4
							? "off"
							: t < 7.82
								? "hover"
								: t < 9.29
									? "on"
									: t < 11.79 && num !== undefined
										? num
										: "end";
		gx.drawImage(shots["pc-" + name], 0, 0, box.width, box.height);
		const tick = Math.floor((t - 7.82) * 34);
		if (tick >= 0 && shots["switch-" + tick])
			gx.drawImage(shots["switch-" + tick], Math.floor(ax) - 2, Math.floor(ay) - 2, aw + 4, ah + 5);
		const focused: [Rect, number, number, number][] = [
			[[box.tab[0] - 2, 5, box.tab[2] + 4, 33], windowed(t, 3.23, 3.48, 4.07, 4.3), 8, 0],
			[box.panel, windowed(t, 4.22, 4.55, 5.04, 5.41), 7, 0],
			[[bx + 5, by + 5, bw - 10, bh - 10], windowed(t, 6.64, 6.99, 8.65, 9.06), 7, 2],
		];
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
		} else {
			keys.push([7.57, buttonX, buttonY], [8.55, buttonX, buttonY], [10.28, buttonX - 98, buttonY + 43]);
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
			const bend = j >= 10 && j <= 14 ? 0 : Math.min(Math.hypot(x2 - x1, y2 - y1) * 0.1, 22) * Math.sin(Math.PI * k);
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
		layer(windowed(t, 3.18, 3.46, 11.51, 11.78), () => pointer(t, cur, scale));
		gx.restore();
	}
	// Both ten-second timelines share the same camera, cursor and click keyframes.
	const cuts = scene.slider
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
		const seconds = (time * 10) / scene.duration;
		let i = 1;
		while (i < cuts.length - 1 && seconds > cuts[i][0]) i++;
		const [a, start] = cuts[i - 1],
			[b, end] = cuts[i];
		const t = mix(start, end, clamp((seconds - a) / (b - a)));
		const view = footage.shots[t < 7.85 ? 0 : !scene.slider || t < 10.55 ? 1 : t < 11.3 ? 2 : 3];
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
				gx.translate(ww / 2, hh / 2 + motion * 14);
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
		const times = scene.slider ? [0.91, 2.61, 4.14, 6.18, 7.08, 9.3] : [1.2, 3.1, 4.91, 5.95, 7, 8.92];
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
	return { load, preview, encode };
}
