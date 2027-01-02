import assert from "node:assert/strict";
import { test } from "node:test";

test("visualizer batches spectrum drawing and releases camera motion across player state changes", async (t) => {
	let frame: FrameRequestCallback | undefined;
	let resize!: ResizeObserverCallback;
	let animations = 0,
		cancelled = 0,
		draws = 0,
		segments = 0;
	let pose: Keyframe | undefined;
	const reduced = Object.assign(new EventTarget(), { matches: false });
	const video = Object.assign(new EventTarget(), {
		isConnected: true,
		currentSrc: "test",
		readyState: 4,
		currentTime: 1,
		playbackRate: 1,
		paused: false,
		animate([initial]: Keyframe[]) {
			animations++;
			pose = initial;
			return {
				effect: {
					setKeyframes([updated]: Keyframe[]) {
						pose = updated;
					},
				},
				pause() {},
				cancel() {
					cancelled++;
				},
			};
		},
	});
	const canvases: { width: number; height: number; hidden?: boolean }[] = [];
	const gradient = () => ({ addColorStop() {} });
	const analyser = {
		frequencyBinCount: 2048,
		getByteFrequencyData(data: Uint8Array) {
			data.fill(144);
		},
	};
	const page = {
		__IS_DEV__: false,
		location: new URL("https://m.youtube.com/watch?v=AAAAAAAAAAA"),
		devicePixelRatio: 2,
		window: {
			AudioContext: class {
				sampleRate = 48000;
				createAnalyser() {
					return analyser;
				}
				createMediaElementSource() {
					return { connect() {}, disconnect() {} };
				}
				createGain() {
					return { connect() {} };
				}
			},
			removeEventListener() {},
		},
		document: Object.assign(new EventTarget(), {
			createElement() {
				const canvas = {
					width: 0,
					height: 0,
					classList: { toggle() {} },
					setAttribute() {},
					after() {},
					remove() {},
					getContext() {
						return {
							canvas,
							createRadialGradient: gradient,
							createLinearGradient: gradient,
							setTransform() {},
							getTransform() {},
							save() {},
							restore() {},
							clearRect() {},
							translate() {},
							beginPath() {},
							fillRect() {},
							rect() {
								segments++;
							},
							fill() {
								draws++;
							},
						};
					},
				};
				canvases.push(canvas);
				return canvas;
			},
		}),
		matchMedia: () => reduced,
		requestAnimationFrame(cb: FrameRequestCallback) {
			frame = cb;
			return 1;
		},
		cancelAnimationFrame() {
			frame = undefined;
		},
		MutationObserver: class {
			observe() {}
			disconnect() {}
		},
		ResizeObserver: class {
			constructor(cb: ResizeObserverCallback) {
				resize = cb;
			}
			observe() {}
			disconnect() {}
		},
	};
	Object.assign(globalThis, page);
	Object.assign(window, { top: window });
	t.after(() => {
		for (const k of Object.keys(page)) Reflect.deleteProperty(globalThis, k);
	});
	const { default: plugins } = await import("../src/inject/plugins/other-club");
	const { videoPlayer } = await import("../src/inject/shared/player");
	const { default: config } = await import("../src/inject/config");
	Object.assign(config.config, { "other.widgets.club.glow": false, "other.widgets.club.spots": false });
	Object.assign(videoPlayer, { videoStream: video, player: { classList: { contains: () => false }, append() {} } });
	const club = plugins["other.widgets.club"];
	club.enable();
	resize([{ contentRect: { width: 390, height: 219.375 } } as ResizeObserverEntry], {} as ResizeObserver);
	frame!(100);
	assert.equal(canvases[0].width, 780);
	assert.ok(segments > 112);
	assert.equal(draws, 1);
	assert.ok(pose?.translate && pose.rotate && pose.scale);
	const first = pose;
	video.currentTime = 2;
	config.config["other.widgets.club.palette"] = "invert";
	frame!(124);
	assert.equal(canvases[1].height, canvases[0].height);
	assert.equal(animations, 1);
	assert.notEqual(first.translate, pose.translate);
	const afterSeek = pose;
	video.currentTime += 0.017;
	frame!(141);
	assert.equal(draws, 3);
	assert.equal(pose, afterSeek);
	video.playbackRate = 2;
	video.currentTime += 0.034;
	frame!(158);
	assert.equal(pose, afterSeek);
	video.currentTime += 0.034;
	frame!(175);
	assert.notEqual(pose, afterSeek);
	video.paused = true;
	video.dispatchEvent(new Event("pause"));
	assert.equal(cancelled, 1);
	assert.equal(frame, undefined);
	video.paused = false;
	video.dispatchEvent(new Event("playing"));
	frame!(195);
	assert.equal(animations, 2);
	reduced.matches = true;
	reduced.dispatchEvent(new Event("change"));
	frame!(215);
	assert.equal(cancelled, 2);
	assert.equal(animations, 2);
	reduced.matches = false;
	frame!(240);
	assert.equal(animations, 3);
	club.disable();
	assert.equal(cancelled, 3);
	assert.equal(frame, undefined);
});
