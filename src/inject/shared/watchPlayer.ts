import { site } from "../shared/site";
import logger from "../../logger";
import { watchVideoId } from "../../util/watchVideoId";
import type { Plugin } from "../types";
import { metadata, shortsPlayer, videoPlayer } from "./player";

export function trackWatchPlayer(plugins: Record<string, Plugin>) {
	const mobile = site.mobile;
	let binding: AbortController | undefined;
	let boundShorts = false;
	let leftControls: Element | null = null;
	let lastSource: string | null = null;
	let publishedId = "";
	let routeId = "";

	function readMetadata(player: NonNullable<typeof videoPlayer.player>, id: string) {
		metadata.video = metadata.videoNext = null;
		if (!id) return true;
		try {
			const playing = player.getVideoData?.()?.video_id;
			if ((mobile || playing) && playing !== id) return false;
			const response = player.getPlayerResponse?.();
			if (response?.videoDetails?.videoId && response.videoDetails.videoId !== id) return false;
			metadata.video = response ?? null;
		} catch (error) {
			logger.warn("Unable to read player metadata:", error);
			return false;
		}
		// The next response is optional and can lag behind the playing video.
		try {
			const next = player.getWatchNextResponse?.();
			const nextId = next?.currentVideoEndpoint?.watchEndpoint?.videoId;
			if (!nextId || nextId === id) metadata.videoNext = next ?? null;
		} catch (error) {
			logger.warn("Unable to read watch next metadata:", error);
		}
		return true;
	}

	function publishSource(metadataReady = false) {
		const { player, videoStream } = videoPlayer;
		if (!player || !videoStream || shortsPlayer.player || videoStream.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
		// A MediaSource URL can outlive the video. Navigation can also finish before the player switches.
		const id = watchVideoId(location.href);
		if (videoStream.src === lastSource && (!id || id === publishedId)) return;
		if (!metadataReady && !readMetadata(player, id)) return;
		const previous = lastSource;
		lastSource = videoStream.src;
		publishedId = id;
		for (const [name, plugin] of Object.entries(plugins)) {
			if (!plugin.videoSrcChange) continue;
			try {
				Promise.resolve(plugin.videoSrcChange(previous, lastSource)).catch((error) =>
					logger.error("Plugin video source change failed:", name, error),
				);
			} catch (error) {
				logger.error("Plugin video source change failed:", name, error);
			}
		}
	}

	function sync() {
		const id = mobile && window.top === window ? watchVideoId(location.href) : "";
		const shorts = mobile && location.pathname.startsWith("/shorts/");
		// MWEB keeps a player for feed previews and reuses it across watch pages and Shorts.
		let player: typeof videoPlayer.player = null;
		let showingAd = false;
		if (mobile) {
			if (routeId !== id || (binding && shorts !== boundShorts)) {
				publishedId = "";
				metadata.video = metadata.videoNext = null;
				if (routeId) document.dispatchEvent(new Event("yttweak-mobile-video-change"));
				routeId = id;
			}
			if (id) player = document.querySelector("#player-container-id #movie_player");
			showingAd = !!player?.classList.contains("ad-showing");
		} else if (!shortsPlayer.player && !(site.desktop && location.pathname.startsWith("/shorts/"))) {
			player = document.querySelector("ytd-player #movie_player");
		}
		// On direct watch loads YouTube moves the same player from #player-api into ytd-player.
		if (!player && !shortsPlayer.player && site.desktop && location.pathname === "/watch") {
			player = document.querySelector("#player-api #movie_player");
		}
		if (player?.closest?.("#inline-preview-player")) player = null;
		const left = mobile ? null : (player?.querySelector(".ytp-left-controls") ?? null);
		const controls = (left?.parentElement ?? null) as HTMLDivElement | null;
		const video = player?.querySelector<HTMLVideoElement>(".video-stream");
		const sameVideo = videoPlayer.player === player && videoPlayer.videoStream === video && boundShorts === shorts;
		if (binding && sameVideo && controls === videoPlayer.controls && left === leftControls) {
			if (!showingAd) publishSource();
			return;
		}
		binding?.abort();
		// MWEB can switch routes before the matching response is ready. Retry on the next sync.
		if (!player || (!mobile && !controls) || !video || (mobile && !showingAd && !readMetadata(player, id))) {
			if (!binding) return;
			binding = undefined;
			videoPlayer.player = videoPlayer.controls = videoPlayer.videoStream = null;
			leftControls = lastSource = null;
			metadata.video = metadata.videoNext = null;
			return;
		}
		binding = new AbortController();
		const { signal } = binding;
		if (showingAd) metadata.video = metadata.videoNext = null;
		boundShorts = shorts;
		videoPlayer.player = player;
		videoPlayer.controls = controls;
		videoPlayer.videoStream = video;
		leftControls = left;
		if (!sameVideo) lastSource = null;

		video.addEventListener("canplay", sync, { signal });
		const observer = new MutationObserver((records) => {
			// Ignore unrelated changes to YouTube's player classes.
			if (mobile && records.every((record) => record.type === "attributes")) {
				const ad = player.classList.contains("ad-showing");
				if (showingAd === ad) return;
				showingAd = ad;
			}
			sync();
		});
		observer.observe(video.parentElement ?? player, { childList: true });
		if (mobile) observer.observe(player, { childList: true, attributeFilter: ["class"] });
		if (controls) observer.observe(controls, { childList: true });
		signal.addEventListener("abort", () => observer.disconnect(), { once: true });

		for (const [name, plugin] of Object.entries(plugins)) {
			if (!plugin.initPlayer) continue;
			try {
				Promise.resolve(plugin.initPlayer(signal)).catch((error) => logger.error("Plugin player init failed:", name, error));
			} catch (error) {
				logger.error("Plugin player init failed:", name, error);
			}
		}
		if (!showingAd) publishSource(mobile);
	}

	document.addEventListener("yt-navigate-finish", sync);
	function discoverPlayer(event: Event) {
		const video = event.target;
		if (video instanceof HTMLVideoElement && video !== videoPlayer.videoStream && video.closest("#movie_player")) sync();
	}
	document.addEventListener("loadstart", discoverPlayer, true);
	document.addEventListener("loadedmetadata", discoverPlayer, true);
	sync();
	return sync;
}
