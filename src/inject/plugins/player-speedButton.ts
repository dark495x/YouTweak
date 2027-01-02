import { site } from "../shared/site";
import { speedOptions } from "../../defaultConfig";
import { adjacentSpeed, clampSpeed, getEnabledSpeeds, getWheelSpeed, interpolateSpeed } from "../shared/speed";
import { watchVideoId } from "../../util/watchVideoId";
import { isMusicVideo } from "../../util/musicVideo";
import config from "../config";
import { createPitchButton } from "../util/pitch";
import { activePlayer, metadata, shortsPlayer, videoPlayer } from "../shared/player";
import { createLogger } from "../../logger";
import { getPlaybackChannel, keepPlayerFocus, touchPlayer } from "../util/helper";
import { dismissOutsideMobilePanel } from "../util/mobilePanels";
import { consumePlayerTap, dragDirection, hasHorizontalScroll, type PlayerDrag } from "../util/playerControlCollapse";

import type { Plugin } from "../types";
import memory from "../memory";
import type { MemoryChange } from "@/memory";

const logger = createLogger("player-speedButton");

const speedButtons: HTMLButtonElement[] = [];
let speedButtonDiv: HTMLDivElement | null = null;
let activeSpeedButton: HTMLButtonElement | null = null;
let speedSliderValue: HTMLDivElement | null = null;
let lastPlaybackSpeed = 1;
let sliderTimer: ReturnType<typeof setTimeout> | undefined;
let speedPointer: (PlayerDrag & { id: number; button: HTMLButtonElement | null; dragging: boolean }) | null = null;
let speedMemoryTimer: ReturnType<typeof setTimeout> | undefined;
let pendingSpeedMemory: MemoryChange[] = [];
let speedRevision = 0;
type StartingSpeed = { id: string; channel: string; revision?: number; speed?: number };
const startingSpeeds = new WeakMap<HTMLVideoElement, StartingSpeed>();

const SLIDER_DISPLAY_MS = 500;
const MOUSE_DRAG_THRESHOLD = 3;
const SLIDER_TRACK_SIDE_OFFSET = 24;

function formatSpeed(speed: number) {
	return String(Number(speed.toFixed(4)));
}

function nearlyEqual(a: number, b: number) {
	return Math.abs(a - b) < 0.001;
}

function playbackVideoId() {
	return location.pathname.startsWith("/shorts/") ? activePlayer.player?.getVideoData?.()?.video_id : watchVideoId(location.href);
}

function getSpeedButtonSpeed(button: HTMLButtonElement) {
	return Number(button.getAttribute("speed"));
}

function isEnabledSpeed(speed: number, enabledSpeeds: number[]) {
	return enabledSpeeds.some((enabledSpeed) => nearlyEqual(enabledSpeed, speed));
}

function isSpeedSliderEnabled() {
	return config.get("player.ui.enableSpeedButtons") && config.get("player.ui.enableSpeedSlider") && getEnabledSpeeds().length > 1;
}

export function getCurrentPlaybackSpeed() {
	const speed = Number(activePlayer.videoStream?.playbackRate ?? activePlayer.player?.getPlaybackRate?.() ?? lastPlaybackSpeed);
	return Number.isFinite(speed) && speed > 0 ? speed : lastPlaybackSpeed;
}

function findFallbackSpeedButton(speed: number, enabledSpeeds = getEnabledSpeeds()) {
	let fallback = null as HTMLButtonElement | null;
	for (const button of speedButtons) {
		const buttonSpeed = getSpeedButtonSpeed(button);
		if (!isEnabledSpeed(buttonSpeed, enabledSpeeds)) continue;
		if (!fallback || Math.abs(buttonSpeed - speed) < Math.abs(getSpeedButtonSpeed(fallback) - speed)) {
			fallback = button;
		}
	}
	return fallback;
}

function updateSpeedButtonState(speed: number, preferredButton?: HTMLButtonElement | null) {
	const enabledSpeeds = getEnabledSpeeds();
	const exactButton = speedButtons.find((button) => {
		const buttonSpeed = getSpeedButtonSpeed(button);
		return nearlyEqual(buttonSpeed, speed) && isEnabledSpeed(buttonSpeed, enabledSpeeds);
	});
	const nextActiveButton =
		exactButton ||
		(isSpeedSliderEnabled() || speedButtonDiv?.classList.contains("yttweak-collapsed") || preferredButton
			? preferredButton && isEnabledSpeed(getSpeedButtonSpeed(preferredButton), enabledSpeeds)
				? preferredButton
				: findFallbackSpeedButton(speed, enabledSpeeds)
			: null);

	if (activeSpeedButton && activeSpeedButton !== nextActiveButton) {
		activeSpeedButton.dataset.speedLabel = formatSpeed(getSpeedButtonSpeed(activeSpeedButton));
		activeSpeedButton.classList.remove("yttweak-speed-button-active");
	}
	activeSpeedButton = nextActiveButton ?? null;
	if (nextActiveButton) {
		const label = formatSpeed(speed);
		if (nextActiveButton.dataset.speedLabel !== label) nextActiveButton.dataset.speedLabel = label;
		nextActiveButton.classList.toggle("yttweak-speed-button-active", true);
	}
}

function getSliderProgress(speed: number) {
	const enabledSpeeds = getEnabledSpeeds();
	if (enabledSpeeds.length < 2) return 0;

	const clampedSpeed = clampSpeed(speed, enabledSpeeds);
	const lastIndex = enabledSpeeds.length - 1;
	if (nearlyEqual(clampedSpeed, enabledSpeeds[0])) return 0;
	if (nearlyEqual(clampedSpeed, enabledSpeeds[lastIndex])) return 1;

	for (let i = 0; i < lastIndex; i++) {
		const start = enabledSpeeds[i];
		const end = enabledSpeeds[i + 1];
		if (clampedSpeed >= start && clampedSpeed <= end) {
			const segmentProgress = (clampedSpeed - start) / (end - start);
			return (i + segmentProgress) / lastIndex;
		}
	}
	return clampedSpeed < enabledSpeeds[0] ? 0 : 1;
}

function updateSliderPosition(speed: number) {
	speedButtonDiv?.style.setProperty("--yttweak-speed-slider-progress", `${getSliderProgress(speed) * 100}%`);
	if (speedSliderValue) {
		speedSliderValue.innerText = `${formatSpeed(speed)}x`;
	}
}

function hideSpeedSlider() {
	speedPointer = null;
	if (sliderTimer) clearTimeout(sliderTimer);
	sliderTimer = undefined;
	speedButtonDiv?.classList.remove("yttweak-speed-slider-active");
	speedButtonDiv?.classList.remove("yttweak-speed-slider-hide-buttons");
}

function showSpeedSlider(keepVisible = false, hideButtons = true) {
	if (!speedButtonDiv) return;
	speedButtonDiv.classList.add("yttweak-speed-slider-active");
	speedButtonDiv.classList.toggle("yttweak-speed-slider-hide-buttons", hideButtons);
	if (sliderTimer) clearTimeout(sliderTimer);
	sliderTimer = undefined;
	if (keepVisible) return;
	sliderTimer = setTimeout(() => {
		speedButtonDiv?.classList.remove("yttweak-speed-slider-active");
		speedButtonDiv?.classList.remove("yttweak-speed-slider-hide-buttons");
		sliderTimer = undefined;
	}, SLIDER_DISPLAY_MS);
}

export function applySpeedButtonCollapseState(collapsed: boolean) {
	speedButtonDiv?.classList.toggle("yttweak-collapsed", collapsed);
	if (collapsed === document.body.hasAttribute("yttweak-collapse-speed-buttons")) return;
	if (collapsed) document.body.setAttribute("yttweak-collapse-speed-buttons", "");
	else document.body.removeAttribute("yttweak-collapse-speed-buttons");
	updateSpeedButtonState(lastPlaybackSpeed);
}

function applySpeedButtonConfigState() {
	if (speedButtonDiv) {
		const pitchButton = speedButtonDiv.querySelector(".yttweak-pitch-toggle");
		speedButtonDiv.classList.toggle("yttweak-has-pitch", config.get("player.ui.showPitchButton"));
		if (!config.get("player.ui.showPitchButton")) pitchButton?.remove();
		else if (!pitchButton) speedButtonDiv.append(createPitchButton());
	}
	if (config.get("player.ui.enableSpeedButtons")) {
		const enabled: readonly number[] = config.get("player.ui.speedButtons");
		for (const button of speedButtons) button.hidden = !enabled.includes(getSpeedButtonSpeed(button));
		// User styles can select individual enabled presets with [yttweak-enable-speed-button~="2"].
		document.body.setAttribute("yttweak-enable-speed-button", enabled.join(" "));
	} else {
		document.body.removeAttribute("yttweak-enable-speed-button");
	}

	if (isSpeedSliderEnabled()) {
		document.body.setAttribute("yttweak-enable-speed-slider", "");
	} else {
		document.body.removeAttribute("yttweak-enable-speed-slider");
		hideSpeedSlider();
	}

	updateSpeedButtonState(lastPlaybackSpeed);
	videoPlayer.requestLayout?.();
	updateSliderPosition(lastPlaybackSpeed);
}

function flushPlaybackSpeed() {
	clearTimeout(speedMemoryTimer);
	speedMemoryTimer = undefined;
	const changes = pendingSpeedMemory;
	pendingSpeedMemory = [];
	if (changes.length) void memory.setMany(changes);
}

function persistPlaybackSpeed(speed: number, delay = 0) {
	clearTimeout(speedMemoryTimer);
	pendingSpeedMemory = [];
	if (config.get("player.settings.saveSpeed")) {
		pendingSpeedMemory.push({ channelId: "", key: "s", value: speed });
	}
	if (config.get("player.settings.saveSpeedByChannel")) {
		const channelId = getPlaybackChannel().id;
		if (channelId) {
			pendingSpeedMemory.push({ channelId, key: "s", value: speed });
		}
	}
	if (delay) speedMemoryTimer = setTimeout(flushPlaybackSpeed, delay);
	else flushPlaybackSpeed();
}

function syncPlaybackSpeed(speed: number, preferredButton?: HTMLButtonElement | null) {
	speedRevision++;
	if (shortsPlayer.pending) shortsPlayer.pending.speed = false;
	lastPlaybackSpeed = speed;
	updateSpeedButtonState(speed, preferredButton);
	updateSliderPosition(speed);
}

export function watchPlaybackSpeed(player: NonNullable<typeof videoPlayer.player>) {
	lastPlaybackSpeed = getCurrentPlaybackSpeed();
	const isTemporarySpeed = () =>
		player.classList.contains("ytp-unified-seek-active") && !player.classList.contains("ytp-unified-seek-shrinking");
	async function onPlaybackRateChange() {
		const id = watchVideoId(location.href);
		if (
			player !== activePlayer.player ||
			!id ||
			player.classList.contains("ad-showing") ||
			player.getVideoData?.()?.video_id !== id ||
			player.getPlayerResponse?.()?.videoDetails?.videoId !== id ||
			!activePlayer.videoStream ||
			activePlayer.videoStream.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
		)
			return;

		const speed = player.getPlaybackRate();
		// Extension writes (including temporary shortcuts and restores) already updated the UI.
		if (!Number.isFinite(speed) || speed <= 0 || nearlyEqual(speed, lastPlaybackSpeed)) return;
		// YouTube sets the hold marker just after the rate event and starts shrinking
		// it just after release. Normal changes during the exit animation still count.
		if (isTemporarySpeed()) return;
		const revision = speedRevision;
		await Promise.resolve();
		if (revision !== speedRevision || player !== activePlayer.player || speed !== player.getPlaybackRate() || isTemporarySpeed())
			return;
		syncPlaybackSpeed(speed, findFallbackSpeedButton(speed));
		persistPlaybackSpeed(speed, 250);
	}
	player.addEventListener("onPlaybackRateChange", onPlaybackRateChange);
	return () => player.removeEventListener?.("onPlaybackRateChange", onPlaybackRateChange);
}

async function setPlaybackSpeed(
	speed: number,
	options: { persist?: boolean; persistDelay?: number; preferredButton?: HTMLButtonElement | null } = {},
) {
	speed = Number(Math.min(Math.max(speed, 0.1), 16).toFixed(4));
	syncPlaybackSpeed(speed, options.preferredButton);
	activePlayer.player?.setPlaybackRate(speed);
	if (activePlayer.videoStream) activePlayer.videoStream.playbackRate = speed;
	logger.info("Set playback rate:", speed);

	if (options.persist) {
		persistPlaybackSpeed(speed, options.persistDelay ?? 0);
	}
	return speed;
}

export function applyPlaybackSpeed(speed: number, options: { persist?: boolean; persistDelay?: number } = {}) {
	return setPlaybackSpeed(speed, {
		...options,
		preferredButton: findFallbackSpeedButton(speed),
	});
}

export async function stepPlaybackSpeed(direction: 1 | -1, step: number | "buttons") {
	const currentSpeed = getCurrentPlaybackSpeed();
	let nextSpeed = currentSpeed;

	if (step === "buttons") {
		const enabledSpeeds = getEnabledSpeeds();
		nextSpeed = enabledSpeeds.length >= 2 ? adjacentSpeed(currentSpeed, direction, enabledSpeeds) : currentSpeed + direction * 0.25;
	} else {
		const safeStep = Number.isFinite(step) && step > 0 ? step : 0.25;
		nextSpeed = currentSpeed + direction * safeStep;
	}

	return applyPlaybackSpeed(nextSpeed, { persist: true, persistDelay: 250 });
}

function getSpeedFromSliderClientX(clientX: number) {
	const enabledSpeeds = getEnabledSpeeds();
	if (!speedButtonDiv || enabledSpeeds.length < 2) return getCurrentPlaybackSpeed();

	const rect = speedButtonDiv.querySelector(".yttweak-speed-button-track")!.getBoundingClientRect();
	return interpolateSpeed(clientX, rect.left + SLIDER_TRACK_SIDE_OFFSET, rect.width - SLIDER_TRACK_SIDE_OFFSET * 2, enabledSpeeds);
}

function getEventSpeedButton(target: EventTarget | null) {
	return target instanceof Element ? (target.closest(".yttweak-speed-button") as HTMLButtonElement | null) : null;
}

export function handleSpeedWheel(e: WheelEvent) {
	if (!isSpeedSliderEnabled()) return;

	e.preventDefault();
	e.stopPropagation();
	touchPlayer();

	const nextSpeed = getWheelSpeed(getCurrentPlaybackSpeed(), e.deltaY);
	showSpeedSlider();
	void setPlaybackSpeed(nextSpeed, { preferredButton: findFallbackSpeedButton(nextSpeed) });
	persistPlaybackSpeed(nextSpeed, 250);
}

function handleSpeedPointerDown(e: PointerEvent) {
	if (
		!e.isPrimary ||
		!isSpeedSliderEnabled() ||
		e.button !== 0 ||
		(e.target instanceof Element && e.target.closest(".yttweak-pitch-toggle"))
	)
		return;
	if (e.pointerType === "touch" && hasHorizontalScroll(e.target)) return;
	flushPlaybackSpeed();

	touchPlayer();
	speedPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, button: getEventSpeedButton(e.target), dragging: false };
	updateSliderPosition(getCurrentPlaybackSpeed());
}

function handleDocumentPointerMove(e: PointerEvent) {
	if (!speedPointer || speedPointer.id !== e.pointerId || !isSpeedSliderEnabled()) return;
	if (!speedPointer.dragging) {
		if (e.pointerType === "touch") {
			const direction = dragDirection(speedPointer, e);
			if (!direction) return;
			// Let YouTube handle scrolling and pull-down fullscreen, even if the finger drifts sideways later.
			if (direction === "vertical") {
				speedPointer = null;
				return;
			}
		} else if (Math.abs(e.clientX - speedPointer.x) < MOUSE_DRAG_THRESHOLD) return;
	}

	const speed = getSpeedFromSliderClientX(e.clientX);
	if (!speedPointer.dragging) {
		if (nearlyEqual(speed, getCurrentPlaybackSpeed())) return;
		speedPointer.dragging = true;
		try {
			speedButtonDiv?.setPointerCapture(e.pointerId);
		} catch {}
	}
	e.preventDefault();
	e.stopPropagation();
	touchPlayer();
	showSpeedSlider(true);
	void setPlaybackSpeed(speed, { preferredButton: findFallbackSpeedButton(speed) });
}

function handleDocumentPointerUp(e: PointerEvent) {
	if (!speedPointer || speedPointer.id !== e.pointerId) return;
	const { dragging, button } = speedPointer;

	touchPlayer();
	const clickedSpeedButton = !dragging && e.type !== "pointercancel" ? button : null;
	if (dragging) persistPlaybackSpeed(lastPlaybackSpeed);
	if (speedButtonDiv && (dragging || clickedSpeedButton)) {
		if (site.mobile) dismissOutsideMobilePanel(speedButtonDiv);
		consumePlayerTap(e, speedButtonDiv);
	}
	hideSpeedSlider();
	if (clickedSpeedButton) {
		e.preventDefault();
		e.stopPropagation();
		void setPlaybackSpeed(getSpeedButtonSpeed(clickedSpeedButton), { persist: true, preferredButton: clickedSpeedButton });
	}
}

async function restoreEarlySpeed() {
	const { player, videoStream: video } = videoPlayer;
	if (!player || !video || shortsPlayer.player || location.pathname !== "/watch") return;
	const id = watchVideoId(location.href);
	if (!id || startingSpeeds.get(video)?.id === id || video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;
	try {
		if (player.classList.contains("ad-showing") || player.getVideoData?.()?.video_id !== id || !player.setPlaybackRate) return;
		const response = player.getPlayerResponse?.();
		const channel = getPlaybackChannel().id;
		if (response?.videoDetails?.videoId !== id || !channel) return;
		if (config.get("player.settings.keepMusicVideosAtNormalSpeed") && isMusicVideo(id, response, metadata.video) === undefined) return;

		const start: StartingSpeed = { id, channel };
		startingSpeeds.set(video, start);
		start.speed = await setMemorySpeed(true);
		start.revision = speedRevision;
	} catch (error) {
		if (startingSpeeds.get(video)?.id === id) startingSpeeds.delete(video);
		logger.warn("Early speed restore failed:", error);
	}
}

export async function setMemorySpeed(early = false) {
	const revision = ++speedRevision;
	const { player, videoStream } = activePlayer;
	const pending = shortsPlayer.pending;
	const videoId = playbackVideoId();
	if (
		config.get("player.settings.keepMusicVideosAtNormalSpeed") &&
		isMusicVideo(videoId, activePlayer.player?.getPlayerResponse?.(), metadata.video)
	) {
		return setPlaybackSpeed(1);
	}

	if (!videoId) return;

	const initialRate = videoStream?.playbackRate;
	let speed;
	const { id: channelId, legacyId } = getPlaybackChannel();

	if (!channelId && !location.pathname.startsWith("/shorts/") && !site.mobile) return;
	if (channelId && config.get("player.settings.saveSpeedByChannel")) {
		const memorySpeed = await memory.get(channelId, "s", "sync", legacyId);
		if (memorySpeed) {
			speed = memorySpeed;
			logger.info(`Set playback rate(memory ${channelId}):`, speed);
		}
	}

	if (!speed && revision === speedRevision && config.get("player.settings.saveSpeed")) {
		const memorySpeed = await memory.get("", "s");
		if (memorySpeed) {
			speed = memorySpeed;
			logger.info(`Set playback rate(memory default):`, speed);
		}
	}
	if (!speed) return;
	if (
		revision !== speedRevision ||
		activePlayer.player !== player ||
		player?.classList.contains("ad-showing") ||
		activePlayer.videoStream !== videoStream ||
		pending !== shortsPlayer.pending ||
		playbackVideoId() !== videoId ||
		(pending && (watchVideoId(location.href) !== videoId || (channelId && getPlaybackChannel().id !== channelId)))
	)
		return;
	if (
		early &&
		(!player ||
			!videoStream?.isConnected ||
			videoStream.playbackRate !== initialRate ||
			player.classList.contains("ad-showing") ||
			player.getVideoData?.()?.video_id !== videoId ||
			player.getPlayerResponse?.()?.videoDetails?.videoId !== videoId ||
			getPlaybackChannel().id !== channelId)
	)
		return;
	return setPlaybackSpeed(Number(speed));
}

export function mountSpeedButtonStrip() {
	const parent = videoPlayer.buttonBar ?? videoPlayer.controls;
	if (!parent || !speedButtonDiv) return;
	if (site.mobile) speedButtonDiv.id = "yttweak-mobile-speeds";
	if (speedButtonDiv.parentElement !== parent) {
		parent.insertBefore(
			speedButtonDiv,
			parent.querySelector(videoPlayer.buttonBar ? ".yttweak-in-page-fullscreen-button" : ".ytp-right-controls"),
		);
	}
}

export default {
	"player.ui.enableSpeedButtons": {
		setup() {
			window.addEventListener("pagehide", flushPlaybackSpeed);
			document.addEventListener("yt-navigate-start", () => {
				speedRevision++;
				if (videoPlayer.videoStream) startingSpeeds.delete(videoPlayer.videoStream);
				flushPlaybackSpeed();
				hideSpeedSlider();
			});
		},
		enable() {
			applySpeedButtonConfigState();
		},
		disable() {
			document.body.removeAttribute("yttweak-enable-speed-button");
			document.body.removeAttribute("yttweak-enable-speed-slider");
			applySpeedButtonCollapseState(false);
			hideSpeedSlider();
			videoPlayer.requestLayout?.();
		},
		initPlayer(signal) {
			if (videoPlayer.player) signal.addEventListener("abort", watchPlaybackSpeed(videoPlayer.player), { once: true });
			signal.addEventListener("abort", hideSpeedSlider, { once: true });
			const capture = { signal, capture: true };
			document.addEventListener("pointermove", handleDocumentPointerMove, capture);
			document.addEventListener("pointerup", handleDocumentPointerUp, capture);
			document.addEventListener("pointercancel", handleDocumentPointerUp, capture);
			void restoreEarlySpeed();
			videoPlayer.videoStream?.addEventListener("loadedmetadata", () => void restoreEarlySpeed(), { signal });
			if (!speedButtonDiv) {
				speedButtonDiv = document.createElement("div");
				speedButtonDiv.className = "yttweak-speed-buttons";
				speedButtonDiv.addEventListener("mousedown", keepPlayerFocus);
				const speedSlider = document.createElement("div");
				const speedSliderTrack = document.createElement("div");
				const speedSliderFill = document.createElement("div");
				const speedSliderThumb = document.createElement("div");
				const speedButtonTrack = document.createElement("div");
				speedSliderValue = document.createElement("div");
				speedSlider.className = "yttweak-speed-slider";
				speedSliderTrack.className = "yttweak-speed-slider-track";
				speedSliderFill.className = "yttweak-speed-slider-fill";
				speedSliderThumb.className = "yttweak-speed-slider-thumb";
				speedButtonTrack.className = "yttweak-speed-button-track";
				speedSliderValue.className = "yttweak-speed-slider-value";
				speedSliderTrack.append(speedSliderFill, speedSliderThumb);
				speedSlider.append(speedSliderValue);
				speedSlider.append(speedSliderTrack);
				speedButtonDiv.appendChild(speedSlider);
				speedButtonDiv.append(speedButtonTrack);
				speedButtonDiv.addEventListener("wheel", handleSpeedWheel, { passive: false });
				speedButtonDiv.addEventListener("pointerdown", handleSpeedPointerDown);

				for (const speed of speedOptions) {
					const speedButton = document.createElement("button");
					speedButton.type = "button";
					speedButton.className = `yttweak-speed-button`;
					speedButton.setAttribute("speed", `${speed}`);
					speedButton.dataset.speedLabel = formatSpeed(speed);
					speedButton.setAttribute("aria-label", formatSpeed(speed) + "×");
					speedButton.onclick = async () => {
						touchPlayer();
						await setPlaybackSpeed(speed, { persist: true, preferredButton: speedButton });
					};
					speedButtons.push(speedButton);
					speedButtonTrack.appendChild(speedButton);
				}
			}

			mountSpeedButtonStrip();
			applySpeedButtonConfigState();
		},
		videoSrcChange() {
			lastPlaybackSpeed = getCurrentPlaybackSpeed();
			applySpeedButtonConfigState();
			const video = videoPlayer.videoStream;
			const start = video && startingSpeeds.get(video);
			if (video && start) {
				startingSpeeds.delete(video);
				if (start.id === watchVideoId(location.href) && start.channel === getPlaybackChannel().id) {
					// A source load can reset the rate after the early restore. Never undo a manual choice.
					if (
						start.revision === speedRevision &&
						start.speed &&
						start.speed !== 1 &&
						video.playbackRate === 1 &&
						!videoPlayer.player?.classList.contains("ad-showing")
					)
						return setPlaybackSpeed(start.speed);
					return;
				}
			}
			return setMemorySpeed();
		},
		configUpdate(oldConfig, newConfig) {
			if (
				oldConfig["player.settings.saveSpeed"] !== newConfig["player.settings.saveSpeed"] ||
				oldConfig["player.settings.saveSpeedByChannel"] !== newConfig["player.settings.saveSpeedByChannel"] ||
				oldConfig["player.settings.keepMusicVideosAtNormalSpeed"] !== newConfig["player.settings.keepMusicVideosAtNormalSpeed"]
			) {
				speedRevision++;
				if (videoPlayer.videoStream) startingSpeeds.delete(videoPlayer.videoStream);
			}
			if (
				oldConfig["player.ui.speedButtons"] !== newConfig["player.ui.speedButtons"] ||
				oldConfig["player.ui.showPitchButton"] !== newConfig["player.ui.showPitchButton"] ||
				oldConfig["player.ui.enableSpeedSlider"] !== newConfig["player.ui.enableSpeedSlider"]
			) {
				applySpeedButtonConfigState();
			}
			return false;
		},
	},
} as Record<string, Plugin>;
