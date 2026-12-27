import { execFileSync } from "node:child_process";
import { accessSync, constants, statSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, resolve } from "node:path";

export function findAdb(env: NodeJS.ProcessEnv = process.env, home = homedir()) {
	const exe = process.platform === "win32" ? "adb.exe" : "adb";
	const sdk =
		process.platform === "darwin"
			? resolve(home, "Library/Android/sdk")
			: process.platform === "win32"
				? resolve(env.LOCALAPPDATA || resolve(home, "AppData/Local"), "Android/Sdk")
				: resolve(home, "Android/Sdk");
	const candidates = env.ADB_PATH
		? [resolve(env.ADB_PATH)]
		: [
				...(env.PATH || "")
					.split(delimiter)
					.filter(Boolean)
					.map((dir) => resolve(dir, exe)),
				...[env.ANDROID_HOME, env.ANDROID_SDK_ROOT, sdk].flatMap((root) => (root ? [resolve(root, "platform-tools", exe)] : [])),
			];
	for (const file of candidates) {
		try {
			accessSync(file, constants.X_OK);
			if (statSync(file).isFile()) return file;
		} catch {
			// Skip missing or inaccessible candidates.
		}
	}
	throw Error("ADB not found. Set ADB_PATH to the adb executable or ANDROID_HOME to the SDK directory in .env.");
}

// Resolve after startDev has loaded the project's .env.
let adbBin: string;

function adb(...args: string[]) {
	return execFileSync(adbBin, args, { encoding: "utf8", timeout: 10000 }).trim();
}

export function androidDevices(list: string, requested?: string) {
	const online = list.split(/\r?\n/).flatMap((line) => {
		const [serial, state] = line.trim().split(/\s+/);
		return state === "device" ? [serial] : [];
	});
	const devices = requested?.trim()
		? [...new Set(requested.split(/[,\s]+/).filter(Boolean))]
		: online.filter((id) => /^emulator-\d+$/.test(id));
	if (!devices.length) throw Error("No online emulator. Check adb devices or set YTT_ANDROID_DEVICES.");
	for (const id of devices) if (!online.includes(id)) throw Error(`Device ${id} is not online. Check adb devices.`);
	return devices;
}

function hasReverse(id: string, tcp: string) {
	return adb("-s", id, "reverse", "--list")
		.split(/\r?\n/)
		.some((line) => line.endsWith(` ${tcp} ${tcp}`));
}

interface Runner {
	reloadAllExtensions(): Promise<{ reloadError?: Error }[]>;
	exit(): Promise<void>;
}

export class AndroidFirefox {
	private runners = new Map<string, Runner>();
	private tunnels = new Map<string, string>();
	private forwards = new Set<string>();
	private pending = Promise.resolve();

	async open(outDir: string, port: string) {
		adbBin = findAdb();
		const devices = androidDevices(adb("devices"), process.env.YTT_ANDROID_DEVICES ?? process.env.ANDROID_SERIAL);
		const { default: webExt } = await import(import.meta.resolve("web-ext"));
		await this.exit();
		// web-ext discovers a free local debugger port before forwarding it. Start sequentially to avoid races.
		for (const id of devices) {
			const tcp = "tcp:" + port;
			if (!hasReverse(id, tcp)) {
				adb("-s", id, "reverse", "--no-rebind", tcp, tcp);
				this.tunnels.set(id, tcp);
			}
			console.log(`[Android] ${id}: allow USB debugging in Firefox if prompted.`);
			const firefoxApk = process.env.YTT_FIREFOX_APK || "org.mozilla.firefox";
			const before = new Set(adb("forward", "--list").split(/\r?\n/));
			const raw = process.stdin.isRaw;
			try {
				const runner = await webExt.cmd.run(
					{
						target: "firefox-android",
						sourceDir: resolve(outDir),
						adbDevice: id,
						adbBin,
						firefoxApk,
						adbDiscoveryTimeout: 45000,
						noInput: true,
						noReload: true,
					},
					{ shouldExitProgram: false },
				);
				this.runners.set(id, runner);
				console.log(`[Android] ${id}: installed`);
			} finally {
				// web-ext changes stdin during discovery and leaves its RDP forward behind.
				if (process.stdin.isTTY) process.stdin.setRawMode(raw);
				for (const line of adb("forward", "--list").split(/\r?\n/)) {
					if (!before.has(line) && line.startsWith(id + " ") && line.endsWith(firefoxApk + "/firefox-debugger-socket"))
						this.forwards.add(line);
				}
			}
		}
	}

	reload() {
		this.pending = this.pending.then(async () => {
			await Promise.all(
				[...this.runners].map(async ([id, runner]) => {
					try {
						const [result] = await runner.reloadAllExtensions();
						if (result.reloadError) throw result.reloadError;
						console.log(`[Android] ${id}: synchronized`);
					} catch (error) {
						console.error(`[Android] ${id}:`, error);
					}
				}),
			);
		});
	}

	async exit() {
		await this.pending;
		await Promise.allSettled([...this.runners.values()].map((runner) => runner.exit()));
		this.runners.clear();
		for (const line of this.forwards) {
			const [id, tcp] = line.split(" ");
			try {
				if (adb("forward", "--list").split(/\r?\n/).includes(line)) adb("-s", id, "forward", "--remove", tcp);
			} catch (error) {
				console.warn(`[Android] ${id}:`, error);
			}
		}
		this.forwards.clear();
		for (const [id, tcp] of this.tunnels) {
			try {
				if (hasReverse(id, tcp)) adb("-s", id, "reverse", "--remove", tcp);
			} catch (error) {
				console.warn(`[Android] ${id}:`, error);
			}
		}
		this.tunnels.clear();
	}
}
