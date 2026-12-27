import { site } from "../shared/site";
import type { Plugin } from "../types";
import config from "../config";
import { videoPlayer, metadata } from "../shared/player";

function findYouThereText(obj: any): string | undefined {
	return obj?.messages
		?.find((v: any) => v.youThereRenderer)
		?.youThereRenderer?.configData?.youThereData?.showPausedActions?.find((v: any) => v?.openPopupAction)?.openPopupAction?.popup
		?.confirmDialogRenderer?.dialogMessages?.[0]?.runs?.[0]?.text;
}

let dialogObserver: MutationObserver | undefined;
let confirmationTimer: number | undefined;
const pauseText = () =>
	findYouThereText(metadata.video) ||
	findYouThereText(metadata.videoNext) ||
	findYouThereText((window as any).ytInitialPlayerResponse) ||
	findYouThereText((window as any).ytInitialData) ||
	"Video paused. Continue watching?";

function stopWaiting() {
	dialogObserver?.disconnect();
	dialogObserver = undefined;
	window.clearTimeout(confirmationTimer);
	confirmationTimer = undefined;
}

function waitForConfirmation() {
	if (!site.mobile || !videoPlayer.videoStream?.paused || dialogObserver) return;
	// A live collection also covers sheets mounted outside the usual dialog hosts.
	const confirms = document.getElementsByClassName("confirm-dialog-confirm-button");
	function check() {
		if (!videoPlayer.videoStream?.paused) return stopWaiting();
		for (const confirm of confirms) {
			const button = confirm instanceof HTMLButtonElement ? confirm : confirm.querySelector("button");
			if (!button || button.disabled || button.closest("[hidden], [aria-hidden=true]")) continue;
			const dialog = button.closest("ytm-confirm-dialog-renderer, [role=dialog]");
			if (!dialog?.textContent?.includes(pauseText())) continue;
			stopWaiting();
			button.click();
			return;
		}
	}

	dialogObserver = new MutationObserver(check);
	for (const host of document.querySelectorAll(
		"bottom-sheet-container, ytm-popup-container, dialog-container, #dialog-container, .dialog-container",
	)) {
		dialogObserver.observe(host, {
			childList: true,
			subtree: true,
			characterData: true,
			attributeFilter: ["disabled", "hidden", "aria-hidden"],
		});
	}
	// Known hosts react immediately. Back off while waiting for a late host during a long pause.
	let delay = 1500;
	function poll() {
		check();
		if (!dialogObserver) return;
		confirmationTimer = window.setTimeout(poll, delay);
		delay = Math.min(delay * 2, 15000);
	}
	poll();
}

export default {
	"player.settings.nonStop": {
		initPlayer(signal) {
			const video = videoPlayer.videoStream;
			if (!video || !site.mobile) return;
			video.addEventListener(
				"pause",
				() => {
					if (config.get("player.settings.nonStop")) waitForConfirmation();
				},
				{ signal },
			);
			video.addEventListener("play", stopWaiting, { signal });
			signal.addEventListener("abort", stopWaiting, { once: true });
			if (config.get("player.settings.nonStop")) waitForConfirmation();
		},
		enable: waitForConfirmation,
		disable: stopWaiting,
		setup() {
			if (site.mobile) return;
			document.addEventListener("yt-popup-opened", (e) => {
				if (!videoPlayer.videoStream || !config.get("player.settings.nonStop")) return;

				const messages = (e as CustomEvent<HTMLElement>).detail?.querySelectorAll?.<HTMLElement>(
					"tp-yt-paper-dialog-scrollable#scroller yt-formatted-string",
				);
				if (!messages?.length) return;
				const dialogText = Array.from(messages, (node) => node.innerText).join();

				if (!dialogText.includes(pauseText())) return;

				document.querySelectorAll<HTMLElement>("ytmusic-popup-container, ytd-popup-container").forEach((el) => el.click());
			});
		},
	},
} as Record<string, Plugin>;
