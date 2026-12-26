import assert from "node:assert/strict";
import { test } from "node:test";
import defaults from "../src/defaultConfig";
import { parseSettings } from "../src/util/settings";
import { stepVolumeMultiplier, volumeMultiplierLabel } from "../src/util/volumeBooster";

test("player adjustments stay local and reset uses the latest preset, including from off", async (t) => {
	Object.assign(globalThis, { __IS_DEV__: false });
	const { default: config } = await import("../src/inject/config");
	const { default: plugins, adjustVolumeBooster, getBoosterState } = await import("../src/inject/plugins/player-volumeBooster");
	const original = config.config;
	t.after(() => {
		plugins["player.settings.volumeBooster"].disable!();
		config.config = original;
		Reflect.deleteProperty(globalThis, "__IS_DEV__");
	});
	const writes = t.mock.method(config, "setMany", () => {});
	config.config = { ...original, "player.settings.allowVolumeReduction": true, "player.settings.volumeBoosterMultiplier": 0.5 };
	assert.equal(adjustVolumeBooster("reset"), 0.5);
	assert.equal(adjustVolumeBooster(1), 0.75);
	assert.equal(adjustVolumeBooster(1), 1);
	assert.deepEqual(getBoosterState(), { enabled: false, label: "1.0" });
	assert.equal(adjustVolumeBooster(1), 1.25);
	assert.deepEqual(getBoosterState(), { enabled: true, label: "1.25" });
	assert.equal(adjustVolumeBooster("reset"), 0.5);
	assert.equal(adjustVolumeBooster(-1), 0.25);
	assert.equal(config.get("player.settings.volumeBoosterMultiplier"), 0.5);

	const previous = config.config;
	config.config = { ...previous, "player.settings.volumeBoosterMultiplier": 2 };
	plugins["player.settings.volumeBooster"].configUpdate!(previous, config.config);
	assert.deepEqual(getBoosterState(), { enabled: true, label: "2" });
	assert.equal(adjustVolumeBooster(-1), 1.75);
	assert.equal(adjustVolumeBooster("reset"), 2);
	assert.equal(writes.mock.callCount(), 0);
});

test("YouTube gain memory is opt-in, independent of Music and never overwrites the preset", async (t) => {
	assert.equal(defaults["player.settings.saveGain"], false);
	assert.equal(defaults["music.saveGain"], false);
	const storage = new Map([["YTTweak-Music-gain", "1.75"]]);
	const key = "YTTweak-YouTube-gain";
	Object.assign(globalThis, {
		__IS_DEV__: false,
		localStorage: {
			getItem: (name: string) => storage.get(name) ?? null,
			setItem: (name: string, value: string) => storage.set(name, value),
			removeItem: (name: string) => storage.delete(name),
		},
	});
	const { default: config } = await import("../src/inject/config");
	const { default: plugins, adjustVolumeBooster, getBoosterState } = await import("../src/inject/plugins/player-volumeBooster");
	const booster = plugins["player.settings.volumeBooster"];
	const original = config.config;
	t.after(() => {
		config.config = original;
		booster.disable!();
		booster.setup!();
		Reflect.deleteProperty(globalThis, "localStorage");
		Reflect.deleteProperty(globalThis, "__IS_DEV__");
	});
	const writes = t.mock.method(config, "setMany", (patch: Partial<typeof original>) => {
		Object.assign(config.config, patch);
	});
	config.config = { ...original, "player.settings.volumeBooster": true };
	booster.setup!();
	booster.enable!();
	assert.equal(adjustVolumeBooster(1), 2.25);
	assert.equal(storage.has(key), false);
	const before = config.config;
	config.config = { ...before, "player.settings.saveGain": true };
	booster.configUpdate!(before, config.config);
	assert.equal(storage.get(key), "2.25");
	assert.equal(adjustVolumeBooster(1), 2.5);
	assert.equal(writes.mock.callCount(), 0);
	assert.equal(adjustVolumeBooster("toggle"), 1);
	assert.equal(storage.get(key), "2.5");
	booster.setup!();
	assert.equal(adjustVolumeBooster("toggle"), 2.5);
	const saved = config.config;
	config.config = { ...saved, "player.settings.volumeBoosterMultiplier": 3 };
	booster.configUpdate!(saved, config.config);
	assert.equal(getBoosterState().label, "2.5");
	assert.equal(adjustVolumeBooster("reset"), 3);
	assert.equal(storage.get(key), "3");
	assert.equal(adjustVolumeBooster(-1), 2.75);
	booster.disable!();
	booster.setup!();
	booster.enable!();
	assert.equal(getBoosterState().label, "2.75");
	const previous = config.config;
	config.config = { ...previous, "player.settings.saveGain": false };
	booster.configUpdate!(previous, config.config);
	assert.equal(storage.has(key), false);
	assert.equal(adjustVolumeBooster("toggle"), 1);
	assert.equal(adjustVolumeBooster("toggle"), 3);
	assert.equal(storage.get("YTTweak-Music-gain"), "1.75");
	config.config["player.settings.saveGain"] = true;
	for (const invalid of ["0.5", "1", "2.1", "6", "invalid"]) {
		storage.set(key, invalid);
		booster.setup!();
		booster.enable!();
		assert.equal(getBoosterState().label, "3");
	}
});

test("volume reduction is opt-in and the old wheel stops at unity", () => {
	assert.equal(defaults["player.settings.allowVolumeReduction"], false);
	assert.equal(stepVolumeMultiplier(1.25, -1, false), 1);
	assert.equal(stepVolumeMultiplier(1, -1, false), 1);
	assert.equal(stepVolumeMultiplier(1, 1, false), 1.25);
	assert.equal(volumeMultiplierLabel(false, 1.25, false), "1.25");
});

test("wheel crosses unity both ways and stops at 0.25 and 5", () => {
	let gain = 1.25;
	for (const expected of [1, 0.75, 0.5, 0.25, 0.25]) {
		gain = stepVolumeMultiplier(gain, -1, true);
		assert.equal(gain, expected);
	}
	for (const expected of [0.5, 0.75, 1, 1.25]) {
		gain = stepVolumeMultiplier(gain, 1, true);
		assert.equal(gain, expected);
	}
	assert.equal(stepVolumeMultiplier(5, 1, true), 5);
	assert.equal(volumeMultiplierLabel(false, 0.25, true), "1.0");
	assert.equal(volumeMultiplierLabel(false, 1.25, true), "1.0");
	assert.equal(volumeMultiplierLabel(true, 0.75, true), "0.75");
});

test("volume settings accept quarter-step presets in partial updates", () => {
	for (const value of [0.25, 0.5, 0.75, 1.25, 5]) {
		const patch = { "player.settings.volumeBoosterMultiplier": value };
		assert.deepEqual(parseSettings(patch, true), patch);
	}
	for (const value of [0, 0.3, 1, 5.25]) {
		assert.throws(() => parseSettings({ "player.settings.volumeBoosterMultiplier": value }, true));
	}
});
