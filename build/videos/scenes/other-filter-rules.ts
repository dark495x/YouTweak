import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-filter-rules";
export default {
	id,
	duration: 13,
	applied: { "other.filters.items": [{ type: "comment", value: "test", enabled: true }] },
	page: { watch: "ns131YD46e4", time: 48, scroll: 1100, settings: { "other.filters.enable": true, "other.filters.items": [] } },
	before: { kind: "box", selector: "[data-filter-example]" },
	after: { kind: "box", selector: ".yttweak-reveal" },
	popup: {
		tab: "other",
		panel: "other.filters.name",
		label: "other.filters.add",
		open: {
			button: "#other-filters .toolbar .primary",
			result: "dialog[open]",
		},
		hint: captions[id].toggle,
	},
} satisfies Scene;
