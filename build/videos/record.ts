import type { Page } from "./chrome.ts";
import { style, master, type Scene, type Shot, type Rect } from "./config.ts";

import { mkdir, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

export class Timeline {
	private x = 745;
	private y = 525;
	constructor(
		readonly page: Page,
		private start: number,
		private slowdown: number,
	) {}
	async until(seconds: number) {
		await wait(Math.max(0, this.start + seconds * this.slowdown * 1000 - performance.now()));
	}
	async scroll(to: number, duration: number) {
		await this.page.evaluate(`new Promise(done=>{
const start=performance.now(),from=scrollY;
function tick(now){
const t=Math.min(1,Math.max(0,(now-start)/${duration * this.slowdown * 1000}));
scrollTo(0,Math.round(from+(${to}-from)*(.5-.5*Math.cos(t*Math.PI))));
if(t<1)requestAnimationFrame(tick);else done(true);
}requestAnimationFrame(tick)
})`);
	}
	async rect(selector: string) {
		return this.page.evaluate<Rect>(
			`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()`,
		);
	}
	async click(selector: string, duration = 0.72) {
		const [x, y, w, h] = await this.rect(selector);
		if (!w || !h) throw Error("Hidden button: " + selector);
		await this.move(x + w / 2, y + h / 2, duration);
		await wait(140);
		await this.page.pointer(this.x, this.y, "down");
		await wait(this.slowdown * 100);
		await this.page.pointer(this.x, this.y, "up");
	}
	async wheel(deltaY: number, count: number, interval = 0.18) {
		for (let i = 0; i < count; i++) {
			await this.page.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: this.x, y: this.y, deltaY, deltaX: 0 });
			await this.page.evaluate(
				`document.querySelector("#recording-pointer").dispatchEvent(new CustomEvent("recording-wheel",{detail:${JSON.stringify({ x: this.x, y: this.y, deltaY })}}))`,
			);
			await wait(interval * 1000 * this.slowdown);
		}
	}
	async move(x: number, y: number, duration: number, drag = false) {
		const start = performance.now();
		if (drag) await this.page.pointer(this.x, this.y, "down");
		for (;;) {
			const t = Math.min(1, (performance.now() - start) / (duration * 1000 * this.slowdown));
			const f = t * t * (3 - 2 * t);
			await this.page.pointer(this.x + (x - this.x) * f, this.y + (y - this.y) * f, drag ? "drag" : "move");
			if (t === 1) break;
			await wait(10);
		}
		if (drag) await this.page.pointer(x, y, "up");
		this.x = x;
		this.y = y;
	}
}

export async function recordClip(page: Page, scene: Scene, shot: Shot, dir: string) {
	const plan = scene.recording!;
	const phase = shot.name === "before" ? "before" : "after";
	const folder = join(dir, phase);
	await mkdir(folder);
	if (!plan.startScrolled) {
		await page.evaluate("scrollTo(0,0)");
		await page.until("!document.querySelector('.yttweak-mini-player-active')", "top of watch page");
	}
	await page.pointer(745, 525);
	if (plan.paused) await page.evaluate("document.querySelector('#movie_player video').pause()");
	else
		await page.evaluate(
			`(async()=>{const video=document.querySelector('#movie_player video');video.muted=true;const rate=${1 / plan.slowdown};video.playbackRate=rate;video.onratechange=()=>{if(video.playbackRate!==rate)video.playbackRate=rate};await video.play()})()`,
		);
	if (scene.id === "widget-metronome" && phase === "after") {
		// The analyser follows media time, so the displayed tempo must use the final 1x timebase.
		await page.evaluate(
			"(()=>{const video=document.querySelector('#movie_player video');video.onratechange=null;Object.defineProperty(video,'playbackRate',{configurable:true,get:()=>1})})()",
		);
	}
	await wait(850);
	await page.dom("recordCursor", plan.slowdown);
	await page.until(
		"document.querySelector('#movie_player video').readyState>=3 && !document.querySelector('#movie_player.ad-showing')",
		"playing video",
	);
	const frames: number[] = [];
	const writes: Promise<void>[] = [];
	let failure: unknown;
	page.onFrame = (data, ts) => {
		if (!Number.isFinite(ts) || (frames.length && ts <= frames[frames.length - 1])) return;
		const index = frames.push(ts) - 1;
		writes.push(
			writeFile(join(folder, index + ".jpg"), data, "base64").catch((error) => {
				failure = error;
			}),
		);
	};
	const stream = await page.evaluate<{ fmt: string; fps: number }>(
		`(()=>{const p=document.querySelector('#movie_player');const fmt=p.getVideoStats().fmt;return {fmt,fps:p.getPlayerResponse()?.streamingData?.adaptiveFormats?.find(f=>String(f.itag)===String(fmt))?.fps}})()`,
	);
	console.log("Stream", stream);
	if (!plan.paused && stream.fps && stream.fps < master.fps) throw Error("The selected stream is below 60 fps");
	const mediaTime = "document.querySelector('#movie_player video').currentTime";
	const from = await page.evaluate<number>(mediaTime);
	try {
		await page.send("Page.startScreencast", {
			format: "jpeg",
			quality: 90,
			maxWidth: style.width,
			maxHeight: style.height,
			everyNthFrame: 1,
		});
		const timeline = new Timeline(page, performance.now(), plan.slowdown);
		if (phase === "before" && plan.paused && plan.startScrolled) {
			const [x, y, w, h] = shot.marks[0];
			await timeline.move(x + Math.min(w * 0.6, 360), y + h / 2, 1.1);
		}
		if (phase === "before" && !plan.startScrolled && scene.id !== "player-mini-player-scroll") {
			const [x, y, w, h] = shot.marks[0];
			await timeline.until(0.23);
			await timeline.move(w < 200 ? x + w / 2 : x + w * 0.68, w < 200 ? y + h / 2 : y + h * 0.72, 1.05);
		}
		await plan.run(timeline, phase);
		await timeline.until(plan[phase]);
	} finally {
		page.onFrame = undefined;
		await page.send("Page.stopScreencast");
		await page.evaluate("document.querySelector('#movie_player video').pause();document.querySelector('#recording-pointer')?.remove()");
		await Promise.all(writes);
	}
	if (failure) throw failure;
	const elapsed = (await page.evaluate<number>(mediaTime)) - from;
	console.log(phase, frames.length, "source frames", elapsed.toFixed(2), "seconds of playback");
	if (Math.abs(elapsed - (plan.paused ? 0 : plan[phase])) > (plan.paused ? 0.01 : 0.35) || frames.length < plan[phase] * master.fps)
		throw Error("Unexpected playback timing or insufficient motion for " + phase);
	console.log(
		"Motion samples per second",
		Array.from(
			{ length: Math.ceil(plan[phase]) },
			(_, n) => frames.filter((ts) => Math.floor((ts - frames[0]) / plan.slowdown) === n).length,
		),
	);
	const times = frames.map((ts) => (ts - frames[0]) / plan.slowdown);
	shot.samples = selectFrames(times, Math.round(plan[phase] * master.fps));
	await writeFile(join(folder, "timestamps.json"), JSON.stringify(times));
	const keep = new Set(shot.samples);
	for (let i = 0; i < times.length; i++) if (!keep.has(i)) await unlink(join(folder, i + ".jpg"));
}

export function selectFrames(times: number[], count: number) {
	if (times.length < count) throw Error("Too few frames for the requested frame rate");
	const selected: number[] = [];
	let next = 0;
	for (let n = 0; n < count; n++) {
		const t = n / master.fps;
		// Chrome emits no frames while the entire viewport is still. Never borrow from the next gesture.
		while (
			next + 1 < times.length &&
			times[next + 1] <= t + 0.5 / master.fps &&
			Math.abs(times[next + 1] - t) < Math.abs(times[next] - t)
		)
			next++;
		if (next === selected.at(-1) && times[next + 1] <= t + 1.5 / master.fps && times[next + 1] - times[next] < 2.5 / master.fps) next++;
		selected.push(next);
	}
	return selected;
}
