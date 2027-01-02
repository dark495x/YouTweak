import { setTimeout as wait } from "node:timers/promises";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { newPage } from "./chrome.ts";
import { assets, type Scene, type Locale, type Popup, type Rect } from "./config.ts";
import defaults from "../../src/defaultConfig.ts";

export async function walkthrough(scene: Scene, lang: Locale) {
	const { tab, panel, steps, hint } = scene.popup;
	if (!steps || steps.length < 2) throw Error("Expected a panel walkthrough");
	const music = scene.id === "insights-lyrics-export";
	const watch = scene.backdrop && (scene.page.watch || music) ? await newPage() : undefined;
	let background: Buffer | undefined;
	const page = await newPage();
	try {
		if (watch && music) {
			await watch.send("Network.enable");
			await watch.send("Network.setBlockedURLs", { urls: ["*googlevideo.com*", "*videoplayback*"] });
			await watch.send("Page.enable");
			await watch.send("Page.addScriptToEvaluateOnNewDocument", {
				source: "HTMLMediaElement.prototype.play=async function(){this.muted=true;this.pause()}",
			});
			await watch.open("https://music.youtube.com/watch?v=dQw4w9WgXcQ&hl=en", 1920, 1080);
			await watch.until(
				"document.documentElement.lang==='en' && document.querySelector('ytmusic-player-page #side-panel')?.offsetWidth>0 && document.querySelector('ytmusic-player-bar .title')?.innerText.trim() && document.querySelector('ytmusic-player')?.offsetHeight>0",
				"Music watch page",
			);
			await wait(1800);
			await watch.dom("musicWatch");
			await watch.until(
				"document.querySelector('#side-panel ytmusic-description-shelf-renderer')?.innerText.trim().length>50",
				"Music lyrics",
			);
			await wait(1800);
			background = await watch.shot();
		} else if (watch) {
			await watch.send("Page.enable");
			await watch.send("Page.addScriptToEvaluateOnNewDocument", {
				source: "document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement)e.target.muted=true},true)",
			});
			await watch.open("https://www.youtube.com/watch?v=" + scene.page.watch + "&hl=en", 1920, 1080);
			await watch.until("document.querySelector('#movie_player:not(.ad-showing) video')?.readyState>=2", "watch page", 30000);
			await watch.evaluate("document.querySelector('video').pause()");
			if (scene.id === "insights-language-versions-query") {
				await watch.dom(
					"preparePage",
					{ watch: scene.page.watch },
					await readFile(new URL("./capture.css", import.meta.url), "utf8"),
				);
				await wait(1200);
				await watch.dom("cleanWatch");
				background = await watch.shot();
			}
		}
		await page.send("Page.enable");
		// Confine preferences, export data, clipboard and language caches to the capture tab.
		await page.send("Page.addScriptToEvaluateOnNewDocument", {
			source: `(()=>{
const data=new Map([["lang",${JSON.stringify(lang)}]]);
Storage.prototype.getItem=k=>data.get(k)??null;
Storage.prototype.setItem=(k,v)=>data.set(k,v);
Storage.prototype.removeItem=k=>data.delete(k);
Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.recordedText=text}}});
chrome.storage.local.set=chrome.storage.sync.set=async()=>{};
chrome.storage.sync.get=async()=>({settings:${JSON.stringify({ ...defaults, ...scene.page.settings })}});
const send=chrome.runtime.sendMessage.bind(chrome.runtime);
chrome.runtime.sendMessage=(msg,...args)=>{
if(msg?.type==="memoryRequest")return Promise.resolve({ok:true,value:msg.request.action==="export"?{}:true});
if(msg?.type==="telemetry:markMenuSeen"||msg?.type==="telemetry:setLevel")return Promise.resolve();
if(msg?.type==="telemetry:getState")return Promise.resolve({state:{level:0,clientId:null},firefoxPermission:"unsupported",incognito:false});
if(msg?.type==="telemetry:getPreview")return send(msg,...args).then(payload=>({...payload,clientId:""}));
return send(msg,...args);
};
const query=chrome.tabs.query.bind(chrome.tabs);
const watch=${JSON.stringify(scene.page.watch ?? null)};
if(watch)chrome.tabs.query=opts=>opts.active?query({url:"https://www.youtube.com/watch?v="+watch+"*"}):query(opts);
if(${music})chrome.tabs.query=opts=>opts.active?query({url:"https://music.youtube.com/watch?v=dQw4w9WgXcQ*"}):query(opts);
})()`,
		});
		await page.open(
			"chrome-extension://malfbchbmmlhkjjbepjodfkmnbngckoi/popup.html?" +
				new URLSearchParams({
					tab,
					panel: tab === "insights" ? "insights.label.lists.overview" : tab === "other" ? "other.rollback.title" : panel,
				}),
			864,
			486,
			2,
		);
		await page.until(
			"document.querySelector('.tabs .item.active') && document.documentElement.lang===" + JSON.stringify(lang),
			"localized popup",
		);
		await page.evaluate(
			`(()=>{const s=document.createElement('style');s.textContent='#__vue-devtools-container__,.vue-devtools__panel,.vue-devtools__anchor{display:none!important}';document.head.append(s)})()`,
		);
		await wait(1500);
		const shots: Record<string, Buffer> = {};
		const rects: Rect[] = [];
		const labels = JSON.parse(await readFile("src/assets/i18n/" + lang + ".json", "utf8"));
		const path = [
			await page.evaluate<string>("document.querySelector('.tabs .item.active').innerText.trim()"),
			panel.split(".").reduce((obj, k) => obj[k], labels),
		];
		const take = async (index: number) => {
			await page.pointer(1, 1);
			await wait(550);
			await page.evaluate("document.getAnimations().forEach(a=>{if(a.effect?.getTiming().iterations!==Infinity)a.finish()})");
			await wait(80);
			shots["pc-step-" + index] = await page.shot();
		};
		for (const [i, step] of steps.entries()) {
			const el = `Array.from(document.querySelectorAll(${JSON.stringify(step.selector)})).filter(el=>el.offsetWidth && el.offsetHeight && !el.disabled${step.text ? " && el.innerText.includes(" + JSON.stringify(step.text) + ")" : ""})[${step.index ?? 0}]`;
			await page.until("!!" + el, step.selector);
			if (step.selector === ".preview-card select")
				await page.evaluate("document.querySelector('.preview-card').scrollIntoView({block:'center',behavior:'instant'})");
			await page.evaluate(`${el}.scrollIntoView({block:"nearest",behavior:"instant"})`);
			await wait(220);
			const bounds = await page.evaluate<Rect>(`(()=>{const b=${el}.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()`);
			const [x, y, w, h] = bounds;
			if (y < 0 || y + h > 487 || x < 0 || x + w > 865) throw Error("Hidden target: " + step.selector);
			rects.push(bounds);
			await take(rects.length - 1);
			const value = typeof step.value === "object" ? step.value[lang] : step.value;
			if (music && value !== undefined) {
				await page.evaluate(
					`(()=>{const select=${el};select.focus();select.value=${JSON.stringify(value)};select.dispatchEvent(new Event("change",{bubbles:true}))})()`,
				);
				await page.until(`${el}?.value===${JSON.stringify(value)}`, "native lyrics selection", 45000);
			} else if (value !== undefined) {
				// Native select popovers are outside the tab surface captured by CDP.
				const option = await page.evaluate<Rect>(`(()=>{
const select=${el},options=Array.from(select.options);
const index=options.findIndex(o=>o.value===${JSON.stringify(value)});
if(index<0)throw Error("Missing select option");
const rows=options.slice(Math.max(0,Math.min(index-2,options.length-6))).slice(0,6);
const b=select.getBoundingClientRect(),menu=document.createElement("div");
const width=Math.max(b.width,188),height=rows.length*31+10;
const left=Math.min(innerWidth-width-10,Math.max(10,b.right-width));
const top=b.bottom+height+6<innerHeight?b.bottom+4:b.top-height-4;
menu.id="record-select";
menu.style.cssText="position:fixed;z-index:999999;box-sizing:border-box;padding:5px;background:white;box-shadow:0 5px 22px #11132f35;border:1px solid #e4e3ef;border-radius:10px;left:"+left+"px;top:"+top+"px;width:"+width+"px";
for(const item of rows){
const row=document.createElement("div");
row.style.cssText="font-size:13px;line-height:31px;padding:0 10px;border-radius:6px;color:#282637;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
row.textContent=item.text;
if(item.selected){row.style.background="#f3eaff";row.style.color="#782ee0"}
menu.append(row);
}
document.body.append(menu);
const r=menu.children[rows.indexOf(options[index])].getBoundingClientRect();
return [r.x,r.y,r.width,r.height];
})()`);
				rects.push(option);
				await take(rects.length - 1);
				await page.evaluate(
					`(()=>{document.querySelector("#record-select").remove();const e=${el};e.value=${JSON.stringify(value)};e.dispatchEvent(new Event("change",{bubbles:true}))})()`,
				);
			} else {
				await page.pointer(x + w / 2, y + h / 2);
				await page.pointer(x + w / 2, y + h / 2, "down");
				await page.pointer(x + w / 2, y + h / 2, "up");
			}
			await wait(550);
			await page.until(step.ready, "result of " + step.selector, 45000);
			console.log(scene.id, step.selector, "OK");
		}
		await take(rects.length);
		const box: Popup = {
			lang,
			path,
			hint: hint[lang],
			width: 864,
			height: 486,
			tab: rects[0],
			panel: rects[0],
			row: rects[0],
			toggle: rects[0],
			preview: [],
			walkthrough: rects,
		};
		return {
			box,
			shots,
			background: background ?? (scene.backdrop ? await readFile(join(assets, scene.backdrop, "before.png")) : undefined),
		};
	} catch (error) {
		console.warn(await page.evaluate("document.body.innerText.slice(0,350)"));
		throw error;
	} finally {
		await page.close();
		await watch?.close();
	}
}
