import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { states, assets, style, master, locales, type Footage, type Scene } from "./config.ts";

export function validateScene(scene: Scene) {
	if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(scene.id)) throw Error("Invalid scene ID " + scene.id);
	if (!Number.isInteger(scene.duration) || scene.duration < 1 || scene.duration > 60)
		throw Error("Scene duration must be an integer between 1 and 60 seconds");
	if (scene.recording) {
		const { before, after, slowdown } = scene.recording;
		if (
			scene.slider ||
			scene.action ||
			scene.backdrop ||
			![before, after, slowdown].every((n) => Number.isFinite(n) && n > 0) ||
			before + after >= scene.duration
		)
			throw Error("Invalid recording timeline");
	}
	const { setting, open, tab, panel, label, steps } = scene.popup;
	if (
		steps &&
		((!scene.backdrop && !scene.applied) ||
			setting ||
			open ||
			steps.length < 2 ||
			steps.some(
				(step) =>
					!step.selector.trim() ||
					!step.ready.trim() ||
					(step.index !== undefined && (!Number.isInteger(step.index) || step.index < 0)),
			))
	)
		throw Error("Invalid panel walkthrough");
	if (
		!panel ||
		!tab ||
		!label ||
		(!setting && !steps && !(scene.backdrop && tab === "insights") && !(open && (scene.backdrop || scene.applied)))
	)
		throw Error("Missing popup control details");
	if (scene.applied && ((!open && !steps) || Object.keys(scene.applied).some((key) => !Object.hasOwn(scene.page.settings ?? {}, key))))
		throw Error("Dialog settings must have initial values");
	if (open && (setting || !open.button?.trim() || !open.result?.trim()))
		throw Error("A popup action requires a button and a result selector");
	if (scene.backdrop && (scene.id === scene.backdrop || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(scene.backdrop)))
		throw Error("Invalid backdrop");
	for (const lang of locales) {
		if (!scene.popup.hint[lang]?.trim() || (scene.slider && !scene.slider.hint[lang]?.trim()))
			throw Error("Missing caption for " + lang);
	}
	if (
		scene.action &&
		(!scene.page.watch ||
			scene.backdrop ||
			scene.slider ||
			scene.after?.kind !== "box" ||
			locales.some((lang) => !scene.action!.hint[lang]?.trim()))
	)
		throw Error("Player actions require a watch page, a button and translated instructions");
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
	const plan = states(scene).map(({ name, focus }) => ({ name, focus }));
	if (scene.action && scene.after) plan.push({ name: "result", focus: scene.after });
	if (data.id !== scene.id || data.width !== style.width || data.height !== style.height || data.shots?.length !== plan.length)
		throw Error("Footage does not match the scene or resolution for " + scene.id);
	for (const [i, { name, focus }] of plan.entries()) {
		const shot = data.shots[i];
		if (scene.recording) {
			const seconds = name === "before" ? scene.recording.before : scene.recording.after;
			if (
				shot.clip ||
				shot.samples?.length !== Math.round(master.fps * seconds) ||
				shot.samples.some((frame, n, all) => !Number.isSafeInteger(frame) || frame < 0 || (n > 0 && frame < all[n - 1]))
			)
				throw Error("Recapture the continuous clip for " + name);
		} else if (shot.samples) throw Error("Frame sequences require a recording timeline");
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
	const source = scene.backdrop ?? scene.id;
	const folder = join(assets, source);
	const data: Footage = JSON.parse(
		await readFile(join(folder, "capture.json"), "utf8").catch(() => {
			throw Error("Could not read the capture manifest. Run npm run video:capture -- " + source);
		}),
	);
	if (scene.backdrop) {
		if (data.id !== source || data.width !== style.width || data.height !== style.height || data.shots[0]?.name !== "before")
			throw Error("Invalid backdrop " + source);
		return { ...data, shots: data.shots.slice(0, 1) };
	}
	validateFootage(scene, data);
	return data;
}
