import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { devOptions } from "../build/devOptions";
import { androidDevices, findAdb } from "../build/startAndroid";
import { devScripts, extensionTarget } from "../build/manifest";
import { matchesServer, TabRefresh, type DevServerInfo } from "../build/devProtocol";
import { ensureChromeExtension, ownsChromeProcess } from "../build/startChrome";

test("Vite flags stay separate from the dedicated Chrome debug port", () => {
	for (const name of ["chrome", "firefox", "safari"]) {
		const options = devOptions([name, "--host", "127.0.0.1", "--port=4123", "--no-open"]);
		assert.equal(options.host, "127.0.0.1");
		assert.equal(options.vitePort, "4123");
		assert.equal(options.noOpen, true);
		assert.equal(options.managed, false);
	}
	const dedicated = devOptions(["--port", "9456", "--profile", "Profile 4"]);
	assert.equal(dedicated.port, 9456);
	assert.equal(dedicated.vitePort, process.env.YTT_DEV_PORT ?? "3000");
	assert.equal(dedicated.managed, true);
	assert.equal(devOptions(["chrome", "--host", "[::1]"]).host, "::1");
	for (const value of ["0", "65536", "3000x", "-1"]) assert.throws(() => devOptions(["firefox", "--port=" + value]));
	assert.throws(() => devOptions(["chrome", "--host", "https://example.org"]));
	assert.throws(() => devOptions(["chrome", "--mv2"]));
});

test("ADB discovery works without a shell profile and honors explicit overrides", (t) => {
	const home = mkdtempSync(resolve(".adb-test-"));
	t.after(() => rmSync(home, { recursive: true, force: true }));
	const sdk = resolve(
		home,
		process.platform === "darwin" ? "Library/Android/sdk" : process.platform === "win32" ? "AppData/Local/Android/Sdk" : "Android/Sdk",
	);
	const tools = resolve(sdk, "platform-tools");
	const exe = resolve(tools, process.platform === "win32" ? "adb.exe" : "adb");
	assert.throws(() => findAdb({}, home), /ADB_PATH/);
	mkdirSync(tools, { recursive: true });
	writeFileSync(exe, "");
	chmodSync(exe, 0o755);
	assert.equal(findAdb({}, home), exe);
	assert.equal(findAdb({ ANDROID_HOME: sdk }, tools), exe);
	assert.equal(findAdb({ ANDROID_SDK_ROOT: sdk }, tools), exe);
	assert.equal(findAdb({ PATH: tools }, tools), exe);
	assert.equal(findAdb({ ADB_PATH: process.execPath, PATH: tools }, home), process.execPath);
	assert.throws(() => findAdb({ ADB_PATH: resolve(home, "missing") }, home), /ADB_PATH/);
});

test("Firefox Android uses an independent build and selects only online emulators by default", () => {
	const options = devOptions(["firefox-android", "--port", "4100"]);
	assert.equal(options.browser, "firefox");
	assert.equal(options.android, true);
	assert.equal(options.vitePort, "4100");
	assert.notEqual(extensionTarget(options.browser, true, options.android).outDir, extensionTarget("firefox", true).outDir);
	const list =
		"List of devices attached\r\nemulator-6100\tdevice\r\nusb-a\tdevice\r\nemulator-6102\toffline\r\nemulator-6104\tdevice\r\n";
	assert.deepEqual(androidDevices(list), ["emulator-6100", "emulator-6104"]);
	assert.deepEqual(androidDevices(list, "usb-a, emulator-6100,usb-a"), ["usb-a", "emulator-6100"]);
	assert.deepEqual(androidDevices(list, "emulator-6104"), ["emulator-6104"]);
	assert.throws(() => androidDevices(list, "emulator-6102"), /not online/);
	assert.throws(() => androidDevices("usb-a\tdevice"), /No online emulator/);
});

test("reconnection accepts only the server published by the current unpacked build", () => {
	const current: DevServerInfo = {
		project: "youtweak",
		browser: "chrome",
		build: "new",
		port: 3001,
		origin: "http://localhost:3001",
		pid: 419,
	};
	assert(matchesServer({ ...current }, current));
	assert(!matchesServer(null, current));
	for (const change of [{ browser: "firefox" }, { build: "old" }, { port: 3000 }, { pid: 420 }, { origin: "https://localhost:3001" }])
		assert(!matchesServer({ ...current, ...change }, current));
	assert(!matchesServer({ ...current, project: "other" } as unknown as DevServerInfo, current));
});

test("regular and private workers each get one tab refresh per reload in either order", () => {
	const refresh = new TabRefresh();
	for (const first of [true, false]) {
		assert(refresh.claim(first));
		assert(!refresh.claim(first));
		assert(refresh.claim(!first));
		assert(!refresh.claim(!first));
		refresh.reset();
	}
});

const outDir = ".output/chrome-mv3-dev";
const existing = { id: "malfbchbmmlhkjjbepjodfkmnbngckoi", path: resolve(outDir), enabled: true };

test("Chrome ownership rejects a stopped launcher and a different browser on a reused port", async () => {
	const launcher = { pid: process.pid, spawnfile: process.execPath, exitCode: null, signalCode: null };
	assert(await ownsChromeProcess(launcher, 9336, process.pid));
	assert(!(await ownsChromeProcess({ ...launcher, exitCode: 0 }, 9336, process.pid)));
	assert(!(await ownsChromeProcess(launcher, 9336, process.pid, process.pid + 1)));
	assert(!(await ownsChromeProcess(launcher, 9336, 0)));
	assert(!(await ownsChromeProcess(launcher, 9336, process.ppid)));
});

if (process.platform === "win32") {
	test("Windows Chrome handoff requires a direct child with the same executable and exact debug port", async (t) => {
		// The child only keeps stdin open. The port is an argument, never a listener.
		const child = spawn(process.execPath, ["-e", "process.stdin.resume()", "--", "--remote-debugging-port=9336"], {
			windowsHide: true,
			stdio: ["pipe", "ignore", "ignore"],
		});
		t.after(() => {
			child.stdin.end();
		});
		await once(child, "spawn");
		const launcher = { pid: process.pid, spawnfile: process.execPath, exitCode: 0, signalCode: null };
		assert(await ownsChromeProcess(launcher, 9336, child.pid!));
		assert(!(await ownsChromeProcess(launcher, 933, child.pid!)));
		assert(!(await ownsChromeProcess({ ...launcher, spawnfile: "other.exe" }, 9336, child.pid!)));
		assert(!(await ownsChromeProcess({ ...launcher, exitCode: 1 }, 9336, child.pid!)));
	});
}

for (const installed of [true, false]) {
	test(`Chrome waits for a fresh worker and both scripts before navigation (installed=${installed})`, async () => {
		const url = "https://www.youtube.com/watch?v=zczjerfFrSI";
		const calls: string[] = [];
		let polls = 0;
		let checks = 0;
		await ensureChromeExtension(
			async (method, params: any, session) => {
				switch (method) {
					case "Extensions.getExtensions":
						return { extensions: installed ? [existing] : [] };
					case "Extensions.loadUnpacked":
						assert.deepEqual(params, { path: existing.path });
						calls.push("load");
						return { id: existing.id };
					case "Target.getTargets":
						return {
							targetInfos: [
								{ type: "page", url: "about:blank", targetId: "tab" },
								{
									type: "service_worker",
									url: `chrome-extension://${existing.id}/background.js`,
									targetId: ++polls <= 2 ? "old" : "new",
								},
							],
						};
					case "Target.attachToTarget":
						return { sessionId: params.targetId };
					case "Runtime.evaluate":
						if (params.expression.includes("chrome.runtime.reload()")) {
							assert.equal(session, "old");
							calls.push("reload");
							return { result: { value: 1 } };
						}
						assert.equal(session, "new");
						assert.match(params.expression, /getRegisteredContentScripts/);
						calls.push("check");
						return { result: { value: devScripts.slice(0, ++checks) } };
					case "Page.navigate":
						assert.equal(session, "tab");
						assert.equal(params.url, url);
						calls.push("open");
						return {};
					default:
						assert.fail(method);
				}
			},
			outDir,
			url,
			AbortSignal.timeout(3000),
		);
		assert.deepEqual(calls, [...(installed ? [] : ["load"]), "reload", "check", "check", "open"]);
	});
}

test("Chrome never overwrites a disabled extension or a different checkout, and fails safely without CDP support", async () => {
	for (const ext of [{ ...existing, enabled: false }, { ...existing, path: resolve("another-checkout") }, null]) {
		const calls: string[] = [];
		await assert.rejects(
			ensureChromeExtension(
				async (method) => {
					calls.push(method);
					if (!ext) throw Error("Method not available");
					return { extensions: [ext] };
				},
				outDir,
				"https://www.youtube.com/",
				AbortSignal.timeout(1000),
			),
		);
		assert.deepEqual(calls, ["Extensions.getExtensions"]);
	}
});
