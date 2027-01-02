import assert from "node:assert/strict";
import { test } from "node:test";
import { getInsightsLanguageVersion } from "../src/inject/util/insightsLanguageVersions.ts";

test("language version queries preserve the upstream reason during cooldown without leaking the response", async (t) => {
	const videoId = "6C-xmYnZ_Rc";
	const request = { videoId, language: "en" };
	Object.assign(globalThis, { window: globalThis, location: new URL("https://www.youtube.com/watch?v=" + videoId) });
	t.after(() => {
		Reflect.deleteProperty(globalThis, "location");
		Reflect.deleteProperty(globalThis, "window");
	});
	let now = Date.now();
	t.mock.method(Date, "now", () => now);
	const playabilityStatus = {
		status: "LOGIN_REQUIRED",
		reason: "Sign in to confirm",
		errorScreen: { playerErrorMessageRenderer: { subreason: { runs: [{ text: "More " }, { text: "information" }] } } },
	};
	const responses = [
		Response.json([{ playerResponse: { playabilityStatus, trackingParams: "private" } }]),
		Response.json({ error: { code: 403, status: "PERMISSION_DENIED", message: "Forbidden" } }, { status: 403 }),
		new Response("Too many requests", { status: 429 }),
		Response.json({ error: { code: 429, status: "RESOURCE_EXHAUSTED" } }),
		Response.json({ playerResponse: { videoDetails: { videoId, title: "Title" } } }),
	];
	const fetch = t.mock.method(globalThis, "fetch", async () => responses.shift()!);
	const blocked = await getInsightsLanguageVersion(request);
	assert.deepEqual(blocked, {
		error: "youtube-blocked",
		details: { httpStatus: 200, playabilityStatus: "LOGIN_REQUIRED", reason: playabilityStatus.reason, subreason: "More information" },
		retryAfterMs: 60000,
	});
	now += 1000;
	assert.deepEqual(await getInsightsLanguageVersion(request), { ...blocked, retryAfterMs: 59000 });
	assert.equal(fetch.mock.callCount(), 1);
	now += 59000;
	assert.deepEqual(await getInsightsLanguageVersion(request), {
		error: "youtube-blocked",
		details: { httpStatus: 403, apiCode: 403, apiStatus: "PERMISSION_DENIED", message: "Forbidden" },
		retryAfterMs: 60000,
	});
	now += 60000;
	assert.deepEqual(await getInsightsLanguageVersion(request), {
		error: "rate-limited",
		details: { httpStatus: 429 },
		retryAfterMs: 60000,
	});
	now += 60000;
	assert.deepEqual(await getInsightsLanguageVersion(request), {
		error: "rate-limited",
		details: { httpStatus: 200, apiCode: 429, apiStatus: "RESOURCE_EXHAUSTED" },
		retryAfterMs: 60000,
	});
	now += 60000;
	const success = await getInsightsLanguageVersion(request);
	assert.ok("title" in success && success.title === "Title");
});
