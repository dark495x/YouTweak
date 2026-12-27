import { mobileCommentPanel } from "../shared/comments";
import { site, supportsPlugin, supportsShortcut } from "../shared/site";
import { i18n } from "../i18n";
import { watchVideoId } from "@/util/watchVideoId";
import config from "../config";
import { metadata, shortsPlayer, activePlayer as videoPlayer } from "../shared/player";
import { createLogger } from "../../logger";
import { secToMMDD, touchPlayer } from "../util/helper";
import { getPlayerVolume, setMuted, setPlayerVolume } from "../util/playerVolume";
import { getMusicBooster } from "../util/musicPlayer";
import {
	SHORTCUT_QUALITY_OPTIONS,
	captureShortcutFromEvent,
	normalizeShortcutValue,
	type KeyboardShortcutItem,
	type ShortcutAction,
} from "@/util/shortcuts";
import { applyPlaybackSpeed, getCurrentPlaybackSpeed, stepPlaybackSpeed } from "./player-speedButton";
import { adjustVolumeBooster } from "./player-volumeBooster";
import { captureVideoScreenshot, resetVideoRotationAndMirror, rotateVideo, toggleMirrorVideo } from "./player-function-buttons";
import { toggleInPageFullscreen } from "./player-inPageFullscreen";
import { adjustVideoZoom, resetVideoZoom } from "./player-videoZoom";
import { toggleSubtitlesWithMemory } from "./player-subtitle";
import { cycleSubtitleTrack } from "./player-subtitle-language";
import { dismissScrollingMiniPlayer } from "./player-miniPlayer";

import type { Plugin } from "../types";

const logger = createLogger("other-shortcuts");

const HIDE_CONTROLS_CLASS = "yttweak-shortcuts-hide-controls";
const OSD_HIDE_DELAY_MS = 900;
const QUALITY_ORDER = ["highres", "hd2160", "hd1440", "hd1080", "hd720", "large", "medium", "small", "tiny"] as const;
const BOOSTER_ACTIONS = {
	"audio.boosterToggle": "toggle",
	"audio.boosterUp": 1,
	"audio.boosterDown": -1,
	"audio.boosterReset": "reset",
} as const;

const REPEATABLE_ACTIONS = new Set<ShortcutAction>([
	"speed.up",
	"speed.down",
	"playback.seekForward",
	"playback.seekBackward",
	"playback.frameNext",
	"playback.framePrev",
	"audio.volumeUp",
	"audio.volumeDown",
	"audio.boosterUp",
	"audio.boosterDown",
	"view.zoomIn",
	"view.zoomOut",
]);

const PAGE_ACTIONS = new Set<ShortcutAction>(["page.copyUrl", "page.copyUrlWithTime", "page.toggleComments", "page.openThumbnail"]);

let listeners: AbortController | undefined;
let shortcutMap = new Map<string, KeyboardShortcutItem>();
let previousSpeedBeforeToggle: number | null = null;
let activeHold: {
	mainCode: string;
	restoreSpeed: number;
	targetSpeed: number;
} | null = null;

let osdElement: HTMLDivElement | null = null;
let osdTimer: ReturnType<typeof setTimeout> | undefined;
let osdPopoverHideTimer: ReturnType<typeof setTimeout> | undefined;

function nearlyEqual(a: number, b: number) {
	return Math.abs(a - b) < 0.001;
}

function formatNumber(value: number) {
	return String(Number(value.toFixed(2)));
}

function formatQualityLabel(quality: string) {
	if (quality === "auto") return i18n.auto_quality;
	const option = SHORTCUT_QUALITY_OPTIONS.find((item) => item.value === quality);
	return option ? option.label.replace(/\s*\(.*?\)/, "") : quality;
}

function rebuildShortcutMap() {
	const nextMap = new Map<string, KeyboardShortcutItem>();
	const items = config.get("other.shortcuts.items", []);
	if (Array.isArray(items)) {
		for (const item of items) {
			if (!item || !item.enabled || !item.key || nextMap.has(item.key)) continue;
			nextMap.set(item.key, item);
		}
	}
	shortcutMap = nextMap;
}

function showOsd(text: string, options: { tag?: string; sticky?: boolean } = {}) {
	if (!text) return;

	if (!osdElement) {
		osdElement = document.createElement("div");
		osdElement.className = "yttweak-shortcut-osd";
		osdElement.setAttribute("role", "status");
		osdElement.setAttribute("aria-live", "polite");
		if ("popover" in osdElement) {
			osdElement.setAttribute("popover", "manual");
		}
	}

	const host = document.fullscreenElement || document.documentElement || document.body;
	if (!host) return;
	if (osdElement.parentElement !== host || host.lastElementChild !== osdElement) {
		host.appendChild(osdElement);
	}

	if (osdPopoverHideTimer) {
		clearTimeout(osdPopoverHideTimer);
		osdPopoverHideTimer = undefined;
	}

	try {
		if (typeof osdElement.showPopover === "function" && !osdElement.matches(":popover-open")) {
			osdElement.showPopover();
		}
	} catch {}

	osdElement.replaceChildren();

	if (options.tag) {
		const tagEl = document.createElement("span");
		tagEl.className = "yttweak-shortcut-osd-tag";
		tagEl.textContent = options.tag;
		osdElement.appendChild(tagEl);
	}

	const textEl = document.createElement("span");
	textEl.className = "yttweak-shortcut-osd-text";
	textEl.textContent = text;
	osdElement.appendChild(textEl);

	void osdElement.offsetWidth;
	osdElement.classList.add("yttweak-shortcut-osd-visible");

	if (osdTimer) clearTimeout(osdTimer);
	osdTimer = undefined;

	if (!options.sticky) {
		osdTimer = setTimeout(() => {
			hideOsd();
		}, OSD_HIDE_DELAY_MS);
	}
}

function hideOsd() {
	if (osdTimer) clearTimeout(osdTimer);
	osdTimer = undefined;
	if (!osdElement) return;
	osdElement.classList.remove("yttweak-shortcut-osd-visible");

	if (osdPopoverHideTimer) clearTimeout(osdPopoverHideTimer);
	osdPopoverHideTimer = setTimeout(() => {
		osdPopoverHideTimer = undefined;
		try {
			if (osdElement && typeof osdElement.hidePopover === "function" && osdElement.matches(":popover-open")) {
				osdElement.hidePopover();
			}
		} catch {}
	}, 180);
}

let keyboardControl: Element | null = null;

function rememberKeyboardControl(target: EventTarget | null) {
	keyboardControl =
		target instanceof Element &&
		target.matches(
			":focus-visible:is(button, a[href], area[href], summary, [role=button], [role=link], [role=tab], " +
				"[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=checkbox], [role=radio], " +
				"[role=switch], [role=option], [role=treeitem])",
		)
			? target
			: null;
}

function isEditableTarget(event: KeyboardEvent) {
	if (event.isComposing || event.keyCode === 229) return true;
	const path = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
	for (const node of path) {
		if (!(node instanceof Element)) continue;
		const tag = node.tagName;
		const role = node.getAttribute("role");
		if (node === keyboardControl && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
			// Links activate on Enter. An anchor acting as a button or menu item also needs Space.
			const isLink = role ? role === "link" : tag === "A" || tag === "AREA";
			if (event.key === "Enter" || (event.key === " " && !isLink)) return true;
		}
		if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
		if (node instanceof HTMLElement && node.isContentEditable) return true;
		if (role === "textbox" || role === "searchbox" || role === "combobox") return true;
	}
	return false;
}

function hasActivePlayer() {
	return Boolean(videoPlayer.player?.isConnected && videoPlayer.videoStream?.isConnected);
}

function detectVideoFps() {
	const video = videoPlayer.videoStream;
	const videoId = watchVideoId(location.href);
	const formats = [
		...(metadata.video?.videoDetails?.videoId === videoId ? metadata.video?.streamingData?.adaptiveFormats || [] : []),
		...(metadata.video?.videoDetails?.videoId === videoId ? metadata.video?.streamingData?.formats || [] : []),
	];
	const currentFmt = Number(videoPlayer.player?.getVideoStats?.()?.fmt);
	const matchedFormat = formats.find((format: any) => Number(format?.itag) === currentFmt && Number(format?.fps) > 0);
	if (matchedFormat) return Number(matchedFormat.fps);

	if (video?.videoHeight && formats.length) {
		const sameHeight = formats.find((format: any) => Number(format?.height) === video.videoHeight && Number(format?.fps) > 0);
		if (sameHeight) return Number(sameHeight.fps);
	}
	return 30;
}

function seekVideoBy(deltaSeconds: number) {
	const video = videoPlayer.videoStream;
	const player = videoPlayer.player;
	if (!video || !player) return;

	const rawDuration = Number(player.getDuration?.() ?? video.duration);
	const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : Number.POSITIVE_INFINITY;
	const currentTime = Number(player.getCurrentTime?.() ?? video.currentTime) || 0;
	const target = Math.min(Math.max(currentTime + deltaSeconds, 0), duration);

	if (typeof player.seekTo === "function") {
		player.seekTo(target, true);
	} else {
		video.currentTime = target;
	}

	const sign = deltaSeconds >= 0 ? "+" : "-";
	showOsd(`${sign}${Math.abs(deltaSeconds)}s (${secToMMDD(Math.floor(target))})`);
}

function stepVideoFrame(direction: 1 | -1) {
	const video = videoPlayer.videoStream;
	const player = videoPlayer.player;
	if (!video || !player) return;

	if (!video.paused) {
		player.pauseVideo?.();
		if (!video.paused) video.pause();
	}

	const fps = detectVideoFps();
	const frameStep = 1 / fps;
	const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Number.POSITIVE_INFINITY;
	const nextTime = Math.min(Math.max(video.currentTime + direction * frameStep, 0), duration);
	video.currentTime = nextTime;
	showOsd(direction > 0 ? "+1f" : "-1f");
}

function applyQuality(targetQuality: string) {
	const player = videoPlayer.player;
	if (!player) return;

	if (targetQuality === "auto") {
		player.setPlaybackQualityRange?.("auto");
		player.setPlaybackQuality?.("auto");
		showOsd(i18n.auto_quality, { tag: i18n.quality });
		return;
	}

	const available = (player.getAvailableQualityLevels?.() || []).filter((level) => level !== "auto");
	if (!available.length) return;

	const startIndex = QUALITY_ORDER.indexOf(targetQuality as (typeof QUALITY_ORDER)[number]);
	const resolved =
		(startIndex >= 0 ? QUALITY_ORDER.slice(startIndex).find((q) => available.includes(q)) : null) || available[available.length - 1];

	if (!resolved) return;
	player.setPlaybackQuality?.(resolved);
	player.setPlaybackQualityRange?.(resolved);
	showOsd(formatQualityLabel(resolved), { tag: i18n.quality });
}

function stepQuality(direction: 1 | -1) {
	const player = videoPlayer.player;
	if (!player) return;

	const available = player.getAvailableQualityLevels?.() || [];
	const ordered = QUALITY_ORDER.filter((level) => available.includes(level));
	if (!ordered.length) return;

	const current = String(player.getPlaybackQuality?.() || "");
	const currentIndex = ordered.indexOf(current as (typeof QUALITY_ORDER)[number]);
	const nextIndex = currentIndex === -1 ? 0 : Math.min(Math.max(currentIndex - direction, 0), ordered.length - 1);
	const target = ordered[nextIndex];
	player.setPlaybackQuality?.(target);
	player.setPlaybackQualityRange?.(target);
	showOsd(formatQualityLabel(target), { tag: i18n.quality });
}

async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		try {
			const textarea = document.createElement("textarea");
			textarea.value = text;
			textarea.style.position = "fixed";
			textarea.style.opacity = "0";
			document.body.appendChild(textarea);
			textarea.select();
			const ok = document.execCommand("copy");
			textarea.remove();
			return ok;
		} catch {
			return false;
		}
	}
}

async function copyCurrentVideoUrl(withTimestamp: boolean) {
	const videoId = watchVideoId(location.href);
	if (withTimestamp && videoPlayer.player?.id === "shorts-player" && videoPlayer.player.getVideoData?.()?.video_id !== videoId) return;
	let targetUrl = location.href;

	if (videoId && (location.pathname === "/watch" || withTimestamp)) {
		const cleanUrl = new URL("https://www.youtube.com/watch");
		cleanUrl.searchParams.set("v", videoId);
		if (withTimestamp && videoPlayer.videoStream) {
			const seconds = Math.max(0, Math.floor(videoPlayer.videoStream.currentTime || 0));
			if (seconds > 0) cleanUrl.searchParams.set("t", `${seconds}s`);
		}
		targetUrl = cleanUrl.toString();
	}

	const ok = await copyText(targetUrl);
	if (ok) {
		const timeLabel =
			withTimestamp && videoPlayer.videoStream
				? ` @ ${secToMMDD(Math.max(0, Math.floor(videoPlayer.videoStream.currentTime || 0)))}`
				: "";
		showOsd(`URL${timeLabel}`, { tag: i18n.copied });
	}
}

function toggleCommentsScroll() {
	if (site.mobile) {
		const close = document.querySelector<HTMLElement>(mobileCommentPanel + " ytw-scrim button");
		(close ?? document.querySelector<HTMLElement>("comments-entry-point-teaser-view-model"))?.click();
		return;
	}
	if (videoPlayer.player?.id === "shorts-player") {
		const close = document.querySelector<HTMLButtonElement>(
			'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] #visibility-button button',
		);
		if (close?.offsetWidth) return close.click();
		for (const model of document.querySelectorAll<HTMLElement & { data?: { iconName?: string } }>(
			"ytd-shorts reel-action-bar-view-model button-view-model",
		)) {
			if (model.data?.iconName === "SHORTS_COMMENT" && model.offsetWidth) {
				model.querySelector("button")?.click();
				break;
			}
		}
		return;
	}
	if (window.scrollY > 220) {
		dismissScrollingMiniPlayer(true);
		window.scrollTo({ top: 0, behavior: "smooth" });
		showOsd("↑ " + i18n.top);
		return;
	}

	const comments = document.querySelector<HTMLElement>("ytd-comments#comments, #comments");
	if (comments) {
		const mastheadHeight = document.querySelector<HTMLElement>("#masthead-container")?.getBoundingClientRect().height || 56;
		const targetTop = Math.max(0, window.scrollY + comments.getBoundingClientRect().top - mastheadHeight - 12);
		window.scrollTo({ top: targetTop, behavior: "smooth" });
		showOsd("↓ " + i18n.comments);
	}
}

function openVideoThumbnail() {
	const videoId = watchVideoId(location.href) || videoPlayer.player?.getVideoData?.()?.video_id;
	if (!videoId) return;

	const response = [videoPlayer.player?.getPlayerResponse?.(), metadata.video].find(
		(candidate) => candidate?.videoDetails?.videoId === videoId,
	);
	const thumbnails: Array<{ url?: string; width?: number; height?: number }> = response?.videoDetails?.thumbnail?.thumbnails || [];
	const largest = [...thumbnails]
		.filter((thumb) => typeof thumb?.url === "string")
		.sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];

	const targetUrl = largest?.url || `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
	window.open(targetUrl, "_blank", "noopener,noreferrer");
}

function releaseActiveHold(silent = false) {
	if (!activeHold) return;
	const { restoreSpeed } = activeHold;
	activeHold = null;

	if (hasActivePlayer()) {
		void applyPlaybackSpeed(restoreSpeed, { persist: false });
		if (!silent) showOsd(`${formatNumber(restoreSpeed)}×`);
		else hideOsd();
	} else {
		hideOsd();
	}
}

async function executeShortcut(item: KeyboardShortcutItem, event: KeyboardEvent, adjustBooster: typeof adjustVolumeBooster) {
	const player = videoPlayer.player;
	const video = videoPlayer.videoStream;
	const value = normalizeShortcutValue(item.action, item.value);

	if (shortsPlayer.player && item.action.startsWith("view.zoom")) {
		showOsd(i18n.unavailable_shorts, { tag: i18n.zoom });
		return;
	}
	if (shortsPlayer.pending && item.action.startsWith("quality.")) shortsPlayer.pending.quality = false;

	switch (item.action) {
		case "speed.up": {
			const nextSpeed = await stepPlaybackSpeed(1, (value as number | "buttons") ?? 0.25);
			showOsd(`${formatNumber(nextSpeed)}×`);
			return;
		}
		case "speed.down": {
			const nextSpeed = await stepPlaybackSpeed(-1, (value as number | "buttons") ?? 0.25);
			showOsd(`${formatNumber(nextSpeed)}×`);
			return;
		}
		case "speed.toggle": {
			const targetSpeed = Number(value ?? 2);
			const currentSpeed = getCurrentPlaybackSpeed();
			let nextSpeed: number;
			if (nearlyEqual(currentSpeed, targetSpeed)) {
				nextSpeed =
					previousSpeedBeforeToggle && !nearlyEqual(previousSpeedBeforeToggle, targetSpeed) ? previousSpeedBeforeToggle : 1;
			} else {
				previousSpeedBeforeToggle = currentSpeed;
				nextSpeed = targetSpeed;
			}
			const applied = await applyPlaybackSpeed(nextSpeed, { persist: true });
			showOsd(`${formatNumber(applied)}×`);
			return;
		}
		case "speed.set": {
			const targetSpeed = Number(value ?? 1);
			const currentSpeed = getCurrentPlaybackSpeed();
			if (!nearlyEqual(currentSpeed, targetSpeed)) {
				previousSpeedBeforeToggle = currentSpeed;
			}
			const applied = await applyPlaybackSpeed(targetSpeed, { persist: true });
			showOsd(`${formatNumber(applied)}×`);
			return;
		}
		case "speed.hold": {
			if (activeHold) return;
			const targetSpeed = Number(value ?? 2);
			const restoreSpeed = getCurrentPlaybackSpeed();
			activeHold = { mainCode: event.code, restoreSpeed, targetSpeed };
			const applied = await applyPlaybackSpeed(targetSpeed, { persist: false });
			showOsd(`${formatNumber(applied)}×`, { tag: i18n.hold, sticky: true });
			return;
		}

		case "playback.togglePlay": {
			if (!video || !player) return;
			if (video.paused) {
				if (typeof player.playVideo === "function") player.playVideo();
				else void video.play();
				showOsd("▶");
			} else {
				if (typeof player.pauseVideo === "function") player.pauseVideo();
				else video.pause();
				showOsd("⏸");
			}
			return;
		}
		case "playback.seekForward":
			seekVideoBy(Number(value ?? 5));
			return;
		case "playback.seekBackward":
			seekVideoBy(-Number(value ?? 5));
			return;
		case "playback.frameNext":
			stepVideoFrame(1);
			return;
		case "playback.framePrev":
			stepVideoFrame(-1);
			return;
		case "playback.restart": {
			if (!video || !player) return;
			if (typeof player.seekTo === "function") player.seekTo(0, true);
			else video.currentTime = 0;
			if (video.ended) player.playVideo?.();
			showOsd("00:00");
			return;
		}
		case "playback.toggleLoop": {
			if (!video) return;
			video.loop = !video.loop;
			showOsd(video.loop ? i18n.enabled : i18n.off, { tag: i18n.loop });
			return;
		}
		case "playback.jumpToLive": {
			if (!player || !video) return;
			const liveButton = player.querySelector<HTMLButtonElement>(".ytp-live-badge:not([disabled])");
			if (liveButton) {
				liveButton.click();
			} else {
				const duration = Number(player.getDuration?.() ?? video.duration);
				if (Number.isFinite(duration) && duration > 0) {
					if (typeof player.seekTo === "function") player.seekTo(duration, true);
					else video.currentTime = duration;
				}
			}
			showOsd(i18n.live);
			return;
		}
		case "playback.prevVideo": {
			if (!player) return;
			if (player.id === "shorts-player")
				return document.querySelector<HTMLButtonElement>("ytd-shorts #navigation-button-up button")?.click();
			if (site.mobile) return player.previousVideo?.();
			const prevBtn = player.querySelector<HTMLElement>(".ytp-prev-button");
			if (prevBtn && getComputedStyle(prevBtn).display !== "none") prevBtn.click();
			else player.previousVideo?.();
			return;
		}
		case "playback.nextVideo": {
			if (!player) return;
			if (player.id === "shorts-player")
				return document.querySelector<HTMLButtonElement>("ytd-shorts #navigation-button-down button")?.click();
			if (site.mobile) return player.nextVideo?.();
			const nextBtn = player.querySelector<HTMLElement>(".ytp-next-button");
			if (nextBtn && getComputedStyle(nextBtn).display !== "none") nextBtn.click();
			else player.nextVideo?.();
			return;
		}

		case "audio.toggleMute": {
			if (!player || !video) return;
			const muted = !(player.isMuted?.() ?? video.muted);
			setMuted(player, video, muted);
			showOsd(muted ? i18n.mute : getPlayerVolume(player, video) + "%", { tag: i18n.volume });
			return;
		}
		case "audio.volumeUp":
		case "audio.volumeDown":
		case "audio.setVolume": {
			if (!player || !video) return;
			const target =
				item.action === "audio.setVolume"
					? Number(value ?? 100)
					: getPlayerVolume(player, video) + (item.action === "audio.volumeUp" ? 1 : -1) * Number(value ?? 5);
			showOsd(setPlayerVolume(player, video, target) + "%", { tag: i18n.volume });
			return;
		}
		case "audio.boosterToggle":
		case "audio.boosterUp":
		case "audio.boosterDown":
		case "audio.boosterReset": {
			const multiplier = adjustBooster(BOOSTER_ACTIONS[item.action]);
			showOsd(multiplier === 1 ? i18n.off : `${formatNumber(multiplier)}×`, { tag: i18n.music_gain });
			return;
		}

		case "view.toggleInPageFullscreen": {
			const active = toggleInPageFullscreen();
			if (active !== null) showOsd(active ? i18n.enabled : i18n.off, { tag: i18n.in_page_fullscreen });
			return;
		}
		case "view.toggleFullscreen": {
			if (!player) return;
			const fullscreenButton = site.mobile
				? document.querySelector<HTMLButtonElement>("player-fullscreen-controls button")
				: player.querySelector<HTMLButtonElement>(".ytp-fullscreen-button");
			if (fullscreenButton) {
				fullscreenButton.click();
			} else if (document.fullscreenElement) {
				void document.exitFullscreen().catch(() => {});
			} else {
				void player.requestFullscreen?.().catch(() => {});
			}
			return;
		}
		case "view.toggleTheater": {
			const sizeButton = document.querySelector<HTMLButtonElement>("ytd-watch-flexy:not([hidden]) #movie_player .ytp-size-button");
			sizeButton?.click();
			return;
		}
		case "view.togglePip": {
			if (!video) return;
			try {
				if (document.pictureInPictureElement) {
					await document.exitPictureInPicture();
					showOsd(i18n.off, { tag: i18n.pip });
				} else if (typeof video.requestPictureInPicture === "function") {
					await video.requestPictureInPicture();
					showOsd(i18n.enabled, { tag: i18n.pip });
				}
			} catch (error) {
				logger.warn("Picture-in-picture toggle failed:", error);
			}
			return;
		}
		case "view.toggleMiniPlayer": {
			if (dismissScrollingMiniPlayer()) return;
			const miniBtn = player?.querySelector<HTMLButtonElement>(".ytp-miniplayer-button");
			miniBtn?.click();
			return;
		}
		case "view.rotateCW": {
			const angle = rotateVideo(90);
			showOsd(`${angle}°`, { tag: i18n.rotate });
			return;
		}
		case "view.rotateCCW": {
			const angle = rotateVideo(-90);
			showOsd(`${angle}°`, { tag: i18n.rotate });
			return;
		}
		case "view.toggleMirror": {
			const mirrored = toggleMirrorVideo();
			showOsd(mirrored ? i18n.enabled : i18n.off, { tag: i18n.mirror });
			return;
		}
		case "view.zoomIn": {
			const zoom = adjustVideoZoom(1, 0.25);
			showOsd(`${formatNumber(zoom)}×`, { tag: i18n.zoom });
			return;
		}
		case "view.zoomOut": {
			const zoom = adjustVideoZoom(-1, 0.25);
			showOsd(`${formatNumber(zoom)}×`, { tag: i18n.zoom });
			return;
		}
		case "view.zoomReset": {
			const zoom = resetVideoZoom();
			showOsd(`${formatNumber(zoom)}×`, { tag: i18n.zoom });
			return;
		}
		case "view.resetTransform": {
			resetVideoRotationAndMirror();
			if (!shortsPlayer.player && supportsPlugin("player.ui.enableVideoZoom")) resetVideoZoom();
			showOsd(i18n.reset);
			return;
		}
		case "view.screenshot": {
			const captured = captureVideoScreenshot();
			if (captured) showOsd("✓", { tag: i18n.screenshot });
			return;
		}
		case "view.toggleControls": {
			if (!player) return;
			const hidden = player.classList.toggle(HIDE_CONTROLS_CLASS);
			if (!hidden) touchPlayer();
			showOsd(hidden ? i18n.hidden : i18n.shown, { tag: i18n.controls });
			return;
		}

		case "subtitle.toggle": {
			const isOn = toggleSubtitlesWithMemory();
			if (isOn !== null) showOsd(isOn ? i18n.enabled : i18n.off, { tag: i18n.subtitles });
			return;
		}
		case "subtitle.cycleTrack": {
			const result = cycleSubtitleTrack();
			if (!result) return;
			showOsd(result.hasTracks ? result.label : i18n.none, { tag: i18n.subtitles });
			return;
		}

		case "quality.set":
			applyQuality(String(value ?? "hd1080"));
			return;
		case "quality.up":
			stepQuality(1);
			return;
		case "quality.down":
			stepQuality(-1);
			return;

		case "page.copyUrl":
			await copyCurrentVideoUrl(false);
			return;
		case "page.copyUrlWithTime":
			await copyCurrentVideoUrl(true);
			return;
		case "page.toggleComments":
			toggleCommentsScroll();
			return;
		case "page.openThumbnail":
			openVideoThumbnail();
			return;
		default: {
			const exhaustiveCheck: never = item.action;
			return exhaustiveCheck;
		}
	}
}

function handleKeyDown(event: KeyboardEvent) {
	if (!config.get("other.shortcuts.enable") || !shortcutMap.size) return;
	if (isEditableTarget(event)) return;

	const shortcutKey = captureShortcutFromEvent(event);
	if (!shortcutKey) return;

	const matched = shortcutMap.get(shortcutKey);
	if (!matched || !supportsShortcut(matched.action)) return;
	if (
		site.mobile &&
		(matched.action === "audio.volumeUp" || matched.action === "audio.volumeDown" || matched.action === "audio.setVolume") &&
		!document.getElementById("yttweak-volume-slider")
	)
		return;
	if (matched.action === "view.togglePip" && !document.pictureInPictureEnabled) return;
	if (
		site.mobile &&
		((matched.action === "playback.prevVideo" && !videoPlayer.player?.previousVideo) ||
			(matched.action === "playback.nextVideo" && !videoPlayer.player?.nextVideo))
	)
		return;
	let adjustBooster = adjustVolumeBooster;
	if (site.music) {
		const musicBooster = getMusicBooster();
		if (!musicBooster) return;
		adjustBooster = musicBooster;
	} else if (!PAGE_ACTIONS.has(matched.action) && !hasActivePlayer()) return;

	event.preventDefault();
	event.stopPropagation();
	event.stopImmediatePropagation();

	if (event.repeat && !REPEATABLE_ACTIONS.has(matched.action)) return;

	void executeShortcut(matched, event, adjustBooster).catch((error) => {
		logger.error("Failed to execute shortcut:", matched.action, error);
	});
}

function handleKeyUp(event: KeyboardEvent) {
	if (!activeHold) return;
	if (event.code === activeHold.mainCode) {
		releaseActiveHold(false);
	}
}

function bindListeners() {
	listeners?.abort();
	keyboardControl = null;
	rebuildShortcutMap();
	if (!shortcutMap.size) return;
	listeners = new AbortController();
	const { signal } = listeners;
	const capture = { signal, capture: true };

	// A click on the toolbar can keep focus on the previous button. Only an
	// actual focus change ends keyboard activation, and keydown is too late to
	// distinguish mouse focus using :focus-visible.
	if (shortcutMap.has("Space") || shortcutMap.has("Enter")) {
		rememberKeyboardControl(document.activeElement);
		window.addEventListener("focusin", (event) => rememberKeyboardControl(event.composedPath()[0]), capture);
		window.addEventListener("focusout", () => (keyboardControl = null), capture);
	}
	window.addEventListener("keydown", handleKeyDown, capture);
	window.addEventListener("keyup", handleKeyUp, capture);
	window.addEventListener("blur", () => releaseActiveHold(true), { signal });
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) releaseActiveHold(true);
		},
		{ signal },
	);
	document.addEventListener(
		"yt-navigate-start",
		() => {
			releaseActiveHold(true);
			previousSpeedBeforeToggle = null;
			videoPlayer.player?.classList.remove(HIDE_CONTROLS_CLASS);
		},
		{ signal },
	);
}

export default {
	"other.shortcuts.enable": {
		enable: bindListeners,
		disable() {
			listeners?.abort();
			listeners = undefined;
			keyboardControl = null;
			shortcutMap.clear();
			releaseActiveHold(true);
			videoPlayer.player?.classList.remove(HIDE_CONTROLS_CLASS);
			hideOsd();
		},
		videoSrcChange() {
			releaseActiveHold(true);
			previousSpeedBeforeToggle = null;
			videoPlayer.player?.classList.remove(HIDE_CONTROLS_CLASS);
		},
		configUpdate(oldConfig, newConfig) {
			if (oldConfig["other.shortcuts.items"] === newConfig["other.shortcuts.items"]) return false;
			releaseActiveHold(true);
			return true;
		},
	},
} as Record<string, Plugin>;
