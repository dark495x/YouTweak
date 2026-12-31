import { readFile, mkdir, rename, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import defaults, { type Config } from "../../src/defaultConfig.ts";
import { newPage, type Page } from "./chrome.ts";
import { assets, states, style, type Scene, type Footage } from "./config.ts";
import { validateFootage } from "./validate.ts";

const extension = "chrome-extension://malfbchbmmlhkjjbepjodfkmnbngckoi/manifest.json";

async function settings(page: Page, keys: string[]) {
	return page.evaluate<Record<string, unknown>>(
		"(async()=>{const s=(await chrome.storage.sync.get('settings')).settings??{};return Object.fromEntries(" +
			JSON.stringify(keys) +
			".filter(k=>k in s).map(k=>[k,s[k]]))})()",
	);
}
async function patch(page: Page, values: object) {
	if (!Object.keys(values).length) return;
	const ok = await page.evaluate(
		"chrome.runtime.sendMessage({type:'memoryRequest',request:{action:'patchSettings',settings:" +
			JSON.stringify(values) +
			"},incognito:false}).then(r=>r?.ok)",
	);
	if (!ok) throw Error("The test extension did not confirm the settings update");
}

async function framePage(page: Page, scene: Scene) {
	const url = new URL("https://www.youtube.com/");
	if (scene.page.search) {
		url.pathname = "/results";
		url.searchParams.set("search_query", scene.page.search);
	}
	url.searchParams.set("hl", "en");
	await page.open(url.href, style.width, style.height);
	await page.pointer(259, 19);
	if (scene.page.topic) {
		const topic =
			"Array.from(document.querySelectorAll('yt-chip-cloud-chip-renderer')).find(el=>el.innerText===" +
			JSON.stringify(scene.page.topic) +
			")?.querySelector('button')";
		await page.until("document.querySelector('yt-chip-cloud-chip-renderer button')!=null", "the Home topic list");
		if (await page.evaluate(topic + "!=null")) {
			await page.evaluate(topic + "?.click()");
			await page.until(topic + "?.getAttribute('aria-selected')==='true'", "the selected Home topic");
		} else console.warn("The requested topic is unavailable. Review the default English Home feed before using this footage.");
		await wait(1400);
		for (let i = 0; i < 2; i++) {
			await page.evaluate("scrollTo(0,document.documentElement.scrollHeight)");
			await wait(1150);
		}
	}
	await page.until(
		scene.page.search
			? "document.querySelector('ytd-search ytd-video-renderer')?.offsetHeight>0"
			: "document.querySelector('ytd-rich-grid-renderer ytd-rich-item-renderer')?.offsetHeight>0",
		"video recommendations",
	);
	await page.dom("preparePage", scene.page, await readFile(new URL("./capture.css", import.meta.url), "utf8"));
	await wait(700);
	if (scene.page.scrollTo) {
		const target = "document.querySelector(" + JSON.stringify(scene.page.scrollTo) + ")";
		await page.until(target + "?.offsetHeight>0", "the target shelf");
		await page.evaluate("scrollTo(0," + target + ".getBoundingClientRect().top+scrollY-235)");
	}
	await wait(1200);
	return page.evaluate<number>("scrollY");
}

export async function capture(scene: Scene) {
	await mkdir(assets, { recursive: true });
	const plan = states(scene);
	const keys = Object.keys(plan[0].settings) as (keyof Config)[];
	const dir = await mkdtemp(join(assets, ".capture-" + scene.id + "-"));
	let manager: Page | undefined;
	try {
		manager = await newPage();
		await manager.open(extension, 800, 600);
		await manager.until("!!chrome.storage?.sync", "the YouTweak test extension");
		const original = await settings(manager, keys);
		const saved = Object.fromEntries(keys.map((k) => [k, original[k] ?? defaults[k]]));
		const touched = new Set<string>();
		const footage: Footage = { id: scene.id, width: style.width, height: style.height, shots: [] };
		const page = await newPage();
		try {
			let y = 0;
			for (const [index, { settings: desired, focus, name }] of plan.entries()) {
				const current = await settings(manager, keys);
				const delta = Object.fromEntries(
					keys.filter((k) => (current[k] ?? defaults[k]) !== desired[k]).map((k) => [k, desired[k]]),
				);
				for (const k of Object.keys(delta)) touched.add(k);
				await patch(manager, delta);
				if (index === 0) y = await framePage(page, scene);
				else {
					await wait(550);
					await page.evaluate("scrollTo(0," + y + ")");
				}
				if (focus.kind === "box" && focus.japanese) {
					await page.until(
						"document.querySelector(" + JSON.stringify(focus.selector) + ")?.offsetHeight>0",
						"Japanese title translations",
						24000,
					);
				}
				await wait(800);
				const marks = await page.dom("inspectPage", focus);
				await writeFile(join(dir, name + ".png"), await page.shot());
				footage.shots.push({ name, marks, kind: focus.kind });
				console.log(scene.id, name, marks.length);
			}
		} finally {
			await page.close();
			const restore = Object.fromEntries([...touched].map((k) => [k, saved[k]]));
			await patch(manager, restore);
			const check = await settings(manager, keys);
			if ([...touched].some((k) => check[k] !== saved[k]))
				throw Error("Could not restore all test extension settings. Check " + [...touched].join(", "));
		}
		validateFootage(scene, footage);
		await writeFile(join(dir, "capture.json"), JSON.stringify(footage, null, 2) + "\n");
		const folder = join(assets, scene.id);
		const backup = folder + "-" + Date.now();
		if (existsSync(folder)) await rename(folder, backup);
		try {
			await rename(dir, folder);
		} catch (err) {
			if (existsSync(backup)) await rename(backup, folder);
			throw err;
		}
		console.log("Footage saved. Review the thumbnails in", folder);
	} finally {
		await manager?.close();
		await rm(dir, { recursive: true, force: true });
	}
}
