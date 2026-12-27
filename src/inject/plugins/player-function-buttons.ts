import { site } from "../shared/site";
import { widgetStates } from "../shared/widget";
import { watchVideoId } from "../../util/watchVideoId";
import { buttonOrder, functionButtons, subtitleButton, widgets, type ButtonId } from "../../util/functionButtons";
import { toggleSubtitlePanel } from "../util/subtitlePanel";
import { selectSubtitleTrack } from "./player-subtitle-language";
import wirelessRedstone from "../wirelessRedstone";
import { i18n } from "../i18n";
import config from "../config";
import { createLogger } from "../../logger";
import type { Plugin } from "../types";
import { activePlayer, videoPlayer } from "../shared/player";
import { keepPlayerFocus, touchPlayer } from "../util/helper";
import { watchPlayerControlTaps } from "../util/playerControlCollapse";

const logger = createLogger("player-function-buttons");

let playerTransformStyle: HTMLStyleElement | null = null;
export let yttBtnBox: HTMLDivElement | null = null;
let yttBtnRotate: HTMLButtonElement | null = null;
let yttBtnMirror: HTMLButtonElement | null = null;
let yttBtnScreenshot: HTMLButtonElement | null = null;

export let rotation = 0;
export let isMirror = false;

function ensurePlayerTransformStyle() {
	if (playerTransformStyle) return;

	playerTransformStyle = document.createElement("style");
	playerTransformStyle.id = "yttweak-player-transform";
	document.head.appendChild(playerTransformStyle);
}

function updatePlayerTransformStyle() {
	ensurePlayerTransformStyle();
	if (!playerTransformStyle) return;
	if (rotation === 0 && !isMirror) {
		playerTransformStyle.textContent = "";
		return;
	}
	if (!activePlayer.videoStream || !activePlayer.player) return;

	let transformStr = `rotate(${rotation}deg)`;

	if (isMirror) {
		transformStr += " scaleX(-1)";
	}

	if (rotation == 90 || rotation == 270) {
		if (activePlayer.videoStream.videoHeight > activePlayer.videoStream.videoWidth) {
			transformStr += ` scale(${activePlayer.player.clientWidth / activePlayer.player.clientHeight})`;
		} else {
			transformStr += ` scale(${activePlayer.player.clientHeight / activePlayer.player.clientWidth})`;
		}
	}

	playerTransformStyle.textContent = `
		#${activePlayer.player.id}${site.mobile ? ":not(.ad-showing)" : ""} video {
			transform: ${transformStr} !important;
		}
	`;
}

function sanitizeFileName(value: string) {
	return (
		value
			.replace(/[<>:"/\\|?*\x00-\x1f]/g, " ")
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 120) || (__APP_BRANDING__.isSafari ? "video" : "youtube-video")
	);
}

function formatTimestamp(seconds: number) {
	const safeSeconds = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
	const h = Math.floor(safeSeconds / 3600);
	const m = Math.floor((safeSeconds % 3600) / 60);
	const s = safeSeconds % 60;

	return h > 0
		? `${h.toString().padStart(2, "0")}-${m.toString().padStart(2, "0")}-${s.toString().padStart(2, "0")}`
		: `${m.toString().padStart(2, "0")}-${s.toString().padStart(2, "0")}`;
}

function getScreenshotFileName(video: HTMLVideoElement) {
	const title =
		activePlayer.player?.getVideoData?.()?.title ||
		activePlayer.player?.getPlayerResponse?.()?.videoDetails?.title ||
		document.title.replace(/\s+-\s+YouTube$/, "");

	return `${sanitizeFileName(title)}-${formatTimestamp(video.currentTime)}.png`;
}

function prepareScreenshotWindowDocument(screenshotWindow: Window) {
	const screenshotDocument = screenshotWindow.document;
	screenshotWindow.stop();
	screenshotDocument.title = i18n.screenshot + " · " + i18n.screenshot_save;

	const head = screenshotDocument.head || screenshotDocument.documentElement.appendChild(screenshotDocument.createElement("head"));
	const body = screenshotDocument.body || screenshotDocument.documentElement.appendChild(screenshotDocument.createElement("body"));
	if (!screenshotDocument.getElementById("yttweak-screenshot-window-style")) {
		const style = screenshotDocument.createElement("style");
		style.id = "yttweak-screenshot-window-style";
		style.textContent = `
			html,
			body {
				margin: 0;
				width: 100%;
				height: 100%;
				background: #111;
				color: #fff;
				font-family: system-ui, sans-serif;
			}
			body {
				display: flex;
				align-items: center;
				justify-content: center;
			}
			img {
				display: block;
				max-width: 100%;
				max-height: 100%;
				object-fit: contain;
			}
			.yttweak-screenshot-message {
				padding: 24px;
				text-align: center;
				font-size: 14px;
			}
		`;
		head.appendChild(style);
	}

	return body;
}

function showScreenshotWindowMessage(screenshotWindow: Window | null, message: string) {
	try {
		if (!screenshotWindow || screenshotWindow.closed) return;
		const body = prepareScreenshotWindowDocument(screenshotWindow);
		body.replaceChildren();
		const messageElement = screenshotWindow.document.createElement("div");
		messageElement.className = "yttweak-screenshot-message";
		messageElement.textContent = message;
		body.appendChild(messageElement);
	} catch (error) {
		logger.warn("Failed to update video screenshot window:", error);
	}
}

function openScreenshotWindow() {
	const popupWidth = Math.min(Math.max(activePlayer.videoStream?.videoWidth ?? 1280, 640), 1600);
	const popupHeight = Math.min(Math.max(activePlayer.videoStream?.videoHeight ?? 720, 420), 1000);
	const screenshotWindow = window.open("about:blank", "_blank", `popup=yes,width=${popupWidth},height=${popupHeight}`);

	if (!screenshotWindow) {
		logger.warn("Failed to open video screenshot window.");
		return null;
	}

	showScreenshotWindowMessage(screenshotWindow, i18n.screenshot_generating);
	screenshotWindow.focus();

	return screenshotWindow;
}

function showScreenshotBlob(screenshotWindow: Window | null, blob: Blob, fileName: string) {
	if (!screenshotWindow || screenshotWindow.closed) {
		return;
	}

	const imageUrl = URL.createObjectURL(blob);
	try {
		const body = prepareScreenshotWindowDocument(screenshotWindow);
		body.replaceChildren();

		const image = screenshotWindow.document.createElement("img");
		image.src = imageUrl;
		image.alt = fileName;
		image.title = i18n.screenshot_save;
		body.appendChild(image);
		screenshotWindow.addEventListener(
			"keydown",
			(event) => {
				if (!event.ctrlKey || event.key.toLowerCase() !== "s") {
					return;
				}

				event.preventDefault();
				event.stopPropagation();

				const link = screenshotWindow.document.createElement("a");
				link.href = imageUrl;
				link.download = fileName;
				link.style.display = "none";
				body.appendChild(link);
				link.click();
				link.remove();
			},
			true,
		);
		screenshotWindow.addEventListener("unload", () => URL.revokeObjectURL(imageUrl), { once: true });
		screenshotWindow.focus();
	} catch (error) {
		URL.revokeObjectURL(imageUrl);
		logger.warn("Failed to show video screenshot window:", error);
	}
}

function downloadCurrentVideoFrame() {
	touchPlayer();

	const video = activePlayer.videoStream;
	if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) {
		logger.warn("Video frame is not ready for screenshot.");
		return false;
	}

	const canvas = document.createElement("canvas");
	canvas.width = video.videoWidth;
	canvas.height = video.videoHeight;

	const context = canvas.getContext("2d");
	if (!context) {
		logger.warn("Canvas 2D context is not available.");
		return false;
	}

	const screenshotWindow = openScreenshotWindow();
	if (!screenshotWindow) return false;

	try {
		context.drawImage(video, 0, 0, canvas.width, canvas.height);
		canvas.toBlob((blob) => {
			if (!blob) {
				logger.warn("Failed to export video screenshot.");
				showScreenshotWindowMessage(screenshotWindow, i18n.screenshot_failed);
				return;
			}

			showScreenshotBlob(screenshotWindow, blob, getScreenshotFileName(video));
		}, "image/png");
		return true;
	} catch (error) {
		logger.error("Failed to capture video screenshot:", error);
		showScreenshotWindowMessage(screenshotWindow, i18n.screenshot_failed);
		return false;
	}
}

export function rotateVideo(deltaDegrees: 90 | -90 = 90) {
	touchPlayer();
	rotation = (rotation + deltaDegrees + 360) % 360;
	yttBtnRotate?.setAttribute("text", `${rotation}`);
	updatePlayerTransformStyle();
	return rotation;
}

export function toggleMirrorVideo() {
	touchPlayer();
	isMirror = !isMirror;
	yttBtnMirror?.setAttribute("text", isMirror ? `⬅` : `➡`);
	updatePlayerTransformStyle();
	return isMirror;
}

export function resetVideoRotationAndMirror() {
	rotation = 0;
	isMirror = false;
	yttBtnRotate?.setAttribute("text", "0");
	yttBtnMirror?.setAttribute("text", "➡");
	updatePlayerTransformStyle();
}

export function captureVideoScreenshot() {
	return downloadCurrentVideoFrame();
}

export function createBox() {
	ensurePlayerTransformStyle();
	const leftControls = videoPlayer.buttonBar ?? videoPlayer.player?.querySelector(".ytp-left-controls");
	if (!leftControls) return;
	if (!yttBtnBox) {
		yttBtnBox = document.createElement("div");
		yttBtnBox.addEventListener("mousedown", keepPlayerFocus);
		yttBtnBox.className = "yttweak-player-function-buttons";
		yttBtnBox.hidden = true;
	}
	if (yttBtnBox.parentElement !== leftControls) {
		leftControls.insertBefore(
			yttBtnBox,
			videoPlayer.buttonBar ? leftControls.firstChild : leftControls.querySelector(".ytp-volume-area"),
		);
	}
}

export function createFunctionButton(id: ButtonId | "mobile-volume", label: string) {
	const button = document.createElement("button");
	button.type = "button";
	button.dataset.buttonId = id;
	button.className = id === "mobile-volume" ? "yttweak-mobile-volume" : "yttweak-function-button-" + id;
	button.title = label;
	button.setAttribute("aria-label", label);
	return button;
}

// Existing custom CSS uses these flags even before the first player mounts.
function syncLegacyButtonClasses() {
	for (const { icon, key } of functionButtons) {
		if (icon === "volume-booster") document.body.classList.toggle("yttweak-player-enable-volume-booster", config.get(key));
		else if (icon === "rotate" || icon === "mirror" || icon === "screenshot")
			document.body.classList.toggle(`yttweak-player-enable-${icon}-button`, config.get(key));
	}
}

export function updateFunctionButtons() {
	if (!yttBtnBox) return;
	const buttons = new Map(Array.from(yttBtnBox.querySelectorAll("button"), (button) => [button.dataset.buttonId, button]));
	const shorts = videoPlayer.buttonBar?.classList.contains("shorts") ?? false;
	let index = 0;
	let first: HTMLButtonElement | undefined;
	for (const id of buttonOrder(config.get("player.ui.functionButtons.order"))) {
		const button = buttons.get(site.mobile && id === "volume-booster" ? "mobile-volume" : id);
		if (!button) continue;
		if (yttBtnBox.children[index] !== button) yttBtnBox.insertBefore(button, yttBtnBox.children[index]);
		index++;
		const key = button.dataset.buttonId === "mobile-volume" ? "mobile.volume" : functionButtons.find((item) => item.icon === id)!.key;
		const enabled = config.get(key);
		button.hidden = !enabled || (shorts && (id === "metronome" || id === "club"));
		if (!button.hidden && !first) first = button;
		button.classList.toggle("yttweak-function-button-collapse-anchor", button === first);
	}
	yttBtnBox.hidden = !first;
	videoPlayer.requestLayout?.();
}

const widgetButtons = [
	...widgets,
	{
		key: null,
		button: subtitleButton.key,
		id: subtitleButton.icon,
		icon: subtitleButton.path,
		message: "caption_panel",
	} as const,
].map(({ key, button, id, icon, message }) => {
	let control: HTMLButtonElement | undefined;
	function refresh() {
		if (!control) return;
		if (key) control.setAttribute("aria-pressed", String(widgetStates.get(key)?.active ?? false));
		else control.setAttribute("aria-haspopup", "dialog");
	}
	const plugin: Plugin = {
		initPlayer() {
			createBox();
			if (!yttBtnBox || control) return;
			control = createFunctionButton(id, i18n[message]);
			control.classList.add("yttweak-widget-button");
			if (key) widgetStates.get(key)!.refresh = refresh;
			const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.setAttribute("viewBox", "0 0 24 24");
			const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
			path.setAttribute("d", icon);
			svg.append(path);
			control.append(svg);
			control.onclick = (event) => {
				event.stopPropagation();
				event.preventDefault();
				touchPlayer();
				if (!key) return toggleSubtitlePanel(selectSubtitleTrack);
				const state = widgetStates.get(key);
				const id = watchVideoId(location.href);
				if (state && id && config.get(`${key}.musicOnly` as const)) {
					if (state.override === id && state.active) {
						state.override = "";
						state.sync();
						return;
					}
					if (!state.active) {
						state.override = id;
						if (config.get(key)) return state.sync();
					}
				}
				// Wait for storage confirmation so the isolated loader sees the new state too.
				wirelessRedstone.send("setConfig", { settings: { [key]: !config.get(key) } });
			};
			yttBtnBox.appendChild(control);
			refresh();
		},
		configUpdate(previous, next) {
			if (key && previous[key] !== next[key]) refresh();
			return false;
		},
	};
	return [button, plugin] as const;
});

export default {
	...Object.fromEntries(widgetButtons),
	"player.ui.functionButtons.enableRotateButton": {
		initPlayer() {
			createBox();

			if (!yttBtnRotate) {
				yttBtnRotate = createFunctionButton("rotate", i18n.rotate);
				yttBtnRotate.setAttribute("text", `${rotation}`);
				yttBtnRotate.onclick = () => {
					rotateVideo(90);
				};
				yttBtnBox?.appendChild(yttBtnRotate);
			}
		},
		disable() {
			rotation = 0;
			yttBtnRotate?.setAttribute("text", "0");
			updatePlayerTransformStyle();
		},
	},
	"player.ui.functionButtons.enableMirrorButton": {
		initPlayer() {
			createBox();

			// mirror button
			if (!yttBtnMirror) {
				yttBtnMirror = createFunctionButton("mirror", i18n.mirror);
				yttBtnMirror.setAttribute("text", `➡`);
				yttBtnMirror.onclick = () => {
					toggleMirrorVideo();
				};
				yttBtnBox?.appendChild(yttBtnMirror);
			}
		},
		disable() {
			isMirror = false;
			yttBtnMirror?.setAttribute("text", "➡");
			updatePlayerTransformStyle();
		},
	},
	"player.ui.functionButtons.enableScreenshotButton": {
		initPlayer() {
			createBox();

			if (!yttBtnScreenshot) {
				yttBtnScreenshot = createFunctionButton("screenshot", i18n.capture_frame);
				yttBtnScreenshot.onclick = (event) => {
					event.preventDefault();
					event.stopPropagation();
					downloadCurrentVideoFrame();
				};
				yttBtnBox?.appendChild(yttBtnScreenshot);
			}
		},
	},
	"player.ui.functionButtons.collapseButtons": {
		setup() {
			if (site.mobile) document.addEventListener("yttweak-mobile-video-change", resetVideoRotationAndMirror);
			else syncLegacyButtonClasses();
		},
		initPlayer(signal) {
			watchPlayerControlTaps(signal);
			if (site.mobile && (rotation || isMirror)) updatePlayerTransformStyle();
			updateFunctionButtons();
		},
		configUpdate(previous, next) {
			if (
				previous["player.ui.functionButtons.order"] !== next["player.ui.functionButtons.order"] ||
				functionButtons.some(({ key }) => previous[key] !== next[key])
			) {
				if (!site.mobile) syncLegacyButtonClasses();
				updateFunctionButtons();
			}
			return false;
		},
	},
} as Record<string, Plugin>;
