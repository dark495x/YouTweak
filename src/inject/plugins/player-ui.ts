import { bodyClass, secToMMDD } from "../util/helper";
import type { Plugin } from "../types";
import { activePlayer, shortsPlayer } from "../shared/player";
import config from "../config";
import type { Config, PlayerHideButtonMode } from "@/defaultConfig";

let progress: HTMLDivElement;
let progressPercent: HTMLDivElement;
let progressTag: HTMLDivElement;

type ProgressTagPosition = "bottom-left" | "bottom-right" | "top-left" | "top-right";

const MIN_PROGRESS_TAG_FONT_SIZE = 8;
const MAX_PROGRESS_TAG_FONT_SIZE = 48;
const MIN_PROGRESS_TAG_OFFSET = 0;
const MAX_PROGRESS_TAG_OFFSET = 200;
const BUTTON_VISIBILITY_CLASSES: Array<[keyof Config, string, string]> = [
	["player.ui.hideButton.autoplay", "yttweak-hide-button-autoplay", "yttweak-show-button-autoplay"],
	["player.ui.hideButton.subtitles", "yttweak-hide-button-subtitles", "yttweak-show-button-subtitles"],
	["player.ui.hideButton.settings", "yttweak-hide-button-settings", "yttweak-show-button-settings"],
	["player.ui.hideButton.miniPlayer", "yttweak-hide-button-miniPlayer", "yttweak-show-button-miniPlayer"],
	["player.ui.hideButton.pip", "yttweak-hide-button-pip", "yttweak-show-button-pip"],
	["player.ui.hideButton.size", "yttweak-hide-button-size", "yttweak-show-button-size"],
	["player.ui.hideButton.remote", "yttweak-hide-button-remote", "yttweak-show-button-remote"],
	["player.ui.hideButton.fullscreen", "yttweak-hide-button-fullscreen", "yttweak-show-button-fullscreen"],
];
const MIN_PROGRESS_HEIGHT = 1;
const MAX_PROGRESS_HEIGHT = 20;
const PROGRESS_INTERVAL_MS = 300;

let videoProgressTimer: number | null = null;

function updateVideoProgress() {
	const player = activePlayer.player;
	if (!player?.isConnected) return;

	const shorts = player.id === "shorts-player";
	const showProgress = !shorts && config.get("player.ui.progress.enable");
	const showTime = config.get("player.ui.progress.enableTag");
	if (!showProgress && !showTime) return;
	if (showProgress && !progress) {
		progress = document.createElement("div");
		progress.className = "yttweak-player-progress";
		progressPercent = document.createElement("div");
		progressPercent.className = "yttweak-player-progress-percent";
		progressPercent.style.setProperty("--yttweak-progress-interval", `${PROGRESS_INTERVAL_MS}ms`);
		progress.appendChild(progressPercent);
		updateProgressStyle();
	}
	if (showTime && !progressTag) {
		progressTag = document.createElement("div");
		progressTag.className = "yttweak-player-progress-tag";
		updateProgressTagStyle();
	}
	if (showProgress && progress.parentElement !== player) player.appendChild(progress);
	if (showTime && progressTag.parentElement !== player) player.appendChild(progressTag);

	// Playback controls use the player API; cached video elements can outlive the active stream.
	let duration = NaN;
	let currentTime = NaN;
	try {
		duration = player.getDuration?.() ?? NaN;
		currentTime = player.getCurrentTime?.() ?? NaN;
	} catch {
		// The player API may not be ready while YouTube is rebuilding the player.
	}
	if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime)) {
		const video = player.querySelector<HTMLVideoElement>("video.html5-main-video, video.video-stream");
		if (video && video.readyState > 0) {
			duration = video.duration;
			currentTime = video.currentTime;
		}
	}
	duration = Number.isFinite(duration) && duration > 0 ? duration : 0;
	currentTime = Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0;
	if (showProgress) {
		const ratio = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
		const previous = progressPercent.style.getPropertyValue("--yttweak-progress-ratio");
		if (previous !== String(ratio)) {
			// Allow one late tick at the current speed, but snap on seeks and long gaps.
			const delta = (ratio - Number(previous)) * duration;
			const step = (PROGRESS_INTERVAL_MS / 1000) * (activePlayer.videoStream?.playbackRate ?? 1);
			progressPercent.classList.toggle("yttweak-progress-smooth", previous !== "" && delta > 0 && delta <= 2 * step);
			progressPercent.style.setProperty("--yttweak-progress-ratio", String(ratio));
		}
	}
	if (!showTime) return;
	const text = player.querySelector(".ytp-live")
		? secToMMDD(currentTime, currentTime > 3600)
		: `${secToMMDD(currentTime, duration > 3600)}/${secToMMDD(duration)}`;
	if (progressTag.textContent !== text) progressTag.textContent = text;
}

function stopVideoProgress() {
	document.removeEventListener("visibilitychange", registerVideoProgressTimer);
	if (videoProgressTimer !== null) window.clearInterval(videoProgressTimer);
	videoProgressTimer = null;
	progress?.remove();
	progressTag?.remove();
}

export function registerVideoProgressTimer() {
	const enabled = activePlayer.player && (config.get("player.ui.progress.enable") || config.get("player.ui.progress.enableTag"));
	if (!enabled) return stopVideoProgress();
	document.addEventListener("visibilitychange", registerVideoProgressTimer);
	if (document.hidden) {
		if (videoProgressTimer !== null) window.clearInterval(videoProgressTimer);
		videoProgressTimer = null;
		return;
	}
	if (videoProgressTimer === null) videoProgressTimer = window.setInterval(updateVideoProgress, PROGRESS_INTERVAL_MS);
	updateVideoProgress();
}

function updateProgressStyle() {
	if (!progress) return;

	let height = Number(config.get("player.ui.progress.height", 2));
	if (!Number.isFinite(height)) {
		height = 2;
	}
	height = Math.min(Math.max(height, MIN_PROGRESS_HEIGHT), MAX_PROGRESS_HEIGHT);

	progress.style.setProperty("--yttweak-progress-height", `${height}px`);
}

function updateProgressTagStyle() {
	if (!progressTag) return;

	const position = config.get("player.ui.progress.tagPosition", "bottom-left") as ProgressTagPosition;
	let fontSize = Number(config.get("player.ui.progress.tagFontSize", 12));
	fontSize = Math.min(Math.max(fontSize, MIN_PROGRESS_TAG_FONT_SIZE), MAX_PROGRESS_TAG_FONT_SIZE);

	let offset = Number(config.get("player.ui.progress.tagOffset", 5));
	if (!Number.isFinite(offset)) {
		offset = 5;
	}
	offset = Math.min(Math.max(offset, MIN_PROGRESS_TAG_OFFSET), MAX_PROGRESS_TAG_OFFSET);

	progressTag.style.setProperty("--yttweak-progress-tag-font-size", `${fontSize}px`);
	progressTag.style.setProperty("--yttweak-progress-tag-offset", `${offset}px`);

	const isTop = position.startsWith("top");
	const isLeft = position.endsWith("left");

	progressTag.style.setProperty("--yttweak-progress-tag-top", isTop ? `var(--yttweak-progress-tag-offset)` : "auto");
	progressTag.style.setProperty("--yttweak-progress-tag-bottom", isTop ? "auto" : `var(--yttweak-progress-tag-offset)`);
	progressTag.style.setProperty("--yttweak-progress-tag-left", isLeft ? `var(--yttweak-progress-tag-offset)` : "auto");
	progressTag.style.setProperty("--yttweak-progress-tag-right", isLeft ? "auto" : `var(--yttweak-progress-tag-offset)`);
}

function syncButtonVisibility() {
	for (const [key, hideClassName, showClassName] of BUTTON_VISIBILITY_CLASSES) {
		const mode = config.get(key) as PlayerHideButtonMode | boolean;
		document.body.classList.toggle(hideClassName, mode === "hide" || mode === true);
		document.body.classList.toggle(showClassName, mode === "show");
	}
}

export default {
	"player.ui.hideButton": {
		setup: syncButtonVisibility,
		configUpdate(oldConfig: Partial<Config>, newConfig: Partial<Config>) {
			if (BUTTON_VISIBILITY_CLASSES.some(([key]) => oldConfig[key] !== newConfig[key])) {
				syncButtonVisibility();
			}
			return false;
		},
	},
	"player.ui.hideCeElement": bodyClass("yttweak-hide-ce_element"),
	"player.ui.progress.enable": {
		videoSrcChange: registerVideoProgressTimer,
		initPlayer(signal) {
			registerVideoProgressTimer();
			signal.addEventListener(
				"abort",
				() => {
					if (!shortsPlayer.player) stopVideoProgress();
				},
				{ once: true },
			);
		},
		enable() {
			document.body.classList.add("yttweak-player-progress-enable");
			registerVideoProgressTimer();
			updateProgressStyle();
		},
		disable() {
			document.body.classList.remove("yttweak-player-progress-enable");
			progress?.remove();
			registerVideoProgressTimer();
		},
		configUpdate(oldConfig, newConfig) {
			const heightChanged = oldConfig["player.ui.progress.height"] !== newConfig["player.ui.progress.height"];

			if (heightChanged) {
				updateProgressStyle();
			}

			return false;
		},
	},
	"player.ui.progress.enableTag": {
		enable() {
			document.body.classList.add("yttweak-player-progress-enable-tag");
			registerVideoProgressTimer();
			updateProgressTagStyle();
		},
		disable() {
			document.body.classList.remove("yttweak-player-progress-enable-tag");
			progressTag?.remove();
			registerVideoProgressTimer();
		},
		configUpdate(oldConfig, newConfig) {
			const fontChanged = oldConfig["player.ui.progress.tagFontSize"] !== newConfig["player.ui.progress.tagFontSize"];
			const positionChanged = oldConfig["player.ui.progress.tagPosition"] !== newConfig["player.ui.progress.tagPosition"];
			const offsetChanged = oldConfig["player.ui.progress.tagOffset"] !== newConfig["player.ui.progress.tagOffset"];

			if (fontChanged || positionChanged || offsetChanged) {
				updateProgressTagStyle();
			}

			return false;
		},
	},
} as Record<string, Plugin>;
