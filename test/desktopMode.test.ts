import assert from "node:assert/strict";
import { test } from "node:test";
import defaults from "../src/defaultConfig";
import wirelessRedstone from "../src/inject/wirelessRedstone";

test("desktop mode honors current settings even when the mobile cache is missing or stale", async (t) => {
	assert.equal(defaults["other.forceDesktop"], false);
	const mobile = "https://m.youtube.com/watch?v=AAAAAAAAAAA&t=12&app=m&persist_app=1&feature=shared#test";
	const key = "YTTweak-plugin-ForceDesktop";
	const page = { top: {} };
	page.top = page;
	const storage = new Map<string, string>();
	const globals = {
		window: page,
		location: Object.assign(new URL(mobile), { replace: t.mock.fn() }),
		localStorage: { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage), removeItem: storage.delete.bind(storage) },
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const name of Object.keys(globals)) Reflect.deleteProperty(globalThis, name);
	});

	for (const [name, url, cached, enabled, redirect] of [
		["disabled", mobile, false, false, false],
		["first", mobile, false, true, true],
		["cached", mobile, true, true, true],
		["stale", mobile, true, false, false],
		["loop", "https://m.youtube.com/?app=desktop", true, true, false],
		["desktop", "https://www.youtube.com/", true, true, false],
		["music", "https://music.youtube.com/", true, true, false],
		["frame", mobile, true, true, false],
	] as const) {
		await t.test(name, async (t) => {
			page.top = name === "frame" ? {} : page;
			globals.location.href = url;
			const replace = globals.location.replace.mock;
			replace.resetCalls();
			storage.clear();
			if (cached) storage.set(key, "1");
			const request = t.mock.method(wirelessRedstone, "send", (type: string, keys: string[], reply: (data: unknown) => void) => {
				assert.equal(type, "getConfig");
				assert.deepEqual(keys, ["settings"]);
				reply({ settings: { "other.forceDesktop": enabled } });
			});
			// Each document gets a fresh module, while the origin keeps its cache.
			const plugin = await import(`../src/inject/plugins_before/force-desktop.ts?${name}`);
			plugin.default();
			await Promise.resolve();
			const mobilePage = page.top === page && globals.location.host === "m.youtube.com";
			assert.equal(request.mock.callCount(), Number(mobilePage && cached));
			assert.equal(replace.callCount(), Number(cached && redirect));
			plugin.applyForceDesktop(enabled);
			assert.equal(replace.callCount(), Number(redirect));
			if (mobilePage) assert.equal(storage.has(key), enabled);
			if (redirect)
				assert.equal(
					replace.calls[0].arguments[0],
					"https://www.youtube.com/watch?v=AAAAAAAAAAA&t=12&app=desktop&feature=shared#test",
				);
		});
	}
});
