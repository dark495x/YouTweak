import type { Scene } from "../config.ts";
import captions from "../captions.json" with { type: "json" };

const id = "other-anti-ad-ask-youtube";
const buttons = '#masthead [client-ve-type="307188"], ytd-watch-metadata .you-chat-entrypoint-button';
export default {
	id,
	duration: 10,
	highlightAfter: false,
	page: { watch: "arj7oStGLkU", time: 92, scroll: 500 },
	before: { kind: "box", selector: buttons, position: "all" },
	after: { kind: "box", selector: 'ytd-watch-metadata button[aria-label="Save to playlist"]', absent: buttons },
	popup: {
		tab: "other",
		panel: "other.antiAD.title",
		setting: "other.antiAD.enableAskYouTube",
		label: "other.antiAD.checkbox.enableAskYouTube",
		hint: captions[id].toggle,
	},
} satisfies Scene;
