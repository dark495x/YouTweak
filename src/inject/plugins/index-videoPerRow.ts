import config from "../config";
import { site } from "../shared/site";
import type { Plugin } from "../types";

const prefix = site.mobile ? "mobile.videoPerRow" : "index.videoPerRow";
const countKey = `${prefix}.count` as const;

export default {
	[`${prefix}.enable`]: {
		enable() {
			document.body.classList.add("yttweak-lock-pre-row");
			document.body.style.setProperty("--yttweak-columns", String(config.get(countKey)));
		},
		disable() {
			document.body.classList.remove("yttweak-lock-pre-row");
			document.body.style.removeProperty("--yttweak-columns");
		},
		configUpdate(oldConfig, newConfig) {
			return oldConfig[countKey] !== newConfig[countKey];
		},
	},
} as Record<string, Plugin>;
