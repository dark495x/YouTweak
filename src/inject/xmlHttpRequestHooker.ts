export type Hook = {
	match: ((method: string, url: string, body: any, xhr: XMLHttpRequest) => boolean) | string;
	handler: (result: any, url: string, xhr: XMLHttpRequest) => any | Promise<any>;
	mutator?: boolean;
	rewriteUrl?: (url: string) => string;
};

const xmlHttpRequestHooker = {
	hooks: {} as Record<string, Hook>,
	addHook(name: string, hook: Hook) {
		localStorage.setItem("YTTweak-EnableXMLHttpRequestHooker", "1");
		this.hooks[name] = hook;
	},
	init() {
		if (typeof window === "undefined") return;
		if ((window as any).__HookedXHRInstalled) return;
		(window as any).__HookedXHRInstalled = true;

		const OriginalXHR = window.XMLHttpRequest;
		const hooksRef = this.hooks;

		class HookedXHR extends EventTarget {
			private _inner: XMLHttpRequest;
			private _method = "GET";
			private _url = "";
			private _body: any = null;
			private _readyState = 0;
			private _status = 0;
			private _statusText = "";
			private _responseType: XMLHttpRequestResponseType = "";
			private _responseOverride: any = undefined;
			private _responseTextOverride: string | undefined = undefined;
			private _matchedHooks: Hook[] = [];
			private _generation = 0;
			private _phase: "idle" | "loading" | "transforming" | "done" = "idle";

			constructor() {
				super();
				this._inner = new OriginalXHR();

				this._inner.addEventListener("load", (event) => {
					const generation = this._generation;
					this._handleLoad(generation, event).catch((error) => {
						if (this._generation !== generation || this._phase !== "transforming") return;
						console.error("HookedXHR transform failed, using the original response", error);
						this._finish(event);
					});
				});
				for (const kind of ["error", "timeout", "abort"] as const) {
					this._inner.addEventListener(kind, (event) => this._finish(event));
				}
				this._inner.addEventListener("readystatechange", () => {
					const state = this._inner.readyState;
					if (this._phase === "loading" && (state === 2 || state === 3)) {
						this._readyState = state;
						this.dispatchEvent(new Event("readystatechange"));
					}
				});
				// An event still dispatching on the native XHR cannot be redispatched on the wrapper.
				for (const kind of ["loadstart", "progress"] as const) {
					this._inner.addEventListener(kind, (event) => this.dispatchEvent(new ProgressEvent(kind, event)));
				}
			}

			get readyState(): number {
				return this._readyState;
			}

			get status(): number {
				return this._status || this._inner.status;
			}

			get statusText(): string {
				return this._statusText || this._inner.statusText;
			}

			get responseType(): XMLHttpRequestResponseType {
				return this._responseType || this._inner.responseType;
			}

			set responseType(v: XMLHttpRequestResponseType) {
				this._responseType = v;
				try {
					this._inner.responseType = v;
				} catch {}
			}

			get responseURL(): string {
				return (this._inner as any).responseURL || "";
			}

			get response(): any {
				if (this._responseOverride !== undefined) return this._responseOverride;
				return this._inner.response;
			}

			get responseText(): string {
				if (this._responseTextOverride !== undefined) return this._responseTextOverride;
				return this._inner.responseText;
			}

			get responseXML(): Document | null {
				return this._inner.responseXML;
			}

			get withCredentials(): boolean {
				return this._inner.withCredentials;
			}

			set withCredentials(v: boolean) {
				this._inner.withCredentials = v;
			}

			get timeout(): number {
				return this._inner.timeout;
			}

			set timeout(v: number) {
				this._inner.timeout = v;
			}

			get upload(): XMLHttpRequestUpload {
				return this._inner.upload;
			}

			open(method: string, url: string, async: boolean = true, username?: string | null, password?: string | null) {
				this._generation++;
				this._phase = "idle";
				this._matchedHooks = [];
				this._responseOverride = this._responseTextOverride = undefined;
				this._status = 0;
				this._statusText = "";
				this._body = null;
				this._method = method.toUpperCase();
				this._url = String(url);
				for (const hook of Object.values(hooksRef)) {
					if (hook.rewriteUrl && typeof hook.match === "string" && this._url.includes(hook.match)) {
						this._url = hook.rewriteUrl(this._url);
					}
				}
				this._inner.open(this._method, this._url, async, username ?? undefined, password ?? undefined);
				this._responseType = this._inner.responseType || "";
				this._readyState = 1;
				this.dispatchEvent(new Event("readystatechange"));
			}

			send(body?: Document | XMLHttpRequestBodyInit | null) {
				this._body = body ?? null;

				this._matchedHooks = Object.values(hooksRef).filter((h: Hook) => {
					if (!this._url) return false;
					if (typeof h.match === "function") return h.match(this._method, this._url, this._body, this as any);
					return this._url.includes(h.match);
				});

				this._phase = "loading";
				this._inner.send(body as any);
			}

			abort() {
				const generation = this._generation;
				this._inner.abort();
				// Native load may already be complete while an async hook is still running.
				if (generation === this._generation && this._phase === "transforming") this._finish(new ProgressEvent("abort"));
			}

			setRequestHeader(name: string, value: string) {
				this._inner.setRequestHeader(name, value);
			}

			getAllResponseHeaders(): string {
				return this._inner.getAllResponseHeaders();
			}

			getResponseHeader(name: string): string | null {
				return this._inner.getResponseHeader(name);
			}

			overrideMimeType(mime: string) {
				this._inner.overrideMimeType(mime);
			}

			private async _handleLoad(generation: number, event: ProgressEvent) {
				if (this._phase !== "loading") return;
				if (!this._matchedHooks.length) return this._finish(event);
				this._phase = "transforming";

				const ct = (this._inner.getResponseHeader("content-type") || "").toLowerCase();
				const isJSON =
					this.responseType === "json" ||
					ct.includes("application/json") ||
					ct.includes("+json") ||
					/^\s*[\[{]/.test(this._inner.responseText || "");

				let data: any;
				let text: string | undefined;

				if (isJSON) {
					try {
						if (this.responseType === "json") {
							data = structuredClone(this._inner.response);
						} else {
							data = JSON.parse(this._inner.responseText);
						}
					} catch {
						data = this._inner.response;
					}
				} else {
					data = this._inner.response;
				}

				const hasMutator = this._matchedHooks.some((h) => h.mutator);

				if (!hasMutator) {
					await Promise.all(this._matchedHooks.map((h) => Promise.resolve(h.handler(data, this._url, this as any))));
					if (generation === this._generation) this._finish(event);
					return;
				}

				for (const h of this._matchedHooks) {
					if (h.mutator) {
						data = await h.handler(data, this._url, this as any);
					} else {
						await h.handler(data, this._url, this as any);
					}
					if (generation !== this._generation || this._phase !== "transforming") return;
				}

				if (isJSON) {
					try {
						text = typeof data === "string" ? data : JSON.stringify(data);
					} catch {
						text = this._inner.responseText;
					}
				} else {
					text = typeof data === "string" ? data : String(data);
				}

				this._responseOverride = isJSON && this.responseType === "json" ? data : text;
				this._responseTextOverride = text;
				this._finish(event);
			}

			private _finish(event: ProgressEvent) {
				if (this._phase === "idle" || this._phase === "done") return;
				const generation = this._generation;
				this._phase = "done";
				this._status = this._inner.status;
				this._statusText = this._inner.statusText;
				this._readyState = 4;
				this.dispatchEvent(new Event("readystatechange"));
				if (generation === this._generation) this.dispatchEvent(new ProgressEvent(event.type, event));
				if (generation === this._generation) this.dispatchEvent(new ProgressEvent("loadend", event));
			}
		}

		// Replacing an on* handler keeps its position among listeners until the property is cleared.
		for (const type of ["readystatechange", "loadstart", "progress", "load", "error", "abort", "timeout", "loadend"]) {
			const handlers = new WeakMap<HookedXHR, (event: Event) => unknown>();
			function invoke(this: HookedXHR, event: Event) {
				if (handlers.get(this)?.call(this, event) === false) event.preventDefault();
			}
			Object.defineProperty(HookedXHR.prototype, "on" + type, {
				configurable: true,
				enumerable: true,
				get(this: HookedXHR) {
					return handlers.get(this) ?? null;
				},
				set(this: HookedXHR, handler) {
					if (typeof handler === "function") {
						if (!handlers.has(this)) this.addEventListener(type, invoke);
						handlers.set(this, handler);
					} else if (handlers.delete(this)) {
						this.removeEventListener(type, invoke);
					}
				},
			});
		}

		(HookedXHR as any).UNSENT = (OriginalXHR as any).UNSENT;
		(HookedXHR as any).OPENED = (OriginalXHR as any).OPENED;
		(HookedXHR as any).HEADERS_RECEIVED = (OriginalXHR as any).HEADERS_RECEIVED;
		(HookedXHR as any).LOADING = (OriginalXHR as any).LOADING;
		(HookedXHR as any).DONE = (OriginalXHR as any).DONE;

		(HookedXHR.prototype as any).UNSENT = (OriginalXHR as any).UNSENT;
		(HookedXHR.prototype as any).OPENED = (OriginalXHR as any).OPENED;
		(HookedXHR.prototype as any).HEADERS_RECEIVED = (OriginalXHR as any).HEADERS_RECEIVED;
		(HookedXHR.prototype as any).LOADING = (OriginalXHR as any).LOADING;
		(HookedXHR.prototype as any).DONE = (OriginalXHR as any).DONE;

		(window as any).__NativeXMLHttpRequest = OriginalXHR;
		(window as any).XMLHttpRequest = HookedXHR as any;
	},
};

export default xmlHttpRequestHooker;
