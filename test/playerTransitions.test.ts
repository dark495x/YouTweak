import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { getEventListeners } from "node:events";

class Control extends EventTarget {
	title = "";
	children: Control[] = [];
	parentElement?: Control;
	className = "";
	dataset: Record<string, string> = {};
	style = { setProperty() {}, getPropertyValue: () => "", removeProperty() {} };
	classList = { toggle() {}, contains: () => false, add() {}, remove() {} };
	get firstChild() {
		return this.children[0];
	}
	get firstElementChild() {
		return this.children[0];
	}
	append(...nodes: Control[]) {
		for (const node of nodes) this.insertBefore(node);
	}
	appendChild(node: Control) {
		this.append(node);
		return node;
	}
	insertBefore(node: Control) {
		node.remove();
		this.children.push(node);
		node.parentElement = this;
	}
	remove() {
		if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
		this.parentElement = undefined;
	}
	replaceChildren(...nodes: Control[]) {
		this.children = [];
		this.append(...nodes);
	}
	getAttribute() {
		return null;
	}
	setAttribute() {}
	hasAttribute() {
		return false;
	}
	removeAttribute() {}
	querySelector(selector: string): Control | undefined {
		for (const child of this.children) {
			if (selector === "." + child.className) return child;
			const nested = child.querySelector(selector);
			if (nested) return nested;
		}
	}
	matches(selector: string) {
		return selector.split(", ").includes("." + this.className);
	}
	querySelectorAll(selector: string) {
		return this.children.filter((child) => child.matches(selector));
	}
	closest() {
		return null;
	}
	contains(node: Control): boolean {
		return this === node || this.children.some((child) => child.contains(node));
	}
	getBoundingClientRect() {
		return { width: 500, height: 740, left: 200, bottom: 740 };
	}
}

function installPage(t: import("node:test").TestContext, url: string, querySelector: (selector: string) => unknown) {
	const frames = new Map<number, FrameRequestCallback>();
	let frameId = 0;
	const globals = {
		requestAnimationFrame(callback: FrameRequestCallback) {
			frames.set(++frameId, callback);
			return frameId;
		},
		cancelAnimationFrame(id: number) {
			frames.delete(id);
		},
		__IS_DEV__: false,
		location: new URL(url),
		innerWidth: 1200,
		document: Object.assign(new Control(), {
			querySelector,
			getElementById: () => null,
			body: new Control(),
			head: new Control(),
			createElement: () => new Control(),
		}),
		window: Object.assign(new EventTarget(), {
			location: new URL(url),
			clearTimeout,
			setTimeout: () => 1,
			setInterval: () => 1,
			clearInterval() {},
		}),
		HTMLMediaElement: { HAVE_FUTURE_DATA: 3, HAVE_METADATA: 1 },
		Element: Control,
		getComputedStyle: (el: object) => el,
		localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
		matchMedia: () => ({ matches: true }),
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
	});
	return Object.assign(new Control(), { readyState: 4, playbackRate: 1, volume: 0.5, preservesPitch: true, frames });
}

test("touch controls use pointerup with or without a compatibility click and preserve slider and mouse input", async (t) => {
	installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { watchPlayerControlTaps } = await import("../src/inject/util/playerControlCollapse");
	const { videoPlayer } = await import("../src/inject/shared/player");
	const player = new Control();
	const previousPlayer = videoPlayer.player;
	videoPlayer.player = player as unknown as typeof videoPlayer.player;
	Object.assign(globalThis, { MouseEvent: Event });
	t.after(() => {
		videoPlayer.player = previousPlayer;
		Reflect.deleteProperty(globalThis, "MouseEvent");
	});
	let moves = 0;
	player.addEventListener("mousemove", () => moves++);
	const timers = new Map<number, () => void>();
	Object.assign(window, {
		setInterval(callback: () => void, delay: number) {
			assert.equal(delay, 600);
			assert.equal(timers.size, 0);
			timers.set(1, callback);
			return 1;
		},
		clearInterval: (id: number) => timers.delete(id),
	});
	const binding = new AbortController();
	const strip = Object.assign(new Control(), { isConnected: true });
	strip.matches = (selector) => selector.includes("yttweak-collapsed") || selector === "." + strip.className;
	const icon = Object.assign(new Control(), { display: "flex", pointerEvents: "auto" });
	const other = Object.assign(new Control(), { display: "flex", pointerEvents: "none" });
	const classes = new Set<string>();
	Object.assign(strip.classList, {
		add: (name: string) => classes.add(name),
		remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
		toggle: (name: string, value: boolean) => (value ? classes.add(name) : classes.delete(name)),
	});
	strip.querySelectorAll = () => [icon, other];
	strip.append(icon, other);
	let actions = 0;
	Object.assign(icon, {
		closest: (selector: string) => (selector.includes("yttweak-collapsed") ? strip : selector === "button" ? icon : null),
		onclick: (event: PointerEvent) => {
			assert.equal(event.type, "pointerup");
			actions++;
		},
	});
	watchPlayerControlTaps(binding.signal);
	function dispatch(type: string, target: Control = icon, pointerType = "touch", detail = 1, pointerId = 1, clientY = 570) {
		let stopped = false;
		for (const listener of getEventListeners(type === "click" ? window : document, type)) {
			listener({
				type,
				clientX: 152,
				clientY,
				target,
				pointerType,
				pointerId,
				detail,
				timeStamp: performance.now(),
				isPrimary: true,
				isTrusted: !!pointerType,
				preventDefault() {},
				stopPropagation: () => (stopped = true),
			});
		}
		return stopped;
	}
	Object.assign(other, { pointerEvents: "auto", offsetWidth: 0 });
	// A native pull-down can deliver pointerup on the same control without a pointercancel.
	dispatch("pointerdown");
	dispatch("pointerup", icon, "touch", 1, 1, 790);
	assert.equal(classes.size, 0);
	assert.equal(actions, 0);
	// Returning to the starting point after a drag is still not a tap.
	dispatch("pointerdown");
	dispatch("pointermove", icon, "touch", 1, 1, 790);
	dispatch("pointerup");
	assert.equal(classes.size, 0);
	assert.equal(actions, 0);
	assert.equal(dispatch("pointerdown"), true);
	other.pointerEvents = "none";
	dispatch("pointerup", icon, "touch", 1, 2);
	assert.equal(classes.size, 0);
	assert.equal(dispatch("pointerup"), true);
	assert(classes.has("yttweak-tap-open"));
	assert.equal(dispatch("click", icon, "mouse"), true);
	assert(classes.has("yttweak-tap-open"));
	assert.equal(moves, 1);
	for (let i = 0; i < 30; i++) timers.get(1)!();
	assert.equal(moves, 31);
	assert.equal(actions, 0);
	assert.equal(dispatch("pointerdown"), false);
	dispatch("pointerup");
	assert.equal(actions, 1);
	assert.equal(timers.size, 0);
	assert.equal(dispatch("click", new Control(), "mouse"), true);
	assert.equal(dispatch("click", icon, "mouse"), true);
	assert.equal(dispatch("click", icon, "mouse", 0), false);
	assert.equal(classes.size, 0);

	// Safari may deliver neither compatibility click.
	dispatch("pointerdown");
	dispatch("pointerup");
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(actions, 2);
	assert.equal(classes.size, 0);
	// Opening the strip consumes the compatibility click, so dismiss the old panel on the first tap.
	location.hostname = "m.youtube.com";
	const { toggleMobilePanel } = await import("../src/inject/util/mobilePanels");
	const volume = document.createElement("button");
	const panel = document.createElement("div");
	toggleMobilePanel("volume", volume, panel);
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(panel.hidden, true);
	assert.equal(actions, 2);
	toggleMobilePanel("volume", volume, panel);
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(panel.hidden, true);
	assert.equal(actions, 3);
	location.hostname = "www.youtube.com";
	dispatch("pointerdown");
	dispatch("pointercancel");
	dispatch("pointerup");
	assert.equal(dispatch("click"), false);
	dispatch("pointerdown");
	dispatch("pointerup");
	dispatch("pointerdown", new Control());
	assert.equal(timers.size, 0);
	assert.equal(classes.size, 0);
	dispatch("pointerdown");
	dispatch("pointerup");
	dispatch("pointermove", icon, "mouse");
	assert.equal(timers.size, 0);
	assert.equal(classes.size, 0);
	dispatch("pointerdown");
	dispatch("pointerup");
	document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Tab" }));
	assert.equal(timers.size, 0);
	assert.equal(classes.size, 0);
	assert.equal(dispatch("pointerdown", icon, "mouse"), false);
	assert.equal(dispatch("click", icon, "mouse"), false);

	// A narrow native group clips the expanded strip. Widening it must restore the controls immediately.
	const left = Object.assign(new Control(), { className: "ytp-left-controls" });
	let clipped = false;
	Object.assign(left.classList, {
		toggle: (name: string, active: boolean) => {
			assert.equal(name, "yttweak-tap-overflow");
			clipped = active;
		},
		remove: () => (clipped = false),
	});
	left.append(strip);
	let edge = 398;
	left.getBoundingClientRect = () => ({ left: 28, right: edge, width: edge - 28, height: 48, bottom: 600 });
	strip.getBoundingClientRect = () => ({ left: 78, right: 398, width: 320, height: 48, bottom: 600 });
	const observed = new Set<Control>();
	let resize!: () => void;
	Object.assign(globalThis, {
		ResizeObserver: class {
			constructor(callback: () => void) {
				resize = callback;
			}
			observe(element: Control) {
				observed.add(element);
			}
			disconnect() {
				observed.clear();
			}
		},
	});
	t.after(() => {
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	});
	dispatch("pointerdown");
	dispatch("pointerup");
	assert(observed.has(strip) && observed.has(left));
	for (edge of [398, 324, 610, 324]) {
		resize();
		assert.equal(clipped, edge < 398);
	}
	dispatch("pointerdown", new Control());
	assert.equal(observed.size, 0);
	assert.equal(clipped, false);
	assert.equal(classes.size, 0);
	strip.remove();

	strip.className = "yttweak-speed-buttons";
	document.body.hasAttribute = (name) => name === "yttweak-enable-speed-slider";
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(dispatch("pointerdown"), false);
	assert.equal(dispatch("pointerup"), false);
	assert.equal(dispatch("click"), true);
	assert.equal(actions, 3);
	assert.equal(classes.size, 0);

	// The touch slider yields an overflowing track to native horizontal scrolling.
	location.href = "https://m.youtube.com/watch?v=AAAAAAAAAAA";
	const track = { scrollWidth: 672, clientWidth: 362 };
	Object.assign(icon, {
		closest: (selector: string) =>
			selector.includes("yttweak-collapsed")
				? strip
				: selector.includes(".yttweak-speed-button-track")
					? track
					: selector === "button"
						? icon
						: null,
	});
	dispatch("pointerdown");
	dispatch("pointerup");
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(actions, 4);
	assert.equal(dispatch("click"), true);
	assert.equal(actions, 4);

	dispatch("pointerdown");
	dispatch("pointerup");
	strip.isConnected = false;
	timers.get(1)!();
	assert.equal(timers.size, 0);
	assert.equal(classes.size, 0);
	strip.isConnected = true;
	dispatch("pointerdown");
	dispatch("pointerup");
	assert.equal(timers.size, 1);
	binding.abort();
	assert.equal(timers.size, 0);
	assert.equal(getEventListeners(document, "pointerdown").length, 0);
	assert.equal(getEventListeners(document, "pointerup").length, 0);
});

test("only auto layout polls the bar and skips unchanged widths, including after late extension buttons", async (t) => {
	installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { watchPlayerControlLayout } = await import("../src/inject/util/playerControlCollapse");
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	config.config = { ...previous, "player.ui.functionButtons.collapseButtons": "auto", "player.ui.enableSpeedButtons": false };
	const controls = Object.assign(new Control(), { clientWidth: 800 });
	const right = Object.assign(new Control(), { className: "ytp-right-controls", offsetWidth: 240 });
	const binding = new AbortController();
	Object.assign(videoPlayer, { controls });
	t.after(() => {
		binding.abort();
		config.config = previous;
		videoPlayer.controls = null;
	});
	let tick: (() => void) | undefined;
	let delay = 0;
	Object.assign(window, {
		setTimeout(callback: () => void, ms: number) {
			tick = callback;
			delay = ms;
			return 1;
		},
		clearTimeout: () => (tick = undefined),
	});
	const refresh = t.mock.fn();
	watchPlayerControlLayout(binding.signal, refresh);
	assert.equal(delay, 300);
	tick!();
	assert.equal(delay, 1000);
	controls.append(right);
	tick!();
	for (let i = 0; i < 10; i++) tick!();
	assert.equal(refresh.mock.callCount(), 2);
	right.offsetWidth += 48;
	tick!();
	controls.clientWidth += 100;
	tick!();
	assert.equal(refresh.mock.callCount(), 4);
	Object.assign(document, { hidden: true });
	videoPlayer.requestLayout!();
	assert.equal(tick, undefined);
	Object.assign(document, { hidden: false });
	videoPlayer.requestLayout!();
	assert.equal(delay, 300);
	config.config["player.ui.functionButtons.collapseButtons"] = "never";
	videoPlayer.requestLayout!();
	assert.equal(tick, undefined);
	assert.equal(refresh.mock.callCount(), 5);
	config.config["player.ui.functionButtons.collapseButtons"] = "auto";
	videoPlayer.requestLayout!();
	assert.equal(delay, 300);
	binding.abort();
	assert.equal(tick, undefined);
	assert.equal(videoPlayer.requestLayout, undefined);
});

test("resizing adjacent controls measures both strips without expanding them or restarting transitions", async (t) => {
	installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { shouldCollapsePlayerControls } = await import("../src/inject/util/playerControlCollapse");
	const previous = config.config;
	config.config = { ...previous, "player.ui.collapseSpeedButtons": "auto", "player.ui.functionButtons.collapseButtons": "auto" };
	t.after(() => {
		config.config = previous;
		videoPlayer.controls = null;
	});
	const controls = new Control();
	const left = Object.assign(new Control(), { className: "ytp-left-controls" });
	const right = Object.assign(new Control(), { className: "ytp-right-controls" });
	const speed = Object.assign(new Control(), { className: "yttweak-speed-buttons" });
	const track = Object.assign(new Control(), { className: "yttweak-speed-button-track" });
	const functions = Object.assign(new Control(), { className: "yttweak-player-function-buttons" });
	const pitch = Object.assign(new Control(), { className: "yttweak-pitch-toggle" });
	pitch.getBoundingClientRect = () => ({ ...controls.getBoundingClientRect(), width: 40 });
	for (const strip of [speed, functions]) {
		Object.assign(strip, {
			marginLeft: "10px",
			marginRight: "0px",
			paddingLeft: "4px",
			paddingRight: "4px",
			getPropertyValue: (key: string) =>
				key === "--yttweak-button-width" ? (strip === speed ? "48px" : "42px") : strip === speed ? "4px" : "3px",
			classList: {
				add: () => assert.fail("live strip changed during measurement"),
				remove: () => assert.fail("live strip changed during measurement"),
			},
		});
	}
	track.append(new Control(), new Control(), Object.assign(new Control(), { hidden: true }));
	functions.append(new Control(), new Control());
	speed.append(track, pitch);
	left.append(functions);
	controls.append(left, speed, right);
	Object.assign(videoPlayer, { controls });
	// 500px bar minus 158px for speeds and pitch, and 105px for function buttons.
	for (const width of [200, 236, 237, 248, 236]) {
		right.getBoundingClientRect = () => ({ ...controls.getBoundingClientRect(), width });
		assert.equal(shouldCollapsePlayerControls("auto"), width >= 237);
	}
	config.config["player.ui.collapseSpeedButtons"] = "always";
	right.getBoundingClientRect = () => ({ ...controls.getBoundingClientRect(), width: 248 });
	assert.equal(shouldCollapsePlayerControls("auto"), false);
});

test("watch startup restores before buffering, survives a player move and never overwrites a manual choice", async (t) => {
	const id = "AAAAAAAAAAA";
	let embedded = false;
	let ad = false;
	const seekClasses = new Set<string>();
	let owner = id;
	const controls = new Control();
	const left = Object.assign(new Control(), { parentElement: controls });
	const video = Object.assign(
		installPage(t, "https://www.youtube.com/watch?v=" + id, (s) =>
			s === (embedded ? "ytd-player #movie_player" : "#player-api #movie_player") ? player : null,
		),
		{ readyState: 0, src: "blob:first", isConnected: true },
	);
	const player = Object.assign(new Control(), {
		classList: { contains: (name: string) => (ad && name === "ad-showing") || seekClasses.has(name) },
		querySelector: (s: string) => (s === ".video-stream" ? video : left),
		getVideoData: () => ({ video_id: id }),
		getPlaybackRate: () => video.playbackRate,
		getPlayerResponse: () => ({
			videoDetails: { videoId: owner },
			microformat: { playerMicroformatRenderer: { ownerProfileUrl: "http://www.youtube.com/@artist", category: "Games" } },
		}),
		setPlaybackRate(rate: number) {
			video.playbackRate = rate;
			player.dispatchEvent(new Event("onPlaybackRateChange"));
		},
	});
	class Observer {
		observe() {}
		disconnect() {}
	}
	Object.assign(globalThis, { MutationObserver: Observer, ResizeObserver: Observer });
	const { trackWatchPlayer } = await import("../src/inject/shared/watchPlayer");
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: speed, applyPlaybackSpeed } = await import("../src/inject/plugins/player-speedButton");
	const { default: config } = await import("../src/inject/config");
	const { default: memory } = await import("../src/inject/memory");
	const previous = config.config;
	config.config = {
		...previous,
		"player.ui.enableSpeedButtons": true,
		"player.ui.showPitchButton": false,
		"player.ui.collapseSpeedButtons": "always",
	};
	t.after(() => {
		config.config = previous;
		videoPlayer.player = videoPlayer.controls = videoPlayer.videoStream = null;
		Reflect.deleteProperty(globalThis, "MutationObserver");
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	});
	const reads = t.mock.method(memory, "get", async (channel: string): Promise<number | null> => (channel ? null : 1.5));
	const writes = t.mock.method(memory, "setMany", async () => true);
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const ready = t.mock.fn();
	const sync = trackWatchPlayer({ ...speed, probe: { videoSrcChange: ready } });
	await setImmediate();
	assert.equal(video.playbackRate, 1.5);
	assert.equal(controls.children.length, 1);
	embedded = true;
	for (let i = 0; i < 100; i++) {
		video.dispatchEvent(new Event("loadedmetadata"));
		sync();
	}
	assert.equal(ready.mock.callCount(), 0);
	assert.equal(reads.mock.callCount(), 2);
	video.playbackRate = 1;
	video.readyState = 3;
	video.dispatchEvent(new Event("canplay"));
	assert.equal(video.playbackRate, 1.5);
	assert.equal(ready.mock.callCount(), 1);
	assert.equal(controls.children.length, 1);
	assert.equal(reads.mock.callCount(), 2);

	video.readyState = 0;
	video.src = "blob:second";
	owner = "BBBBBBBBBBB";
	video.dispatchEvent(new Event("loadedmetadata"));
	owner = id;
	ad = true;
	video.dispatchEvent(new Event("loadedmetadata"));
	assert.equal(reads.mock.callCount(), 2);
	ad = false;
	video.dispatchEvent(new Event("loadedmetadata"));
	await applyPlaybackSpeed(2);
	await setImmediate();
	video.readyState = 3;
	sync();
	await setImmediate();
	assert.equal(video.playbackRate, 2);
	assert.equal(reads.mock.callCount(), 3);
	t.mock.timers.tick(250);
	assert.equal(writes.mock.callCount(), 0);
	assert.equal(getEventListeners(player, "onPlaybackRateChange").length, 1);

	config.config["player.ui.enableSpeedButtons"] = false;
	ad = true;
	player.setPlaybackRate(1);
	ad = false;
	t.mock.timers.tick(250);
	assert.equal(writes.mock.callCount(), 0);
	player.setPlaybackRate(1.05);
	player.setPlaybackRate(1.1);
	await Promise.resolve();
	t.mock.timers.tick(250);
	assert.equal(writes.mock.callCount(), 1);
	assert.deepEqual(writes.mock.calls[0].arguments[0], [
		{ channelId: "", key: "s", value: 1.1 },
		{ channelId: "@artist", key: "s", value: 1.1 },
	]);

	// Native mouse/Space holds emit both rate changes before updating the seek classes.
	player.setPlaybackRate(2);
	seekClasses.add("ytp-unified-seek-active");
	await Promise.resolve();
	t.mock.timers.tick(1000);
	assert.equal(writes.mock.callCount(), 1);
	player.setPlaybackRate(1.1);
	seekClasses.add("ytp-unified-seek-shrinking");
	await Promise.resolve();
	t.mock.timers.tick(250);
	assert.equal(writes.mock.callCount(), 1);
	player.setPlaybackRate(2);
	await Promise.resolve();
	t.mock.timers.tick(250);
	assert.deepEqual(writes.mock.calls[1].arguments[0], [
		{ channelId: "", key: "s", value: 2 },
		{ channelId: "@artist", key: "s", value: 2 },
	]);
	seekClasses.clear();

	// A late channel read must not change the next video, even when YouTube reuses the element.
	video.readyState = 1;
	const delayed = Promise.withResolvers<number>();
	reads.mock.mockImplementationOnce(() => delayed.promise);
	video.dispatchEvent(new Event("loadedmetadata"));
	location.search = "?v=CCCCCCCCCCC";
	delayed.resolve(1.75);
	await setImmediate();
	assert.equal(reads.mock.callCount(), 4);
	assert.equal(video.playbackRate, 2);

	// A reused player may reset to normal without emitting a rate event.
	location.search = "?v=" + id;
	video.src = "blob:third";
	video.readyState = 4;
	video.playbackRate = 1;
	config.config["player.settings.saveSpeed"] = false;
	sync();
	player.setPlaybackRate(2);
	await setImmediate();
	t.mock.timers.tick(250);
	assert.deepEqual(writes.mock.calls[2].arguments[0], [{ channelId: "@artist", key: "s", value: 2 }]);
});

test("Shorts waits for matching channel, category and quality, and respects manual speed", async (t) => {
	let id = "BBBBBBBBBBB";
	let owner = "A";
	let category = "Games";
	let levels: string[] = [];
	const qualities: string[] = [];
	const video = installPage(t, "https://www.youtube.com/shorts/" + id, (s) => (s === "ytd-shorts #shorts-player" ? player : null));
	const player = Object.assign(new Control(), {
		id: "shorts-player",
		getPlaybackRate: () => video.playbackRate,
		querySelector: () => video,
		getVideoData: () => ({ video_id: id }),
		getPlayerResponse: () => ({
			videoDetails: { videoId: owner.repeat(11), channelId: owner === "D" || owner === "G" ? "UC" + owner.repeat(22) : undefined },
			microformat:
				owner === "G"
					? undefined
					: { playerMicroformatRenderer: { ownerProfileUrl: "http://www.youtube.com/@" + owner, category } },
		}),
		getVolume: () => 50,
		setPlaybackRate(rate: number) {
			video.playbackRate = rate;
		},
		getAvailableQualityLevels: () => levels,
		setPlaybackQuality: (quality: string) => qualities.push(quality),
		setPlaybackQualityRange() {},
	});
	const { syncShorts } = await import("../src/inject/util/shorts");
	const { applyPlaybackSpeed } = await import("../src/inject/plugins/player-speedButton");
	const { default: config } = await import("../src/inject/config");
	const { default: memory } = await import("../src/inject/memory");
	const reads = t.mock.method(memory, "get", async () => 2);
	const writes = t.mock.method(memory, "setMany", async () => true);
	const previousConfig = config.config;
	config.config = {
		...previousConfig,
		"player.ui.enableSpeedButtons": true,
		"player.settings.keepMusicVideosAtNormalSpeed": true,
		"player.settings.lockQuality": true,
		"player.settings.saveSpeed": true,
		"player.settings.saveSpeedByChannel": true,
	};
	t.after(() => {
		config.config = previousConfig;
	});
	syncShorts(true);
	await setImmediate();
	assert.equal(reads.mock.callCount(), 0);
	await applyPlaybackSpeed(1.5, { persist: true });
	assert.deepEqual(writes.mock.calls[0].arguments[0], [{ channelId: "", key: "s", value: 1.5 }]);
	owner = "B";
	syncShorts(true);
	levels = ["hd1080"];
	syncShorts(true);
	await setImmediate();
	assert.equal(video.playbackRate, 1.5);
	assert.deepEqual(qualities, ["hd1080"]);
	id = "CCCCCCCCCCC";
	location.pathname = "/shorts/" + id;
	syncShorts(true);
	owner = "C";
	category = "";
	syncShorts(true);
	category = "Music";
	syncShorts(true);
	await setImmediate();
	assert.equal(video.playbackRate, 1);
	assert.equal(reads.mock.callCount(), 0);
	id = "DDDDDDDDDDD";
	location.pathname = "/shorts/" + id;
	owner = "D";
	category = "Games";
	syncShorts(true);
	await setImmediate();
	assert.equal(video.playbackRate, 2);
	assert.deepEqual(reads.mock.calls[0].arguments, ["UC" + "D".repeat(22), "s", "sync", "@D"]);

	// The next two Shorts reuse the same video element. E's slow read cannot override F.
	let resolveSpeed!: (value: number) => void;
	const delayed = new Promise<number>((resolve) => (resolveSpeed = resolve));
	reads.mock.mockImplementationOnce(() => delayed);
	id = "EEEEEEEEEEE";
	location.pathname = "/shorts/" + id;
	owner = "E";
	syncShorts(true);
	assert.deepEqual(reads.mock.calls[1].arguments, ["@E", "s", "sync", undefined]);
	id = "FFFFFFFFFFF";
	location.pathname = "/shorts/" + id;
	owner = "F";
	category = "Music";
	syncShorts(true);
	resolveSpeed(3);
	await setImmediate();
	assert.equal(video.playbackRate, 1);
	const { getWheelSpeed } = await import("../src/inject/shared/speed");
	const previous = config.config["player.ui.speedButtons"];
	const pitch = config.config["player.ui.showPitchButton"];
	config.config["player.ui.showPitchButton"] = false;
	config.config["player.ui.speedButtons"] = [0.5, 2];
	syncShorts(true);
	const rates = document.body.querySelector(".rates")!;
	assert.deepEqual(
		Array.from(rates.children, (button) => (button as HTMLButtonElement).value),
		["0.5", "2"],
	);
	assert.equal(getWheelSpeed(0.5, -1), 2);
	assert.equal(getWheelSpeed(2, 1), 0.5);
	config.config["player.ui.speedButtons"] = [];
	syncShorts(true);
	assert.equal(rates.children.length, 0);
	config.config["player.ui.speedButtons"] = previous;
	config.config["player.ui.showPitchButton"] = pitch;
	// A stable channel ID alone is sufficient. Do not wait for the 20th poll.
	const { shortsPlayer } = await import("../src/inject/shared/player");
	config.config["player.settings.keepMusicVideosAtNormalSpeed"] = false;
	owner = "G";
	id = owner.repeat(11);
	location.pathname = "/shorts/" + id;
	syncShorts(true);
	await setImmediate();
	assert.equal(shortsPlayer.pending?.attempts, 1);
	assert.equal(shortsPlayer.pending?.subtitles, false);
	assert.equal(shortsPlayer.pending?.speed, false);
	assert.equal(video.playbackRate, 2);
	assert.deepEqual(reads.mock.calls.at(-1)?.arguments, ["UC" + "G".repeat(22), "s", "sync", undefined]);
	syncShorts(false);
	assert.equal(getEventListeners(player, "onPlaybackRateChange").length, 0);
});

test("Music keeps a single wheel handler across narrow and wide layouts and replaces it with the bar", async (t) => {
	const right = Object.assign(new Control(), { display: "flex" });
	const middle = new Control();
	const expanded = new Control();
	let bar = Object.assign(new Control(), {
		visibility: "visible",
		querySelector: (selector: string) => (selector === ".right-controls" ? right : middle),
	});
	const video = installPage(t, "https://music.youtube.com/watch?v=AAAAAAAAAAA", (s) =>
		s === "#movie_player" ? player : s.includes("ytmusic-player-controls") ? expanded : bar,
	);
	const player = Object.assign(new Control(), { querySelector: () => video, getVolume: () => 50 });
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	config.config = { ...previous, "music.speed": true, "music.wheel": true };
	t.after(() => {
		config.config = previous;
	});
	const { syncMusicPlayer } = await import("../src/inject/util/musicPlayer");
	syncMusicPlayer();
	const controls = right.firstChild;
	right.display = "none";
	syncMusicPlayer();
	assert.equal(controls, middle.firstChild);
	assert.equal(getEventListeners(bar, "wheel").length, 1);
	assert.equal(getEventListeners(right, "wheel").length, 0);
	const target = Object.assign(new Control(), { closest: (selector: string) => (selector.includes(".speed") ? controls : null) });
	const wheel = getEventListeners(controls, "wheel")[0];
	wheel({ target, deltaY: -1, preventDefault() {}, stopImmediatePropagation() {} });
	assert.equal(video.playbackRate, 1.5);
	bar.visibility = "hidden";
	syncMusicPlayer();
	assert.equal(controls, expanded.firstChild);
	assert.equal(getEventListeners(controls, "wheel").length, 1);
	assert.equal(video.playbackRate, 1.5);
	bar.visibility = "visible";
	syncMusicPlayer();
	assert.equal(controls, middle.firstChild);
	right.display = "flex";
	syncMusicPlayer();
	assert.equal(controls, right.firstChild);
	wheel({ target, deltaY: 1, preventDefault() {}, stopImmediatePropagation() {} });
	assert.equal(video.playbackRate, 1);
	const old = bar;
	bar = Object.assign(new Control(), { querySelector: old.querySelector, visibility: "visible" });
	syncMusicPlayer();
	assert.equal(getEventListeners(old, "wheel").length, 0);
	assert.equal(getEventListeners(controls, "wheel").length, 0);
	assert.equal(getEventListeners(bar, "wheel").length, 1);
});

test("Music polling adds late captions once without resending the same player response", async (t) => {
	const id = "AAAAAAAAAAA";
	const video: Record<string, unknown> = { videoDetails: { videoId: id } };
	const player = Object.assign(new Control(), { getVideoData: () => ({ video_id: id }), getPlayerResponse: () => video });
	installPage(t, "https://music.youtube.com/watch?v=" + id, () => player);
	const { default: wire } = await import("../src/inject/wirelessRedstone");
	const { initMusicInsights } = await import("../src/inject/util/musicInsights");
	initMusicInsights();
	const read = (previous: object) => new Promise<Record<string, unknown>>((resolve) => wire.handlers.getInsightsData(previous, resolve));
	assert.equal((await read({})).video, video);
	const captions = { playerCaptionsTracklistRenderer: { captionTracks: [{ languageCode: "en" }] } };
	video.captions = captions;
	const result = await read({ videoId: id, needCaptions: true });
	assert.equal(result.captions, captions);
	assert.equal(result.video, undefined);
	assert.equal((await read({ videoId: id, needCaptions: false })).captions, undefined);
	assert.equal((await read({ videoId: "BBBBBBBBBBB", needCaptions: true })).video, video);
});

test("widgets gate music independently and ignore stale categories on reused players", async (t) => {
	const video = installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	Object.assign(window, { top: window });
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { createWidget, widgetStates } = await import("../src/inject/shared/widget");
	const { updatePlugins } = await import("../src/inject/shared/plugins");
	const { metadata } = await import("../src/inject/shared/player");
	const oldMetadata = metadata.video;
	metadata.video = null;
	const previous = { ...videoPlayer };
	const settings = config.config;
	config.config = { ...settings, "other.widgets.club": true, "other.widgets.club.musicOnly": true };
	let id = "AAAAAAAAAAA";
	let category = "";
	const player = {
		getVideoData: () => ({ video_id: id }),
		getPlayerResponse: () => ({ videoDetails: { videoId: id }, microformat: { playerMicroformatRenderer: { category } } }),
	};
	Object.assign(videoPlayer, { player, videoStream: Object.assign(video, { isConnected: true }) });
	const active = new Set<string>();
	const widgets = (["other.widgets.club", "other.widgets.metronome"] as const).map((key) =>
		createWidget(
			key,
			() => active.add(key),
			() => active.delete(key),
		),
	);
	t.after(() => {
		for (const widget of widgets) widget.disable();
		metadata.video = oldMetadata;
		config.config = settings;
		Object.assign(videoPlayer, previous);
	});
	for (const widget of widgets) widget.enable();
	assert.deepEqual([...active], ["other.widgets.metronome"]);
	category = "音乐";
	video.dispatchEvent(new Event("timeupdate"));
	assert.equal(active.size, 2);
	assert.equal(getEventListeners(video, "timeupdate").length, 0);
	location.href = "https://www.youtube.com/watch?v=BBBBBBBBBBB";
	document.dispatchEvent(new Event("yt-navigate-finish"));
	assert.deepEqual([...active], ["other.widgets.metronome"]);
	id = "BBBBBBBBBBB";
	category = "Gaming";
	document.dispatchEvent(new Event("yt-page-data-updated"));
	assert.equal(getEventListeners(video, "timeupdate").length, 0);
	assert.deepEqual([...active], ["other.widgets.metronome"]);
	const state = widgetStates.get("other.widgets.club")!;
	assert.equal(state.active, false);
	state.override = id;
	state.sync();
	assert.equal(state.active, true);
	assert.equal(active.size, 2);
	id = "CCCCCCCCCCC";
	location.href = "https://www.youtube.com/watch?v=" + id;
	document.dispatchEvent(new Event("yt-navigate-finish"));
	assert.equal(state.active, false);
	assert.equal(state.override, "");
	const before = config.config;
	config.config = { ...before, "other.widgets.club.musicOnly": false };
	updatePlugins({ "other.widgets.club": widgets[0] }, before, config.config);
	assert.equal(active.size, 2);
});

test("metronome loads only on watch pages and cancels late scripts", async (t) => {
	const video = installPage(t, "https://www.youtube.com/", () => null);
	Object.assign(window, { top: window });
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: wire } = await import("../src/inject/wirelessRedstone");
	const { default: plugins } = await import("../src/inject/plugins/other-metronome");
	const widget = plugins["other.widgets.metronome"];
	const previous = { ...videoPlayer };
	Object.assign(videoPlayer, { player: new Control(), videoStream: Object.assign(video, { isConnected: true }) });
	t.after(() => {
		widget.disable();
		Object.assign(videoPlayer, previous);
	});
	const requests: (string | null)[] = [];
	t.mock.method(wire, "send", (action: string, request: string | null) => {
		assert.equal(action, "loadMetronome");
		requests.push(request);
	});
	const player = new AbortController();
	widget.initPlayer(player.signal);
	widget.videoSrcChange();
	widget.enable();
	location.href = "https://www.youtube.com/shorts/AAAAAAAAAAA";
	document.dispatchEvent(new Event("yt-navigate-finish"));
	assert.equal(requests.length, 0);
	location.href = "https://www.youtube.com/watch?v=AAAAAAAAAAA";
	document.dispatchEvent(new Event("yt-navigate-finish"));
	widget.videoSrcChange();
	assert.equal(requests.length, 1);
	const stale = "yttweak-metronome-" + requests[0];
	assert.equal(getEventListeners(document, stale).length, 1);
	widget.disable();
	assert.equal(requests[1], null);
	assert.equal(getEventListeners(document, stale).length, 0);
	assert.equal(getEventListeners(player.signal, "abort").length, 0);
	widget.enable();
	assert.notEqual(requests[2], requests[0]);
	player.abort();
	assert.equal(requests[3], null);
	assert.equal(getEventListeners(document, "yttweak-metronome-" + requests[2]).length, 0);
	widget.disable();
	assert.equal(getEventListeners(document, "yt-navigate-finish").length, 0);
});

test("metronome retries once per video, ignores stale responses and cancels backoff on teardown", async (t) => {
	const video = installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const timers = new Map<number, () => void>();
	Object.assign(window, {
		top: window,
		setTimeout(callback: () => void, delay: number) {
			assert.equal(timers.size, 0);
			timers.set(delay, callback);
			return delay;
		},
		clearTimeout: (id: number) => timers.delete(id),
	});
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: wire } = await import("../src/inject/wirelessRedstone");
	const { default: plugins } = await import("../src/inject/plugins/other-metronome");
	const widget = plugins["other.widgets.metronome"];
	const previous = { ...videoPlayer };
	Object.assign(videoPlayer, { player: new Control(), videoStream: Object.assign(video, { isConnected: true }) });
	t.after(() => {
		widget.disable();
		Object.assign(videoPlayer, previous);
	});
	const requests: string[] = [];
	t.mock.method(wire, "send", (_: string, id: string | null) => {
		if (id) requests.push("yttweak-metronome-" + id);
	});
	const player = new AbortController();
	widget.initPlayer(player.signal);
	widget.enable();
	timers.get(10000)!();
	assert.equal(getEventListeners(document, requests[0]).length, 0);
	widget.videoSrcChange();
	assert.equal(requests.length, 1);
	timers.get(1000)!();
	assert.equal(requests.length, 2);
	document.dispatchEvent(new Event(requests[0]));
	assert.ok(timers.has(10000));
	document.dispatchEvent(new Event(requests[1]));
	widget.videoSrcChange();
	widget.initPlayer(player.signal);
	assert.equal(requests.length, 2);
	assert.equal(timers.size, 0);
	assert.equal(document.body.children.length, 1);
	document.body.children[0].children[1].dispatchEvent(new Event("click"));
	assert.equal(document.body.children.length, 0);
	assert.equal(requests.length, 3);
	document.dispatchEvent(new Event(requests[2]));
	assert.ok(timers.has(1000));
	widget.disable();
	assert.equal(timers.size, 0);
	widget.enable();
	document.dispatchEvent(new Event(requests[3]));
	assert.ok(timers.has(1000));
	location.href = "https://www.youtube.com/";
	document.dispatchEvent(new Event("yt-navigate-finish"));
	assert.equal(timers.size, 0);
	location.href = "https://www.youtube.com/watch?v=BBBBBBBBBBB";
	document.dispatchEvent(new Event("yt-navigate-finish"));
	document.dispatchEvent(new Event(requests[4]));
	assert.ok(timers.has(1000));
	player.abort();
	assert.equal(timers.size, 0);
});

class TestAudioContext {
	static created = 0;
	currentTime = 0;
	sources = new WeakSet();
	createMediaElementSource(video: object) {
		if (this.sources.has(video)) throw new Error("source already bound");
		this.sources.add(video);
		TestAudioContext.created++;
		return { connect() {}, disconnect() {} };
	}
	createGain() {
		return {
			context: this,
			connect() {},
			disconnect() {},
			gain: {
				value: 1,
				setValueAtTime(value: number) {
					this.value = value;
				},
				setTargetAtTime(value: number) {
					this.value = value;
				},
			},
		};
	}
}

test("audio gain resets when switching elements, cached players reuse their source", async (t) => {
	const a = installPage(t, "https://www.youtube.com/", () => null);
	const b = new Control();
	const before = TestAudioContext.created;
	Object.assign(window, { AudioContext: TestAudioContext });
	const { ensureAudioChain, releaseAudioChain, getAudioChain } = await import("../src/inject/shared/audio");
	const first = await ensureAudioChain(Object.assign(a, { isConnected: true }) as unknown as HTMLVideoElement);
	assert.ok(first);
	first.gain.gain.value = 3;
	assert.equal(getAudioChain(first.video), first);
	assert.ok(getAudioChain(b as unknown as HTMLVideoElement));
	assert.equal(first.gain.gain.value, 3);
	await ensureAudioChain(Object.assign(b, { isConnected: true }) as unknown as HTMLVideoElement);
	assert.equal(first.gain.gain.value, 1);
	assert.equal(await ensureAudioChain(first.video), first);
	Object.assign(first.video, { isConnected: false });
	await ensureAudioChain(b as unknown as HTMLVideoElement);
	Object.assign(first.video, { isConnected: true });
	assert.equal(await ensureAudioChain(first.video), first);
	assert.equal(TestAudioContext.created - before, 2);
	releaseAudioChain();
});

test("Music uses the shared preset, keeps live changes local and remembers gain only when requested", async (t) => {
	const host = Object.assign(new Control(), { display: "flex" });
	const bar = Object.assign(new Control(), { querySelector: () => host, visibility: "visible" });
	const video = installPage(t, "https://music.youtube.com/", (selector) => (selector === "#movie_player" ? player : bar));
	const player = Object.assign(new Control(), { querySelector: () => video, getVolume: () => 50 });
	Object.assign(window, { AudioContext: TestAudioContext });
	Object.assign(video, { isConnected: true });
	const stored = new Map<string, string>();
	Object.assign(localStorage, {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => stored.set(key, value),
		removeItem: (key: string) => stored.delete(key),
	});
	const { default: config } = await import("../src/inject/config");
	const { syncMusicPlayer, getMusicBooster } = await import("../src/inject/util/musicPlayer");
	const { getAudioChain, releaseAudioChain } = await import("../src/inject/shared/audio");
	const original = config.config;
	t.after(() => {
		config.config = original;
		releaseAudioChain();
	});
	config.config = {
		...original,
		"music.gain": true,
		"player.settings.allowVolumeReduction": true,
		"player.settings.volumeBoosterMultiplier": 0.5,
	};
	function sync() {
		syncMusicPlayer();
		Object.assign(host.firstChild, { isConnected: true });
		return getMusicBooster();
	}
	const adjust = sync()!;
	assert.equal(adjust("toggle"), 0.5);
	await setImmediate();
	const gain = getAudioChain(video as unknown as HTMLVideoElement)!.gain.gain;
	assert.equal(gain.value, 0.5);
	assert.equal(adjust(1), 0.75);
	assert.equal(adjust("toggle"), 1);
	assert.equal(adjust("toggle"), 0.5);
	assert.equal(adjust(-1), 0.25);
	assert.equal(stored.has("YTTweak-Music-gain"), false);
	assert.equal(config.get("player.settings.volumeBoosterMultiplier"), 0.5);
	video.dispatchEvent(new Event("loadedmetadata"));
	assert.equal(gain.value, 1);

	config.config["music.saveGain"] = true;
	stored.set("YTTweak-Music-gain", "1.75");
	config.config["music.gain"] = false;
	assert.equal(sync(), undefined);
	config.config["music.gain"] = true;
	const remembered = sync()!;
	assert.equal(host.querySelector(".gain")?.dataset.value, "1.75×");
	await setImmediate();
	assert.equal(gain.value, 1.75);
	assert.equal(remembered(1), 2);
	video.dispatchEvent(new Event("loadedmetadata"));
	assert.equal(gain.value, 2);
	assert.equal(remembered("toggle"), 1);
	assert.equal(remembered("toggle"), 2);
	assert.equal(remembered("reset"), 0.5);
	assert.equal(stored.get("YTTweak-Music-gain"), "0.5");
	config.config["player.settings.allowVolumeReduction"] = false;
	config.config["player.settings.volumeBoosterMultiplier"] = 1.25;
	const limited = sync()!;
	assert.equal(gain.value, 1);
	assert.equal(limited("toggle"), 1.25);
	await setImmediate();
	assert.equal(gain.value, 1.25);
});

test("watch Insights ignores stale player and caption data across a route change", async (t) => {
	const id = "AAAAAAAAAAA";
	installPage(t, "https://www.youtube.com/watch?v=" + id, () => null);
	const { initWatchInsights } = await import("../src/inject/util/watchInsights");
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: wire } = await import("../src/inject/wirelessRedstone");
	const video = { videoDetails: { videoId: id }, captions: { tracks: [] } };
	videoPlayer.player = Object.assign(new Control(), { getPlayerResponse: () => video }) as unknown as typeof videoPlayer.player;
	initWatchInsights();
	const read = (name: string) => new Promise<any>((resolve) => wire.handlers[name](null, resolve));
	assert.equal((await read("getInsightsData")).video, video);
	assert.equal(await read("getInsightsCaptions"), video.captions);
	location.search = "?v=BBBBBBBBBBB";
	assert.equal((await read("getInsightsData")).video, null);
	assert.equal(await read("getInsightsCaptions"), null);
	videoPlayer.player = null;
});

test("scroll mini-player restores watch layout on return but preserves YouTube's native mini-player size", async (t) => {
	const video = installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { rememberCaptionLayout, clearCaptionTranslations } = await import("../src/inject/util/captionTranslation");
	t.after(clearCaptionTranslations);
	const player = Object.assign(new Control(), {
		toggleAttribute: t.mock.fn(),
		focus() {},
		getBoundingClientRect: () => ({ width: 800, height: 450, bottom: 500 - window.scrollY }),
	});
	const layout = new Map<string, string>();
	Object.assign(player.style, {
		getPropertyPriority: () => "",
		getPropertyValue: (key: string) => layout.get(key) ?? "",
		setProperty: (key: string, value: string) => layout.set(key, value),
		removeProperty: (key: string) => layout.delete(key),
	});
	const media = Object.assign(new Control(), { className: "html5-main-video" });
	const sizes = new Map([
		["width", "1337px"],
		["height", "752px"],
	]);
	Object.assign(media.style, {
		getPropertyPriority: () => "",
		getPropertyValue: (key: string) => sizes.get(key) ?? "",
		setProperty: (key: string, value: string) => sizes.set(key, value),
	});
	player.append(media);
	Object.assign(document, {
		documentElement: { clientWidth: 1200, clientHeight: 800 },
		createElementNS: () => new Control(),
		elementFromPoint: () => null,
	});
	Object.assign(globalThis, {
		HTMLElement: Control,
		MutationObserver: class {
			disconnect() {}
		},
	});
	const frames: FrameRequestCallback[] = [];
	Object.assign(window, {
		scrollY: 1000,
		scrollX: 0,
		requestAnimationFrame: (frame: FrameRequestCallback) => frames.push(frame),
		scrollTo: (options: ScrollToOptions | number, y: number) =>
			Object.assign(window, { scrollY: typeof options === "number" ? y : options.top }),
	});
	document.body.appendChild(player as unknown as HTMLElement);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { default: plugins } = await import("../src/inject/plugins/player-miniPlayer");
	const { i18n, applyMessages } = await import("../src/inject/i18n");
	const { close_floating_player, mini_player_return } = i18n;
	t.after(() => applyMessages({ close_floating_player, mini_player_return }));
	applyMessages({ close_floating_player: "Fermer", mini_player_return: "Retour" });
	const plugin = plugins["player.miniPlayer.enable"];
	const original = config.config;
	t.after(() => {
		Reflect.deleteProperty(globalThis, "HTMLElement");
		Reflect.deleteProperty(globalThis, "MutationObserver");
		config.config = original;
		videoPlayer.player = videoPlayer.videoStream = null;
	});
	Object.assign(videoPlayer, { player, videoStream: video });
	config.config = { ...original, "player.miniPlayer.enable": true };
	const flush = () => {
		while (frames.length) frames.shift()!(0);
	};
	const toggle = (show: boolean) => {
		const previous = config.config;
		config.config = { ...previous, "player.miniPlayer.showReturnButton": show };
		plugin.configUpdate!(previous, config.config);
	};
	const button = (action: string) =>
		player.children.find((child) => child.className.split(" ").includes("yttweak-mini-player-" + action));
	plugin.initPlayer!(new AbortController().signal);
	flush();
	assert.equal(button("close")?.title, "Fermer");
	assert.equal(button("return")?.title, "Retour");
	assert.equal(layout.get("--yttweak-mini-player-source-height"), "450px");
	assert.equal(layout.get("--yttweak-mini-player-caption-scale"), "0.6");
	toggle(false);
	assert.ok(button("close"));
	assert.equal(button("return"), undefined);
	toggle(true);
	sizes.set("width", "480px");
	const click = new Event("click", { cancelable: true });
	button("return")!.dispatchEvent(click);
	flush();
	assert.equal(sizes.get("width"), "1337px");
	assert.equal(layout.size, 0);
	assert.equal(click.defaultPrevented, true);
	assert.equal(window.scrollY, 0);
	const caption = Object.assign(new Control(), { className: "ytp-caption-segment", fontSize: "6px" });
	player.append(caption);
	rememberCaptionLayout(new URL("/api/timedtext?v=AAAAAAAAAAA", location.href), {
		events: [{ tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: "A", pPenId: 1 }] }],
	});
	Object.assign(window, { scrollY: 1000 });
	window.dispatchEvent(new Event("scroll"));
	flush();
	assert.equal(layout.get("--yttweak-mini-player-caption-scale"), "1");
	assert.deepEqual(player.toggleAttribute.mock.calls.at(-1)?.arguments, ["data-yttweak-mini-player-caption-minimum", false]);
	caption.fontSize = "12px";
	config.config = { ...config.config, "player.miniPlayer.size": "320x180" };
	window.dispatchEvent(new Event("resize"));
	flush();
	assert.equal(layout.get("--yttweak-mini-player-caption-scale"), String(8 / 12));
	caption.fontSize = "6px";
	button("return")!.dispatchEvent(new Event("click"));
	assert.equal(window.scrollY, 0);
	flush();
	clearCaptionTranslations();
	Object.assign(window, { scrollY: 1000 });
	window.dispatchEvent(new Event("scroll"));
	flush();
	assert.equal(layout.get("--yttweak-mini-player-caption-scale"), String(14 / 6));
	assert.deepEqual(player.toggleAttribute.mock.calls.at(-1)?.arguments, ["data-yttweak-mini-player-caption-minimum", true]);
	window.location.href = "https://www.youtube.com/";
	document.dispatchEvent(new Event("yt-navigate-start"));
	Object.assign(player.classList, { contains: (name: string) => name === "ytp-player-minimized" });
	sizes.set("width", "400px");
	sizes.set("height", "225px");
	window.dispatchEvent(new Event("scroll"));
	flush();
	assert.equal(sizes.get("width"), "400px");
	assert.equal(sizes.get("height"), "225px");
	assert.equal(layout.size, 0);
});

test("the below-player bar reuses buttons and restores the native toolbar in fullscreen and on disable", async (t) => {
	const binding = new AbortController();
	t.after(() => binding.abort());
	const primary = new Control();
	const watch = new Control();
	const attach = t.mock.method(watch.classList, "add");
	const detach = t.mock.method(watch.classList, "remove");
	const below = { before: (bar: Control) => primary.append(bar), closest: () => watch };
	installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", (selector) => (selector.endsWith("#below") ? below : null));
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { default: plugins } = await import("../src/inject/plugins/player-buttonBar");
	const { shouldCollapsePlayerControls } = await import("../src/inject/util/playerControlCollapse");
	const plugin = plugins["player.ui.buttonsBelowPlayer"];
	const previous = config.config;
	const left = Object.assign(new Control(), { className: "ytp-left-controls" });
	const controls = new Control();
	controls.append(left);
	Object.assign(videoPlayer, { controls, player: controls });
	t.after(() => {
		config.config = previous;
		videoPlayer.player = videoPlayer.controls = null;
		Reflect.deleteProperty(globalThis, "MutationObserver");
	});
	Object.assign(globalThis, {
		MutationObserver: class {
			observe() {}
			disconnect() {}
		},
	});
	config.config = { ...previous, "player.ui.buttonsBelowPlayer": true };
	plugin.initPlayer(binding.signal);
	const buttons = primary.firstChild.querySelector(".yttweak-player-function-buttons");
	assert.ok(buttons);
	assert.deepEqual(attach.mock.calls[0].arguments, ["yttweak-has-button-bar"]);
	Object.assign(globalThis, { MouseEvent: Event });
	t.after(() => {
		Reflect.deleteProperty(globalThis, "MouseEvent");
	});
	const wake = t.mock.fn();
	controls.addEventListener("mousemove", wake);
	const { touchPlayer } = await import("../src/inject/util/helper");
	assert.equal(touchPlayer(), true);
	assert.equal(wake.mock.callCount(), 1);
	assert.equal(shouldCollapsePlayerControls("always"), false);
	Object.assign(document, { fullscreenElement: controls });
	document.dispatchEvent(new Event("fullscreenchange"));
	assert.equal(primary.children.length, 0);
	assert.deepEqual(detach.mock.calls[0].arguments, ["yttweak-has-button-bar"]);
	assert.equal(left.firstChild, buttons);
	assert.equal(shouldCollapsePlayerControls("always"), true);
	Object.assign(document, { fullscreenElement: null });
	document.dispatchEvent(new Event("fullscreenchange"));
	assert.equal(primary.firstChild.firstChild, buttons);
	assert.equal(attach.mock.callCount(), 2);
	config.config["player.ui.buttonsBelowPlayer"] = false;
	plugin.disable();
	assert.equal(detach.mock.callCount(), 2);
	assert.equal(left.firstChild, buttons);
	assert.equal(primary.children.length, 0);
});

test("a pull-down on a speed button neither selects it nor drags the slider", async (t) => {
	const video = installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	// The slider installs document handlers once per page.
	const { default: plugins } = await import(new URL("../src/inject/plugins/player-speedButton.ts?touch", import.meta.url).href);
	const previous = config.config;
	const binding = new AbortController();
	const bar = new Control();
	Object.assign(videoPlayer, { buttonBar: bar, videoStream: video, player: Object.assign(new Control(), { setPlaybackRate() {} }) });
	t.after(() => {
		binding.abort();
		config.config = previous;
		videoPlayer.player = videoPlayer.videoStream = videoPlayer.buttonBar = null;
	});
	config.config = {
		...previous,
		"player.ui.enableSpeedButtons": true,
		"player.ui.enableSpeedSlider": true,
		"player.ui.showPitchButton": false,
		"player.ui.speedButtons": [1, 2],
		"player.settings.saveSpeed": false,
		"player.settings.saveSpeedByChannel": false,
	};
	plugins["player.ui.enableSpeedButtons"].initPlayer(binding.signal);
	const strip = bar.querySelector(".yttweak-speed-buttons")!;
	const button = Object.assign(new Control(), {
		closest: (selector: string) => (selector === ".yttweak-speed-button" ? button : null),
		getAttribute: () => "2",
	});
	function touch(type: string, clientX: number, clientY: number) {
		const event = Object.assign(new Event(type, { cancelable: true }), {
			pointerType: "touch",
			isPrimary: true,
			button: 0,
			pointerId: 1,
			clientX,
			clientY,
		});
		Object.defineProperty(event, "target", { value: button });
		for (const listener of getEventListeners(type === "pointerdown" ? strip : document, type)) listener(event);
		return event.defaultPrevented;
	}
	touch("pointerdown", 400, 300);
	assert.equal(touch("pointermove", 404, 304), false);
	assert.equal(touch("pointermove", 412, 345), false);
	assert.equal(touch("pointermove", 620, 480), false);
	assert.equal(touch("pointerup", 620, 480), false);
	assert.equal(video.playbackRate, 1);
	touch("pointerdown", 400, 300);
	assert.equal(touch("pointermove", 450, 303), true);
	touch("pointerup", 450, 303);
	assert.equal(video.playbackRate, 1.5);
	touch("pointerdown", 400, 300);
	touch("pointerup", 400, 300);
	assert.equal(video.playbackRate, 2);
});

test("mobile reserves one row before player binding only for controls that can be displayed", async (t) => {
	installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { default: plugins } = await import("../src/inject/plugins/player-buttonBar");
	const { default: config } = await import("../src/inject/config");
	const { default: defaults } = await import("../src/defaultConfig");
	const previous = config.config;
	const plugin = plugins["player.ui.buttonsBelowPlayer"];
	const classes = t.mock.method(document.body.classList, "toggle");
	Object.assign(globalThis, { CSS: { supports: () => true } });
	t.after(() => {
		config.config = previous;
		Reflect.deleteProperty(globalThis, "CSS");
	});
	config.config = { ...defaults, "mobile.volume": false, "player.ui.enableVolumeBooster": true };
	await plugin.setup();
	assert.deepEqual(classes.mock.calls.at(-1)?.arguments, ["yttweak-mobile-bar", false]);
	const locked = t.mock.method(Control.prototype, "matches", (selector: string) => selector === ":volume-locked");
	config.config = { ...defaults, "mobile.volume": true };
	await plugin.setup();
	assert.deepEqual(classes.mock.calls.at(-1)?.arguments, ["yttweak-mobile-bar", false]);
	locked.mock.mockImplementation(() => false);
	await plugin.setup();
	assert.deepEqual(classes.mock.calls.at(-1)?.arguments, ["yttweak-mobile-bar", true]);
	config.config = { ...defaults, "mobile.volume": false, "player.ui.functionButtons.enableMirrorButton": true };
	await plugin.setup();
	assert.deepEqual(classes.mock.calls.at(-1)?.arguments, ["yttweak-mobile-bar", true]);
});

test("mobile uses the shared below-player toolbar even with the desktop option off and no native controls", async (t) => {
	let target: (Control & { prepend: (bar: Control) => void }) | undefined;
	const video = installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", (selector) =>
		selector === "ytm-watch .watch-below-the-player" ? target : null,
	);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: plugins } = await import("../src/inject/plugins/player-buttonBar");
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	const binding = new AbortController();
	let resize: (entries: { contentRect: { height: number; width: number } }[]) => void;
	const layoutChanged = () => document.dispatchEvent(new Event("yttweak-in-page-fullscreen-change"));
	const disconnect = t.mock.fn();
	Object.assign(globalThis, {
		MutationObserver: class {
			observe() {}
			disconnect() {}
		},
		ResizeObserver: class {
			constructor(callback: typeof resize) {
				resize = callback;
			}
			observe() {}
			disconnect = disconnect;
		},
	});
	t.after(() => {
		binding.abort();
		config.config = previous;
		videoPlayer.player = null;
		Reflect.deleteProperty(globalThis, "ResizeObserver");
		Reflect.deleteProperty(globalThis, "MutationObserver");
	});
	const { speedOptions } = await import("../src/defaultConfig");
	config.config = {
		...previous,
		"player.ui.buttonsBelowPlayer": false,
		"player.ui.enableSpeedButtons": true,
		"player.ui.speedButtons": [...speedOptions],
	};
	Object.assign(videoPlayer, { controls: null, player: new Control() });
	const plugin = plugins["player.ui.buttonsBelowPlayer"];
	plugin.initPlayer(binding.signal);
	const bar = videoPlayer.buttonBar;
	assert.equal(bar?.id, "yttweak-button-bar");
	assert.ok(bar?.querySelector(".yttweak-player-function-buttons"));
	assert.equal(bar?.querySelector<HTMLButtonElement>(".yttweak-mobile-speed-toggle")?.hidden, false);
	const { getButtonTrackWidth } = await import("../src/inject/util/playerControlCollapse");
	assert.equal(getButtonTrackWidth(bar!, "auto", { getPropertyValue: () => "" } as unknown as CSSStyleDeclaration), 0);
	target = Object.assign(new Control(), {
		prepend(this: Control, bar: Control) {
			this.append(bar);
		},
	});
	plugin.initWatchMetadata();
	plugin.videoSrcChange();
	plugin.disable();
	assert.equal(target.children.length, 1);
	assert.equal(target.firstChild, bar);
	assert.equal(videoPlayer.player?.querySelector(".yttweak-player-function-buttons"), undefined);
	document.body.classList.contains = (name) => name === "yttweak-player-in-page-fullscreen";
	layoutChanged();
	assert.equal(document.body.firstChild, bar);
	assert.equal(target.children.length, 0);
	document.body.classList.contains = () => false;
	layoutChanged();
	assert.equal(target.firstChild, bar);
	assert.equal(document.body.children.length, 0);
	const reserve = t.mock.method(document.body.style, "setProperty");
	const clearHeight = t.mock.method(document.body.style, "removeProperty");
	resize!([{ contentRect: { height: 100, width: 410 } }]);
	assert.equal(reserve.mock.callCount(), 0);
	document.body.classList.contains = (name) => name === "yttweak-player-in-page-fullscreen";
	layoutChanged();
	resize!([{ contentRect: { height: 0, width: 410 } }]);
	document.body.classList.contains = () => false;
	layoutChanged();
	assert.deepEqual(clearHeight.mock.calls.at(-1)?.arguments, ["--yttweak-mobile-bar-height"]);
	assert.deepEqual(
		reserve.mock.calls.map((call) => call.arguments),
		[
			["--yttweak-mobile-bar-height", "100px"],
			["--yttweak-mobile-bar-height", "0px"],
		],
	);
	await t.test("only the speed icon stays in the first row until all enabled controls fit", (t) => {
		const toolbar = Object.assign(bar as unknown as Control, {
			paddingLeft: "8px",
			paddingRight: "8px",
			columnGap: "6px",
			clientWidth: 426,
		});
		const icon = bar!.querySelector<HTMLButtonElement>(".yttweak-mobile-speed-toggle")!;
		const functions = toolbar.querySelector(".yttweak-player-function-buttons")!;
		const speeds = toolbar.querySelector(".yttweak-speed-buttons") ?? new Control();
		const track = Object.assign(new Control(), { className: "yttweak-speed-button-track" });
		const pitch = Object.assign(new Control(), { className: "yttweak-pitch-toggle", width: "40px" });
		pitch.getBoundingClientRect = () => ({ ...toolbar.getBoundingClientRect(), width: 0 });
		const fullscreen = Object.assign(new Control(), { className: "yttweak-in-page-fullscreen-button", offsetWidth: 42 });
		const enabled = t.mock.method(document.body, "hasAttribute", (name: string) => name === "yttweak-enable-speed-button");
		for (const group of [functions, speeds]) {
			Object.assign(group, {
				offsetWidth: 200,
				paddingLeft: "4px",
				paddingRight: "4px",
				getPropertyValue: (key: string) =>
					key === "--yttweak-button-width" ? (group === speeds ? "48px" : "40px") : group === speeds ? "2px" : "1px",
			});
		}
		functions.replaceChildren(...Array.from({ length: 7 }, () => new Control()));
		track.append(...Array.from({ length: 4 }, () => new Control()));
		speeds.className = "yttweak-speed-buttons";
		speeds.replaceChildren(track, pitch);
		toolbar.append(speeds, fullscreen);
		// Mounting the controls requests layout even if the bar's width stayed the same.
		videoPlayer.requestLayout!();
		function measure(width: number) {
			toolbar.clientWidth = width;
			resize([{ contentRect: { width: width - 16, height: 50 } }]);
		}
		measure(426);
		assert.equal(icon.hidden, false);
		assert.equal(icon.ariaExpanded, "false");
		icon.onclick!(new Event("click") as PointerEvent);
		assert.equal(icon.ariaExpanded, "true");
		icon.onclick!(new Event("click") as PointerEvent);
		assert.equal(icon.ariaExpanded, "false");
		// 294px of functions + 246px of speeds and pitch + 42px fullscreen + 28px gaps and padding.
		measure(609);
		assert.equal(icon.hidden, false);
		measure(610);
		assert.equal(icon.hidden, true);
		Object.assign(speeds, { borderLeftWidth: "1px", borderRightWidth: "1px" });
		measure(611);
		assert.equal(icon.hidden, false);
		measure(612);
		assert.equal(icon.hidden, true);
		Object.assign(pitch, { marginLeft: "3px", marginRight: "5px" });
		measure(619);
		assert.equal(icon.hidden, false);
		measure(620);
		assert.equal(icon.hidden, true);
		Object.assign(pitch, { display: "none" });
		measure(572);
		assert.equal(icon.hidden, true);
		measure(390);
		assert.equal(icon.hidden, false);
		enabled.mock.mockImplementation(() => false);
		measure(391);
		assert.equal(icon.hidden, true);
	});
	await t.test("the narrow grip handles muted autoplay and mouse drags without competing with native touch", async (t) => {
		let autoplay = true;
		Object.assign(videoPlayer.player!, { isMutedByMutedAutoplay: () => autoplay });
		Object.assign(window, { innerHeight: 1069, scrollY: 0 });
		const grip = Object.assign(bar!.querySelector(".yttweak-fullscreen-grip")!, { offsetHeight: 22, setPointerCapture() {} });
		const preview = { currentTime: 0, pause() {}, reverse: t.mock.fn(), cancel: t.mock.fn(), onfinish: () => {} };
		const container = Object.assign(new Control(), { animate: () => ({ ...preview }), requestFullscreen: t.mock.fn(async () => {}) });
		Object.assign(document, { getElementById: (id: string) => (id === "player-container-id" ? container : null) });
		const classes = new Set<string>();
		const watch = {
			classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) },
			animate: () => preview,
		};
		Object.assign(bar!, { closest: (selector: string) => (selector === "ytm-watch" ? watch : null) });
		const preventDefault = t.mock.fn();
		const stopPropagation = t.mock.fn();
		async function dispatch(type: string, y: number, pointerType = "touch", x = 184) {
			for (const listener of getEventListeners(bar!, type)) {
				await listener({
					target: grip,
					isPrimary: true,
					button: 0,
					pointerId: 1,
					pointerType,
					clientX: x,
					clientY: y,
					touches: [{}],
					cancelable: true,
					preventDefault,
					stopPropagation,
				});
			}
		}
		await dispatch("pointerdown", 266);
		await dispatch("touchstart", 266);
		assert.equal(stopPropagation.mock.callCount(), 1);
		await dispatch("pointermove", 320);
		assert.equal(preview.currentTime, 54);
		assert.equal(classes.has("yttweak-pulling"), true);
		await dispatch("touchmove", 320);
		assert.equal(preventDefault.mock.callCount(), 1);
		await dispatch("pointerup", 320);
		await dispatch("touchend", 320);
		assert.equal(getEventListeners(bar!, "touchmove").length, 0);
		assert.equal(preview.reverse.mock.callCount(), 2);
		preview.onfinish();
		assert.equal(classes.has("yttweak-pulling"), false);
		await dispatch("pointerdown", 266);
		await dispatch("pointermove", 300);
		window.innerHeight = 1500;
		await dispatch("pointermove", 2000);
		assert.equal(preview.currentTime, 1069);
		window.innerHeight = 1069;
		await dispatch("pointermove", 264);
		await dispatch("pointerup", 264);
		assert.equal(preview.cancel.mock.callCount(), 4);
		await dispatch("pointerdown", 266);
		await dispatch("pointermove", 270, "touch", 225);
		await dispatch("pointermove", 455);
		await dispatch("pointerup", 455);
		assert.equal(container.requestFullscreen.mock.callCount(), 0);
		for (const [muted, pointer, count] of [
			[true, "touch", 1],
			[false, "touch", 1],
			[false, "mouse", 2],
		] as const) {
			autoplay = muted;
			await dispatch("pointerdown", 266, pointer);
			await dispatch("pointermove", 446, pointer);
			await dispatch("pointerup", 446, pointer);
			assert.equal(container.requestFullscreen.mock.callCount(), count);
			assert.equal(classes.has("yttweak-pulling"), false);
		}
		await dispatch("pointerdown", 266);
		await dispatch("touchstart", 266);
		assert.equal(getEventListeners(bar!, "touchmove").length, 0);
		assert.equal(stopPropagation.mock.callCount(), 1);
	});
	binding.abort();
	assert.equal(disconnect.mock.callCount(), 1);
	assert.equal(target.children.length, 0);
	assert.equal(videoPlayer.buttonBar, null);
});

test("mobile panels switch exclusively and release outside-click handlers on dismissal", async (t) => {
	installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	Object.assign(globalThis, { Node: Control });
	const { closeMobilePanel, toggleMobilePanel } = await import("../src/inject/util/mobilePanels");
	t.after(() => {
		closeMobilePanel();
		Reflect.deleteProperty(globalThis, "Node");
	});
	const trigger = document.createElement("button");
	const panel = document.createElement("div");
	const close = t.mock.fn();
	toggleMobilePanel("subtitle", trigger, panel, close);
	const volume = document.createElement("button");
	toggleMobilePanel("volume", volume, panel);
	assert.equal(close.mock.callCount(), 1);
	assert.equal(trigger.ariaExpanded, "false");
	assert.equal(panel.hidden, false);
	closeMobilePanel("speed");
	assert.equal(volume.ariaExpanded, "true");
	document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
	assert.equal(panel.hidden, true);
	assert.equal(volume.ariaExpanded, "false");
	toggleMobilePanel("speed", trigger, panel);
	document.dispatchEvent(new Event("click"));
	assert.equal(trigger.ariaExpanded, "false");
	assert.equal(getEventListeners(document, "click").length, 0);
	assert.equal(getEventListeners(document, "keydown").length, 0);
});

test("mobile reattachment keeps page bytes and quality is only applied once on startup", async (t) => {
	installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	let tick!: () => void;
	const clear = t.mock.fn();
	Object.assign(window, {
		top: window,
		setInterval: (fn: () => void) => {
			tick = fn;
			return 1;
		},
		clearInterval: clear,
	});
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	const getStatsForNerds = t.mock.fn(() => ({ network_activity_samples: [6000] }));
	const setPlaybackQuality = t.mock.fn();
	const setPlaybackQualityRange = t.mock.fn();
	const player = Object.assign(new Control(), {
		getStatsForNerds,
		getAvailableQualityLevels: () => ["hd720"],
		setPlaybackQuality,
		setPlaybackQualityRange,
	});
	videoPlayer.player = player as unknown as typeof videoPlayer.player;
	const network = (await import("../src/inject/plugins/player-network-speed")).default["other.playerNetworkSpeed"];
	const quality = (await import("../src/inject/plugins/player-lockQuality")).default["player.settings.lockQuality"];
	const first = new AbortController(),
		second = new AbortController();
	const off = { ...previous, "other.playerNetworkSpeed.mode": "off" as const, "other.playerNetworkSpeed.trackPageTraffic": true };
	t.after(() => {
		first.abort();
		second.abort();
		videoPlayer.player = null;
		config.config = previous;
	});
	config.config = off;
	network.setup!();
	network.initPlayer!(first.signal);
	assert.equal(getStatsForNerds.mock.callCount(), 0);
	config.config = {
		...off,
		"other.playerNetworkSpeed.mode": "both",
		"player.settings.lockQuality": true,
		"player.settings.lockQuality.value": "hd720",
	};
	network.configUpdate!(off, config.config);
	quality.initPlayer!(first.signal);
	quality.videoSrcChange!(null, "blob:stream");
	assert.equal(setPlaybackQuality.mock.callCount(), 1);
	assert.equal(setPlaybackQualityRange.mock.callCount(), 1);
	tick();
	const overlay = player.firstChild as unknown as HTMLElement;
	assert.match(overlay.textContent!, /5[.]86 KB$/);
	const toggle = t.mock.method(overlay.classList, "toggle");
	const both = config.config;
	config.config = { ...both, "other.playerNetworkSpeed.mode": "controls" };
	network.configUpdate!(both, config.config);
	assert.deepEqual(toggle.mock.calls.at(-1)?.arguments, ["controls-only", true]);
	const controlsOnly = config.config;
	const statsBefore = getStatsForNerds.mock.callCount();
	const hiddenSpeed = { ...controlsOnly, "other.playerNetworkSpeed.trackPageTraffic": false };
	config.config = hiddenSpeed;
	network.configUpdate!(controlsOnly, hiddenSpeed);
	tick();
	assert.equal(getStatsForNerds.mock.callCount(), statsBefore);
	config.config = controlsOnly;
	network.configUpdate!(hiddenSpeed, controlsOnly);
	tick();
	assert.equal(getStatsForNerds.mock.callCount(), statsBefore + 1);
	config.config = both;
	network.configUpdate!(controlsOnly, both);
	assert.deepEqual(toggle.mock.calls.at(-1)?.arguments, ["controls-only", false]);
	first.abort();
	assert.equal(clear.mock.callCount(), 1);
	network.initPlayer!(second.signal);
	assert.match(overlay.textContent!, /5[.]86 KB$/);
	window.dispatchEvent(new Event("yt-navigate-start"));
	assert.match(overlay.textContent!, /0[.]00 KB$/);
	tick();
	assert.match(overlay.textContent!, /5[.]86 KB$/);
	location.search = "?v=BBBBBBBBBBB";
	tick();
	assert.match(overlay.textContent!, /0[.]00 KB$/);
	const before = config.config;
	config.config = off;
	network.configUpdate!(before, off);
	second.abort();
	assert.equal(clear.mock.callCount(), 2);
});

test("authored captions detach all style observers until a plain track is selected", async (t) => {
	installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { clearCaptionTranslations, rememberCaptionLayout } = await import("../src/inject/util/captionTranslation");
	const plugin = (await import("../src/inject/plugins/player-subtitle-style")).default["player.settings.subtitleStyle"];
	const previous = config.config;
	const active = new Set<Observer>();
	class Observer {
		observe() {
			active.add(this);
		}
		disconnect() {
			active.delete(this);
		}
	}
	Object.assign(globalThis, { MutationObserver: Observer, ResizeObserver: Observer });
	const player = new Control();
	player.append(Object.assign(new Control(), { className: "ytp-caption-window-container" }));
	videoPlayer.player = player as unknown as typeof videoPlayer.player;
	config.config = { ...previous, "player.settings.subtitleStyle": true };
	const binding = new AbortController();
	t.after(() => {
		binding.abort();
		clearCaptionTranslations();
		config.config = previous;
		videoPlayer.player = null;
		Reflect.deleteProperty(globalThis, "MutationObserver");
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	});
	const url = new URL("/api/timedtext?v=AAAAAAAAAAA&lang=en", location.href);
	const styled = { events: [{ tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: "A", pPenId: 1 }] }] };
	plugin.initPlayer(binding.signal);
	assert.equal(active.size, 3);
	rememberCaptionLayout(url, styled);
	assert.equal(active.size, 0);
	plugin.enable();
	rememberCaptionLayout(new URL("/api/timedtext?v=BBBBBBBBBBB", location.href), { events: [] });
	assert.equal(active.size, 0);
	rememberCaptionLayout(url, { events: [] });
	assert.equal(active.size, 3);
	const observers = [...active];
	rememberCaptionLayout(url, { events: [] });
	assert.ok(observers.every((observer) => active.has(observer)));
	binding.abort();
	rememberCaptionLayout(url, styled);
	clearCaptionTranslations();
	assert.equal(active.size, 0);
});

test("progress runs on the media clock, resyncs on state changes and stops when hidden", async (t) => {
	const video = Object.assign(
		installPage(t, "https://www.youtube.com/watch?v=AAAAAAAAAAA", () => null),
		{
			paused: false,
			seeking: false,
			currentTime: 30,
			buffered: { length: 2, start: (i: number) => [0, 70][i], end: (i: number) => [45, 90][i] },
		},
	);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const { bindVideoProgress } = await import("../src/inject/plugins/player-ui");
	const previous = config.config;
	let time = 30;
	let duration = 120;
	const player = Object.assign(new Control(), { isConnected: true, getDuration: () => duration, getCurrentTime: () => time });
	videoPlayer.player = player as unknown as typeof videoPlayer.player;
	videoPlayer.videoStream = video as unknown as HTMLVideoElement;
	config.config = { ...previous, "player.ui.progress.enable": true, "player.ui.progress.enableTag": false };
	t.after(() => {
		videoPlayer.player = videoPlayer.videoStream = null;
		bindVideoProgress();
		config.config = previous;
	});
	const animations = new Set<{ currentTime: number; playbackRate: number; easing?: string }>();
	Object.assign(document, {
		createElement: () =>
			Object.assign(new Control(), {
				animate(_frames: unknown, timing: KeyframeAnimationOptions) {
					assert.equal(timing.duration, duration * 1000);
					const motion = { currentTime: 0, playbackRate: 1, easing: timing.easing, cancel: () => animations.delete(motion) };
					animations.add(motion);
					return motion;
				},
			}),
	});
	bindVideoProgress();
	const buffer = player.querySelector(".yttweak-player-progress-buffer")!.style as unknown as CSSStyleDeclaration;
	assert.equal(buffer.transform, "scaleX(0.375)");
	const read = t.mock.method(video.buffered, "end");
	const write = t.mock.fn();
	Object.defineProperty(buffer, "transform", { configurable: true, set: write });
	video.dispatchEvent(new Event("timeupdate"));
	assert.equal(read.mock.callCount(), 0);
	video.dispatchEvent(new Event("progress"));
	assert.equal(write.mock.callCount(), 0);
	video.currentTime = 60;
	video.dispatchEvent(new Event("seeking"));
	video.currentTime = 75;
	video.dispatchEvent(new Event("seeked"));
	video.currentTime = 30;
	video.dispatchEvent(new Event("seeked"));
	assert.deepEqual(
		write.mock.calls.map((call) => call.arguments[0]),
		["scaleX(0)", "scaleX(0.75)", "scaleX(0.375)"],
	);
	Reflect.deleteProperty(buffer, "transform");
	function check(type: string, position: number, rate: number) {
		video.dispatchEvent(new Event(type));
		assert.equal(animations.size, 2);
		for (const motion of animations) {
			assert.equal(motion.currentTime, position);
			assert.equal(motion.playbackRate, rate);
		}
	}
	const original = [...animations];
	time = 30.04;
	check("timeupdate", 30000, 1);
	time = 30.5;
	check("timeupdate", 30500, 1);
	assert.ok(original.every((motion) => animations.has(motion)));
	video.playbackRate = 0.5;
	check("ratechange", 30500, 0.5);
	for (const motion of animations) assert.equal(motion.easing, "steps(7200)");
	video.playbackRate = 2;
	check("ratechange", 30500, 2);
	video.readyState = 2;
	check("waiting", 30500, 0);
	video.readyState = 4;
	check("playing", 30500, 2);
	time = 75;
	video.seeking = true;
	check("seeking", 75000, 0);
	video.seeking = false;
	check("seeked", 75000, 2);
	video.paused = true;
	time = 75.02;
	check("pause", 75020, 0);
	time = 130;
	check("timeupdate", 120000, 0);
	time = -1;
	check("timeupdate", 0, 0);
	duration = 0;
	video.dispatchEvent(new Event("durationchange"));
	assert.equal(animations.size, 0);
	duration = 200;
	check("durationchange", 0, 0);
	const bar = player.querySelector(".yttweak-player-progress") as unknown as HTMLElement;
	const live = Object.assign(new Control(), { className: "ytp-live" });
	player.append(live);
	video.dispatchEvent(new Event("timeupdate"));
	assert.equal(bar.hidden, true);
	assert.equal(animations.size, 0);
	live.remove();
	check("timeupdate", 0, 0);
	assert.equal(bar.hidden, false);
	Object.assign(document, { hidden: true });
	document.dispatchEvent(new Event("visibilitychange"));
	assert.equal(animations.size, 0);
	assert.equal(getEventListeners(video, "timeupdate").length, 0);
	assert.equal(getEventListeners(video, "progress").length, 0);
	Object.assign(document, { hidden: false });
	document.dispatchEvent(new Event("visibilitychange"));
	assert.equal(animations.size, 2);
	assert.equal(getEventListeners(video, "timeupdate").length, 1);
	assert.equal(getEventListeners(video, "progress").length, 1);
	config.config["player.ui.progress.enable"] = false;
	bindVideoProgress();
	assert.equal(animations.size, 0);
	assert.equal(getEventListeners(video, "progress").length, 0);
	assert.equal(player.children.length, 0);
});

test("time-only display follows the bound video without polling or duplicate listeners", async (t) => {
	const video = installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	config.config = { ...previous, "player.ui.progress.enable": false, "player.ui.progress.enableTag": true };
	const getDuration = t.mock.fn(() => 120);
	const player = Object.assign(new Control(), { getDuration, getCurrentTime: () => 25, isConnected: true });
	videoPlayer.player = player as unknown as typeof videoPlayer.player;
	videoPlayer.videoStream = video as unknown as HTMLVideoElement;
	const interval = t.mock.method(window, "setInterval");
	const ui = (await import("../src/inject/plugins/player-ui")).default;
	const binding = new AbortController();
	t.after(() => {
		binding.abort();
		config.config = previous;
		videoPlayer.player = videoPlayer.videoStream = null;
	});
	const progress = [ui["player.ui.progress.enable"], ui["player.ui.progress.enableTag"]];
	for (const plugin of progress) plugin.initPlayer?.(binding.signal);
	assert.deepEqual(
		player.children.map((e) => e.className),
		["yttweak-player-progress-tag"],
	);
	assert.equal(getDuration.mock.callCount(), 1);
	for (const plugin of progress) plugin.videoSrcChange?.(null, "blob:stream");
	assert.equal(getDuration.mock.callCount(), 2);
	video.dispatchEvent(new Event("timeupdate"));
	assert.equal(getDuration.mock.callCount(), 3);
	assert.equal(interval.mock.callCount(), 0);
	assert.equal(getEventListeners(video, "progress").length, 0);
	binding.abort();
	document.dispatchEvent(new Event("visibilitychange"));
	video.dispatchEvent(new Event("timeupdate"));
	assert.equal(getDuration.mock.callCount(), 3);
	assert.equal(player.children.length, 0);
});

test("disabled mobile controls skip probing and let unsupported key bindings pass through", async (t) => {
	const video = installPage(t, "https://m.youtube.com/watch?v=AAAAAAAAAAA", () => null);
	const { supportsMobileShortcut } = await import("../src/inject/shared/site");
	for (const action of [
		"view.toggleTheater",
		"view.toggleControls",
		"view.toggleMiniPlayer",
		"view.zoomIn",
		"audio.boosterToggle",
	] as const)
		assert.equal(supportsMobileShortcut(action), false, action);
	for (const action of ["view.toggleInPageFullscreen", "view.screenshot", "speed.up", "audio.volumeUp"] as const)
		assert.equal(supportsMobileShortcut(action), true, action);
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	const previous = config.config;
	const player = Object.assign(new Control(), { isConnected: true });
	Object.assign(videoPlayer, { player, videoStream: Object.assign(video, { isConnected: true }), buttonBar: new Control() });
	const binding = new AbortController();
	t.after(() => {
		binding.abort();
		config.config = previous;
		videoPlayer.player = videoPlayer.videoStream = videoPlayer.buttonBar = null;
	});
	const actions = [
		"view.toggleTheater",
		"view.zoomIn",
		"view.toggleMiniPlayer",
		"audio.volumeUp",
		"audio.setVolume",
		"audio.boosterToggle",
		"playback.toggleLoop",
	] as const;
	config.config = {
		...previous,
		"mobile.volume": false,
		"other.shortcuts.enable": true,
		"other.shortcuts.items": actions.map((action, i) => ({ id: String(i), action, key: "Key" + "QWERTYU"[i], enabled: true })),
	};
	const mobile = (await import("../src/inject/plugins/player-mobileVolume")).default["mobile.volume"];
	const shortcuts = (await import("../src/inject/plugins/other-shortcuts")).default["other.shortcuts.enable"];
	const create = t.mock.method(document, "createElement");
	await mobile.initPlayer(binding.signal);
	assert.equal(create.mock.callCount(), 0);
	assert.equal(getEventListeners(video, "volumechange").length, 0);
	shortcuts.enable!();
	assert.equal(getEventListeners(window, "focusin").length, 0);
	for (const key of "QWERTYU") {
		const event = Object.assign(new Event("keydown", { cancelable: true }), {
			key: key.toLowerCase(),
			code: "Key" + key,
			repeat: true,
		});
		window.dispatchEvent(event);
		assert.equal(event.defaultPrevented, key === "U", key);
	}
	config.config["other.shortcuts.items"] = (["playback.prevVideo", "playback.nextVideo"] as const).map((action, index) => ({
		id: action,
		enabled: true,
		key: index ? "KeyN" : "KeyP",
		action,
	}));
	shortcuts.enable!();
	function navigate(key: string) {
		const event = Object.assign(new Event("keydown", { cancelable: true }), { code: "Key" + key, key: key.toLowerCase() });
		window.dispatchEvent(event);
		return event.defaultPrevented;
	}
	assert.equal(navigate("P"), false);
	assert.equal(navigate("N"), false);
	const previousVideo = t.mock.fn();
	const nextVideo = t.mock.fn();
	Object.assign(player, { previousVideo, nextVideo });
	assert.equal(navigate("P"), true);
	assert.equal(navigate("N"), true);
	assert.equal(previousVideo.mock.callCount(), 1);
	assert.equal(nextVideo.mock.callCount(), 1);
	// Mouse-focused buttons must not swallow configured shortcuts. Tab activation stays native.
	location.hostname = "www.youtube.com";
	Object.assign(globalThis, { HTMLElement: Control });
	t.after(() => {
		Reflect.deleteProperty(globalThis, "HTMLElement");
	});
	config.config["other.shortcuts.items"] = ["Space", "Enter", "Ctrl+Enter"].map((key) => ({
		id: key,
		enabled: true,
		key,
		action: "playback.toggleLoop" as const,
	}));
	shortcuts.enable!();
	const button = Object.assign(new Control(), { tagName: "BUTTON", matches: () => true });
	function keydown(code: string, ctrlKey = false) {
		const event = Object.assign(new Event("keydown", { cancelable: true }), {
			code,
			key: code === "Space" ? " " : code,
			ctrlKey,
			repeat: true,
			composedPath: () => [button],
		});
		window.dispatchEvent(event);
		return event.defaultPrevented;
	}
	assert.equal(keydown("Space"), true);
	assert.equal(keydown("Enter"), true);
	window.dispatchEvent(Object.assign(new Event("focusin"), { composedPath: () => [button] }));
	assert.equal(keydown("Space"), false);
	assert.equal(keydown("Enter"), false);
	assert.equal(keydown("Enter", true), true);
	window.dispatchEvent(new Event("pointerdown"));
	assert.equal(keydown("Enter"), false);
	window.dispatchEvent(new Event("focusout"));
	assert.equal(keydown("Space"), true);
	for (const [tagName, role, shortcutOnSpace] of [
		["A", null, true],
		["AREA", null, true],
		["DIV", "link", true],
		["A", "button", false],
		["A", "menuitem", false],
		["SUMMARY", null, false],
		["DIV", "button", false],
		["DIV", "tab", false],
		["DIV", "menuitemradio", false],
		["DIV", "menuitem", false],
	] as const) {
		const target = role ? "[role=" + role + "]" : tagName.toLowerCase() + (tagName === "SUMMARY" ? "" : "[href]");
		Object.assign(button, {
			tagName,
			getAttribute: (name: string) => (name === "role" ? role : null),
			matches: (selector: string) => selector.includes(":focus-visible") && selector.includes(target),
		});
		window.dispatchEvent(Object.assign(new Event("focusin"), { composedPath: () => [button] }));
		assert.equal(keydown("Space"), shortcutOnSpace, target);
		assert.equal(keydown("Enter"), false, target);
		assert.equal(keydown("Enter", true), true, target);
	}
	Object.assign(button, { tagName: "A", getAttribute: () => null, matches: () => false });
	window.dispatchEvent(Object.assign(new Event("focusin"), { composedPath: () => [button] }));
	assert.equal(keydown("Space"), true);
	assert.equal(keydown("Enter"), true);
	shortcuts.disable!();
	assert.equal(getEventListeners(window, "keydown").length, 0);
	assert.equal(getEventListeners(window, "focusin").length, 0);
	assert.equal(getEventListeners(window, "focusout").length, 0);
});
