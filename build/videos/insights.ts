import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { newPage } from "./chrome.ts";
import { assets, type Scene, type Locale, type Popup, type Rect } from "./config.ts";

export async function captureInsights(scenes: Scene[], videoId = "jNQXAC9IVRw", locale?: Locale) {
	if (!/^[\w-]{11}$/.test(videoId)) throw Error("Invalid video ID");
	const watch = await newPage();
	try {
		await watch.send("Page.enable");
		await watch.send("Page.addScriptToEvaluateOnNewDocument", {
			source: "document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement)e.target.muted=true},true)",
		});
		await watch.open("https://www.youtube.com/watch?v=" + videoId + "&hl=en", 1920, 1080);
		await watch.until("document.querySelector('#movie_player:not(.ad-showing) video')?.readyState>=2", "video", 30000);
		await wait(2500);
		await watch.evaluate("document.querySelector('video').pause()");
		await watch.dom("preparePage", { watch: videoId }, await readFile(new URL("./capture.css", import.meta.url), "utf8"));
		await watch.dom("cleanWatch");
		await wait(800);
		const bg = await watch.shot();
		const popup = await newPage();
		try {
			await popup.send("Page.enable");
			// Limit the popup's active-tab lookup to this recording tab.
			await popup.send("Page.addScriptToEvaluateOnNewDocument", {
				source: `const storage=Storage.prototype;
const {getItem,setItem}=storage;
const locale=${JSON.stringify(locale ?? null)};
if(locale){
 const save=chrome.storage.local.set.bind(chrome.storage.local);
 chrome.storage.local.set=(data,...args)=>{
 if(!Object.hasOwn(data,"uiLocale"))return save(data,...args);
 const {uiLocale,...remaining}=data;
 return save(remaining,...args);
 };
}
storage.getItem=function(key){if(locale&&key==="lang")return locale;return String(key).startsWith("scroll.insights.")?null:getItem.call(this,key)};
storage.setItem=function(key,value){if(locale&&key==="lang")return;if(!String(key).startsWith("scroll.insights."))setItem.call(this,key,value)};
Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.recordedText=text}}});const query=chrome.tabs.query.bind(chrome.tabs);chrome.tabs.query=opts=>opts.active?query({url:'https://www.youtube.com/watch?v=${videoId}*'}):query(opts)`,
			});
			await popup.open(
				"chrome-extension://malfbchbmmlhkjjbepjodfkmnbngckoi/popup.html?tab=insights&panel=insights.label.lists.overview",
				864,
				486,
				2,
			);
			await popup.until(
				"!!document.querySelector('[data-panel$=videoFormats]') && !!document.querySelector('.content[role=region]')",
				"live Insights",
				22000,
			);
			// Hide the development overlay only in the recording tab, including late mounts.
			const devTools = JSON.stringify("#__vue-devtools-container__, .vue-devtools__panel, .vue-devtools__anchor");
			await popup.evaluate(`(()=>{
const style=document.createElement("style");
style.textContent=${devTools}+" { display:none !important; }";
document.head.append(style);
})()`);
			await wait(1600);
			const lang = await popup.evaluate<Locale>("document.documentElement.lang");
			if (locale && lang !== locale) throw Error("Unexpected Insights language: " + lang);
			const errors: unknown[] = [];
			for (const scene of scenes) {
				try {
					const { panel, open } = scene.popup;
					const dir = join(assets, scene.id, lang);
					await mkdir(dir, { recursive: true });
					const shot = async (name: string) => {
						await wait(260);
						if (
							await popup.evaluate(
								`Array.from(document.querySelectorAll(${devTools})).some(el=>el.getClientRects().length>0)`,
							)
						)
							throw Error("Vue DevTools visible in " + scene.id + " / " + name);
						await writeFile(join(dir, "pc-" + name + ".png"), await popup.shot());
					};
					async function select(key: string) {
						await popup.evaluate(`document.querySelector('[data-panel="insights.label.lists.${key}"]').click()`);
						await wait(850);
					}
					await select(open ? "subtitles" : panel.endsWith("overview") ? "videoFormats" : "overview");
					await popup.until(`document.querySelector('[data-panel="${panel}"]')?.offsetWidth>0`, panel);
					await popup.pointer(1, 1);
					const box = await popup.dom("popupInfo", scene, lang, "");
					await shot("off");
					await popup.pointer(box.tab[0] + box.tab[2] / 2, 28);
					await shot("nav");
					await popup.pointer(box.panel[0] + box.panel[2] / 2, box.panel[1] + box.panel[3] / 2);
					await shot("menu");
					const [x, y, w, h] = box.toggle;
					await popup.pointer(x + w / 2, y + h / 2);
					if (open) await shot("hover");
					await popup.pointer(x + w / 2, y + h / 2, "down");
					await popup.pointer(x + w / 2, y + h / 2, "up");
					await popup.pointer(1, 1);
					await wait(1100);
					if (open) await popup.until("!!document.querySelector('dialog[open]')", "export settings");
					if (panel.endsWith("rawData")) {
						// Keep temporary stream URLs and account-specific fields out of the recording.
						await popup.until("!!document.querySelector('.viewer')?.value", "raw data");
						await popup.evaluate(`(()=>{
const viewer=document.querySelector('.viewer');
const data=JSON.parse(viewer.value);
const {videoId,title,lengthSeconds,author,viewCount,isLiveContent,channelId,isCrawlable}=data.videoDetails;
const adaptiveFormats=data.streamingData?.adaptiveFormats?.slice(0,3).map(({itag,mimeType,bitrate,width,height,quality,qualityLabel,fps})=>({itag,mimeType,bitrate,width,height,quality,qualityLabel,fps}));
if(!title||videoId!=="${videoId}")throw Error('Unexpected video');
viewer.value=JSON.stringify({videoDetails:{videoId,title,lengthSeconds,author,viewCount,isLiveContent,channelId,isCrawlable},streamingData:{adaptiveFormats}},null,2);
viewer.scrollTop=0;
})()`);
					}
					if (!open && /(Formats|audioTracks|subtitles)$/.test(panel)) {
						await popup.evaluate("document.querySelectorAll('tr.group button[aria-expanded=false]').forEach(el=>el.click())");
						await wait(540);
						const row = panel.endsWith("subtitles") ? "tr.format" : "tr.playing";
						await popup.until(`!!document.querySelector('${row}')`, "current track " + panel, 1700);
						await popup.evaluate(`document.querySelector('${row}').scrollIntoView({block:"center",behavior:"instant"})`);
						await wait(300);
						box.detail = await popup.evaluate<Rect>(
							`(()=>{const {x,y,width,height}=document.querySelector('${row}').getBoundingClientRect();return [x,y,width,height]})()`,
						);
						await shot("list");
						await popup.evaluate(`document.querySelector('${row}').click()`);
						await popup.until("!!document.querySelector('tr.technical')", "expanded details");
						await wait(500);
						await popup.evaluate(`document.querySelector('${row}').scrollIntoView({block:"center",behavior:"instant"})`);
					}
					const scrollSelector = JSON.stringify(panel.endsWith("rawData") ? ".viewer" : ".content[role=region]");
					if (panel.endsWith("overview") || panel.endsWith("rawData")) {
						await popup.evaluate(`document.querySelector(${scrollSelector}).scrollTo({top:0,behavior:"instant"})`);
						await wait(400);
						await popup.until(`document.querySelector(${scrollSelector}).scrollTop===0`, "top of panel");
					}
					await shot("end");
					if (open) {
						box.exportSteps = [];
						for (const [selector, name] of [
							["Array.from(document.querySelectorAll('dialog[open] button')).find(b=>b.innerText.trim()==='TXT')", "txt"],
							["document.querySelector('dialog[open] button.action:not(.primary)')", "copied"],
						]) {
							box.exportSteps.push(
								await popup.evaluate<Rect>(
									`(()=>{const b=${selector};const {x,y,width,height}=b.getBoundingClientRect();b.click();return [x,y,width,height]})()`,
								),
							);
							await wait(400);
							if (name === "txt")
								await popup.until(
									"document.querySelector('dialog[open] .filename')?.innerText.endsWith('.txt')",
									"TXT filename",
								);
							else {
								await popup.until("!!window.recordedText", "copied subtitles", 19000);
								await popup.until(
									"!!document.querySelector('dialog[open] [role=status]')?.innerText.trim() && !document.querySelector('dialog[open] button.action:disabled')",
									"copy feedback",
								);
								console.log(
									"Copy feedback",
									await popup.evaluate("document.querySelector('dialog[open] [role=status]').innerText"),
								);
							}
							await shot(name);
						}
					} else {
						const scroll = await popup.evaluate<{ area: Rect; max: number }>(
							`(()=>{const el=document.querySelector(${scrollSelector});const r=el.getBoundingClientRect();const sticky=Array.from(el.querySelectorAll("thead,th,.filter-bar")).filter(n=>getComputedStyle(n).position==="sticky"&&n.getBoundingClientRect().top<r.top+95);const top=Math.ceil(Math.max(r.top,...sticky.map(n=>n.getBoundingClientRect().bottom)));const target=el.querySelector('tr.technical');const max=target?Math.min(el.scrollHeight-el.clientHeight-el.scrollTop,Math.ceil(target.getBoundingClientRect().bottom-r.bottom+28)):Math.min(el.scrollHeight-el.clientHeight-el.scrollTop,1350);window.baseScroll=el.scrollTop;return {area:[r.left,top,el.clientWidth,Math.floor(r.bottom-top)],max}})()`,
						);
						if ((panel.endsWith("rawData") || panel.endsWith("overview")) && scroll.max <= 0)
							throw Error("Nothing to scroll in " + panel);
						if (scroll.max > 0 && scroll.area[3] > 0) {
							box.scroll = { area: scroll.area, offsets: [0] };
							const count = Math.ceil(scroll.max / (scroll.area[3] * 0.75));
							for (let i = 1; i <= count; i++) {
								const offset = await popup.evaluate<number>(
									`(()=>{const el=document.querySelector(${scrollSelector});el.scrollTo({top:window.baseScroll+${Math.round((scroll.max * i) / count)},behavior:"instant"});return el.scrollTop-window.baseScroll})()`,
								);
								box.scroll.offsets.push(offset);
								await shot("scroll-" + i);
							}
						}
						console.log(panel, scroll.max, scroll.area);
					}

					await writeFile(join(dir, "before.png"), bg);
					await writeFile(join(dir, "popup.json"), JSON.stringify(box));
					console.log(scene.id, lang, "captured");
					if (open) {
						await popup.send("Input.dispatchKeyEvent", {
							type: "keyDown",
							key: "Escape",
							code: "Escape",
							windowsVirtualKeyCode: 27,
						});
						await wait(500);
					}
				} catch (error) {
					errors.push(error);
				}
			}
			if (errors.length) throw new AggregateError(errors, "Insights recording failed");
		} finally {
			await popup.close();
		}
	} finally {
		await watch.close();
	}
}

export async function readInsights(id: string, lang: Locale) {
	const dir = join(assets, id, lang);
	const box: Popup = JSON.parse(await readFile(join(dir, "popup.json"), "utf8"));
	const shots: Record<string, Buffer> = {};
	for (const name of [
		"off",
		"nav",
		"menu",
		"end",
		...(box.detail ? ["list"] : []),
		...(box.scroll?.offsets.slice(1).map((_, i) => "scroll-" + (i + 1)) ?? []),
		...(box.exportSteps ? ["txt", "copied"] : []),
		...(id === "insights-subtitles-export" ? ["hover"] : []),
	]) {
		shots["pc-" + name] = await readFile(join(dir, "pc-" + name + ".png"));
	}
	shots["pc-on"] = shots["pc-end"];
	return { box, shots, background: await readFile(join(dir, "before.png")) };
}
