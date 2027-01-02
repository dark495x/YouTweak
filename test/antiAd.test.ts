import assert from "node:assert/strict";
import { test } from "node:test";

test("legacy video ad settings are cleared without changing player data or disabling metadata capture", async (t) => {
	const storage = new Map([
		["YTTweak-plugin-AntiVideoAD", "1"],
		["YTTweak-plugin-PremiumLogo", "1"],
	]);
	const page = {} as { ytplayer: { config?: unknown; bootstrapPlayerResponse?: unknown } };
	Object.assign(globalThis, {
		__IS_DEV__: false,
		window: page,
		localStorage: { getItem: (key: string) => storage.get(key), removeItem: (key: string) => storage.delete(key) },
	});
	t.after(() => {
		for (const key of ["__IS_DEV__", "window", "localStorage"]) Reflect.deleteProperty(globalThis, key);
	});
	const { default: bootstrap } = await import("../src/inject/plugins_before/anti-ad");
	const { metadata } = await import("../src/inject/shared/player");
	bootstrap();
	assert.deepEqual([...storage], [["YTTweak-plugin-PremiumLogo", "1"]]);
	page.ytplayer = {};
	page.ytplayer.config = { args: { raw_player_response: { playerAds: [1] } } };
	assert.deepEqual(page.ytplayer.config, { args: { raw_player_response: { playerAds: [1] } } });
	const response = { videoDetails: { videoId: "AAAAAAAAAAA" }, playerAds: [1], adSlots: [2], adPlacements: [3] };
	const original = structuredClone(response);
	page.ytplayer.bootstrapPlayerResponse = response;
	assert.deepEqual(page.ytplayer.bootstrapPlayerResponse, original);
	assert.equal(metadata.video, response);
});

test("distraction filters can be toggled independently without changing Shorts", async (t) => {
	const classes = new Set(["existing"]);
	Object.assign(globalThis, {
		__IS_DEV__: false,
		document: { body: { classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) } } },
	});
	t.after(() => {
		Reflect.deleteProperty(globalThis, "__IS_DEV__");
		Reflect.deleteProperty(globalThis, "document");
	});
	const { default: plugins } = await import("../src/inject/plugins/anti-ad");
	const { default: shorts } = await import("../src/inject/plugins/shorts-blocker");
	const { default: defaults } = await import("../src/defaultConfig");
	const ads = plugins["other.antiAD.enable"];
	const games = plugins["other.antiAD.enablePlayables"];
	assert.equal(defaults["other.antiAD.enablePlayables"], false);
	shorts["shorts-blocker.enable.index"].enable!();
	ads.enable!();
	assert.deepEqual([...classes], ["existing", "yttweak-shorts-blocker-index", "yttweak-anti-ad"]);
	games.enable!();
	ads.disable!();
	assert.deepEqual([...classes], ["existing", "yttweak-shorts-blocker-index", "yttweak-anti-ad-playables"]);
	const ask = plugins["other.antiAD.enableAskYouTube"];
	assert.equal(defaults["other.antiAD.enableAskYouTube"], false);
	ask.enable!();
	games.disable!();
	assert.deepEqual([...classes], ["existing", "yttweak-shorts-blocker-index", "yttweak-anti-ad-ask-youtube"]);
	const crisisPanel = plugins["other.antiAD.enableCrisisPanel"];
	assert.equal(defaults["other.antiAD.enableCrisisPanel"], false);
	crisisPanel.enable!();
	ask.disable!();
	assert.deepEqual([...classes], ["existing", "yttweak-shorts-blocker-index", "yttweak-anti-ad-crisis-panel"]);
	crisisPanel.disable!();
	assert.deepEqual([...classes], ["existing", "yttweak-shorts-blocker-index"]);
	shorts["shorts-blocker.enable.index"].disable!();
	assert.deepEqual([...classes], ["existing"]);
});

test("logo hooks preserve original responses when there is nothing to change", async (t) => {
	const storage = new Map([["YTTweak-plugin-PremiumLogo", "1"]]);
	let original: Response;
	let data: unknown = { contents: [] };
	const page = {
		async fetch(_url: string) {
			return (original = Response.json(data));
		},
	};
	Object.assign(globalThis, {
		__IS_DEV__: false,
		window: page,
		localStorage: { getItem: (k: string) => storage.get(k), setItem: (k: string, v: string) => storage.set(k, v) },
	});
	const { default: config } = await import("../src/inject/config");
	const { default: hooker } = await import("../src/inject/fetchHooker");
	const { default: plugins } = await import("../src/inject/plugins/anti-ad");
	const previous = config.config["other.premiumLogo.enable"];
	t.after(() => {
		config.config["other.premiumLogo.enable"] = previous;
		hooker.hooks = {};
		for (const k of ["window", "localStorage", "__IS_DEV__"]) Reflect.deleteProperty(globalThis, k);
	});
	config.config["other.premiumLogo.enable"] = true;
	hooker.init();
	plugins["other.premiumLogo.enable"].setup!();
	for (const path of ["browse", "next", "get_watch"]) {
		const url = "/youtubei/v1/" + path;
		data = { contents: [] };
		assert.equal(await page.fetch(url), original!);
		const icon = { iconType: "YOUTUBE_PREMIUM_LOGO" };
		const payload = { topbar: { desktopTopbarRenderer: { logo: { topbarLogoRenderer: { iconImage: icon } } } } };
		data = path === "get_watch" ? [null, { watchNextResponse: payload }] : payload;
		assert.equal(await page.fetch(url), original!);
		icon.iconType = "YOUTUBE_LOGO";
		const response = await page.fetch(url);
		assert.notEqual(response, original!);
		assert.match(await response.text(), /YOUTUBE_PREMIUM_LOGO/);
	}
});

test("the download banner setting is available on mobile Safari including iPhone and desktop-mode iPad", async (t) => {
	const { isAppleMobile } = await import("../src/util/telemetry");
	assert.ok(isAppleMobile("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5));
	assert.ok(isAppleMobile("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)", 5));
	assert.ok(isAppleMobile("Macintosh", 5));
	assert.equal(isAppleMobile("Macintosh", 0), false);
	assert.equal(isAppleMobile("Android", 5), false);
	const { supportsPlugin } = await import("../src/inject/shared/site");
	const previous = Object.getOwnPropertyDescriptor(globalThis, "location");
	Object.defineProperty(globalThis, "location", { configurable: true, value: new URL("https://m.youtube.com/") });
	t.after(() => {
		if (previous) Object.defineProperty(globalThis, "location", previous);
		else Reflect.deleteProperty(globalThis, "location");
	});
	assert.ok(supportsPlugin("other.antiAD.hideAppBanner"));
});

test("iPad download banners are removed during head parsing and observation stops at the body", async (t) => {
	const page = { top: {} };
	page.top = page;
	let enabled = false;
	let removed = 0;
	let notify!: () => void;
	let disconnected = false;
	const doc = {
		readyState: "loading",
		body: false,
		querySelectorAll(selector: string) {
			assert.equal(selector, 'meta[name="apple-itunes-app" i]');
			return [{ remove: () => removed++ }];
		},
		addEventListener() {},
	};
	const globals = {
		__APP_BRANDING__: { isSafari: true },
		window: page,
		document: doc,
		localStorage: { getItem: (key: string) => (enabled && key === "YTTweak-plugin-HideAppBanner" ? "1" : null) },
		MutationObserver: class {
			constructor(callback: () => void) {
				notify = callback;
			}
			observe() {}
			disconnect() {
				disconnected = true;
			}
		},
	};
	const navigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
	Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "Macintosh", maxTouchPoints: 5 } });
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
		if (navigator) Object.defineProperty(globalThis, "navigator", navigator);
		else Reflect.deleteProperty(globalThis, "navigator");
	});
	const { default: init } = await import("../src/inject/plugins_before/app-banner");
	init();
	assert.equal(removed, 0);
	enabled = true;
	init();
	assert.equal(removed, 1);
	assert.equal(disconnected, false);
	doc.body = true;
	notify();
	assert.equal(removed, 2);
	assert.equal(disconnected, true);
	enabled = false;
	init();
	assert.equal(removed, 2);
});
