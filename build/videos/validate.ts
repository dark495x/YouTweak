import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { states, assets, style, locales, type Footage, type Scene } from "./config.ts";

export function validateScene(scene: Scene) {
	if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(scene.id)) throw Error("Invalid scene ID " + scene.id);
	if (!Number.isInteger(scene.duration) || scene.duration < 1 || scene.duration > 60)
		throw Error("Scene duration must be an integer between 1 and 60 seconds");
	if (!scene.popup.setting || !scene.popup.panel || !scene.popup.tab || !scene.popup.label) throw Error("Missing popup control details");
	for (const lang of locales) {
		if (!scene.popup.hint[lang]?.trim() || (scene.slider && !scene.slider.hint[lang]?.trim()))
			throw Error("Missing caption for " + lang);
	}
	if (scene.slider) {
		const { values } = scene.slider;
		if (
			values.length !== 3 ||
			values.some((v, i) => v < 1 || !Number.isInteger(v) || (i > 0 && Math.abs(v - values[i - 1]) !== 1)) ||
			new Set(values).size !== 3
		)
			throw Error("The slider requires three consecutive values");
		if (scene.after.kind !== "count" || values[2] !== scene.after.columns)
			throw Error("The last slider value must match the target column count");
	}
}

export function validateFootage(scene: Scene, data: Footage) {
	const plan = states(scene);
	if (data.id !== scene.id || data.width !== style.width || data.height !== style.height || data.shots?.length !== plan.length)
		throw Error("Footage does not match the scene or resolution for " + scene.id);
	for (const [i, { name, focus }] of plan.entries()) {
		const shot = data.shots[i];
		if (shot.clip !== undefined && shot.clip !== "mp4" && shot.clip !== "webm") throw Error("Unsupported clip type " + shot.clip);
		if (
			shot.name !== name ||
			shot.kind !== focus.kind ||
			!shot.marks?.length ||
			(focus.kind === "count" && shot.marks.length !== focus.columns)
		)
			throw Error("Unexpected shot or marker count for " + name);
		for (const mark of shot.marks) {
			const [x, y, w, h] = mark;
			if (
				mark.length !== 4 ||
				!mark.every(Number.isFinite) ||
				x < 0 ||
				y < 0 ||
				w <= 0 ||
				h <= 0 ||
				x + w > data.width + 0.01 ||
				y + h > data.height + 0.01
			)
				throw Error("Marker outside the frame for " + name);
		}
	}
}
export async function loadFootage(scene: Scene) {
	const folder = join(assets, scene.id);
	const data: Footage = JSON.parse(
		await readFile(join(folder, "capture.json"), "utf8").catch(() => {
			throw Error("Could not read the capture manifest. Run npm run video:capture -- " + scene.id);
		}),
	);
	validateFootage(scene, data);
	return data;
}
