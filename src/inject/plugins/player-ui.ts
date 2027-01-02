import { bodyClass, secToMMDD, setLabelText } from "../util/helper";
import type { Plugin } from "../types";
import { activePlayer, shortsPlayer } from "../shared/player";
import config from "../config";
import type { Config, PlayerHideButtonMode } from "@/defaultConfig";

let progress: HTMLDivElement;
let progressBuffer: HTMLDivElement;
let bufferedRatio = 0;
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
let progressBinding: AbortController | undefined;
let progressMotion: { duration: number; steps: number; animations: Animation[] } | undefined;

function cancelProgressMotion() {
	if (!progressMotion) return;
	for (const animation of progressMotion.animations) animation.cancel();
	progressMotion = undefined;
}

function syncProgressMotion(currentTime: number, duration: number) {
	if (!duration) return cancelProgressMotion();
	const video = activePlayer.videoStream;
	const rate =
		video && !video.paused && !video.ended && !video.seeking && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
			? video.playbackRate
			: 0;
	const position = Math.min(currentTime, duration) * 1000;
	// Aim for 30 steps per real second, with subpixel increments even on a short video at 4K.
	const steps = Math.max(4096, Math.ceil((duration * 30) / (video?.playbackRate || 1)));
	if (progressMotion?.duration !== duration || progressMotion.steps !== steps) {
		cancelProgressMotion();
		// Move the rounded tip without scaling it. Only the gradient changes length.
		const timing: KeyframeAnimationOptions = {
			duration: duration * 1000,
			easing: `steps(${steps})`,
			fill: "both",
		};
		progressMotion = {
			duration,
			steps,
			animations: [
				progressPercent.animate({ transform: ["translateX(-100%)", "translateX(0%)"] }, timing),
				progressPercent.firstElementChild!.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, timing),
			],
		};
	} else {
		// The browser advances both transforms. Only correct drift or a playback state change.
		const clock = progressMotion.animations[0];
		if (clock.playbackRate === rate && Math.abs(Number(clock.currentTime) - position) <= (rate ? 100 : 0)) return;
	}
	for (const animation of progressMotion.animations) {
		animation.playbackRate = rate;
		animation.currentTime = position;
	}
}

function updateBufferedProgress() {
	const video = activePlayer.videoStream;
	if (!progressBuffer || !video) return;
	let ratio = 0;
	if (progressMotion) {
		// After a seek, a later buffered range may be separated by an unloaded gap.
		const { buffered, currentTime } = video;
		for (let i = 0; i < buffered.length; i++) {
			if (buffered.start(i) > currentTime) break;
			const end = buffered.end(i);
			if (end < currentTime) continue;
			ratio = Math.min(end / progressMotion.duration, 1);
			break;
		}
	}
	if (ratio === bufferedRatio) return;
	bufferedRatio = ratio;
	progressBuffer.style.transform = `scaleX(${ratio})`;
}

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
		progressBuffer = document.createElement("div");
		progressBuffer.className = "yttweak-player-progress-buffer";
		progress.appendChild(progressBuffer);
		progressPercent = document.createElement("div");
		progressPercent.className = "yttweak-player-progress-percent";
		progressPercent.appendChild(document.createElement("div"));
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
	const live = !!player.querySelector(".ytp-live");
	if (showProgress) {
		if (progress.hidden !== live) progress.hidden = live;
		syncProgressMotion(currentTime, live ? 0 : duration);
	}
	if (!showTime) return;
	const text = live ? secToMMDD(currentTime, currentTime > 3600) : `${secToMMDD(currentTime, duration > 3600)}/${secToMMDD(duration)}`;
	setLabelText(progressTag, text);
}

function stopVideoProgress() {
	progressBinding?.abort();
	cancelProgressMotion();
	progress?.remove();
	progressTag?.remove();
}

export function bindVideoProgress() {
	const showProgress = activePlayer.player?.id !== "shorts-player" && config.get("player.ui.progress.enable");
	if (!activePlayer.player || (!showProgress && !config.get("player.ui.progress.enableTag"))) return stopVideoProgress();
	progressBinding?.abort();
	progressBinding = new AbortController();
	const { signal } = progressBinding;
	document.addEventListener("visibilitychange", bindVideoProgress, { signal });
	if (!showProgress || document.hidden) {
		cancelProgressMotion();
		progress?.remove();
	}
	if (document.hidden) return;
	const events = ["timeupdate", "durationchange"];
	if (showProgress) events.push("playing", "pause", "waiting", "seeking", "seeked", "ratechange", "ended");
	for (const type of events) {
		activePlayer.videoStream?.addEventListener(type, updateVideoProgress, { signal });
	}
	updateVideoProgress();
	if (showProgress) {
		for (const type of ["progress", "durationchange", "seeking", "seeked", "emptied"]) {
			activePlayer.videoStream?.addEventListener(type, updateBufferedProgress, { signal });
		}
		updateBufferedProgress();
	}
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
		videoSrcChange: bindVideoProgress,
		initPlayer(signal) {
			bindVideoProgress();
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
			bindVideoProgress();
			updateProgressStyle();
		},
		disable() {
			document.body.classList.remove("yttweak-player-progress-enable");
			bindVideoProgress();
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
			bindVideoProgress();
			updateProgressTagStyle();
		},
		disable() {
			document.body.classList.remove("yttweak-player-progress-enable-tag");
			progressTag?.remove();
			bindVideoProgress();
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
