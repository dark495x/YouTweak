import assert from "node:assert/strict";
import { test } from "node:test";

test("mobile watch and Shorts follow only the active video, even when the same player and URL source are reused", async (t) => {
	let id = "AAAAAAAAAAA";
	let ad = false;
	let responseId = id;
	let unavailable = false;
	let video = Object.assign(new EventTarget(), { src: "blob:shared", readyState: 4 });
	const player = {
		querySelector: (selector: string) => (selector === ".video-stream" ? video : null),
		getVideoData() {
			if (!id) throw new Error("player data not ready");
			return { video_id: id };
		},
		getPlayerResponse() {
			if (unavailable) throw new Error("response not ready");
			return { videoDetails: { videoId: responseId } };
		},
		getWatchNextResponse() {
			if (id === "CCCCCCCCCCC") throw new Error("watch next not ready");
			return { currentVideoEndpoint: { watchEndpoint: { videoId: "AAAAAAAAAAA" } } };
		},
		classList: { contains: (name: string) => ad && name === "ad-showing" },
	};
	const globals = {
		__IS_DEV__: false,
		location: new URL("https://m.youtube.com/"),
		window: globalThis,
		top: globalThis,
		document: Object.assign(new EventTarget(), {
			querySelector: (selector: string) => (selector === "#player-container-id #movie_player" ? player : null),
		}),
		HTMLMediaElement: { HAVE_FUTURE_DATA: 3 },
		MutationObserver: class {
			observe() {}
			disconnect() {}
		},
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
	});
	const { trackWatchPlayer } = await import("../src/inject/shared/watchPlayer");
	const { metadata, videoPlayer } = await import("../src/inject/shared/player");
	const signals: AbortSignal[] = [];
	const changes: string[] = [];
	const reset = t.mock.fn();
	document.addEventListener("yttweak-mobile-video-change", reset);
	const sync = trackWatchPlayer({
		probe: {
			initPlayer(signal) {
				assert.equal(metadata.video?.videoDetails.videoId, ad ? undefined : id);
				signals.push(signal);
			},
			videoSrcChange() {
				changes.push(metadata.video?.videoDetails.videoId);
			},
		},
	});
	assert.equal(signals.length, 0);
	location.href = "https://m.youtube.com/watch?v=AAAAAAAAAAA";
	id = "";
	assert.doesNotThrow(sync);
	assert.equal(signals.length, 0);
	ad = true;
	id = "ADADADADADA";
	sync();
	assert.equal(signals.length, 1);
	assert.equal(metadata.video, null);
	assert.equal(changes.length, 0);
	ad = false;
	id = "AAAAAAAAAAA";
	sync();
	sync();
	assert.equal(signals.length, 1);
	assert.equal(videoPlayer.controls, null);
	location.href = "https://m.youtube.com/shorts/BBBBBBBBBBB";
	sync();
	assert.ok(signals[0].aborted);
	assert.equal(videoPlayer.player, null);
	id = "BBBBBBBBBBB";
	// getVideoData has advanced, but the response still belongs to the previous page.
	sync();
	assert.equal(signals.length, 1);
	assert.equal(metadata.video, null);
	responseId = id;
	unavailable = true;
	assert.doesNotThrow(sync);
	assert.equal(videoPlayer.player, null);
	unavailable = false;
	sync();
	sync();
	assert.equal(signals.length, 2);
	assert.equal(metadata.videoNext, null);
	assert.deepEqual(changes, ["AAAAAAAAAAA", "BBBBBBBBBBB"]);
	location.href = "https://m.youtube.com/watch?v=BBBBBBBBBBB";
	sync();
	assert.ok(signals[1].aborted);
	reset.mock.resetCalls();
	ad = true;
	id = "ADADADADADA";
	video.src = "blob:ad";
	sync();
	sync();
	assert.equal(signals[2].aborted, false);
	assert.equal(videoPlayer.player, player);
	assert.equal(reset.mock.callCount(), 0);
	assert.equal(changes.length, 3);
	ad = false;
	id = "BBBBBBBBBBB";
	video.src = "blob:shared";
	sync();
	assert.equal(signals.length, 3);
	assert.equal(changes.at(-1), id);
	location.search = "?v=CCCCCCCCCCC";
	ad = true;
	sync();
	sync();
	assert.equal(reset.mock.callCount(), 1);
	assert.equal(metadata.video, null);
	assert.equal(changes.length, 3);
	ad = false;
	assert.equal(signals[2].aborted, false);
	id = responseId = "CCCCCCCCCCC";
	sync();
	assert.equal(changes.at(-1), id);
	assert.equal(signals.length, 3);
	assert.equal(metadata.videoNext, null);
	ad = true;
	video = Object.assign(new EventTarget(), { src: "blob:new", readyState: 4 });
	sync();
	assert.equal(videoPlayer.videoStream, video);
	assert.equal(changes.length, 4);
	ad = false;
	sync();
	assert.equal(reset.mock.callCount(), 1);
	assert.equal(changes.at(-1), id);
	assert.equal(signals.length, 4);
	location.href = "https://m.youtube.com/results?search_query=travel";
	sync();
	assert.ok(signals[3].aborted);
	assert.equal(reset.mock.callCount(), 2);
	assert.equal(videoPlayer.videoStream, null);
	assert.equal(metadata.video, null);
});

test("channel memory uses the same ID with or without a profile URL and retains the old handle for migration", async (t) => {
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { getPlaybackChannel } = await import("../src/inject/util/helper");
	const previous = videoPlayer.player;
	t.after(() => {
		videoPlayer.player = previous;
	});
	const id = "UC" + "x".repeat(22);
	let response: object = { videoDetails: { channelId: id } };
	videoPlayer.player = { getPlayerResponse: () => response } as unknown as typeof videoPlayer.player;
	assert.deepEqual(getPlaybackChannel(), { id, legacyId: undefined });
	const microformat = { playerMicroformatRenderer: { ownerProfileUrl: "https://m.youtube.com/@artist" } };
	response = { ...response, microformat };
	assert.deepEqual(getPlaybackChannel(), { id, legacyId: "@artist" });
	for (const [ownerProfileUrl, legacyId] of [
		["https://youtube.com/@MiXeD?app=desktop#top", "@MiXeD"],
		["https://www.youtube.com/@%E6%AD%8C%E6%89%8B/", "@歌手"],
		["/channel/UC123?foo=1", "channel/UC123"],
		["@broken%XX", undefined],
		["@foo=bad", undefined],
		["https://notyoutube.com/@other", undefined],
	]) {
		response = { videoDetails: { channelId: id }, microformat: { playerMicroformatRenderer: { ownerProfileUrl } } };
		assert.deepEqual(getPlaybackChannel(), { id, legacyId });
	}
	response = { microformat };
	assert.deepEqual(getPlaybackChannel(), { id: "@artist", legacyId: undefined });
});

test("mobile comments track each section once and fall back to unwrapped Shorts panels", async (t) => {
	const section = {};
	const panel = { querySelector: (name: string) => (name === "ytm-comment-renderer" ? {} : null) };
	const wrapped = { querySelector: () => section };
	const empty = { querySelector: () => null };
	const tags = new Map<string, object[]>([
		["ytm-comments-section-renderer", [section]],
		["ytm-engagement-panel", [wrapped, empty, panel]],
	]);
	Object.assign(globalThis, {
		location: new URL("https://m.youtube.com/shorts/AAAAAAAAAAA"),
		document: { getElementsByTagName: (tag: string) => tags.get(tag) },
	});
	t.after(() => {
		Reflect.deleteProperty(globalThis, "document");
		Reflect.deleteProperty(globalThis, "location");
	});
	const { commentRoot } = await import("../src/inject/shared/comments");
	assert.ok(typeof commentRoot === "function");
	assert.deepEqual([...commentRoot()], [section, panel]);
	tags.set("ytm-engagement-panel", []);
	assert.deepEqual([...commentRoot()], [section]);
});

test("the volume capability check never writes to playing media and detects locked or reverted writes", async (t) => {
	const { canAdjustVolume, probeVolume } = await import("../src/util/canAdjustVolume");
	let locked = true;
	const video = { volume: 0.83, matches: (selector: string) => selector === ":volume-locked" && locked } as HTMLVideoElement;
	const globals = {
		CSS: { supports: () => true },
		document: { createElement: () => ({ volume: 1 }) },
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const name of Object.keys(globals)) Reflect.deleteProperty(globalThis, name);
	});
	assert.equal(await canAdjustVolume(video), false);
	t.mock.method(
		video,
		"matches",
		() => {
			throw new Error("unavailable");
		},
		{ times: 1 },
	);
	assert.equal(await canAdjustVolume(video), false);
	locked = false;
	assert.equal(await canAdjustVolume(video), true);
	globals.CSS.supports = () => false;
	const create = t.mock.method(globals.document, "createElement");
	assert.strictEqual(canAdjustVolume(video), canAdjustVolume(video));
	assert.equal(await canAdjustVolume(video), true);
	assert.equal(create.mock.callCount(), 1);
	globals.document.createElement = () => {
		const media = { volume: 1 };
		setTimeout(() => {
			media.volume = 1;
		}, 0);
		return media;
	};
	assert.equal(await probeVolume(), false);
	globals.document.createElement = () => Object.freeze({ volume: 1 });
	assert.equal(await probeVolume(), false);
	assert.equal(video.volume, 0.83);
});

test("mobile volume changes only the video, respects mute during restore and keeps optional memory separate", async (t) => {
	const saved = new Map<string, string>();
	Object.assign(globalThis, {
		__IS_DEV__: false,
		location: new URL("https://m.youtube.com"),
		localStorage: {
			setItem: (k: string, v: string) => saved.set(k, v),
			getItem: (k: string) => saved.get(k),
			removeItem: (k: string) => saved.delete(k),
		},
	});
	const { default: config } = await import("../src/inject/config");
	const { bindVolumeMemory, mobileVolumeKey, setPlayerVolume } = await import("../src/inject/util/playerVolume");
	const previous = config.config;
	t.after(() => {
		config.config = previous;
		Reflect.deleteProperty(globalThis, "localStorage");
		Reflect.deleteProperty(globalThis, "location");
		Reflect.deleteProperty(globalThis, "__IS_DEV__");
	});
	config.config = { ...previous, "mobile.saveVolume": false };
	const video = Object.assign(new EventTarget(), { volume: 1, muted: true }) as HTMLVideoElement;
	const player = {
		setVolume: (value: number) => {
			video.volume = value / 100;
		},
		unMute: () => {
			video.muted = false;
		},
	} as unknown as Parameters<typeof setPlayerVolume>[0];
	const binding = new AbortController();
	bindVolumeMemory(player, video, binding.signal);
	setPlayerVolume(player, video, 37, false);
	assert.equal(video.volume, 0.37);
	assert.equal(video.muted, true);
	setPlayerVolume(player, video, 26, true);
	assert.equal(video.muted, false);
	assert.equal(saved.size, 0);
	config.config["mobile.saveVolume"] = true;
	setPlayerVolume({} as typeof player, video, 0, true);
	video.dispatchEvent(new Event("volumechange"));
	assert.equal(video.volume, 0);
	assert.deepEqual([...saved], [[mobileVolumeKey, "0"]]);
	setPlayerVolume(player, video, 75, false);
	video.muted = true;
	video.dispatchEvent(new Event("volumechange"));
	assert.equal(saved.get(mobileVolumeKey), "0");
	video.muted = false;
	video.dispatchEvent(new Event("volumechange"));
	assert.equal(saved.get(mobileVolumeKey), "75");
	binding.abort();
	location.hostname = "music.youtube.com";
	config.config["music.saveVolume"] = true;
	saved.set("YTTweak-Music-volume", "36");
	const music = new AbortController();
	Object.assign(player, { isMuted: () => true, getVolume: () => 0 });
	bindVolumeMemory(player, video, music.signal);
	video.dispatchEvent(new Event("volumechange"));
	assert.equal(saved.get("YTTweak-Music-volume"), "36");
	Reflect.deleteProperty(player, "isMuted");
	Reflect.deleteProperty(player, "getVolume");
	assert.equal(video.volume, 0.36);
	video.volume = 0.63;
	video.dispatchEvent(new Event("volumechange"));
	assert.equal(saved.get("YTTweak-Music-volume"), "63");
	assert.equal(saved.get(mobileVolumeKey), "75");
	music.abort();
});

test("mobile playlist edits keep one sheet without replaying clicks or reverting navigation", async (t) => {
	const target = { isConnected: true, hasAttribute: () => false };
	class Button {
		closest(selector: string) {
			return selector.includes("playlist-add-to-option") ? { closest: () => target } : null;
		}
	}
	const page = "https://m.youtube.com/watch?v=AAAAAAAAAAA";
	const location = new URL(page + "#bottom-sheet");
	const state = { key: 1 };
	const history = {
		state,
		replaceState(next: unknown, _: string, url: string) {
			assert.equal(next, state);
			location.href = url;
		},
	};
	const globals = { document: new EventTarget(), location, history, Element: Button };
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
	});
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const plugin = (await import("../src/inject/plugins/other-multiSave")).default["other.multiSave"];
	plugin.enable();
	const event = new Event("click");
	Object.defineProperty(event, "target", { value: new Button() });
	// Two clicks can share the same pending restoration. Neither should dismiss the sheet.
	document.dispatchEvent(event);
	document.dispatchEvent(event);
	await Promise.resolve();
	assert.equal(location.hash, "");
	t.mock.timers.tick(0);
	assert.equal(location.hash, "#bottom-sheet");
	for (let i = 0; i < 2; i++) {
		document.dispatchEvent(event);
		await Promise.resolve();
		assert.equal(location.hash, "");
		t.mock.timers.tick(0);
		assert.equal(location.hash, "#bottom-sheet");
	}
	document.dispatchEvent(event);
	location.search = "?v=BBBBBBBBBBB";
	t.mock.timers.tick(0);
	assert.equal(location.hash, "");
	plugin.disable();
	location.hash = "bottom-sheet";
	document.dispatchEvent(event);
	assert.equal(location.hash, "#bottom-sheet");
});

test("mobile description is checked after navigation even when the panel mounted during the switch", async (t) => {
	const query = t.mock.fn(() => null);
	const description = { isConnected: true, querySelector: query };
	const globals = {
		__IS_DEV__: false,
		location: new URL("https://m.youtube.com/watch?v=AAAAAAAAAAA"),
		window: new EventTarget(),
		document: {
			body: { classList: { add() {}, remove() {} } },
			querySelectorAll: (selector: string) => (selector.includes("ytm-structured-description-content-renderer") ? [description] : []),
		},
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
	});
	const plugin = (await import("../src/inject/plugins/translate-dom")).default["translate.enable.videoDescription"];
	plugin.enable!();
	window.dispatchEvent(new Event("yt-navigate-start"));
	query.mock.resetCalls();
	plugin.initWatchMetadata!(description as unknown as HTMLElement, () => {});
	assert.equal(query.mock.callCount(), 0);
	window.dispatchEvent(new Event("yt-page-data-updated"));
	assert.equal(query.mock.callCount(), 1);
	plugin.disable!();
});

test("continue watching only accepts the matching late confirmation while paused", async (t) => {
	let notify!: () => void;
	const host = {};
	const observed = new Map<unknown, MutationObserverInit>();
	const click = t.mock.fn();
	class ConfirmButton {
		disabled = false;
		hidden = false;
		click = click;
		constructor(public textContent: string) {}
		closest(selector: string) {
			return selector.includes("hidden") ? (this.hidden ? this : null) : this;
		}
	}
	const buttons = [new ConfirmButton("Unrelated confirmation")];
	const scan = t.mock.fn((selector: string) => {
		assert.doesNotMatch(selector, /ytm-app/);
		assert.match(selector, /bottom-sheet-container/);
		return [host];
	});
	const timers = new Map<number, () => void>();
	const delays: number[] = [];
	const globals = {
		__IS_DEV__: false,
		location: new URL("https://m.youtube.com/watch?v=AAAAAAAAAAA"),
		window: Object.assign(new EventTarget(), {
			setTimeout(callback: () => void, ms: number) {
				assert.equal(timers.size, 0);
				delays.push(ms);
				timers.set(1, () => {
					timers.delete(1);
					callback();
				});
				return 1;
			},
			clearTimeout: (id: number) => timers.delete(id),
		}),
		HTMLButtonElement: ConfirmButton,
		document: { querySelectorAll: scan, getElementsByClassName: () => buttons },
		MutationObserver: class {
			constructor(fn: typeof notify) {
				notify = fn;
			}
			observe(target: unknown, options: MutationObserverInit) {
				observed.set(target, options);
			}
			disconnect() {
				observed.clear();
			}
		},
	};
	Object.assign(globalThis, globals);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: plugins } = await import("../src/inject/plugins/player-nonstop");
	const plugin = plugins["player.settings.nonStop"];
	const video = Object.assign(new EventTarget(), { paused: true });
	videoPlayer.videoStream = video as HTMLVideoElement;
	const control = new AbortController();
	t.after(() => {
		control.abort();
		videoPlayer.videoStream = null;
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
	});
	plugin.initPlayer!(control.signal);
	plugin.enable!();
	assert.deepEqual([...observed.keys()], [host]);
	assert.deepEqual(observed.get(host)?.attributeFilter, ["disabled", "hidden", "aria-hidden"]);
	const prompt = new ConfirmButton("");
	buttons.push(prompt);
	notify();
	assert.equal(click.mock.callCount(), 0);
	prompt.disabled = true;
	prompt.textContent = "Video paused. Continue watching?";
	notify();
	assert.equal(click.mock.callCount(), 0);
	prompt.disabled = false;
	prompt.hidden = true;
	notify();
	assert.equal(click.mock.callCount(), 0);
	prompt.hidden = false;
	notify();
	assert.equal(scan.mock.callCount(), 1);
	assert.equal(click.mock.callCount(), 1);
	assert.equal(observed.size, 0);
	assert.equal(timers.size, 0);
	buttons.pop();
	delays.length = 0;
	plugin.enable!();
	for (let i = 0; i < 5; i++) timers.get(1)!();
	assert.deepEqual(delays, [1500, 3000, 6000, 12000, 15000, 15000]);
	buttons.push(prompt);
	timers.get(1)!();
	assert.equal(timers.size, 0);
	assert.equal(click.mock.callCount(), 2);
	buttons.pop();
	plugin.enable!();
	assert.equal(timers.size, 1);
	assert.equal(delays.at(-1), 1500);
	video.dispatchEvent(new Event("play"));
	assert.equal(timers.size, 0);
	assert.equal(observed.size, 0);
	plugin.enable!();
	plugin.disable!();
	assert.equal(timers.size, 0);
	assert.equal(observed.size, 0);
	plugin.enable!();
	control.abort();
	assert.equal(timers.size, 0);
	assert.equal(observed.size, 0);
});
