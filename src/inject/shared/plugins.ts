import { site } from "./site";
import type { Config } from "../../defaultConfig";
import logger from "../../logger";
import type { Plugin } from "../types";

export const watchMetadataSelector = site.music
	? "ytmusic-player-bar .content-info-wrapper, ytmusic-player-page ytmusic-player-controls .content-info-wrapper"
	: site.mobile
		? "ytm-slim-video-metadata-section-renderer, ytm-structured-description-content-renderer, yt-shorts-video-title-view-model"
		: "ytd-watch-metadata";

export function updatePlugins(plugins: Record<string, Plugin>, previous: Config, next: Config) {
	let reload = false;
	for (const [name, plugin] of Object.entries(plugins)) {
		const key = name as keyof Config;
		const changed = previous[key] !== next[key];
		try {
			// Some plugins also watch related settings and apply those changes themselves.
			const refresh = plugin.configUpdate?.(previous, next);
			if (changed && plugin.options?.reloadOnToggle) reload = true;
			if (next[key]) {
				if (changed || refresh) plugin.enable?.();
			} else if (changed) plugin.disable?.();
		} catch (error) {
			logger.error("Plugin configuration update failed:", name, error);
		}
	}
	return reload;
}

// YouTube caches whole subtrees on SPA navigation. A parent observer alone misses ancestor replacement.
export function trackPluginElements(
	plugins: Record<string, Plugin>,
	selector: string | (() => Set<HTMLElement>),
	hook: "initComments" | "initWatchMetadata" | "initGuide",
) {
	const attached = new Map<HTMLElement, MutationObserver>();
	const attributeFilter = hook === "initComments" ? ["href"] : site.music && hook === "initWatchMetadata" ? ["class"] : undefined;
	return (enabled = true) => {
		if (!enabled) {
			for (const observer of attached.values()) observer.disconnect();
			attached.clear();
			return;
		}
		const current = typeof selector === "string" ? new Set(document.querySelectorAll<HTMLElement>(selector)) : selector();
		for (const [element, observer] of attached) {
			if (current.has(element)) continue;
			observer.disconnect();
			attached.delete(element);
		}
		for (const element of current) {
			if (attached.has(element)) continue;
			const listeners: { name: string; update: (records: MutationRecord[]) => void }[] = [];
			const observer = new MutationObserver((records) => {
				if (!element.isConnected) return;
				for (const { name, update } of listeners) {
					try {
						update(records);
					} catch (error) {
						logger.error("Plugin element update failed:", name, error);
					}
				}
			});
			attached.set(element, observer);
			observer.observe(element, {
				subtree: true,
				childList: true,
				characterData: true,
				attributeFilter,
			});
			for (const [name, plugin] of Object.entries(plugins)) {
				try {
					plugin[hook]?.(element, (update) => listeners.push({ name, update }));
				} catch (error) {
					logger.error("Plugin initialization failed:", name, error);
				}
			}
		}
	};
}
