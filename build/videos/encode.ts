import { execFile } from "node:child_process";
import { open, readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import { promisify } from "node:util";
import { browserModule, newPage } from "./chrome.ts";
import { assets, output, style, master, web, type Locale, type Scene, type Footage } from "./config.ts";
import { popupShots } from "./popup.ts";

const run = promisify(execFile);

export async function encode(dir: string, url: string, scene: Scene, footage: Footage, lang: Locale, mode: "web" | "master" | "preview") {
	const live = scene.popup.steps
		? await (await import("./walkthrough.ts")).walkthrough(scene, lang)
		: scene.popup.tab === "insights"
			? await (await import("./insights.ts")).readInsights(scene.id, lang)
			: undefined;
	const { box, shots } = live ?? (await popupShots(url, scene, lang));
	const config = mode === "master" ? master : web;
	const quiet = process.env.YTT_VIDEO_QUIET === "1";
	const fast = !quiet && process.env.YTT_VIDEO_FAST === "1";
	const frames = Math.round(scene.duration * config.fps);
	const folder = join(output, scene.id);
	await mkdir(folder, { recursive: true });
	const filename = lang + (mode === "master" ? ".mp4" : mode === "web" ? ".webm" : ".png");
	const temp = join(dir, filename);
	const raw = join(dir, lang + ".h264");
	const page = await newPage();
	try {
		await page.open(pathToFileURL(join(dir, "studio.html")).href, style.width, style.height);
		await page.evaluate(
			"globalThis.studio=" + browserModule("renderer") + ".create(" + JSON.stringify({ scene, style, footage, box }) + ");true",
		);
		for (const shot of footage.shots) {
			if ((shot.samples || shot.clip) && !live) {
				await page.evaluate(
					"document.body.insertAdjacentElement('beforeend',Object.assign(document.createElement('input'),{type:'file',hidden:true,multiple:true}));true",
				);
				const { root } = await page.send("DOM.getDocument");
				const { nodeId } = await page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "input[type=file]" });
				const files = shot.samples
					? [...new Set(shot.samples)].map((n) => join(assets, footage.id, shot.name, n + ".jpg"))
					: [join(assets, footage.id, shot.name + "." + shot.clip)];
				await page.send("DOM.setFileInputFiles", { nodeId, files });
				if (shot.samples) await page.evaluate(`studio.sequence("${shot.name}",Array.from(document.querySelector('input').files))`);
				else
					await page.evaluate(
						`studio.load("${shot.name}","${shot.clip}",URL.createObjectURL(document.querySelector('input').files[0]))`,
					);
				await page.evaluate("document.querySelector('input').remove()");
				continue;
			}
			const type = "png";
			const data = live?.background ?? (await readFile(join(assets, footage.id, shot.name + "." + type)));
			await page.evaluate(`studio.load("${shot.name}","${type}","${data.toString("base64")}")`);
		}
		for (const [name, image] of Object.entries(shots)) {
			await page.evaluate(`studio.load("${name}","png","${image.toString("base64")}")`);
		}
		const preview = await page.evaluate<string>("studio.preview()");
		await writeFile(join(dir, lang + ".png"), Buffer.from(preview, "base64"));
		if (mode !== "preview") {
			console.log("Rendering", scene.id, lang, frames + " frames");
			await page.evaluate("studio.encode(" + config.fps + ").then(fn=>{globalThis.batch=fn;return true})");
			const stream = await open(raw, "w");
			try {
				const batchSize = quiet ? 6 : 30;
				for (let i = 0; i < frames; i += batchSize) {
					const chunk = await page.evaluate<string>("batch(" + Math.min(frames - i, batchSize) + ")");
					await stream.writeFile(Buffer.from(chunk, "base64"));
					if (quiet) await wait(75);
				}
			} finally {
				await stream.close();
			}
		}
	} finally {
		await page.close();
	}
	if (mode !== "preview") {
		const codecs =
			mode === "master"
				? ["-c:v", "copy", "-video_track_timescale", "60000", "-movflags", "+faststart"]
				: [
						"-vf",
						"scale=" +
							web.width +
							":" +
							web.height +
							":flags=lanczos+accurate_rnd:in_color_matrix=bt709:out_color_matrix=bt709,setsar=1",
						"-c:v",
						"libvpx-vp9",
						"-pix_fmt",
						"yuv420p",
						"-color_range",
						"tv",
						"-colorspace",
						"bt709",
						"-color_primaries",
						"bt709",
						"-color_trc",
						"bt709",
						"-b:v",
						"0",
						"-crf",
						String(web.crf),
						"-deadline",
						quiet || fast ? "realtime" : "good",
						"-cpu-used",
						quiet || fast ? "5" : "3",
						"-threads",
						quiet ? "2" : fast ? "5" : "8",
						"-tile-columns",
						"1",
						"-row-mt",
						"1",
						"-g",
						String(web.fps * 5),
						"-tune-content",
						"screen",
						"-cues_to_front",
						"1",
					];
		await run("ffmpeg", [
			"-v",
			"error",
			"-nostdin",
			"-xerror",
			"-y",
			...(quiet || fast ? ["-threads", "2", "-filter_threads", fast ? "3" : "1"] : []),
			"-fflags",
			"+genpts",
			"-r",
			String(config.fps),
			"-f",
			"h264",
			"-i",
			raw,
			"-map",
			"0:v:0",
			"-an",
			...codecs,
			temp,
		]);
		const result = await run("ffprobe", [
			"-v",
			"error",
			...(quiet || fast ? ["-threads", "2"] : []),
			"-count_frames",
			"-show_entries",
			"stream=codec_name,width,height,nb_read_frames,r_frame_rate:format=duration,size",
			"-of",
			"json",
			temp,
		]);
		const { streams, format } = JSON.parse(result.stdout);
		const [video] = streams;
		if (
			streams.length !== 1 ||
			video.width !== config.width ||
			video.height !== config.height ||
			video.codec_name !== (mode === "master" ? "h264" : "vp9") ||
			video.r_frame_rate !== config.fps + "/1" ||
			Number(video.nb_read_frames) !== frames ||
			!(Math.abs(Number(format.duration) - scene.duration) < 0.04)
		)
			throw Error("Output validation failed for " + result.stdout);
		console.log(filename, (format.size / 1e6).toFixed(2) + " MB");
		await rename(temp, join(folder, filename));
	}
	await rename(join(dir, lang + ".png"), join(folder, lang + ".png"));
	console.log("Created", join(folder, filename));
}
