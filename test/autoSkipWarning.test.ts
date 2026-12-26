import assert from "node:assert/strict";
import { test } from "node:test";
import { findProceedButton, getProceedTarget } from "../src/inject/plugins/other-autoSkipWarning";

function el(tag: string, props: Record<string, any> = {}, children: any[] = []) {
	const node: any = {
		tag,
		isConnected: true,
		disabled: false,
		textContent: "",
		attrs: {} as Record<string, string>,
		children,
		parent: null,
		clicks: 0,
		...props,
		getAttribute(name: string) {
			return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null;
		},
		matches(sel: string) {
			return sel.split(",").some((s) => {
				const q = s.trim();
				if (q.startsWith("#")) return this.id === q.slice(1);
				if (q.startsWith(".")) return (this.className || "").split(/\s+/).includes(q.slice(1));
				if (q === "[hidden]") return Boolean(this.hidden);
				if (q.includes("aria-hidden")) return this.attrs["aria-hidden"] === "true";
				if (q === '[role="button"]') return this.attrs.role === "button";
				return this.tag === q;
			});
		},
		closest(sel: string) {
			for (let c: any = this; c; c = c.parent) if (c.matches(sel)) return c;
			return null;
		},
		querySelectorAll(sel: string) {
			const out: any[] = [];
			const walk = (n: any) => {
				for (const c of n.children || []) {
					if (c.matches(sel)) out.push(c);
					walk(c);
				}
			};
			walk(this);
			return out;
		},
		click() {
			this.clicks++;
		},
	};
	for (const c of children) c.parent = node;
	return node;
}

test("getProceedTarget 区分可跳过警告、已放行 OK 与登录拦截", () => {
	const interstitial = {
		status: "CONTENT_CHECK_REQUIRED",
		errorScreen: {
			playerInterstitialRenderer: {
				content: {
					interstitialViewModel: {
						primaryButton: {
							buttonViewModel: {
								accessibilityId: "id.interstitial_continue_button",
								titleFormatted: { content: "我了解并希望继续观看" },
								onTap: {
									innertubeCommand: {
										commandMetadata: { webCommandMetadata: { url: "/watch?v=biuD93mFW4o&rco=1" } },
										watchEndpoint: { videoId: "biuD93mFW4o", racyCheckOk: true, contentCheckOk: true },
									},
								},
							},
						},
					},
				},
			},
		},
	};
	assert.deepEqual(getProceedTarget(interstitial, "biuD93mFW4o"), { text: "我了解并希望继续观看" });
	assert.equal(getProceedTarget({ status: "OK" }, "biuD93mFW4o"), "ok");
	assert.equal(
		getProceedTarget(
			{ status: "LOGIN_REQUIRED", errorScreen: { playerErrorMessageRenderer: { button: { buttonRenderer: {} } } } },
			"biuD93mFW4o",
		),
		"block",
	);
	assert.deepEqual(
		getProceedTarget(
			{
				status: "AGE_CHECK_REQUIRED",
				errorScreen: { playerErrorMessageRenderer: { proceedButton: { buttonRenderer: { text: { simpleText: "Proceed" } } } } },
			},
			"biuD93mFW4o",
		),
		{ text: "Proceed" },
	);
});

test("点击新版/经典警告确认按钮且不改 location.href，跳过后和登录外链均不误点", async (t) => {
	const proceed = el("a", { attrs: { href: "/watch?v=biuD93mFW4o&rco=1" }, textContent: "我了解并希望继续观看" });
	const learnMore = el("a", { attrs: { href: "//support.google.com/youtube/answer/2802245" }, textContent: "了解详情" });
	const box = el("yt-interstitial-view-model", {}, [
		el("button-view-model", { className: "interstitialViewModelPrimaryButtonItem" }, [proceed]),
		el("button-view-model", { className: "interstitialViewModelSecondaryButtonItem" }, [learnMore]),
	]);
	const body = el("body", {}, [box]);
	let response: any = { videoDetails: { videoId: "biuD93mFW4o" }, playabilityStatus: { status: "CONTENT_CHECK_REQUIRED" } };
	const globals = {
		location: new URL("https://www.youtube.com/watch?v=biuD93mFW4o"),
		window: Object.assign(new EventTarget(), { setTimeout, clearTimeout }),
		document: Object.assign(new EventTarget(), {
			body,
			querySelector: (s: string) => (s.includes("#movie_player") ? { getPlayerResponse: () => response } : null),
			querySelectorAll: (s: string) => body.querySelectorAll(s),
		}),
		__IS_DEV__: false,
	};
	Object.assign(globalThis, globals);
	t.after(() => {
		plugin.disable?.();
		for (const k of Object.keys(globals)) Reflect.deleteProperty(globalThis, k);
	});

	const plugin = (await import("../src/inject/plugins/other-autoSkipWarning")).default["other.autoSkipWarning"];
	plugin.enable?.();
	assert.equal(proceed.clicks, 1);
	assert.equal(learnMore.clicks, 0);
	assert.equal(globals.location.href, "https://www.youtube.com/watch?v=biuD93mFW4o");

	// Playability turning OK must ignore hidden/leftover warning DOM and stop polling immediately.
	response = { videoDetails: { videoId: "biuD93mFW4o" }, playabilityStatus: { status: "OK" } };
	assert.deepEqual(findProceedButton("biuD93mFW4o"), { done: true, button: null });

	// Pure DOM fallback: ignores Sign-in links, matches legacy #proceed-button and bpctr links.
	response = null;
	const signIn = el("a", { attrs: { href: "https://accounts.google.com/ServiceLogin" }, textContent: "登录" });
	const legacyBtn = el("button", { textContent: "继续" });
	body.children = [el("yt-player-error-message-renderer", {}, [el("div", { id: "button" }, [signIn])])];
	assert.equal(findProceedButton("biuD93mFW4o").button, null);

	body.children = [el("yt-player-error-message-renderer", {}, [el("div", { id: "proceed-button" }, [legacyBtn])])];
	assert.equal(findProceedButton("biuD93mFW4o").button, legacyBtn);

	const bpctr = el("a", { attrs: { href: "/watch?v=biuD93mFW4o&bpctr=1760000000" } });
	body.children = [el("yt-interstitial-view-model", {}, [bpctr])];
	assert.equal(findProceedButton("biuD93mFW4o").button, bpctr);
});
