import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "vite";
import { newPage } from "./chrome.ts";
import { states, type Locale, type Scene } from "./config.ts";
import defaults from "../../src/defaultConfig.ts";

// Expose the in-memory demo store only in the temporary video build.
export async function buildPopup(dir: string) {
	await build({
		configFile: resolve("build/demo/vite.config.ts"),
		mode: "demo",
		logLevel: "error",
		build: { outDir: join(dir, "demo"), emptyOutDir: true },
		plugins: [
			{
				name: "video-settings",
				config(config) {
					const version = process.env.YTT_VIDEO_VERSION;
					if (version && config.define) {
						const info = JSON.parse(config.define.__APP_INFO__);
						config.define.__APP_INFO__ = JSON.stringify({ ...info, version });
					}
				},
				transform(code, id) {
					if (id.replaceAll("\\", "/").endsWith("/src/entrypoints/popup/util/config.ts"))
						return code + "\n;globalThis.__videoStore=useConfigStore;";
				},
			},
		],
	});
	return pathToFileURL(join(dir, "demo", "index.html")).href;
}

const transitions = new Map<string, Record<string, Buffer>>();
export async function popupShots(url: string, scene: Scene, lang: Locale) {
	const { panel, tab, label, setting } = scene.popup;
	const messages = JSON.parse(await readFile("src/assets/i18n/" + lang + ".json", "utf8"));
	const title = label.split(".").reduce((item, key) => item?.[key], messages);
	if (typeof title !== "string") throw Error(lang + " is missing the translation for " + label);
	const page = await newPage();
	const shots: Record<string, Buffer> = {};
	async function shot(name: string) {
		await wait(215);
		shots["pc-" + name] = await page.shot();
	}
	try {
		const width = lang === "zh-CN" ? 864 : 896;
		await page.open(
			url +
				"?" +
				new URLSearchParams({
					lang,
					tab,
					panel:
						setting || scene.popup.open
							? panel
							: panel.endsWith(".overview")
								? "insights.label.lists.videoFormats"
								: "insights.label.lists.overview",
				}),
			width,
			(width * 9) / 16,
			2,
		);
		await page.until(
			"typeof globalThis.__videoStore==='function' && !!document.querySelector('[data-panel=\"" + panel + "\"]')",
			"the demo store",
		);
		if (process.env.YTT_VIDEO_VERSION) {
			const version = await page.evaluate("document.querySelector('small.version')?.textContent");
			if (version !== "v" + process.env.YTT_VIDEO_VERSION) throw Error("Unexpected popup version: " + version);
			console.log("Popup version", version);
		}
		const initial = scene.backdrop
			? { ...scene.page.settings, "comment.targetLanguage": "ja", ...(setting && { [setting]: false }) }
			: states(scene)[0].settings;
		if (scene.id === "subtitle-primary-style")
			initial["player.settings.subtitleAppearance"] = defaults["player.settings.subtitleAppearance"];
		await page.evaluate("globalThis.__videoStore().$patch(" + JSON.stringify(initial) + ");true");
		if (scene.popup.section) {
			await page.until("document.querySelectorAll('.settings-tabs button').length>" + scene.popup.section, "settings tabs");
			await page.evaluate("document.querySelectorAll('.settings-tabs button')[" + scene.popup.section + "].click()");
		}
		if (setting)
			await page.until(
				"Array.from(document.querySelectorAll('label.form-item span,.platforms > span')).some(e=>e.textContent.trim()===" +
					JSON.stringify(title) +
					")",
				"the settings panel " + panel + " / " + label,
			);
		await page.evaluate(
			"document.querySelectorAll('.install-link,.demo-label').forEach(e=>e.style.display='none');document.fonts.ready.then(()=>true)",
		);
		await wait(400);
		const box = await page.dom("popupInfo", scene, lang, title);
		const [x, y, w, h] = box.toggle;
		const cx = x + w / 2,
			cy = y + h / 2;
		if (scene.backdrop && setting) await page.pointer(cx, cy);
		await page.pointer(1, 1);
		await shot("off");
		if (scene.id === "translate-comment-content" || scene.id === "translate-comment-manual-button") {
			await page.evaluate("document.querySelector('[data-panel=\"translate.common.preferences\"]').click()");
			await wait(500);
			const row = scene.id === "translate-comment-content" ? ".target" : ".excluded";
			box.preference = await page.evaluate(
				`(()=>{const {x,y,width,height}=document.querySelector('#translate-settings ${row}').getBoundingClientRect();return [x,y,width,height]})()`,
			);
			await shot("preferences");
			await page.evaluate(`document.querySelector('[data-panel="${panel}"]').click()`);
			await wait(500);
		}
		await page.pointer(box.tab[0] + box.tab[2] / 2, 28);
		await shot("nav");
		await page.pointer(box.panel[0] + 22, box.panel[1] + 24);
		await shot("menu");
		if (scene.popup.open) {
			await page.pointer(cx, cy);
			await shot("hover");
			await page.pointer(cx, cy, "down");
			await page.pointer(cx, cy, "up");
			await page.until("document.querySelector(" + JSON.stringify(scene.popup.open.result) + ")?.offsetHeight>0", "opened " + label);
			await page.pointer(1, 1);
			await wait(680);
			if (scene.applied && (scene.id === "other-filter-rules" || scene.id === "other-shortcuts-custom")) {
				if (scene.id === "other-filter-rules") {
					await page.evaluate(
						`(()=>{const select=document.querySelector('dialog[open] select');select.value="comment";select.dispatchEvent(new Event('change'));})()`,
					);
					await wait(200);
					await page.evaluate("document.querySelector('dialog[open] textarea').focus()");
					await page.send("Input.insertText", { text: scene.applied["other.filters.items"]![0].value });
				} else if (scene.id === "other-shortcuts-custom") {
					await shot("record");
					for (const type of ["keyDown", "keyUp"])
						await page.send("Input.dispatchKeyEvent", {
							type,
							key: "M",
							code: "KeyM",
							modifiers: 8,
							windowsVirtualKeyCode: 77,
						});
					await wait(220);
					await shot("key");
					await page.evaluate("document.querySelector('dialog[open] .action-trigger').click()");
					await wait(400);
					const name = messages.other.shortcuts.actions.view.toggleMirror;
					await page.evaluate(
						`Array.from(document.querySelectorAll('.option-label')).find(e=>e.innerText.trim()===${JSON.stringify(name)}).click()`,
					);
					await wait(350);
				}
				await page.until("!!document.querySelector('dialog[open] .action.primary:enabled')", "configured rule");
				await shot("on");
				await page.evaluate("document.querySelector('dialog[open] .action.primary').click()");
				await page.until("!document.querySelector('dialog[open]')", "saved rule");
				await wait(500);
			}
			await shot("end");
			shots["pc-on"] ??= shots["pc-end"];
			return { box, shots };
		}
		if (!setting) {
			await page.pointer(cx, cy, "down");
			await page.pointer(cx, cy, "up");
			await page.until(
				`document.querySelector('[data-panel="${panel}"][aria-current="page"]') && document.querySelector('.content[role=region]')?.innerText.trim().length>0`,
				"insights panel",
			);
			await page.pointer(1, 1);
			await wait(850);
			await shot("end");
			return { box, shots };
		}
		await page.pointer(cx, cy);
		await shot("hover");
		if (!box.platform && w !== box.row[2]) await page.dom("freezeSwitch", cx, cy);
		await page.pointer(cx, cy, "down");
		await page.pointer(cx, cy, "up");
		if (box.platform) {
			await page.until("!!document.querySelector('dialog[open] .platform-choice')", "platform picker");
			await wait(400);
			box.platform = await page.dom("youtubeOption");
			const [px, py, pw, ph] = box.platform;
			await shot("picker");
			await page.pointer(px + pw / 2, py + ph / 2, "down");
			await page.pointer(px + pw / 2, py + ph / 2, "up");
			await shot("selected");
			await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
			await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
			await page.until("!document.querySelector('dialog[open]')", "closed picker");
		}
		await wait(150);
		if (!(await page.evaluate("globalThis.__videoStore()[" + JSON.stringify(setting) + "]===true")))
			throw Error("Could not enable " + setting);
		if (await page.evaluate("!!window.shotTransition")) {
			// Reuse the CSS transition for switches with matching size and pixel alignment.
			const key = [w, h, x % 1, y % 1].join(",");
			if (!transitions.has(key)) {
				const frames: Record<string, Buffer> = {};
				for (let i = 0; i < 9; i++) {
					await page.evaluate("window.shotTransition.currentTime=" + (i * 1000) / 60);
					const { data } = await page.send("Page.captureScreenshot", {
						format: "png",
						clip: { x: Math.floor(x) - 2, y: Math.floor(y) - 2, width: w + 4, height: h + 5, scale: 1 },
					});
					frames["switch-" + i] = Buffer.from(data, "base64");
				}
				transitions.set(key, frames);
			}
			Object.assign(shots, transitions.get(key));
			await page.evaluate("window.shotTransition.finish();delete window.shotTransition");
		}
		if (scene.after?.kind === "box" && scene.after.japanese && scene.popup.panel === "translate.global.title") {
			await page.until(
				`document.querySelector('.video-title [lang|="ja"]')?.offsetHeight>0`,
				"Japanese translations in the popup preview",
			);
		}
		await shot("on");
		if (scene.id === "subtitle-primary-style") {
			const target = scene.page.settings!["player.settings.subtitleAppearance"]!;
			box.styleSteps = [];
			for (const [key, at, end] of [
				["preset", 8.48, 8.48],
				["scale", 9, 9.38],
				["color", 9.88, 9.88],
				["opacity", 10.43, 10.78],
				["outline", 11.18, 11.48],
			] as const) {
				const el =
					key === "preset"
						? "document.querySelectorAll('.caption-swatch')[4]"
						: key === "color"
							? "document.querySelectorAll('.style-columns input[type=color]')[1]"
							: `document.querySelector('input[type=range][aria-labelledby=subtitle-${key}]')`;
				const [x, y, w, h, min, max, value] = await page.evaluate<number[]>(
					`(()=>{const e=${el};const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,+e.min,+e.max,+e.value]})()`,
				);
				const dest = key === "preset" ? 0 : target[key]!;
				const pos = (v: number) => x + 8 + ((w - 16) * (v - min)) / (max - min);
				const range = typeof dest === "number" && key !== "preset";
				const frames = range ? Math.min(18, Math.abs(dest - value)) : 1;
				const step = box.styleSteps.length;
				box.styleSteps.push({
					at,
					end,
					bounds: [x, y, w, h],
					from: range ? pos(value) : x + w / 2,
					to: range ? pos(dest) : x + w / 2,
					frames,
				});
				for (let i = 1; i <= frames; i++) {
					const next = range ? Math.round(value + ((dest - value) * i) / frames) : dest;
					await page.evaluate(
						key === "preset"
							? el + ".click()"
							: `(()=>{const e=${el};e.value=${JSON.stringify(next)};e.dispatchEvent(new Event("input",{bubbles:true}));if(${i === frames})e.dispatchEvent(new Event("change",{bubbles:true}))})()`,
					);
					await wait(i === 1 ? 220 : 40);
					shots["pc-style-" + step + "-" + i] = await page.shot();
				}
			}
			if (
				!(await page.evaluate(
					`Object.entries(${JSON.stringify(target)}).every(([k,v])=>globalThis.__videoStore()["player.settings.subtitleAppearance"][k]===v)`,
				))
			)
				throw Error("Subtitle preview does not match captured playback");
		}
		if (scene.slider) {
			const [rx, ry, rw, rh] = box.range!;
			const sy = ry + rh / 2;
			const pos = (n: number) => rx + 8 + ((rw - 16) * (n - box.minimum!)) / (box.maximum! - box.minimum!);
			const { values, preview, setting } = scene.slider;
			await page.pointer(pos(values[0]), sy);
			for (const [index, value] of values.entries()) {
				if (index) {
					await page.pointer(pos(values[index - 1]), sy, "down");
					for (let i = 1; i <= 6; i++)
						await page.pointer(pos(values[index - 1] + ((value - values[index - 1]) * i) / 6), sy, "drag");
				}
				await shot(String(value));
				// Check the live preview before releasing the mouse to commit the value.
				box.preview.push(await page.dom("previewRow", preview, value));
				if (index) await page.pointer(pos(value), sy, "up");
				if (!(await page.evaluate("globalThis.__videoStore()[" + JSON.stringify(setting) + "]===" + value)))
					throw Error("Slider value was not saved for " + setting);
			}
		}
		await page.pointer(1, 1);
		await shot("end");
		return { box, shots };
	} finally {
		await page.close();
	}
}
