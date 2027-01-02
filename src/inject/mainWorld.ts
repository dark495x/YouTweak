import { commentRoot } from "./shared/comments";
import { isEnabled } from "./shared/contentScript";
import { watchVideoId } from "../util/watchVideoId";
import { site, supportsPlugin } from "./shared/site";
import { syncPitch } from "./util/pitch";
import { syncSubtitleTrack } from "./plugins/player-subtitle-language";
import { syncMusicPlayer } from "./util/musicPlayer";
import { initMusicInsights } from "./util/musicInsights";
import { initWatchInsights } from "./util/watchInsights";
import config from "./config";
import logger from "../logger";
import { youtubeiAPIv1 } from "./util/youtubei";
import wirelessRedstone from "./wirelessRedstone";
import "./style.scss";
import { syncShorts } from "./util/shorts";
import fetchHooker from "./fetchHooker";
import { activePlayer, metadata, shortsPlayer, videoPlayer } from "./shared/player";
import { trackWatchPlayer } from "./shared/watchPlayer";
import { trackPluginElements, updatePlugins, watchMetadataSelector } from "./shared/plugins";
import type { Plugin } from "./types";
import xmlHttpRequestHooker from "./xmlHttpRequestHooker";
import { showReloadNotice } from "./util/reloadNotice";

declare global {
	interface Window {
		__YT_TWEAK__?: {
			WORLD?: string;
			enabled?: Record<string, boolean>;
			plugins?: Record<string, Plugin>;
			videoPlayer?: typeof videoPlayer;
			metadata?: typeof metadata;
			youtubeiAPIv1?: typeof youtubeiAPIv1;
			fetchHookerIsEnabled?: boolean;
			xmlHttpRequestHookerIsEnabled?: boolean;
		};
	}
}

const music = site.music;
const plugins: Record<string, Plugin> = {};
for (const module of Object.values(import.meta.glob<{ default: Record<string, Plugin> }>("./plugins/*.{js,ts}", { eager: true }))) {
	for (const [name, plugin] of Object.entries(module.default)) {
		if (!supportsPlugin(name)) continue;
		if (Object.hasOwn(plugins, name)) throw new Error("Duplicate plugin: " + name);
		plugins[name] = plugin;
	}
}

const pluginsDocumentStart = Object.values(
	import.meta.glob("./plugins_before/*.{js,ts}", { eager: true }) as Record<string, { default: () => void }>,
).map((m) => m.default);

const YouTweakApp = {
	async init() {
		await this.waitBody();
		if (site.mobile) document.body.classList.add("yttweak-mobile");
		try {
			await config.init();
		} catch (error) {
			logger.error("Configuration unavailable", error);
			showReloadNotice("unavailable");
			return false;
		}
		this.initPlugins();
		this.initElementCatcher();
		return true;
	},
	waitBody() {
		if (document.body) return Promise.resolve();

		return new Promise((resolve) => {
			const observer = new MutationObserver(() => {
				if (document.body) {
					observer.disconnect();
					resolve(undefined);
				}
			});

			observer.observe(document.documentElement, { childList: true });
		});
	},
	initPlugins() {
		for (const [pluginName, plugin] of Object.entries(plugins)) {
			if (plugin.setup) {
				logger.info(`plugin init:`, pluginName);
				try {
					plugin.setup();
				} catch (e) {
					logger.error("plugin error:", e);
				}
			}
		}
		for (const [key, value] of Object.entries(config.getAll())) {
			if (value && plugins[key]?.enable) {
				logger.info(`plugin enable:`, key);

				try {
					plugins[key]?.enable();
				} catch (e) {
					logger.error("plugin error:", e);
				}
			}
		}

		config.onUpdate = (data) => {
			if (!data.settings) return;

			if (updatePlugins(plugins, data.settings.oldValue, data.settings.newValue)) showReloadNotice("reloadOnToggle");
			if (music && document.hidden) syncMusicPlayer();
		};
	},
	initElementCatcher() {
		const syncWatch = music ? null : trackWatchPlayer(plugins);
		const syncComments = trackPluginElements(plugins, commentRoot, "initComments");
		const syncGuide =
			site.desktop && config.get("rollback.sidebar")
				? trackPluginElements(plugins, "ytd-guide-renderer, ytd-mini-guide-renderer", "initGuide")
				: null;
		const syncMetadata = trackPluginElements(plugins, watchMetadataSelector, "initWatchMetadata");
		function syncPlayback() {
			if (music) return syncMusicPlayer();
			const shorts = site.desktop && location.pathname.startsWith("/shorts/");
			if (shorts || shortsPlayer.player) syncShorts(shorts);
			syncWatch?.();
			syncPitch(activePlayer.player, activePlayer.videoStream, metadata.video);
		}
		let nextComments = 0;
		function refresh() {
			syncPlayback();
			syncMetadata(!music || config.get("translate.enable.videoTitle"));
			if (!site.mobile || performance.now() >= nextComments) {
				syncComments();
				nextComments = performance.now() + 1000;
			}
			if (music) {
				const page = document.querySelector<
					HTMLElement & {
						polymerController?: { tabs?: { tabRenderer?: { content?: { sectionListRenderer?: { targetId?: string } } } }[] };
					}
				>("ytmusic-player-page");
				const tabs = page?.querySelectorAll<HTMLElement>("tp-yt-paper-tab.tab-header");
				if (!tabs) return;
				const data = page?.polymerController?.tabs;
				tabs.forEach((tab, index) => {
					const hide = config.get("comment.hideMusic") && !!data?.[index]?.tabRenderer?.content?.sectionListRenderer?.targetId;
					if (hide && tab.getAttribute("aria-selected") === "true") tabs[0]?.click();
					tab.classList.toggle("yttweak-hide-comments", hide);
				});
				return;
			}
			syncGuide?.();
			if (!shortsPlayer.player && config.get("player.settings.subtitleCustom")) syncSubtitleTrack();
		}
		// A background track can change after navigation, even on the same video element.
		function onMediaChange(event: Event) {
			if (document.hidden && event.target instanceof HTMLVideoElement && event.target.closest("#movie_player, #shorts-player"))
				syncPlayback();
		}
		for (const type of ["loadedmetadata", "canplay", "playing", "ratechange"]) document.addEventListener(type, onMediaChange, true);
		let timer: number | undefined;
		function syncVisibility() {
			window.clearInterval(timer);
			videoPlayer.requestLayout?.();
			if (document.hidden) {
				if (music) syncMetadata(false);
				return syncPlayback();
			}
			nextComments = 0;
			refresh();
			timer = window.setInterval(refresh, 300);
		}
		document.addEventListener("visibilitychange", syncVisibility);
		document.addEventListener("yt-navigate-finish", () => {
			nextComments = 0;
			if (document.hidden) syncPlayback();
		});
		syncVisibility();
	},
};

export default async function mainWorld() {
	if (!(site.desktop || site.mobile || music)) return;
	if (isEnabled("mainWorld")) return;

	if (music) {
		wirelessRedstone.init("main");
		// Run before Music's unload handler, but read the live setting only on navigation.
		window.addEventListener(
			"beforeunload",
			(event) => {
				if (config.get("music.disableLeavePrompt")) event.stopImmediatePropagation();
			},
			true,
		);
		initMusicInsights();
		if (!(await YouTweakApp.init())) return;
		window.__YT_TWEAK__ = { ...window.__YT_TWEAK__, WORLD: "main", plugins };
	} else {
		for (const init of pluginsDocumentStart) init();

		const fetchAtDocumentStart = !!localStorage.getItem("YTTweak-EnableFetchHooker");
		if (fetchAtDocumentStart) fetchHooker.init();
		if (localStorage.getItem("YTTweak-EnableXMLHttpRequestHooker")) {
			xmlHttpRequestHooker.init();
		}

		wirelessRedstone.init("main");
		initWatchInsights();
		if (!(await YouTweakApp.init())) return;

		if (Object.keys(fetchHooker.hooks).length > 0) {
			if (!fetchAtDocumentStart) {
				logger.warn("fetchHooker is not enabled, but has hooks! Enable it now.");
				localStorage.setItem("YTTweak-EnableFetchHooker", "1");
				debugger;
				location.reload();
				return;
			}

			fetchHooker.addHook("playerMetadata", {
				match: "/youtubei/v1/player",
				mutator: false,
				handler(data: any) {
					const id = watchVideoId(location.href);
					if (id && location.pathname === "/watch" && typeof data?.videoDetails === "object") {
						if (id === data.videoDetails.videoId) {
							metadata.video = data;
							logger.debug("Get video metadata:", data);
						}
					}
				},
			});
			fetchHooker.addHook("playerMetadataNext", {
				match: "/youtubei/v1/next",
				mutator: false,
				handler(data: any) {
					const id = watchVideoId(location.href);
					if (id && location.pathname === "/watch" && typeof data?.currentVideoEndpoint === "object") {
						if (id === data.currentVideoEndpoint?.watchEndpoint?.videoId) {
							metadata.videoNext = data;
							logger.debug("Get video next metadata:", data);
						}
					}
				},
			});
		} else {
			if (fetchAtDocumentStart) {
				logger.warn("fetchHooker is enabled, but has no hooks!");
				localStorage.removeItem("YTTweak-EnableFetchHooker");
				debugger;
				location.reload();
			}
		}

		if (!Object.keys(xmlHttpRequestHooker.hooks).length) localStorage.removeItem("YTTweak-EnableXMLHttpRequestHooker");

		window.__YT_TWEAK__ = {
			...window.__YT_TWEAK__,
			WORLD: "main",
			plugins,
			videoPlayer,
			metadata,
			youtubeiAPIv1,
			get fetchHookerIsEnabled() {
				return fetchHooker.initializedWindow === window;
			},
			get xmlHttpRequestHookerIsEnabled() {
				return Boolean((window as any).__HookedXHRInstalled);
			},
		};

		logger.debug(window.__YT_TWEAK__);
	}
}
