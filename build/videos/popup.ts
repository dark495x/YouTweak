import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "vite";
import { newPage } from "./chrome.ts";
import { states, type Locale, type Scene } from "./config.ts";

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
		await page.open(url + "?" + new URLSearchParams({ lang, tab, panel }), width, (width * 9) / 16, 2);
		await page.until(
			"typeof globalThis.__videoStore==='function' && Array.from(document.querySelectorAll('label.form-item span')).some(e=>e.textContent.trim()===" +
				JSON.stringify(title) +
				")",
			"the settings panel " + panel + " / " + label,
		);
		await page.evaluate(
			"document.querySelectorAll('.install-link,.demo-label').forEach(e=>e.style.display='none');globalThis.__videoStore().$patch(" +
				JSON.stringify(states(scene)[0].settings) +
				");document.fonts.ready.then(()=>true)",
		);
		await wait(400);
		const box = await page.dom("popupInfo", scene, lang, title);
		const [x, y, w, h] = box.toggle;
		const cx = x + w / 2,
			cy = y + h / 2;
		await page.pointer(1, 1);
		await shot("off");
		await page.pointer(box.tab[0] + box.tab[2] / 2, 28);
		await shot("nav");
		await page.pointer(box.panel[0] + 22, box.panel[1] + 24);
		await shot("menu");
		await page.pointer(cx, cy);
		await shot("hover");
		await page.dom("freezeSwitch", cx, cy);
		await page.pointer(cx, cy, "down");
		await page.pointer(cx, cy, "up");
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
		if (scene.after.kind === "box" && scene.after.japanese) {
			await page.until(
				`document.querySelector('.video-title [lang|="ja"]')?.offsetHeight>0`,
				"Japanese translations in the popup preview",
			);
		}
		await shot("on");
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
