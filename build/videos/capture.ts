import { isDeepStrictEqual } from "node:util";
import { readFile, mkdir, rename, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import english from "../../src/assets/i18n/en-US.json" with { type: "json" };
import { coreMessages } from "../injectMessages.ts";
import { recordClip } from "./record.ts";
import defaults, { type Config } from "../../src/defaultConfig.ts";
import { newPage, type Page } from "./chrome.ts";
import { assets, states, style, type Scene, type Rect, type Footage } from "./config.ts";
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

async function framePage(page: Page, scene: Scene, index: number) {
	const url = new URL("https://www.youtube.com/");
	if (scene.page.watch) {
		url.pathname = "/watch";
		url.searchParams.set("v", scene.page.watch);
		await page.send("Page.addScriptToEvaluateOnNewDocument", {
			source: "document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement)e.target.muted=true},true)",
		});
	}
	if (scene.page.search) {
		url.pathname = "/results";
		url.searchParams.set("search_query", scene.page.search);
	}
	url.searchParams.set("hl", "en");
	if (scene.id === "other-force-desktop") {
		url.hostname = "m.youtube.com";
		url.searchParams.set("app", "m");
		url.searchParams.set("persist_app", "0");
		await page.send("Network.setUserAgentOverride", {
			userAgent:
				"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
			acceptLanguage: "en-US,en;q=0.9",
		});
	}
	if (scene.id === "other-rollback-description") {
		await page.send("Page.enable");
		// Enable YouTube's native side rail only in this capture tab.
		await page.send("Page.addScriptToEvaluateOnNewDocument", {
			source: `(() => {
	let config;
	Object.defineProperty(window, "ytcfg", {
		configurable: true,
		get: () => config,
		set(value) {
			config = value;
			if (typeof value?.set !== "function") return;
			const set = value.set;
			value.set = function (...args) {
				const flags = args[0]?.EXPERIMENT_FLAGS;
				if (flags) {
					flags.web_watch_fixed_default_panels = true;
					flags.web_watch_split_scroll = true;
					flags.web_side_rail_dismissible_panels = true;
				}
				return set.apply(this, args);
			};
		}
	});
})()`,
		});
	}
	const warningPage = scene.id === "other-auto-skip-warning" || scene.id === "other-anti-ad-crisis-panel";
	if (warningPage) {
		await page.send("Network.enable");
		await page.send("Network.setBlockedURLs", { urls: ["*googlevideo.com*", "*videoplayback*"] });
	}
	await page.open(url.href, style.width, style.height);
	await page.pointer(259, 19);
	if (warningPage) {
		await page.until("document.querySelector('yt-interstitial-view-model a[href*=rco]')?.offsetWidth>0", "content warning");
		if (scene.id === "other-anti-ad-crisis-panel") {
			await page.evaluate("document.querySelector('yt-interstitial-view-model a[href*=rco]').click()");
			await page.until(
				"new URL(location.href).searchParams.get('rco')==='1' && document.querySelector('#movie_player')?.getPlayerResponse?.()?.playabilityStatus?.status==='OK'",
				"confirmed watch page",
			);
			await page.evaluate("document.querySelector('#movie_player').pauseVideo()");
			await page.until("!document.querySelector('yt-interstitial-view-model')?.offsetWidth", "dismissed warning");
		}
	} else if (scene.page.watch) {
		await page.until(
			"document.querySelector('#movie_player:not(.ad-showing) video')?.readyState>=2 && !!document.querySelector('ytd-watch-metadata h1')",
			"watch page",
			30000,
		);
		await page.evaluate(
			`(async()=>{${scene.recording && !scene.recording.paused ? `document.querySelector('#movie_player').setPlaybackQualityRange('hd1080');` : ""}const v=document.querySelector('#movie_player video');v.muted=true;await v.play();v.currentTime=${(scene.page.time ?? 0) < 0 ? "v.duration" + scene.page.time : (scene.page.time ?? 48)}})()`,
		);
		await page.until(
			"document.querySelector('video').readyState>=3 && !document.querySelector('video').seeking && !document.querySelector('#movie_player').classList.contains('unstarted-mode')",
			"video frame",
			20000,
		);
		await wait(400);
		await page.evaluate("document.querySelector('video').pause()");
		if (scene.page.controls === false) await page.pointer(260, 16);
		else await page.pointer(615, 418);
	}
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
		await wait(3200);
		for (let i = 0; i < 2; i++) {
			await page.evaluate("scrollTo(0,document.documentElement.scrollHeight)");
			await wait(1150);
		}
	}
	if (scene.id === "other-force-desktop") {
		await page.until(
			index
				? "location.hostname==='www.youtube.com' && new URL(location.href).searchParams.get('app')==='desktop' && !!document.querySelector('ytd-video-renderer')"
				: "!!document.querySelector('ytm-video-with-context-renderer')",
			"mobile link destination",
		);
		await wait(1800);
	} else if (!scene.page.watch)
		await page.until(
			scene.page.search
				? "document.querySelector('ytd-search ytd-video-renderer')?.offsetHeight>0"
				: "Array.from(document.querySelectorAll('ytd-rich-grid-renderer ytd-rich-item-renderer')).some(item=>item.offsetHeight>0)",
			"video recommendations",
		);
	if (scene.popup.setting === "rollback.sidebar") {
		await page.until("document.querySelectorAll('ytd-guide-entry-renderer').length>3", "expanded sidebar", 15000);
		await wait(1400);
	}
	await page.dom("preparePage", scene.page, await readFile(new URL("./capture.css", import.meta.url), "utf8"));
	if (scene.id === "other-anti-ad-ask-youtube") {
		await page.evaluate(
			"document.head.appendChild(document.createElement('style')).textContent='.ytp-caption-window-container {display:none!important}'",
		);
	}
	await page.evaluate("document.fonts.ready.then(()=>true)");
	await wait(700);
	if (scene.id === "player-subtitle-save-status" && index) {
		await page.until(
			"document.querySelector('#movie_player').isSubtitlesOn() && document.querySelector('.ytp-caption-segment')?.innerText.trim()",
			"remembered captions",
		);
		await wait(1800);
	} else if (
		scene.id === "player-function-buttons-subtitle-panel" ||
		scene.id === "subtitle-primary-style" ||
		scene.id === "translate-subtitle-enable" ||
		scene.id === "player-subtitle-save-status"
	) {
		await page.dom("englishCaptions", coreMessages(english));
		await page.evaluate("document.querySelector('#movie_player').loadModule('captions')");
		await wait(700);
		await page.evaluate("document.querySelector('#movie_player').setOption('captions','track',{languageCode:'en'})");
		if (scene.id !== "player-function-buttons-subtitle-panel") {
			await page.until("document.querySelector('.ytp-caption-segment')?.innerText.trim()", "English captions");
			await wait(3500);
		}
	}
	if (scene.id === "other-rollback-description" && (await page.evaluate("!!document.querySelector('ytd-watch-flexy[theater]')"))) {
		await page.evaluate("window.restoreTheater=true;document.querySelector('.ytp-size-button').click()");
		await page.until("!!document.querySelector('ytd-watch-flexy:not([theater])')", "standard view");
		await wait(850);
	}
	if (scene.id === "widget-metronome" || scene.id === "widget-visualizer") {
		const file = process.env.YTT_VIDEO_TRACK;
		if (!file) throw Error("Set YTT_VIDEO_TRACK to an original local WAV file");
		await page.dom("musicSignal", (await readFile(file)).toString("base64"), scene.id === "widget-metronome");
	}
	if (scene.page.scroll) {
		await page.evaluate("scrollTo(0," + scene.page.scroll + ")");
		await wait(1600);
		await page.dom("cleanWatch");
		await page.evaluate("scrollTo(0," + scene.page.scroll + ")");
	}
	if (["other-anti-ad-merch", "translate-watch-video-summary"].includes(scene.id)) {
		await page.evaluate("document.querySelector('ytd-watch-metadata #expand')?.click()");
		await wait(850);
		if (scene.id === "translate-watch-video-summary") {
			await page.evaluate(
				"document.querySelector('ytd-watch-metadata .videoSummaryContentViewModelParagraphContainer').closest('ytd-expandable-metadata-renderer').querySelector('button').click()",
			);
			await wait(600);
		}
	}
	if (scene.page.scrollTo) {
		const target = "document.querySelector(" + JSON.stringify(scene.page.scrollTo) + ")";
		await page.until(target + "?.offsetHeight>0", "the target shelf");
		await page.evaluate("scrollTo(0," + target + ".getBoundingClientRect().top+scrollY-235)");
	}
	await wait(1200);
	if (scene.page.watch) await page.dom("cleanWatch");
	if (scene.id === "translate-comment-line-by-line") {
		for (let n = 2; n <= 6; n++) {
			await page.evaluate("scrollTo(0," + 1400 * n + ")");
			await wait(950);
		}
		await page.dom("cleanWatch");
	}
	await page.dom("prepareExample", scene.id);
	await wait(600);
	if (scene.id.startsWith("translate-comment") || scene.id === "other-rollback-sidebar") {
		await page.until(
			scene.page.watch
				? "Array.from(document.querySelectorAll('ytd-comment-thread-renderer')).some(el=>{const b=el.getBoundingClientRect();return b.top>50&&b.top<900&&el.querySelector('#like-button svg,like-button-view-model svg,#like-button button yt-icon svg')?.getBoundingClientRect().width>0})"
				: "!!document.querySelector('ytd-guide-entry-renderer yt-icon svg')",
			"YouTube icons",
			12500,
		);
	}
	return page.evaluate<number>("scrollY");
}

async function clickPlayerButton(page: Page, kind: NonNullable<Scene["action"]>["kind"], [x, y, w, h]: Rect, dir: string): Promise<Rect[]> {
	const buttonX = x + w / 2,
		buttonY = y + h / 2;

	await page.pointer(buttonX, buttonY);
	await wait(160);
	await page.pointer(buttonX, buttonY, "down");
	await page.pointer(buttonX, buttonY, "up");
	if (kind === "screenshot") {
		await writeFile(join(dir, "result.png"), await page.screenshotWindow());
		return [[0, 0, style.width, style.height]];
	}
	const player = "#movie_player";
	const target = {
		rotate: player,
		mirror: player,

		speed: ".yttweak-speed-button-active[speed='2']",
		pitch: ".yttweak-pitch-toggle[aria-pressed=true]",
	}[kind];
	await page.until("document.querySelector(" + JSON.stringify(target) + ")?.offsetHeight>0", kind + " result", 5000);

	await wait(550);
	await page.pointer(670, 395);
	await wait(350);
	const changed = await page.evaluate(`(()=>{
const video=document.querySelector("#movie_player video");
const matrix=new DOMMatrix(getComputedStyle(video).transform);
switch("${kind}"){
case "rotate":return Math.abs(matrix.a)<.01 && matrix.b>0;
case "mirror":return matrix.a<0&&matrix.d>0;
case "speed":return video.playbackRate===2;
case "pitch":return !video.preservesPitch;

default:return true;
}
})()`);
	if (!changed) throw Error("No playback change for " + kind);
	const marks = await page.dom("inspectPage", { kind: "box", selector: target });
	await writeFile(join(dir, "result.png"), await page.shot());
	return marks;
}

export async function capture(scene: Scene) {
	if (scene.backdrop) throw Error("This walkthrough reuses the footage from " + scene.backdrop);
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
		const readCaptionStatus =
			"chrome.runtime.sendMessage({type:'memoryRequest',request:{action:'get',area:'sync',channelId:'',key:'c'},incognito:false}).then(r=>{if(!r?.ok)throw Error('Cannot read caption memory');return r.value??null})";
		const rememberCaptions = scene.id === "player-subtitle-save-status";
		const originalStatus = rememberCaptions ? await manager.evaluate<string | null>(readCaptionStatus) : null;
		const saved = Object.fromEntries(keys.map((k) => [k, original[k] ?? defaults[k]]));
		const touched = new Set<string>();
		const footage: Footage = { id: scene.id, width: style.width, height: style.height, shots: [] };
		const page = await newPage();
		try {
			let y = 0;
			for (const [index, { settings: desired, focus, name }] of plan.entries()) {
				const current = await settings(manager, keys);
				const delta = Object.fromEntries(
					keys.filter((k) => !isDeepStrictEqual(current[k] ?? defaults[k], desired[k])).map((k) => [k, desired[k]]),
				);
				for (const k of Object.keys(delta)) touched.add(k);
				await patch(manager, delta);
				if (rememberCaptions && index) {
					await wait(600);
					const [x, y] = await page.evaluate<number[]>(
						"(()=>{const b=document.querySelector('.ytp-subtitles-button').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()",
					);
					for (const status of ["0", "1"]) {
						await page.pointer(x, y);
						await page.pointer(x, y, "down");
						await page.pointer(x, y, "up");
						await manager.until(readCaptionStatus + ".then(value=>value==='" + status + "')", "caption memory " + status);
					}
				}
				if (index === 0 || scene.page.reload) {
					if (index) await page.open("about:blank#reset", 1920, 1080);
					y = await framePage(
						page,
						rememberCaptions && index ? { ...scene, page: { ...scene.page, watch: "jNQXAC9IVRw", time: 7 } } : scene,
						index,
					);
				} else {
					await wait(550);
					await page.evaluate("scrollTo(0," + y + ")");
				}
				if (focus.kind === "box" && focus.japanese) {
					await page.until(
						"document.querySelector(" + JSON.stringify(focus.selector) + ")?.offsetHeight>0",
						"Japanese translations",
						24000,
					);
				}
				await wait(800);
				if (scene.id === "other-auto-skip-warning" || scene.id === "other-anti-ad-crisis-panel") {
					await page.evaluate(
						"document.head.appendChild(document.createElement('style')).textContent='ytd-watch-metadata #description-inline-expander, .ytp-caption-window-container, .ytp-caption-segment, .ytp-ce-element {display:none!important}'",
					);
					if (scene.id === "other-anti-ad-crisis-panel") {
						await page.until(
							"!document.querySelector('yt-interstitial-view-model')?.offsetWidth && document.querySelector('#movie_player')?.getPlayerResponse?.()?.playabilityStatus?.status==='OK'",
							"confirmed player without a warning",
						);
					} else if (index) {
						await page.until(
							"new URL(location.href).searchParams.get('rco')==='1' && document.querySelector('#movie_player')?.getPlayerResponse?.()?.playabilityStatus?.status==='OK'",
							"automatic confirmation",
						);
						await page.evaluate("document.querySelector('#movie_player').pauseVideo()");
						await wait(1600);
						await page.until("!document.querySelector('yt-interstitial-view-model')?.offsetWidth", "dismissed warning", 4500);
					}
					await page.dom("cleanWatch");
				} else if (scene.page.watch) {
					await page.dom("cleanWatch");
					if (scene.page.controls === false) {
						await page.until(
							"document.querySelector('#movie_player').classList.contains('ytp-autohide')",
							"hidden playback controls",
							6000,
						);
						await wait(460);
					}
					if (scene.page.scroll) {
						await page.evaluate("scrollTo(0," + y + ")");
						await wait(750);
					}
					if (scene.page.scroll && (await page.evaluate("!!document.querySelector('.yttweak-mini-player-active')"))) {
						await page.pointer(1650, 905);
						await wait(480);
					}
					if (scene.page.controls !== false && !scene.page.scroll && !scene.page.scrollTo) {
						await page.pointer(622 + index * 12, 528);
						await page.pointer(651 + index * 12, 556);
						await page.until("!!document.querySelector('#movie_player:not(.ytp-autohide)')", "visible playback controls", 3000);
						await wait(390);
						await page.pointer(626 + index * 12, 549);
						await page.until(
							"Number(getComputedStyle(document.querySelector('.ytp-chrome-bottom')).opacity)>0.95",
							"opaque controls",
							4000,
						);
					}
				}
				if (scene.id === "player-mini-return") await page.pointer(1700, 930);
				if (scene.id === "player-function-buttons-subtitle-panel") touched.add("player.settings.subtitleBilingual");
				if (scene.id === "player-ui-ending-overlay")
					await page.until(
						`Array.from(document.querySelectorAll('.ytp-ce-element')).some(el=>Number(getComputedStyle(el).opacity)===${index ? 0.3 : 1})`,
						"ending opacity",
					);
				if (index && scene.id === "other-filter-rules") {
					await page.until("!!document.querySelector('.yttweak-comment-filtered .yttweak-reveal')", "hidden comment");
					await page.evaluate(
						`document.querySelectorAll('.yttweak-reveal').forEach(el=>el.textContent=${JSON.stringify(english.other.filters.reveal)})`,
					);
				}
				if (scene.id === "other-rollback-description") {
					if (!index) {
						await page.until(
							"document.querySelector('#fixed-side-menu button[aria-label=Description]')?.offsetWidth>0",
							"native description button",
						);
						await page.evaluate(
							`document.querySelector('ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] #visibility-button button')?.click()`,
						);
					} else {
						await page.until(
							"!document.querySelector('#fixed-side-menu')?.offsetWidth && document.querySelector('ytd-watch-metadata #description')?.offsetHeight>0",
							"restored inline description",
						);
						await page.evaluate("document.querySelector('ytd-watch-metadata #description').scrollIntoView({block:'center'})");
						await wait(650);
					}
				}
				if (scene.id === "player-quality-auto-switch") {
					if (!index) await page.evaluate("document.querySelector('#movie_player').setPlaybackQualityRange('large')");
					await page.until(
						`document.querySelector('#movie_player').getPlaybackQuality()==='${index ? "hd1080" : "large"}'`,
						"playback quality",
					);
					await page.evaluate("document.querySelector('.ytp-settings-button[aria-expanded=false]')?.click()");
					await page.until(
						`Array.from(document.querySelectorAll('.ytp-settings-menu .ytp-menuitem')).some(row=>{
						if(!row.innerText.includes('Quality')||!row.innerText.includes('${index ? "1080" : "480"}'))return false;
						row.setAttribute('data-record-quality','');return true;
					})`,
						"quality menu",
					);
					await wait(500);
				}
				if (scene.id === "subtitle-primary-style" || scene.id === "translate-subtitle-enable")
					await page.until(
						"!document.querySelector('#movie_player').innerText.includes('for settings')",
						"caption notice to fade",
					);
				const marks = await page.dom("inspectPage", focus);
				if (scene.id === "other-anti-ad-ask-youtube" && !index && (marks.length !== 2 || marks[0][1] >= 56 || marks[1][1] < 56))
					throw Error("Expected Ask YouTube in the search bar and below the player");
				await writeFile(join(dir, name + ".png"), await page.shot());
				footage.shots.push({ name, marks, kind: focus.kind });
				console.log(scene.id, name, marks.length);
				if (scene.recording) {
					for (const key of Object.keys(scene.page.settings ?? {})) touched.add(key);
					const resetTheater =
						scene.id === "player-function-buttons-in-page-fullscreen" &&
						(await page.evaluate("!!document.querySelector('ytd-watch-flexy:not([theater])')"));
					try {
						await recordClip(page, scene, footage.shots.at(-1)!, dir);
					} finally {
						if (resetTheater) {
							await page.evaluate("document.querySelector('.yttweak-in-page-fullscreen-active')?.click()");
							await page.until("!!document.querySelector('ytd-watch-flexy:not([theater])')", "original layout");
						}
					}
				}
				if (name === "after" && scene.action) {
					const result = await clickPlayerButton(page, scene.action.kind, marks[0], dir);
					footage.shots.push({ name: "result", kind: "box", marks: result });
					console.log(scene.id, "verified", scene.action.kind);
				}
			}
		} finally {
			if (scene.id === "other-rollback-description")
				await page
					.evaluate("window.restoreTheater&&document.querySelector('ytd-watch-flexy:not([theater]) .ytp-size-button')?.click()")
					.then(() => wait(900))
					.catch((e) => console.warn("Check theater mode", e));
			await page.close().catch((e) => console.warn("Could not close the capture tab", e));
			const restore = Object.fromEntries([...touched].map((k) => [k, saved[k]]));
			await patch(manager, restore);
			if (rememberCaptions) {
				const changes = [{ channelId: "", key: "c", value: originalStatus ?? undefined }];
				const ok = await manager.evaluate(
					"chrome.runtime.sendMessage({type:'memoryRequest',request:{action:'set',area:'sync',changes:" +
						JSON.stringify(changes) +
						"},incognito:false}).then(r=>r?.ok)",
				);
				if (!ok || (await manager.evaluate(readCaptionStatus)) !== originalStatus) throw Error("Could not restore caption memory");
			}
			const check = await settings(manager, keys);
			if ([...touched].some((k) => !isDeepStrictEqual(check[k] ?? defaults[k as keyof Config], saved[k])))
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
