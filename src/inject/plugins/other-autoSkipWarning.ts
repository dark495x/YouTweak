import { watchVideoId } from "../../util/watchVideoId";
import { metadata, videoPlayer } from "../shared/player";
import { site } from "../shared/site";
import type { Plugin } from "../types";

const CONTAINERS =
	"yt-interstitial-view-model, yt-player-interstitial-renderer, yt-player-error-message-renderer, ytd-player-error-message-renderer, ytm-player-error-message-renderer";
const CONTROLS = 'a, button, [role="button"], tp-yt-paper-button';
const RETRY_DELAYS = [0, 150, 400, 900, 1800, 3000];

let controller: AbortController | undefined;
let timer: number | undefined;
let clicked = new WeakSet<Element>();
let lastId = "";
let attempts = 0;
let lastAttempt = 0;
let initialUrl = "";

const textOf = (v: any): string =>
	(typeof v === "string" ? v : (v?.content ?? v?.simpleText ?? v?.runs?.map((r: any) => r?.text || "").join("") ?? ""))
		.trim()
		.replace(/\s+/g, " ");

function isSameVideoHref(href: string, videoId: string, requireConfirmParam: boolean) {
	try {
		const url = new URL(href, location.origin);
		if (url.origin !== location.origin || watchVideoId(url.href) !== videoId) return false;
		return !requireConfirmParam || ["rco", "has_verified", "bpctr"].some((p) => url.searchParams.has(p));
	} catch {
		return false;
	}
}

export function getProceedTarget(status: any, videoId: string): "ok" | "block" | { text: string } | null {
	if (!status || typeof status !== "object") return null;
	if (status.status === "OK") return "ok";

	const err = status.errorScreen;
	const primary = err?.playerInterstitialRenderer?.content?.interstitialViewModel?.primaryButton?.buttonViewModel;
	if (primary) {
		const cmd = primary.onTap?.innertubeCommand;
		if (cmd?.signInEndpoint || cmd?.urlEndpoint || cmd?.ypcGetOffersEndpoint || cmd?.browseEndpoint) return "block";
		const ep = cmd?.watchEndpoint;
		const url = cmd?.commandMetadata?.webCommandMetadata?.url;
		const ok =
			(ep && (!ep.videoId || ep.videoId === videoId) && (ep.contentCheckOk || ep.racyCheckOk || isSameVideoHref(url, videoId, true))) ||
			/continue|proceed/i.test(primary.accessibilityId || "") ||
			Boolean(cmd?.signalServiceEndpoint || cmd?.confirmContentCheck || cmd?.verifyContent);
		return ok ? { text: textOf(primary.titleFormatted ?? primary.title) } : "block";
	}

	const legacy = err?.playerErrorMessageRenderer?.proceedButton;
	if (legacy) {
		const btn = legacy.buttonRenderer ?? legacy.buttonViewModel;
		const cmd = btn?.command ?? btn?.serviceEndpoint ?? btn?.navigationEndpoint ?? btn?.onTap?.innertubeCommand;
		if (cmd?.signInEndpoint || cmd?.urlEndpoint || cmd?.ypcGetOffersEndpoint) return "block";
		return { text: textOf(btn?.text ?? btn?.titleFormatted ?? btn?.title) };
	}

	if (status.status === "CONTENT_CHECK_REQUIRED" || status.status === "AGE_CHECK_REQUIRED") return { text: "" };
	if (status.status === "LOGIN_REQUIRED" || err?.playerErrorMessageRenderer?.button) return "block";
	return null;
}

function readPlayability(videoId: string) {
	const player =
		videoPlayer.player ??
		document.querySelector<any>(site.mobile ? "#player-container-id #movie_player" : "ytd-player #movie_player, #player-api #movie_player");
	const sources = [
		player?.getPlayerResponse?.(),
		site.mobile ? null : document.querySelector<any>("ytd-watch-flexy")?.playerData,
		metadata.video,
		(window as any).ytInitialPlayerResponse,
	];
	for (const res of sources) {
		if (!res?.playabilityStatus) continue;
		const id = res.videoDetails?.videoId;
		if (id ? id === videoId : res !== (window as any).ytInitialPlayerResponse || location.href === initialUrl) return res.playabilityStatus;
	}
	return null;
}

function isVisible(el: Element) {
	if (!el.isConnected || el.closest("[hidden], [aria-hidden='true']")) return false;
	if (typeof getComputedStyle === "function") {
		const s = getComputedStyle(el);
		if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0") return false;
	}
	const rect = el.getBoundingClientRect?.();
	return !rect || rect.width > 0 || rect.height > 0;
}

export function findProceedButton(videoId: string): { done: boolean; button: HTMLElement | null } {
	const target = getProceedTarget(readPlayability(videoId), videoId);
	if (target === "ok" || target === "block") return { done: true, button: null };

	const safe = (el: Element | null): el is HTMLElement => {
		if (!el || !isVisible(el) || (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return false;
		if (el.closest(".interstitialViewModelSecondaryButtonItem, #subreason")) return false;
		const href = el.getAttribute("href");
		return (href === null || isSameVideoHref(href, videoId, false)) && typeof (el as HTMLElement).click === "function";
	};

	for (const box of document.querySelectorAll(CONTAINERS)) {
		if (box.closest("#inline-preview-player") || !isVisible(box)) continue;
		const host = (box.closest("yt-playability-error-supported-renderers") ?? box) as any;
		const data = host.data ?? host.__data?.data;
		const info = target ?? (data ? getProceedTarget(data.playabilityStatus ?? { errorScreen: data }, videoId) : null);
		if (info === "ok" || info === "block") return { done: true, button: null };

		const controls = [...box.querySelectorAll(CONTROLS)].filter(safe);
		const byHref = controls.find((el) => isSameVideoHref(el.getAttribute("href") || "", videoId, true));
		if (byHref) return { done: true, button: byHref };

		if (info?.text) {
			const byText = controls.find((el) => textOf(el.textContent) === info.text || textOf(el.getAttribute("aria-label")) === info.text);
			if (byText) return { done: true, button: byText };
		}

		const fallback = controls.find(
			(el) =>
				el.closest("#proceed-button") ||
				(info && el.closest(".interstitialViewModelPrimaryButtonItem") && el.getAttribute("href") === null),
		);
		if (fallback) return { done: true, button: fallback };
	}
	return { done: false, button: null };
}

function probe(step = 0) {
	window.clearTimeout(timer);
	timer = undefined;
	if (!controller) return;

	const id = watchVideoId(location.href);
	if (id !== lastId) {
		lastId = id;
		attempts = 0;
		lastAttempt = 0;
	}
	if (!id || attempts >= 2 || Date.now() - lastAttempt < 1500) return;

	const { done, button } = findProceedButton(id);
	if (button && !clicked.has(button)) {
		clicked.add(button);
		attempts++;
		lastAttempt = Date.now();
		button.click();
		return;
	}
	if (!done && step + 1 < RETRY_DELAYS.length) {
		timer = window.setTimeout(() => probe(step + 1), RETRY_DELAYS[step + 1] - RETRY_DELAYS[step]);
	}
}

export default {
	"other.autoSkipWarning": {
		enable() {
			if (controller) return;
			controller = new AbortController();
			initialUrl = location.href;
			clicked = new WeakSet();
			lastId = "";
			attempts = lastAttempt = 0;
			const start = () => probe(0);
			for (const name of ["yt-navigate-finish", "yt-page-data-updated", "yt-player-updated", "state-navigateend"])
				document.addEventListener(name, start, { signal: controller.signal });
			window.addEventListener("popstate", start, { signal: controller.signal });
			start();
		},
		disable() {
			window.clearTimeout(timer);
			timer = undefined;
			controller?.abort();
			controller = undefined;
		},
	},
} satisfies Record<string, Plugin>;
