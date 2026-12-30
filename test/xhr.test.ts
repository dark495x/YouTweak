import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import hooker from "../src/inject/xmlHttpRequestHooker";

function mockXHR(t: TestContext) {
	// Node provides EventTarget but may lack ProgressEvent.
	if (typeof ProgressEvent === "undefined") {
		class TestProgressEvent extends Event {
			constructor(type: string, { lengthComputable = false, loaded = 0, total = 0 }: ProgressEventInit = {}) {
				super(type);
				Object.assign(this, { lengthComputable, loaded, total });
			}
		}
		Object.assign(globalThis, { ProgressEvent: TestProgressEvent });
		t.after(() => Reflect.deleteProperty(globalThis, "ProgressEvent"));
	}
	let native!: NativeXHR;
	class NativeXHR extends EventTarget {
		response = "";
		status = 200;
		readyState = 0;
		constructor() {
			super();
			native = this;
		}
		open(_method: string, url: string) {
			this.response = JSON.stringify({ url });
		}
		send() {
			this.dispatchEvent(new ProgressEvent("loadstart"));
		}
		get responseText() {
			return this.response;
		}
		getResponseHeader() {
			return "application/json";
		}
		abort() {} // Native request already completed.
	}
	Object.assign(globalThis, { window: { XMLHttpRequest: NativeXHR }, localStorage: { setItem() {} } });
	t.after(() => {
		hooker.hooks = {};
		Reflect.deleteProperty(globalThis, "window");
		Reflect.deleteProperty(globalThis, "localStorage");
	});
	hooker.init();
	const xhr = new window.XMLHttpRequest();
	const start = (url: string, result = "load") => {
		xhr.open("GET", url);
		xhr.send();
		native.dispatchEvent(new ProgressEvent(result));
	};
	return { xhr, native, start };
}

test("XHR listeners honor once, signal, duplicate registration and capture on reuse", (t) => {
	const { xhr, start } = mockXHR(t);
	const controller = new AbortController();
	const calls: string[] = [];
	const record = () => calls.push("regular");
	xhr.addEventListener("load", record);
	xhr.addEventListener("load", record, { once: true });
	xhr.addEventListener("load", record, true);
	xhr.removeEventListener("load", record, { capture: true });
	xhr.addEventListener("load", () => calls.push("once"), { once: true });
	xhr.addEventListener("load", () => calls.push("cancelled"), { signal: controller.signal });
	controller.abort();
	xhr.addEventListener("load", () => calls.push("already aborted"), { signal: controller.signal });
	start("first");
	start("second");
	assert.deepEqual(calls, ["regular", "once", "regular"]);
});

test("XHR dispatch targets the wrapper and honors listener objects, cancellation and propagation", (t) => {
	const { xhr, start } = mockXHR(t);
	const calls: string[] = [];
	const listener = {
		handleEvent(event: Event) {
			assert.equal(this, listener);
			assert.equal(event.target, xhr);
			assert.equal(event.currentTarget, xhr);
			calls.push("object");
		},
	};
	xhr.addEventListener("load", listener);
	start("plain");
	xhr.removeEventListener("load", listener);
	xhr.addEventListener("load", function (event) {
		assert.equal(this, xhr);
		assert.equal(event.target, xhr);
		assert.equal(event.currentTarget, xhr);
		calls.push("function");
		event.preventDefault();
		event.stopImmediatePropagation();
	});
	xhr.addEventListener("load", () => calls.push("stopped"));
	const event = new Event("load", { cancelable: true });
	assert.equal(xhr.dispatchEvent(event), false);
	assert.deepEqual(calls, ["object", "function"]);
});

test("XHR event properties retain their registration order when replaced and can be cleared", (t) => {
	const { xhr, start } = mockXHR(t);
	const calls: string[] = [];
	xhr.addEventListener("load", () => calls.push("first"));
	xhr.onload = () => calls.push("old");
	xhr.addEventListener("load", () => calls.push("last"));
	xhr.onload = function (event) {
		assert.equal(this, xhr);
		assert.equal(event.target, xhr);
		calls.push("new");
	};
	start("replaced");
	assert.deepEqual(calls.splice(0), ["first", "new", "last"]);
	xhr.onload = null;
	start("cleared");
	assert.deepEqual(calls.splice(0), ["first", "last"]);
	xhr.onload = () => calls.push("reset");
	start("reset");
	assert.deepEqual(calls, ["first", "last", "reset"]);
});

test("XHR forwards progress and completion counts after transforming the response", async (t) => {
	const { xhr, native } = mockXHR(t);
	hooker.addHook("replace", { match: "captions", mutator: true, handler: async () => ({ changed: true }) });
	const events: string[] = [];
	xhr.onreadystatechange = () => {
		if (xhr.readyState === 4) events.push("done:" + xhr.responseText);
	};
	for (const type of ["loadstart", "progress", "load", "loadend"] as const) {
		xhr.addEventListener(type, (event) => {
			assert.equal(event.target, xhr);
			assert.equal(event.currentTarget, xhr);
			assert.ok(event instanceof ProgressEvent);
			if (type === "load" || type === "loadend") assert.equal(xhr.responseText, '{"changed":true}');
			events.push([type, event.lengthComputable, event.loaded, event.total].join(":"));
		});
	}
	xhr.open("GET", "captions");
	xhr.send();
	native.dispatchEvent(new ProgressEvent("progress", { lengthComputable: true, loaded: 3, total: 7 }));
	native.dispatchEvent(new ProgressEvent("load", { lengthComputable: true, loaded: 7, total: 7 }));
	assert.equal(xhr.readyState, 1);
	await setImmediate();
	assert.deepEqual(events, ["loadstart:false:0:0", "progress:true:3:7", 'done:{"changed":true}', "load:true:7:7", "loadend:true:7:7"]);
});

test("XHR reuse, cancellation, stale transforms, native errors and fallback to original data", async (t) => {
	const { xhr, start } = mockXHR(t);
	const events: string[] = [];
	for (const event of ["load", "error", "abort", "timeout", "loadend"]) xhr.addEventListener(event, () => events.push(event));
	for (const url of ["a", "b"]) {
		start(url);
		assert.equal(xhr.readyState, 4);
		assert.deepEqual(events.splice(0), ["load", "loadend"]);
		assert.deepEqual(JSON.parse(xhr.responseText), { url });
	}
	hooker.addHook("replace", { match: "match", mutator: true, handler: () => ({ changed: true }) });
	start("match");
	await setImmediate();
	assert.deepEqual(JSON.parse(xhr.responseText), { changed: true });
	assert.deepEqual(events.splice(0), ["load", "loadend"]);
	start("plain");
	assert.deepEqual(JSON.parse(xhr.responseText), { url: "plain" });
	assert.deepEqual(events.splice(0), ["load", "loadend"]);
	let finish!: () => void;
	hooker.addHook("async", {
		match: "later",
		mutator: true,
		handler: () =>
			new Promise((resolve) => {
				finish = () => resolve("stale");
			}),
	});
	start("later");
	xhr.abort();
	finish();
	await setImmediate();
	assert.deepEqual(events.splice(0), ["abort", "loadend"]);
	start("later");
	start("next");
	finish();
	await setImmediate();
	assert.deepEqual(JSON.parse(xhr.responseText), { url: "next" });
	assert.deepEqual(events.splice(0), ["load", "loadend"]);
	t.mock.method(console, "error", () => {});
	hooker.addHook("bad", {
		match: "bad",
		mutator: true,
		handler() {
			throw Error("conversion");
		},
	});
	start("bad");
	await setImmediate();
	assert.deepEqual(events.splice(0), ["load", "loadend"]);
	assert.deepEqual(JSON.parse(xhr.responseText), { url: "bad" });
	for (const event of ["error", "timeout", "abort"]) {
		start("native", event);
		assert.deepEqual(events.splice(0), [event, "loadend"]);
	}
});
