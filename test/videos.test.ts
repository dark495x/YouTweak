import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { locales, states, style, type Scene, type Footage } from "../build/videos/config.ts";
import { validateFootage, validateScene } from "../build/videos/validate.ts";
import { selectFrames } from "../build/videos/record.ts";
import mini from "../build/videos/scenes/player-mini-player-scroll.ts";
import grid from "../build/videos/scenes/other-home-video-per-row.ts";
import shorts from "../build/videos/scenes/other-shorts-home-search.ts";
import translation from "../build/videos/scenes/translate-global-video-list-title.ts";
import rotate from "../build/videos/scenes/player-function-buttons-rotate.ts";
import info from "../build/videos/scenes/insights-info-view.ts";
import filters from "../build/videos/scenes/other-filter-rules.ts";
import backup from "../build/videos/scenes/general-config-export.ts";
import defaults from "../src/defaultConfig.ts";

test("each scene maps to a real setting and has all three translations", async () => {
	const files = await readdir(new URL("../build/videos/scenes/", import.meta.url));
	const messages = await Promise.all(
		locales.map(async (lang) => JSON.parse(await readFile(new URL("../src/assets/i18n/" + lang + ".json", import.meta.url), "utf8"))),
	);
	for (const name of files.filter((f) => f.endsWith(".ts"))) {
		const scene: Scene = (await import("../build/videos/scenes/" + name)).default;
		validateScene(scene);
		assert.equal(name, scene.id + ".ts");
		if (scene.popup.setting) assert.equal(typeof defaults[scene.popup.setting], "boolean");
		if (scene.backdrop) {
			assert.ok(files.includes(scene.backdrop + ".ts"));
			assert.deepEqual(states(scene), []);
		}
		if (scene.slider) assert.equal(typeof defaults[scene.slider.setting], "number");
		for (const dict of messages)
			for (const path of [scene.popup.panel, scene.popup.label]) {
				assert.equal(typeof path.split(".").reduce((value, key) => value?.[key], dict), "string", scene.id + " " + path);
			}
	}
});

test("panel walkthroughs require a sequence of verified controls and an existing backdrop", () => {
	const first = backup.popup.steps[0];
	for (const steps of [[first], [first, { ...first, ready: "" }], [first, { ...first, index: -1 }]])
		assert.throws(() => validateScene({ ...backup, popup: { ...backup.popup, steps } }), /Invalid panel walkthrough/);
	assert.throws(() => validateScene({ ...rotate, popup: backup.popup }), /Invalid panel walkthrough/);
});

test("player button demos require a post-click result in addition to the enabled control", () => {
	const data: Footage = {
		id: rotate.id,
		width: 1920,
		height: 1080,
		shots: ["before", "after", "result"].map((name) => ({ name, kind: "box", marks: [[12, 64, 50, 50]] })),
	};
	validateFootage(rotate, data);
	assert.throws(() => validateFootage(rotate, { ...data, shots: data.shots.slice(0, 2) }), /does not match/);
	assert.throws(() => validateScene({ ...rotate, page: {} }), /watch page/);
});

test("filter walkthroughs apply the rule only after the popup step", () => {
	const [before, after] = states(filters);
	assert.deepEqual(before.settings["other.filters.items"], []);
	assert.deepEqual(after.settings["other.filters.items"], filters.applied["other.filters.items"]);
	assert.throws(() => validateScene({ ...filters, page: {} }), /initial values/);
	assert.throws(() => validateScene({ ...info, backdrop: "../other" }), /Invalid backdrop/);
	assert.throws(() => validateScene({ ...info, backdrop: info.id }), /Invalid backdrop/);
	assert.throws(
		() => validateScene({ ...filters, popup: { ...filters.popup, open: { button: "button", result: "" } } }),
		/result selector/,
	);
});

test("the home grid has a matching column count for each slider step", () => {
	const shots = states(grid);
	assert.deepEqual(
		shots.map(({ name, settings, focus }) => [
			name,
			settings[grid.popup.setting],
			settings[grid.slider.setting],
			focus.kind === "count" && focus.columns,
		]),
		[
			["before", false, 4, 3],
			["step-0", true, 4, 4],
			["step-1", true, 5, 5],
			["after", true, 6, 6],
		],
	);
	assert.throws(() => validateScene({ ...grid, slider: { ...grid.slider, values: [4, 6, 7] } }), /consecutive/);
	assert.throws(() => validateScene({ ...grid, after: { kind: "count", columns: 7 } }), /target column count/);
});

test("toggle scenes keep Japanese as the target and change only the selected setting", () => {
	for (const scene of [shorts, translation]) {
		const [start, finish] = states(scene);
		assert.equal(start.settings["comment.targetLanguage"], "ja");
		assert.equal(start.settings[scene.popup.setting], false);
		assert.deepEqual(finish.settings, { ...start.settings, [scene.popup.setting]: true });
	}
	assert.equal(states(translation)[0].settings[shorts.popup.setting], true);
	assert.equal(shorts.before.selector, shorts.after.absent);
});

test("invalid durations, paths, translations and incomplete shots are rejected", () => {
	for (const duration of [0, 60.1, 61, NaN]) assert.throws(() => validateScene({ ...shorts, duration }), /duration/);
	assert.throws(() => validateScene({ ...shorts, id: "../other" }), /scene ID/);
	assert.throws(() => validateScene({ ...shorts, popup: { ...shorts.popup, hint: { ...shorts.popup.hint, "en-US": "" } } }), /en-US/);
	const footage: Footage = {
		id: grid.id,
		width: style.width,
		height: style.height,
		shots: states(grid).map(({ name, focus }) => ({
			name,
			kind: focus.kind,
			marks: Array.from({ length: focus.kind === "count" ? focus.columns : 1 }, (_, i) => [i * 150, 100, 120, 80]),
		})),
	};
	validateFootage(grid, footage);
	const clip = structuredClone(footage);
	clip.shots[0].clip = "webm";
	validateFootage(grid, clip);
	assert.throws(
		() => validateFootage(grid, { ...clip, shots: [{ ...clip.shots[0], clip: "../webm" as "webm" }, ...clip.shots.slice(1)] }),
		/clip type/,
	);
	assert.throws(() => validateFootage(shorts, footage), /scene/);
	assert.throws(() => validateFootage(grid, { ...footage, width: 1280 }), /resolution/);
	const broken = structuredClone(footage);
	broken.shots[0].marks[0][1] = 1050;
	assert.throws(() => validateFootage(grid, broken), /outside the frame/);
	footage.shots[2].marks.pop();
	assert.throws(() => validateFootage(grid, footage), /marker count/);
});

test("continuous capture reserves popup time and rejects old stills", () => {
	validateScene(mini);
	assert.throws(() => validateScene({ ...mini, duration: 12 }), /timeline/);
	assert.throws(() => validateScene({ ...mini, recording: { ...mini.recording, slowdown: 0 } }), /timeline/);
	const data: Footage = {
		id: mini.id,
		width: 1920,
		height: 1080,
		shots: ["before", "after"].map((name) => ({
			name,
			kind: "box",
			marks: [[1, 1, 30, 30]],
			samples: Array.from({ length: name === "before" ? 270 : 450 }, (_, i) => i),
		})),
	};
	validateFootage(mini, data);
	data.shots[0].samples![1] = -1;
	assert.throws(() => validateFootage(mini, data), /continuous clip/);
	data.shots[0].samples![1] = 1;
	delete data.shots[1].samples;
	assert.throws(() => validateFootage(mini, data), /continuous clip/);
});
test("sample selection preserves still intervals without advancing the next gesture", () => {
	assert.deepEqual(selectFrames([0, 0.003, 0.016, 0.032, 0.06], 3), [0, 2, 3]);
	assert.deepEqual(selectFrames([0, 0.001, 0.032, 0.033], 3), [0, 1, 3]);
	assert.deepEqual(selectFrames([0, 0.001, 0.002, 0.003, 0.08, 0.083], 6), [0, 3, 3, 3, 3, 5]);
	assert.throws(() => selectFrames([0, 0.016], 3), /Too few/);
});
