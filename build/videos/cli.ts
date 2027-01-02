import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { locales, output, style, type Scene } from "./config.ts";
import { validateScene, loadFootage } from "./validate.ts";

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			help: { type: "boolean", short: "h" },
			list: { type: "boolean" },
			capture: { type: "boolean" },
			publish: { type: "boolean" },
			"dry-run": { type: "boolean" },
			all: { type: "boolean" },
			lang: { type: "string" },
			master: { type: "boolean" },
			preview: { type: "boolean" },
		},
	});
	if (values.help || ((!Object.keys(values).length || values.publish) && !positionals.length && !values.all && !values.list)) {
		console.log(
			"Capture  npm run video:capture -- <scene>\nRender   npm run video -- <scene|--all> [--lang zh-CN|en-US|ja-JP] [--master|--preview]\nPublish  npm run video:publish -- <scene|--all> [--lang zh-CN|en-US|ja-JP] [--dry-run]\nList     npm run video -- --list",
		);
		return;
	}
	const names = (await readdir(new URL("./scenes/", import.meta.url)))
		.filter((name) => name.endsWith(".ts"))
		.map((name) => name.slice(0, -3))
		.sort();
	if (values.list) {
		console.log(names.join("\n"));
		return;
	}
	if (values.all ? positionals.length !== 0 : positionals.length !== 1 || !names.includes(positionals[0]))
		throw Error("Choose one scene or --all. Available scenes include " + names.join(", "));
	if (values.capture && (values.lang !== undefined || values.preview || values.master || values.all))
		throw Error("Capture one scene at a time without render options. All locales share the footage.");
	if (values.preview && values.master) throw Error("Choose either --preview or --master");
	if (values["dry-run"] && !values.publish) throw Error("Use --dry-run with video:publish");
	if (values.publish && (values.capture || values.preview || values.master)) throw Error("Publish only finished WebM videos");
	const langs = locales.filter((lang) => values.lang === undefined || lang === values.lang);
	if (!langs.length) throw Error("Supported locales are " + locales.join(", "));
	const scenes: Scene[] = [];
	for (const name of values.all ? names : positionals) {
		const { default: scene } = await import("./scenes/" + name + ".ts");
		if (scene.id !== name) throw Error("Scene ID does not match the file name " + name);
		validateScene(scene);
		scenes.push(scene);
	}
	if (values.publish) {
		const { publish } = await import("./publish.ts");
		publish(scenes, langs, values["dry-run"] || process.env.npm_config_dry_run === "true");
		return;
	}
	if (values.capture) {
		if (scenes[0].popup.steps && scenes[0].backdrop)
			throw Error("Panel steps are captured during rendering. Use --preview with --lang to check them.");
		if (scenes[0].popup.tab === "insights") {
			const { captureInsights } = await import("./insights.ts");
			await captureInsights(scenes);
			return;
		}
		const { capture } = await import("./capture.ts");
		await capture(scenes[0]);
		return;
	}
	const jobs = await Promise.all(scenes.map(async (scene) => ({ scene, footage: await loadFootage(scene) })));
	const { buildPopup } = await import("./popup.ts");
	const { encode } = await import("./encode.ts");
	await mkdir(output, { recursive: true });
	const dir = await mkdtemp(join(output, ".render-"));
	try {
		const url = await buildPopup(dir);
		await writeFile(
			join(dir, "studio.html"),
			'<!doctype html><meta charset="utf-8"><canvas width="' + style.width + '" height="' + style.height + '"></canvas>',
		);
		for (const { scene, footage } of jobs)
			for (const lang of langs) {
				console.log("Preparing popup", scene.id, lang);
				await encode(dir, url, scene, footage, lang, values.master ? "master" : values.preview ? "preview" : "web");
			}
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}
main().catch((err) => {
	console.error(err);
	process.exitCode = 1;
});
