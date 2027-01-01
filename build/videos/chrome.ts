import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { once } from "node:events";
import ts from "typescript";
import type * as DOM from "./dom.ts";

async function request(host: string, path: string) {
	const r = await fetch("http://" + host + path, {
		method: path.startsWith("/json/new") ? "PUT" : "GET",
		redirect: "error",
		signal: AbortSignal.timeout(8000),
	});
	if (!r.ok) throw Error("Chrome " + path + ": " + r.status);
	return r;
}

// Browser modules use only type imports, so they can run without a dev server.
const scripts = new Map<string, string>();
export function browserModule(file: "dom" | "renderer") {
	if (!scripts.has(file)) {
		const source = readFileSync(new URL("./" + file + ".ts", import.meta.url), "utf8");
		const { outputText } = ts.transpileModule(source, {
			compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.CommonJS },
		});
		scripts.set(file, "(()=>{const exports={};" + outputText + "\nreturn exports})()");
	}
	return scripts.get(file)!;
}

export async function newPage() {
	let host = "127.0.0.1:9336";
	const { id, webSocketDebuggerUrl } = await request(host, "/json/new?about:blank")
		.catch((e) => {
			// A refused connection is safe to retry. A timeout may have already opened a tab.
			if (e.cause?.code !== "ECONNREFUSED") throw e;
			host = "[::1]:9336";
			return request(host, "/json/new?about:blank");
		})
		.then((r) => r.json())
		.catch((e) => {
			throw Error("Could not connect to the project test browser on port 9336. Start it with npm run dev:chrome.", { cause: e });
		});
	let socket: WebSocket | undefined;
	try {
		const endpoint = new URL(webSocketDebuggerUrl);
		if (endpoint.protocol !== "ws:" || endpoint.host !== host) throw Error("Unexpected Chrome debugging endpoint");
		socket = new WebSocket(webSocketDebuggerUrl);
		await once(socket, "open", { signal: AbortSignal.timeout(8000) });
		return new Page(socket, id, host);
	} catch (err) {
		socket?.close();
		await request(host, "/json/close/" + id).catch(() => {});
		throw err;
	}
}
export class Page {
	private sequence = 0;
	onFrame?: (data: string, timestamp: number) => void;
	private readonly pending = new Map<number, (value: any, error?: Error) => void>();
	constructor(
		private readonly socket: WebSocket,
		private readonly id: string,
		private readonly host: string,
	) {
		socket.onmessage = (e) => {
			const { id, result, error, method, params } = JSON.parse(e.data);
			if (method === "Page.screencastFrame") {
				this.socket.send(
					JSON.stringify({ id: ++this.sequence, method: "Page.screencastFrameAck", params: { sessionId: params.sessionId } }),
				);
				this.onFrame?.(params.data, params.metadata.timestamp);
				return;
			}
			this.pending.get(id)?.(result, error ? new Error(error.message) : undefined);
		};
		socket.onclose = () => {
			for (const done of this.pending.values()) done(undefined, new Error("Chrome disconnected"));
		};
	}
	send(method: string, params: object = {}) {
		return new Promise<any>((resolve, reject) => {
			const id = ++this.sequence;
			const timeout = setTimeout(() => this.pending.get(id)?.(undefined, Error(method + " timed out")), 30000);
			this.pending.set(id, (value, error) => {
				clearTimeout(timeout);
				this.pending.delete(id);
				if (error) reject(error);
				else resolve(value);
			});
			this.socket.send(JSON.stringify({ id, method, params }));
		});
	}
	async evaluate<T>(expression: string): Promise<T> {
		const { result, exceptionDetails } = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
		if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
		return result.value;
	}
	dom<K extends keyof typeof DOM>(name: K, ...args: Parameters<(typeof DOM)[K]>) {
		return this.evaluate<Awaited<ReturnType<(typeof DOM)[K]>>>(browserModule("dom") + "." + name + "(..." + JSON.stringify(args) + ")");
	}
	async until(expression: string, description: string, timeout = 15000) {
		const end = Date.now() + timeout;
		while (Date.now() < end) {
			if (await this.evaluate(expression)) return;
			await wait(100);
		}
		throw Error("Timed out waiting for " + description);
	}
	async open(url: string, width: number, height: number, deviceScaleFactor = 1) {
		await this.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
		await this.send("Emulation.setFocusEmulationEnabled", { enabled: true });
		const { errorText } = await this.send("Page.navigate", { url });
		if (errorText) throw Error(errorText);
		await this.until("location.href!=='about:blank'&&document.readyState!=='loading'", "the page to load", 25000);
	}
	async shot() {
		const { data } = await this.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
		return Buffer.from(data, "base64");
	}
	async pointer(x: number, y: number, action: "move" | "down" | "up" | "drag" = "move") {
		const type = action === "down" ? "mousePressed" : action === "up" ? "mouseReleased" : "mouseMoved";
		await this.send("Input.dispatchMouseEvent", {
			type,
			x,
			y,
			button: action === "move" ? "none" : "left",
			buttons: Number(action === "down" || action === "drag"),
			clickCount: type === "mouseMoved" ? 0 : 1,
		});
	}
	async screenshotWindow() {
		const deadline = Date.now() + 5000;
		while (Date.now() < deadline) {
			const { targetInfos } = await this.send("Target.getTargets");
			const target = targetInfos.find(
				(t: { openerId?: string; type: string; url: string }) =>
					t.openerId === this.id && t.type === "page" && t.url === "about:blank",
			);
			if (!target) {
				await wait(100);
				continue;
			}
			const socket = new WebSocket("ws://" + this.host + "/devtools/page/" + target.targetId);
			await once(socket, "open", { signal: AbortSignal.timeout(5000) });
			const popup = new Page(socket, target.targetId, this.host);
			try {
				await popup.until(
					"document.querySelector('#yttweak-screenshot-window-style') && document.images[0]?.naturalWidth>0",
					"captured video frame",
				);
				await popup.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
				await wait(240);
				return await popup.shot();
			} finally {
				await popup.close();
			}
		}
		throw Error("The screenshot button did not open a window");
	}
	async close() {
		this.socket.close();
		await request(this.host, "/json/close/" + this.id).catch(() => {});
	}
}
