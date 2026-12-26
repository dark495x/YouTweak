import config from "../config";
import { applyForceDesktop } from "../plugins_before/force-desktop";
import type { Plugin } from "../types";

export default {
	"other.forceDesktop": {
		setup() {
			// First mobile visit, or the early configuration request hasn't returned yet.
			applyForceDesktop(config.get("other.forceDesktop"));
		},
	},
} satisfies Record<string, Plugin>;
