import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "player-ui-ending-overlay";
export default {
	id,
	duration: 10,
	page: { watch: "ns131YD46e4", time: -7, controls: false },
	before: { kind: "box", selector: ".ytp-ce-element", position: "union" },
	after: { kind: "box", selector: ".ytp-ce-element", position: "union" },
	popup: {
		tab: "player",
		panel: "player.ui.title",
		setting: "player.ui.hideCeElement",
		label: "player.ui.checkbox.hideCeElement",
		section: 3,
		hint: captions[id].toggle,
	},
} satisfies Scene;
